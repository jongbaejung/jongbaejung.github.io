package com.haesun.watchswing

/**
 * 손목 스윙 감지기 — 자이로(각속도)와 선형 가속도를 받아 다운스윙→임팩트 피크를 찾는다.
 *  · 팔만 살짝 움직이는 동작은 임계값(시작 2.2rad/s, 회전 누적 45도 이상)으로 걸러낸다.
 *  · 한 번 치면 2.5초 쿨다운.
 *  · power: 0.05~1.3 (민감도 100% 기준 피크 12rad/s = 100%)
 *  · dev: 좌/우 각도 -12~+12도. 임팩트 순간 손목이 돌아간 정도(전완 회전축 성분)를 쓰고,
 *         평소 값(베이스라인)을 빼서 정면 스윙이 0도에 수렴하게 만든다.
 */
class SwingDetector {
    var sensitivity = 100          // 70~160 (%)
    var cooldownMs = 2500L

    private var state = 0          // 0 대기, 1 스윙 중
    private var theta = 0.0        // 누적 회전각(도)
    private var peakW = 0.0
    private var peakY = 0.0        // 피크 순간 전완 회전축(자이로 Y) 성분
    private var peakAcc = 0.0      // 스윙 중 선형 가속도 최대(m/s²) — 오작동 거르기
    private var tStart = 0L
    private var lastEmit = 0L
    private var quietMs = 0L
    private var sent = false
    private var twistBase = 0.0    // 정면 스윙 기준값 (자동 보정)
    private var haveBase = false

    fun reset() {
        state = 0; theta = 0.0; peakW = 0.0; peakY = 0.0; sent = false; quietMs = 0L
    }

    /** @return (power, dev, peakW) 또는 null */
    fun feed(now: Long, wx: Double, wy: Double, wz: Double,
             accMag: Double, hasAccel: Boolean, dt: Double): Triple<Double, Double, Double>? {
        if (dt <= 0.0) return null
        val w = Math.sqrt(wx * wx + wy * wy + wz * wz)
        val startTh = 2.2
        val stopTh = 1.1

        if (now - lastEmit < cooldownMs) {
            if (state == 1 && w < stopTh) reset()
            return null
        }
        if (state == 0) {
            if (w > startTh) {
                state = 1; theta = 0.0; peakW = w; peakY = wy; peakAcc = accMag
                tStart = now; sent = false; quietMs = 0
            }
            return null
        }

        theta += Math.toDegrees(w) * dt
        if (accMag > peakAcc) peakAcc = accMag
        if (w > peakW) { peakW = w; peakY = wy }

        val elapsed = now - tStart
        // 임팩트: 회전이 충분히 쌓였고, 피크를 지나 속도가 떨어지는 순간
        if (!sent && theta > 45.0 && peakW > 3.5 && w < peakW * 0.6 && elapsed > 120) {
            sent = true; lastEmit = now
            if (hasAccel && peakAcc < 6.5) { reset(); return null }   // 손목만 튕긴 동작
            val p = power(peakW); val d = dev(); val peak = peakW
            reset()
            return Triple(p, d, peak)
        }
        if (w < stopTh) quietMs += (dt * 1000).toLong() else quietMs = 0
        if (quietMs > 250 || elapsed > 3000) {
            if (!sent && theta > 90.0 && peakW > 3.5 && (!hasAccel || peakAcc >= 6.5)) {
                lastEmit = now
                val p = power(peakW); val d = dev(); val peak = peakW
                reset()
                return Triple(p, d, peak)
            }
            reset()
        }
        return null
    }

    fun power(peak: Double): Double {
        val s = sensitivity.coerceIn(70, 160)
        val ref = 12.0 * 100.0 / s
        return (peak / ref).coerceIn(0.05, 1.3)
    }

    /** 피크 순간 전완 회전(자이로 Y) 비율에서 기준값을 뺀 좌/우 각도 */
    fun dev(): Double {
        if (peakW <= 0.0) return 0.0
        val twist = (peakY / peakW).coerceIn(-1.0, 1.0)
        if (!haveBase) { twistBase = twist; haveBase = true }
        val d = (twist - twistBase) * 30.0
        twistBase += (twist - twistBase) * 0.35   // 정면 스윙 쪽으로 천천히 적응
        return d.coerceIn(-12.0, 12.0)
    }
}
