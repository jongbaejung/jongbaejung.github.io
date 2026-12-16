package com.haesun.watchswing

/**
 * 손목 스윙 감지기 — 자이로(각속도)와 선형 가속도를 받아 다운스윙→임팩트 피크를 찾는다.
 *
 *  · 2026-12-16 개정: 일상 손목 움직임(어드레스 미세 흔들림·뒤척임)을 철저히 걸러내도록
 *    임계값을 현실화했다. (시작 3.2rad/s, 피크 5.0rad/s, 회전 누적 70도, 선형가속도 9.0m/s²)
 *  · 백스윙 정점에서 헛짚지 않도록, 임팩트 후보가 [CONFIRM_DECEL_MS] 동안 끊기지 않고
 *    유지될 때만 발사한다. 정점에서 잠깐 느려졌다가 다운스윙이 시작되면 조건이 풀리면서
 *    후보가 저절로 취소되고, 더 큰 다운스윙 피크로 다시 판정한다.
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
        /** 임팩트 후보 유지 시간(ms) — 이 동안 감속이 이어져야 진짜 임팩트 */
        const val CONFIRM_DECEL_MS = 250L
        /** 스윙이 잦아든 뒤 확정까지 기다리는 시간(ms) — 정점 멈춤과 구분 */
        const val CONFIRM_QUIET_MS = 600L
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
    private var candAt = 0L        // 임팩트 후보가 시작된 시각(0 = 후보 없음)
    private var twistBase = 0.0    // 정면 스윙 기준값 (자동 보정)
    private var haveBase = false

    fun reset() {
        state = 0; theta = 0.0; peakW = 0.0; peakY = 0.0; sent = false; quietMs = 0L; candAt = 0L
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
                tStart = now; sent = false; quietMs = 0; candAt = 0L
            }
            return null
        }

        theta += Math.toDegrees(w) * dt
        if (accMag > peakAcc) peakAcc = accMag
        if (w > peakW) { peakW = w; peakY = wy }
        if (w < STOP_TH) quietMs += (dt * 1000).toLong() else quietMs = 0L

        val elapsed = now - tStart
        // 임팩트 후보: 피크를 지나 뚜렷하게 감속, 또는 스윙이 잦아듦
        val decelCond = w < peakW * 0.6 && elapsed > 150
        val quietCond = quietMs > 250L || elapsed > 3000L
        val candCond = theta > MIN_THETA && peakW > MIN_PEAK_W && (decelCond || quietCond)

        if (candCond) {
            // 손목만 튕긴 동작(선형 가속도가 작음)은 스윙이 아니다.
            // 쿨다운을 걸지 않고 초기화 — 뒤이어 오는 진짜 다운스윙을 놓치지 않는다.
            if (hasAccel && peakAcc < MIN_PEAK_ACC) { reset(); return null }
            if (candAt == 0L) candAt = now
            val need = if (decelCond) CONFIRM_DECEL_MS else CONFIRM_QUIET_MS
            if (now - candAt >= need) {                 // 감속이 끊기지 않고 유지됨 → 진짜 임팩트
                sent = true; lastEmit = now
                val p = power(peakW); val d = dev(); val peak = peakW
                reset()
                return Triple(p, d, peak)
            }
        } else {
            candAt = 0L                                  // 다운스윙이 시작되면 후보 취소
            if (quietMs > 1200L || elapsed > 4500L) reset()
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
