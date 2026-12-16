package com.haesun.watchswing

/**
 * 손목 스윙 감지기 — 자이로(각속도)와 선형 가속도를 받아 '진짜 다운스윙' 피크를 찾는다.
 *
 *  · 2026-12-16 v1.2 개정(대표님 실기기 피드백): 백스윙 탑에서 잠깐 멈추면 250ms 만에 공이 나가
 *    버리던 문제를 고쳤다. 이제 스윙이 시작된 뒤 **최소 1.0초(MIN_WINDOW_MS)는 절대 발사하지 않고**,
 *    그 동안 모션 전체(최대 3.5초)를 읽어 백스윙(1차 피크)과 다운스윙(2차 피크)을 나눈 뒤
 *    **다운스윙 피크 기준**으로 파워·방향을 보낸다.
 *
 *  판정 흐름
 *   ① ARMER(삐) 뒤 손목이 START_TH(2.5rad/s)를 넘으면 추적 시작(tStart).
 *   ② 1차 구간(백스윙)에서 피크를 잡고, w 가 DROP_W(2.5) 아래로 DROP_MIN_MS(120ms) 이상 떨어졌다가
 *      다시 RISE_W(2.6) 위로 치솟으면 → 2차 구간(다운스윙) 시작. 그 구간의 피크(downPeak)를 쓴다.
 *   ③ 발사 조건: 스윙 시작 후 elapsed >= 1,000ms 이고,
 *      · 다운스윙을 봤으면 → 마지막 피크 뒤 감속 안정(QUIET_W 아래 300ms)이 확인될 때
 *      · 한 번의 피크만 있었으면(퍼터·단발 스윙) → 탑 정지와 구분하려고 900ms 조용해야
 *      정확히 1회 발사하고 대기로 돌아간다.
 *   ④ 자격: 풀스윙은 피크 5.0rad/s·회전 70도·선형가속 9.0m/s². 작은 스트로크(퍼터·약한 칩)는
 *      피크 3.0rad/s·회전 40도·선형가속 2.0m/s²·지속 400ms 를 넘으면 약한 파워(0.05~0.35)로 인정한다.
 *      (가만히 있기·손목만 까딱이기는 0.5초 어드레스 안정 + 회전 누적 + 지속시간에서 걸러진다.)
 *
 *  · 2026-12-16 v1.3: 파워 곡선을 손목 실측 스케일로 다시 맞췄다(아래 power() 참조).
 *
 *  · power(v1.3 정밀 보정): 0.05~1.08. 손목 실측 스케일로 다시 맞춰
 *    **아주 높이 들어 힘껏 친 풀스윙(23~24rad/s)이 100%, 27rad/s 이상이 108% 상한**이다.
 *    어프로치·가벼운 스윙(5~12rad/s) 30~65%, 하프·3/4 스윙(12~19) 65~87%,
 *    풀스윙(19~27) 87~108% 로 고르게 나뉜다(민감도 100% 기준). 퍼터는 0.05~0.35 그대로.
 *  · dev: 좌/우 각도 -12~+12도. 피크 순간 손목이 돌아간 정도(전완 회전축 성분)를 쓰고,
 *         평소 값(베이스라인)을 빼서 정면 스윙이 0도에 수렴하게 만든다.
 */
class SwingDetector {
    var sensitivity = 100          // 70~160 (%)
    var cooldownMs = 1200L
    /** 폰에서 선택된 클럽이 퍼터인지 여부 — 퍼터일 때는 작은 손목 스트로크도 예민하게 잡는다 */
    var isPutter = false

