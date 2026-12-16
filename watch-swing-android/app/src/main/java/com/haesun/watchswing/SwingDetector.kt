package com.haesun.watchswing

/**
 * 손목 스윙 감지기 — 자이로(각속도)와 선형 가속도를 받아 다운스윙→임팩트 피크를 찾는다.
 *
 *  · 2026-12-16 개정: 일상 손목 움직임(어드레스 미세 흔들림·뒤척임)을 철저히 걸러내도록
 *    임계값을 현실화했다. (시작 3.2rad/s, 피크 5.0rad/s, 회전 누적 70도, 선형가속도 9.0m/s²)
 *  · 한 번 치면 [cooldownMs] 쿨다운.
 *  · power: 0.05~1.3 (민감도 100% 기준 피크 12rad/s = 100%)
 *  · dev: 좌/우 각도 -12~+12도. 임팩트 순간 손목이 돌아간 정도(전완 회전축 성분)를 쓰고,
 *         평소 값(베이스라인)을 빼서 정면 스윙이 0도에 수렴하게 만든다.
 */
class SwingDetector {
    var sensitivity = 100          // 70~160 (%)
    var cooldownMs = 1200L

    companion object {
        /** 스윙 시작으로 볼 최소 각속도(rad/s) */
        const val START_TH = 3.2
        /** 스윙이 끝났다고 볼 각속도(rad/s) */
        const val STOP_TH = 1.4
        /** 진짜 스윙으로 인정할 최소 피크 각속도(rad/s) */
        const val MIN_PEAK_W = 5.0
        /** 최소 회전 누적각(도) — 손목만 튕긴 동작 거르기 */
        const val MIN_THETA = 70.0
        /** 최소 선형 가속도(m/s²) — 가속도 센서가 있을 때만 적용 */
        const val MIN_PEAK_ACC = 9.0
        /** 어드레스 안정 판정: 각속도 상한(rad/s) */
        const val ADDRESS_STABLE_W = 0.8
        /** 어드레스 안정 판정: 선형 가속도 상한(m/s²) */
        const val ADDRESS_STABLE_ACC = 2.0
    }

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

        if (now - lastEmit < cooldownMs) {
            if (state == 1 && w < STOP_TH) reset()
            return null
        }
        if (state == 0) {
            if (w > START_TH) {
                state = 1; theta = 0.0; peakW = w; peakY = wy; peakAcc = accMag
                tStart = now; sent = false; quietMs = 0
            }
            return null
        }

        theta += Math.toDegrees(w) * dt
        if (accMag > peakAcc) peakAcc = accMag
        if (w > peakW) { peakW = w; peakY = wy }

        val elapsed = now - tStart
        // 임팩트: 충분히 크게 돌았고, 피크를 지나 속도가 떨어지는 순간
        if (!sent && theta > MIN_THETA && peakW > MIN_PEAK_W && w < peakW * 0.6 && elapsed > 150) {
            sent = true; lastEmit = now
            // 손목만 튕긴 동작(선형 가속도가 작음)은 스윙이 아니다
            if (hasAccel && peakAcc < MIN_PEAK_ACC) { reset(); return null }
            val p = power(peakW); val d = dev(); val peak = peakW
            reset()
            return Triple(p, d, peak)
        }
        if (w < STOP_TH) quietMs += (dt * 1000).toLong() else quietMs = 0
        if (quietMs > 250 || elapsed > 3000) {
            if (!sent && theta > MIN_THETA && peakW > MIN_PEAK_W &&
                (!hasAccel || peakAcc >= MIN_PEAK_ACC)) {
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