    companion object {
        /** 일반 스윙 추적을 시작하는 최소 각속도(rad/s) */
        const val START_TH = 2.8
        /** 퍼터 스윙 추적을 시작하는 최소 각속도(rad/s) — 시계추 스트로크도 놓치지 않게 낮춤 */
        const val PUTT_START_TH = 0.85
        /** 스윙이 끝났다고 볼 각속도(rad/s) */
        const val STOP_TH = 1.4
        /** 감속 안정(조용함) 판정 각속도 — 이 아래로 떨어지면 quiet 누적 */
        const val QUIET_W = 1.8
        /** 퍼터 감속 안정 판정 각속도 */
        const val PUTT_QUIET_W = 0.65
        /** 1차 피크 뒤 '속도가 떨어졌다'로 보는 각속도(rad/s) */
        const val DROP_W = 2.5
        /** 떨어진 뒤 '다시 치솟는다'로 보는 각속도(rad/s) — 2차(다운스윙) 시작 */
        const val RISE_W = 2.6
        /** 2차 구간으로 인정하려면 DROP_W 아래로 이만큼은 머물러야 한다(백스윙 중 잔떨림 제외) */
        const val DROP_MIN_MS = 120L
        /** 진짜 스윙으로 인정할 최소 피크 각속도(rad/s) */
        const val MIN_PEAK_W = 5.0
        /** 최소 회전 누적각(도) — 손목만 튕긴 동작 거르기 */
        const val MIN_THETA = 70.0
        /** 최소 선형 가속도(m/s²) — 가속도 센서가 있을 때만 적용 */
        const val MIN_PEAK_ACC = 9.0
        /** 일반 클럽 약한 칩샷 예외(퍼터가 아닐 때): 3.8rad/s · 60도 · 4.0m/s² 이상이어야 인정 */
        const val CHIP_MIN_PEAK_W = 3.8
        const val CHIP_MIN_THETA = 60.0
        const val CHIP_MIN_ACC = 4.0
        /** 퍼터 전용(isPutter=true): 아주 약한 숏퍼트도 잡히도록 예민하게 설정 */
        const val PUTT_MIN_PEAK_W = 0.95
        const val PUTT_MIN_THETA = 10.0
        const val PUTT_MIN_ACC = 0.35
        const val PUTT_MIN_MS = 220L
        /** 퍼터 파워 하한/상한 */
        const val PUTT_MIN_POWER = 0.05
        const val PUTT_MAX_POWER = 0.45

        // ── 파워 곡선(v1.3) ───────────────────────────────────────────────
        /** 파워 하한 — 어떤 스윙이든 이보다 약하게는 보내지 않는다 */
        const val POWER_MIN = 0.05
        /** 파워 상한 — 폰 게임(폰스윙 골프)의 상한과 같은 108% */
        const val POWER_MAX = 1.08
        /** 곡선 하단 각속도(rad/s) = 풀스윙 자격 최소 피크 */
        const val CURVE_W_LO = MIN_PEAK_W
        /** 곡선 하단 파워 — 어프로치·가벼운 스윙 30% */
        const val POWER_AT_LO = 0.30
        /** 곡선 상단 각속도(rad/s) — 이 위는 모두 108% */
        const val CURVE_W_HI = 27.0
        /** 곡선 완만도 — 1.0이면 직선, 작을수록 아래쪽이 두툼해진다 */
        const val CURVE_GAMMA = 0.70
        /** 어드레스 안정 판정: 각속도 상한(rad/s) */
        const val ADDRESS_STABLE_W = 0.8
        /** 어드레스 안정 판정: 선형 가속도 상한(m/s²) */
        const val ADDRESS_STABLE_ACC = 2.0
        /** ★ 스윙 시작 후 최소 관찰 시간(ms) — 이 전에는 절대 발사하지 않는다 */
        const val MIN_WINDOW_MS = 1000L
        /** 다운스윙을 본 뒤 발사까지 필요한 감속 안정 시간(ms) */
        const val QUIET_CONFIRM_MS = 300L
        /** 피크가 하나뿐일 때(퍼터·단발) 탑 정지와 구분하기 위한 안정 시간(ms) */
        const val SINGLE_QUIET_MS = 900L
        /** 모션을 읽는 최대 시간(ms) — 넘으면 결론을 낸다 */
        const val MAX_WINDOW_MS = 3500L
    }

    private var state = 0              // 0 대기, 1 스윙 추적 중
    private var theta = 0.0            // 누적 회전각(도)
    private var peakW = 0.0            // 전체 최대 각속도
    private var peakY = 0.0            // 전체 최대 피크 순간 전완 회전축(자이로 Y)
    private var peakAcc = 0.0          // 스윙 중 선형 가속도 최대(m/s²)
    private var seg = 0                // 0 = 1차(백스윙) 구간, 1 = 2차(다운스윙) 구간
    private var dropped = false        // 1차 피크 뒤 속도가 떨어졌는가
    private var dropMs = 0L            // DROP_W 아래로 머문 시간
    private var downPeakW = 0.0        // 2차(다운스윙) 구간 피크
    private var downPeakY = 0.0
    private var downPeakAcc = 0.0
    private var tStart = 0L
    private var lastEmit = 0L
    private var quietMs = 0L
    private var twistBase = 0.0        // 정면 스윙 기준값 (자동 보정)
    private var haveBase = false

    /** 스윙 전체 모션을 읽는 중인가 — 화면에 '스윙 읽는 중' 안내를 띄울 때 쓴다 */
    val tracking: Boolean get() = state == 1

    fun reset() {
        state = 0; theta = 0.0; peakW = 0.0; peakY = 0.0; peakAcc = 0.0
        seg = 0; dropped = false; dropMs = 0L
        downPeakW = 0.0; downPeakY = 0.0; downPeakAcc = 0.0
        quietMs = 0L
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
            val startTh = if (isPutter) PUTT_START_TH else START_TH
            if (w > startTh) {
                reset()
                state = 1
                peakW = w; peakY = wy; peakAcc = accMag
                tStart = now
            }
            return null
        }

        val ms = dt * 1000.0
        theta += Math.toDegrees(w) * dt
        if (accMag > peakAcc) peakAcc = accMag

        // ── 구간 나누기: 1차(백스윙) → 떨어짐 → 2차(다운스윙)
        if (seg == 0) {
            if (w > peakW) { peakW = w; peakY = wy }
            if (w < DROP_W) {
                dropMs += ms.toLong()
                if (dropMs >= DROP_MIN_MS) dropped = true
            } else {
                dropMs = 0L
            }
            if (dropped && w > RISE_W) {          // 다시 치솟음 → 다운스윙 시작
                seg = 1; dropped = false; dropMs = 0L
                downPeakW = w; downPeakY = wy; downPeakAcc = accMag
            }
        } else {
            if (w > downPeakW) { downPeakW = w; downPeakY = wy; downPeakAcc = accMag }
            if (w > peakW) { peakW = w; peakY = wy }
        }

        // ── 감속 안정(조용함)
        val quietTh = if (isPutter) PUTT_QUIET_W else QUIET_W
        if (w < quietTh) quietMs += ms.toLong() else quietMs = 0L

        val elapsed = now - tStart

        // ── 어느 피크로 판정할 것인가: 다운스윙을 봤으면 그 피크, 아니면 전체 최대 피크
        val minDownPeak = if (isPutter) PUTT_MIN_PEAK_W else CHIP_MIN_PEAK_W
        val useDown = seg == 1 && downPeakW >= minDownPeak
        val pW = if (useDown) downPeakW else peakW
        val pY = if (useDown) downPeakY else peakY

        val fullOk = !isPutter && pW >= MIN_PEAK_W && theta >= MIN_THETA &&
                (!hasAccel || peakAcc >= MIN_PEAK_ACC)
        val chipOk = !isPutter && !fullOk && pW >= CHIP_MIN_PEAK_W && theta >= CHIP_MIN_THETA &&
                (!hasAccel || peakAcc >= CHIP_MIN_ACC) && elapsed >= 450L
        val puttOk = isPutter && pW >= PUTT_MIN_PEAK_W && theta >= PUTT_MIN_THETA &&
                (!hasAccel || peakAcc >= PUTT_MIN_ACC) && elapsed >= PUTT_MIN_MS

        if (!fullOk && !chipOk && !puttOk) {
            // 아직 자격 없음 — 모션이 잦아들었거나 최대 창이 지나면 발사하지 않고 조용히 초기화
            if (quietMs >= SINGLE_QUIET_MS || elapsed >= MAX_WINDOW_MS) reset()
            return null
        }

        // ── 발사 시점: 감속 안정이 확인된 진짜 종료 시점에만 발사 (타임아웃 자동 발사 제거!)
        val minWin = if (isPutter) 500L else MIN_WINDOW_MS
        val needQuiet = if (isPutter) 350L else if (useDown) QUIET_CONFIRM_MS else SINGLE_QUIET_MS
        if (elapsed >= MAX_WINDOW_MS && quietMs < needQuiet) {
            reset()
            return null
        }
        val ready = elapsed >= minWin && quietMs >= needQuiet
        if (!ready) return null

        lastEmit = now
        val pw = if (fullOk || chipOk) power(pW) else puttPower(pW)
        val dv = devOf(pW, pY)
        val peak = pW
        reset()
        return Triple(pw, dv, peak)
    }

    /**
     * 피크 각속도 → 파워(0.05~1.08).
     *
     * 2026-12-16 v1.3 정밀 보정(대표님 실기기 피드백: "모션하면 다 108%로 나온다").
     * 손목에 찬 워치는 팔 끝 회전이라 각속도가 크게 잡힌다. 예전 기준(12rad/s=100%)은
     * 가볍게 휘둘러도 13rad/s를 쉽게 넘어 모두 108%로 뭉쳤다. 이제 손목 실측 스케일로
     * **아주 높이 들어 힘껏 친 풀스윙이 100%, 그 위가 108% 상한**이 되도록 곡선을 다시 그었다.
     *
     *   각속도(rad/s, 민감도 100%)  5    8    12   15   19   21   24   27+  30+
     *   파워                       30%  49%  65%  75%  87%  92% 100% 108% 108%
     *
     *   · 5~12  어프로치·가벼운 스윙  → 30~65%
     *   · 12~19 하프·3/4 스윙        → 65~87%
     *   · 19~24 풀스윙               → 87~100%
     *   · 24~27 힘껏 친 최대 풀스윙   → 100~108%
     * 민감도(%)는 피크에 곱해진다 — 130%면 같은 스윙이 1.3배 세게, 70%면 0.7배 약하게 잡힌다.
     */
    fun power(peak: Double): Double {
        val s = sensitivity.coerceIn(70, 160) / 100.0
        val w = peak * s
        // 5rad/s 미만(퍼터·약한 칩 구간)은 0.05~0.30 으로 이어 준다
        if (w <= CURVE_W_LO) {
            val t = ((w - PUTT_MIN_PEAK_W) / (CURVE_W_LO - PUTT_MIN_PEAK_W)).coerceIn(0.0, 1.0)
            return (POWER_MIN + (POWER_AT_LO - POWER_MIN) * t).coerceIn(POWER_MIN, POWER_AT_LO)
        }
        val t = ((w - CURVE_W_LO) / (CURVE_W_HI - CURVE_W_LO)).coerceIn(0.0, 1.0)
        val p = POWER_AT_LO + (POWER_MAX - POWER_AT_LO) * Math.pow(t, CURVE_GAMMA)
        return p.coerceIn(POWER_MIN, POWER_MAX)
    }

    /** 퍼터 전용 파워(0.05~0.45) — 0.95rad/s(가벼운 숏퍼트) → 0.05, 4.5rad/s(롱퍼트) → 0.45 */
    fun puttPower(peak: Double): Double {
        val span = (4.5 - PUTT_MIN_PEAK_W).coerceAtLeast(0.1)
        val t = ((peak - PUTT_MIN_PEAK_W) / span).coerceIn(0.0, 1.0)
        val raw = PUTT_MIN_POWER + Math.pow(t, 0.85) * (PUTT_MAX_POWER - PUTT_MIN_POWER)
        val s = sensitivity.coerceIn(70, 160) / 100.0
        return (raw * s).coerceIn(PUTT_MIN_POWER, PUTT_MAX_POWER)
    }

    /** 피크 순간 전완 회전(자이로 Y) 비율에서 기준값을 뺀 좌/우 각도 */
    private fun devOf(pW: Double, pY: Double): Double {
        if (pW <= 0.0) return 0.0
        val twist = (pY / pW).coerceIn(-1.0, 1.0)
        if (!haveBase) { twistBase = twist; haveBase = true }
        val d = (twist - twistBase) * 30.0
        twistBase += (twist - twistBase) * 0.35   // 정면 스윙 쪽으로 천천히 적응
        return d.coerceIn(-12.0, 12.0)
    }
}
