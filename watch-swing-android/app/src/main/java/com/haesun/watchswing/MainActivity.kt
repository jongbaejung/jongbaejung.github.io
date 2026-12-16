package com.haesun.watchswing

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import org.json.JSONObject
import java.util.Locale
import kotlin.math.roundToInt

/**
 * 갤럭시 워치(Wear OS 3+) 스윙 앱.
 *  · 4자리 연결 코드를 크게 보여 주고, 폰의 '폰스윙 골프'에서 그 코드를 넣으면 붙는다.
 *  · 스윙은 **폰과 똑같은 원샷 방식**이다.
 *      IDLE      : 대기. [⛳ 스윙 준비] 버튼을 누르기 전에는 손목을 아무리 움직여도 발사되지 않는다.
 *      ADDRESSING: 버튼을 누른 뒤 어드레스. 손목이 0.5초 연속 안정되면 자동으로 ARMED.
 *      ARMED     : 삐 소리 + 진동으로 알리고, 스윙 1회만 인식해 폰으로 보낸 뒤 곧바로 IDLE 복귀.
 *                  (30초 동안 스윙이 없거나 취소 버튼을 누르면 IDLE)
 *  · v1.2(2026-12-16): 백스윙 탑에서 성급히 나가던 문제를 고쳤다 — 스윙이 시작되면 최소 1.0초 동안
 *    모션 전체를 읽고 **다운스윙 피크**로만 발사한다(SwingDetector 참조). 퍼터·약한 칩도 인식.
 *  · v1.2 추가: 클럽 [◀][▶] · 에임 [↶][↷] 버튼. 누르면 폰(폰스윙 골프)으로 cmd 를 보내고,
 *    폰이 돌려주는 phone 상태(clubName·aim)를 화면에 그대로 표시한다.
 *  · v1.3(2026-12-16): 파워를 손목 실측 스케일로 정밀 보정 — 아주 높이 들어 힘겟 친
 *    풀스윙(23~24rad/s)이 100%, 27rad/s 이상이 108% 상한(SwingDetector.power 참조).
 */
class MainActivity : Activity(), SensorEventListener {

    companion object {
        const val SB_URL = "wss://vozgiidslylrrhopemvv.supabase.co/realtime/v1/websocket" +
                "?apikey=sb_publishable_kCSfX7g5f9yhV_d827iHKg_4waXKsZY&vsn=1.0.0"
        const val PREFS = "watchswing"
        const val KEY_CODE = "code"
        const val KEY_SENS = "sens"
        const val PHONE_ALIVE_MS = 12000L
        /** 어드레스가 이만큼 연속 안정되면 스윙 가능 상태로 */
        const val ADDRESS_STABLE_MS = 500L
        /** 스윙 없이 이만큼 지나면 대기로 복귀 */
        const val ARMED_TIMEOUT_MS = 30000L
        /** 어드레스 대기 상태가 이만큼 지나면 대기로 복귀(센서 켜둔 채 방치 방지) */
        const val ADDRESS_TIMEOUT_MS = 20000L
        /** 클럽·에임 버튼 터치 영역(워치에서 누르기 쉽게 44dp 이상) */
        const val CMD_BTN_DP = 46f
        const val REQ_MIC = 101
    }

    private enum class Phase { IDLE, ADDRESSING, ARMED }

    private lateinit var sm: SensorManager
    private var gyro: Sensor? = null
    private var lin: Sensor? = null

    private val det = SwingDetector()
    private var phase = Phase.IDLE
    private var sens = 100
    private var code = "0000"

    private var rt: RealtimeClient? = null
    private var rtState = "idle"
    private var rtDetail = ""
    private var lastPhone = 0L
    private var phoneName = ""
    private var clubName = "클럽"      // 폰이 알려 주는 현재 클럽(예: 7번 아이언(135m))
    private var aimDeg = 0             // 폰이 알려 주는 현재 에임(도)
    private var aimKnown = false
    private var canMull = false
    private var mullLeft = 0
    private var voiceOn = false
    private var sr: SpeechRecognizer? = null
    private var wasTracking = false

    private var lastGyroNano = 0L
    private var ax = 0.0
    private var ay = 0.0
    private var az = 0.0
    private var hasAccel = false
    private var sensorOk = false
    private var quietMs = 0L

    private lateinit var tvCode: TextView
    private lateinit var tvStatus: TextView
    private lateinit var tvPrompt: TextView
    private lateinit var tvResult: TextView
    private lateinit var tvHist: TextView
    private lateinit var tvSens: TextView
    private lateinit var tvClub: TextView
    private lateinit var tvAim: TextView
    private lateinit var btnArm: Button
    private lateinit var btnVoice: Button
    private lateinit var btnMull: Button

    private val ui = Handler(Looper.getMainLooper())
    private val tick = object : Runnable {
        override fun run() {
            refreshStatus()
            ui.postDelayed(this, 1000)
        }
    }
    private val armTimeout = Runnable {
        if (phase == Phase.ARMED) toIdle("30초 지나 대기로 돌아왔어요")
    }
    private val addrTimeout = Runnable {
        if (phase == Phase.ADDRESSING) toIdle("어드레스 대기 시간 초과")
    }
    private var hist = ArrayList<String>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val p = getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        code = p.getString(KEY_CODE, null) ?: newCode()
        sens = p.getInt(KEY_SENS, 100)
        det.sensitivity = sens

        sm = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        gyro = sm.getDefaultSensor(Sensor.TYPE_GYROSCOPE)
        lin = sm.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION)
        sensorOk = gyro != null
        if (gyro == null) {
            gyro = sm.getDefaultSensor(Sensor.TYPE_GYROSCOPE_UNCALIBRATED)
            sensorOk = gyro != null
        }

        // 앱을 새로 열면 언제나 '대기(IDLE)'부터 — 예전처럼 자동으로 켜져 있지 않다.
        phase = Phase.IDLE
        setVolumeControlStream(AudioManager.STREAM_MUSIC)

        buildUi()
        paintShotInfo()
        updatePhaseUi()
        refreshStatus()
        startRealtime()
        ui.post(tick)
    }

    // ── 화면 ────────────────────────────────────────────────
    private fun dp(v: Float): Int = (v * resources.displayMetrics.density).roundToInt()

    private fun buildUi() {
        val root = LinearLayout(this)
        root.orientation = LinearLayout.VERTICAL
        root.setBackgroundColor(Color.parseColor("#08111d"))
        root.gravity = Gravity.CENTER_HORIZONTAL
        root.setPadding(dp(14f), dp(10f), dp(14f), dp(14f))

        val title = TextView(this)
        title.text = "⌚ 워치 스윙"
        title.setTextColor(Color.parseColor("#7fe0a6"))
        title.textSize = 11f
        title.gravity = Gravity.CENTER
        root.addView(title)

        tvCode = TextView(this)
        tvCode.text = code
        tvCode.setTextColor(Color.parseColor("#ffd93a"))
        tvCode.textSize = 40f
        tvCode.typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
        tvCode.letterSpacing = 0.18f
        tvCode.gravity = Gravity.CENTER
        root.addView(tvCode)

        val codeRow = LinearLayout(this)
        codeRow.orientation = LinearLayout.HORIZONTAL
        codeRow.gravity = Gravity.CENTER
        val btnRe = Button(this)
        btnRe.text = "🔄 코드"
        btnRe.textSize = 10f
        btnRe.setBackgroundColor(Color.parseColor("#1b2c3f"))
        btnRe.setTextColor(Color.parseColor("#cfe6ff"))
        btnRe.setOnClickListener { newCodeAndSave() }
        codeRow.addView(btnRe, LinearLayout.LayoutParams(dp(78f), dp(34f)))
        val pad = View(this); codeRow.addView(pad, LinearLayout.LayoutParams(dp(6f), dp(1f)))
        val btnReset = Button(this)
        btnReset.text = "⏻ 센서 초기화"
        btnReset.textSize = 10f
        btnReset.setBackgroundColor(Color.parseColor("#1b2c3f"))
        btnReset.setTextColor(Color.parseColor("#cfe6ff"))
        btnReset.setOnClickListener { resetSensors() }
        codeRow.addView(btnReset, LinearLayout.LayoutParams(dp(96f), dp(34f)))
        root.addView(codeRow)

        tvStatus = TextView(this)
        tvStatus.setTextColor(Color.parseColor("#a9c3dd"))
        tvStatus.textSize = 10f
        tvStatus.gravity = Gravity.CENTER
        root.addView(tvStatus)

        // 상태 안내 문구 — 어드레스/스윙 시점을 크게 알려 준다
        tvPrompt = TextView(this)
        tvPrompt.gravity = Gravity.CENTER
        tvPrompt.typeface = Typeface.DEFAULT_BOLD
        val lpP = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lpP.topMargin = dp(8f)
        root.addView(tvPrompt, lpP)

        btnArm = Button(this)
        btnArm.textSize = 14f
        btnArm.setTypeface(Typeface.DEFAULT_BOLD)
        btnArm.setOnClickListener { onArmButton() }
        val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(58f))
        lp.topMargin = dp(6f)
        root.addView(btnArm, lp)

        btnVoice = Button(this)
        btnVoice.textSize = 11f
        btnVoice.setTypeface(Typeface.DEFAULT_BOLD)
        btnVoice.setOnClickListener { toggleVoice() }
        val lpV = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(40f))
        lpV.topMargin = dp(4f)
        root.addView(btnVoice, lpV)
        updateVoiceUi()

        tvResult = TextView(this)
        tvResult.setTextColor(Color.parseColor("#ffffff"))
        tvResult.textSize = 15f
        tvResult.gravity = Gravity.CENTER
        tvResult.text = "—"
        val lp2 = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lp2.topMargin = dp(6f)
        root.addView(tvResult, lp2)

        // ── 클럽 변경: [◀] 7번 아이언(135m) [▶] — 누르면 폰으로 cmd 를 보낸다
        tvClub = TextView(this)
        tvClub.setTextColor(Color.parseColor("#e8f4ff"))
        tvClub.textSize = 11f
        tvClub.typeface = Typeface.DEFAULT_BOLD
        tvClub.gravity = Gravity.CENTER
        tvClub.maxLines = 1
        tvClub.ellipsize = android.text.TextUtils.TruncateAt.END
        tvClub.text = clubName
        root.addView(cmdRow("◀", tvClub, "▶",
                { sendCmd("club", -1) }, { sendCmd("club", 1) }), rowLp())

        // ── 에임(방향) 조절: [↶ 좌]  에임 0°  [우 ↷] — 2도씩
        tvAim = TextView(this)
        tvAim.setTextColor(Color.parseColor("#e8f4ff"))
        tvAim.textSize = 11f
        tvAim.typeface = Typeface.DEFAULT_BOLD
        tvAim.gravity = Gravity.CENTER
        tvAim.maxLines = 1
        tvAim.text = "방향"
        root.addView(cmdRow("↶", tvAim, "↷",
                { sendCmd("aim", -2) }, { sendCmd("aim", 2) }), rowLp())

        btnMull = Button(this)
        btnMull.text = "🔄 멀리건"
        btnMull.textSize = 12f
        btnMull.setTypeface(Typeface.DEFAULT_BOLD)
        btnMull.setBackgroundColor(Color.parseColor("#2a2210"))
        btnMull.setTextColor(Color.parseColor("#ffe6a8"))
        btnMull.setOnClickListener { sendCmd("mulligan", 0) }
        val lpM = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(42f))
        lpM.topMargin = dp(4f)
        root.addView(btnMull, lpM)

        tvHist = TextView(this)
        tvHist.setTextColor(Color.parseColor("#8296ab"))
        tvHist.textSize = 9f
        tvHist.gravity = Gravity.CENTER
        root.addView(tvHist)

        val sensRow = LinearLayout(this)
        sensRow.orientation = LinearLayout.HORIZONTAL
        sensRow.gravity = Gravity.CENTER
        val minus = Button(this)
        minus.text = "−"
        minus.textSize = 15f
        minus.setBackgroundColor(Color.parseColor("#1b2c3f"))
        minus.setTextColor(Color.parseColor("#ffffff"))
        minus.setOnClickListener { setSens(sens - 5) }
        sensRow.addView(minus, LinearLayout.LayoutParams(dp(46f), dp(36f)))
        tvSens = TextView(this)
        tvSens.setTextColor(Color.parseColor("#cfe6ff"))
        tvSens.textSize = 11f
        tvSens.gravity = Gravity.CENTER
        sensRow.addView(tvSens, LinearLayout.LayoutParams(dp(96f), dp(36f)))
        val plus = Button(this)
        plus.text = "+"
        plus.textSize = 15f
        plus.setBackgroundColor(Color.parseColor("#1b2c3f"))
        plus.setTextColor(Color.parseColor("#ffffff"))
        plus.setOnClickListener { setSens(sens + 5) }
        sensRow.addView(plus, LinearLayout.LayoutParams(dp(46f), dp(36f)))
        val lp3 = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lp3.topMargin = dp(4f)
        root.addView(sensRow, lp3)

        val scroll = ScrollView(this)
        scroll.setBackgroundColor(Color.parseColor("#08111d"))
        scroll.addView(root)
        setContentView(scroll)
        updateSens()
    }

    private fun rowLp(): LinearLayout.LayoutParams {
        val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(CMD_BTN_DP))
        lp.topMargin = dp(4f)
        return lp
    }

    /** [◀] 라벨 [▶] 한 줄 — 좌우 버튼은 46dp 터치 영역 */
    private fun cmdRow(left: String, label: TextView, right: String,
                       onLeft: () -> Unit, onRight: () -> Unit): LinearLayout {
        val row = LinearLayout(this)
        row.orientation = LinearLayout.HORIZONTAL
        row.gravity = Gravity.CENTER_VERTICAL
        val b1 = Button(this)
        b1.text = left
        b1.textSize = 15f
        b1.setBackgroundColor(Color.parseColor("#1b2c3f"))
        b1.setTextColor(Color.parseColor("#cfe6ff"))
        b1.setPadding(0, 0, 0, 0)
        b1.setOnClickListener { onLeft() }
        row.addView(b1, LinearLayout.LayoutParams(dp(CMD_BTN_DP), dp(CMD_BTN_DP)))
        row.addView(label, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        val b2 = Button(this)
        b2.text = right
        b2.textSize = 15f
        b2.setBackgroundColor(Color.parseColor("#1b2c3f"))
        b2.setTextColor(Color.parseColor("#cfe6ff"))
        b2.setPadding(0, 0, 0, 0)
        b2.setOnClickListener { onRight() }
        row.addView(b2, LinearLayout.LayoutParams(dp(CMD_BTN_DP), dp(CMD_BTN_DP)))
        return row
    }

    /** 클럽/에임 명령을 폰으로 방송한다. 폰이 돌려주는 phone 상태로 화면을 갱신한다. */
    private fun sendCmd(type: String, delta: Int) {
        val payload = JSONObject()
            .put("type", type)
            .put("delta", delta)
            .put("code", code)
            .put("t", System.currentTimeMillis())
        val ok = try { rt?.broadcast("cmd", payload) ?: false } catch (e: Exception) { false }
        if (ok) {
            buzz(15)
            tvResult.text = when (type) {
                "club" -> "클럽 변경 중…"
                "mulligan" -> "멀리건 요청 중…"
                else -> "에임 변경 중…"
            }
        } else {
            buzz(60)
            tvResult.text = "폰이 연결되어야 바꿀 수 있어요"
        }
    }

    private fun paintShotInfo() {
        tvClub.text = if (clubName.isBlank()) "클럽" else clubName
        if (!aimKnown) tvAim.text = "방향"          // 폰이 알려 주기 전 기본 표시
        else {
            val a = aimDeg
            tvAim.text = when {
                a == 0 -> "에임 0°"
                a > 0 -> String.format(Locale.US, "에임 우 %d°", a)
                else -> String.format(Locale.US, "에임 좌 %d°", -a)
            }
        }
        val mTxt = when {
            mullLeft < 0 -> "🔄 멀리건 (무제한)"
            else -> "🔄 멀리건 ($mullLeft)"
        }
        btnMull.text = mTxt
        btnMull.isEnabled = canMull
        btnMull.alpha = if (canMull) 1.0f else 0.48f
    }

    /** 상태(IDLE/ADDRESSING/ARMED)에 따라 안내 문구와 큰 버튼을 바꾼다. */
    private fun updatePhaseUi() {
        when (phase) {
            Phase.IDLE -> {
                tvPrompt.text = "스윙 준비 버튼을 누르세요"
                tvPrompt.setTextColor(Color.parseColor("#8296ab"))
                tvPrompt.textSize = 12f
                btnArm.text = "⛳ 스윙 준비"
                btnArm.setBackgroundColor(Color.parseColor("#ffcf3a"))
                btnArm.setTextColor(Color.parseColor("#12301f"))
            }
            Phase.ADDRESSING -> {
                tvPrompt.text = "어드레스 자세를 잡으세요"
                tvPrompt.setTextColor(Color.parseColor("#ffd93a"))
                tvPrompt.textSize = 16f
                btnArm.text = "✋ 취소"
                btnArm.setBackgroundColor(Color.parseColor("#2a3a4d"))
                btnArm.setTextColor(Color.parseColor("#cfe6ff"))
            }
            Phase.ARMED -> {
                tvPrompt.text = "🟢 삐! 지금 스윙하세요"
                tvPrompt.setTextColor(Color.parseColor("#7fe0a6"))
                tvPrompt.textSize = 18f
                btnArm.text = "✋ 취소"
                btnArm.setBackgroundColor(Color.parseColor("#7a2a33"))
                btnArm.setTextColor(Color.WHITE)
            }
        }
        btnArm.isEnabled = true
    }

    private fun updateSens() { tvSens.text = "민감도 $sens%"; }

    private fun refreshStatus() {
        val phone = System.currentTimeMillis() - lastPhone < PHONE_ALIVE_MS
        val sb = StringBuilder()
        when {
            phone -> sb.append("🟢 폰 연결됨")
            rtState == "joined" -> sb.append("🟡 폰 대기중")
            rtState == "connecting" || rtState == "open" -> sb.append("🟡 연결 중…")
            rtState == "error" -> sb.append("🔴 서버 재접속 중")
            else -> sb.append("🟡 서버 연결 중")
        }
        if (!sensorOk) sb.append(" · ⚠️ 자이로 없음")
        tvStatus.text = sb.toString()
    }

    // ── 원샷 3단계 상태 머신 ─────────────────────────────────
    private fun onArmButton() {
        when (phase) {
            Phase.IDLE -> startAddressing()
            Phase.ADDRESSING, Phase.ARMED -> toIdle("대기로 돌아왔어요")
        }
    }

    /** IDLE → ADDRESSING : 버튼을 누른 순간부터 센서를 읽어 어드레스 안정을 본다. */
    private fun startAddressing() {
        if (!sensorOk) {
            buzz(60)
            tvResult.text = "⚠️ 자이로 센서를 찾을 수 없어요"
            return
        }
        phase = Phase.ADDRESSING
        quietMs = 0L
        lastGyroNano = 0L
        det.reset()
        gyro?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
        lin?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
        hasAccel = lin != null
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        ui.removeCallbacks(armTimeout)
        ui.removeCallbacks(addrTimeout)
        ui.postDelayed(addrTimeout, ADDRESS_TIMEOUT_MS)
        buzz(30)
        updatePhaseUi()
        tvResult.text = "가만히 서서 자세를 잡으세요"
    }

    /** ADDRESSING → ARMED : 삐 소리 + 진동으로 '지금 스윙' 을 알린다. */
    private fun enterArmed() {
        phase = Phase.ARMED
        quietMs = 0L
        lastGyroNano = 0L
        det.reset()
        ui.removeCallbacks(addrTimeout)
        ui.removeCallbacks(armTimeout)
        ui.postDelayed(armTimeout, ARMED_TIMEOUT_MS)
        beep()
        buzz(120)
        updatePhaseUi()
        tvResult.text = "스윙은 1회만 인식됩니다"
    }

    private fun toIdle(msg: String? = null) {
        phase = Phase.IDLE
        wasTracking = false
        ui.removeCallbacks(armTimeout)
        ui.removeCallbacks(addrTimeout)
        sm.unregisterListener(this)
        lastGyroNano = 0L
        det.reset()
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        updatePhaseUi()
        if (msg != null) tvResult.text = msg
    }

    private fun resetSensors() {
        sm.unregisterListener(this)
        lastGyroNano = 0L
        det.reset()
        toIdle()
        buzz(25)
        tvResult.text = "센서 초기화"
    }

    private fun setSens(v: Int) {
        sens = v.coerceIn(70, 160)
        det.sensitivity = sens
        getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY_SENS, sens).apply()
        updateSens()
        buzz(20)
    }

    // ── 코드 ────────────────────────────────────────────────
    private fun newCode(): String = String.format(Locale.US, "%04d", (1000 + (Math.random() * 9000)).toInt())

    private fun newCodeAndSave() {
        code = newCode()
        tvCode.text = code
        getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_CODE, code).apply()
        buzz(30)
        rt?.close()
        rt = null
        lastPhone = 0L
        startRealtime()
    }

    // ── 실시간 채널 ─────────────────────────────────────────
    private fun startRealtime() {
        rt?.close()
        val channel = "wsgolf-$code"
        rt = RealtimeClient(
            SB_URL, channel,
            onState = { st, detail ->
                rtState = st; rtDetail = detail
                runOnUiThread { refreshStatus() }
            },
            onPhone = { p ->
                lastPhone = System.currentTimeMillis()
                phoneName = p.optString("name", "")
                val cn = p.optString("clubName", "")
                if (cn.isNotBlank()) {
                    clubName = cn
                    det.isPutter = cn.contains("퍼터")
                }
                if (p.has("aim")) {
                    aimDeg = Math.round(p.optDouble("aim", 0.0)).toInt()
                    aimKnown = true
                }
                if (p.has("canMull")) canMull = p.optBoolean("canMull", false)
                if (p.has("mullLeft")) mullLeft = p.optInt("mullLeft", 0)
                runOnUiThread { refreshStatus(); paintShotInfo() }
            },
            presence = {
                JSONObject().put("state", phase.name.lowercase())
                    .put("sens", sens).put("code", code)
            }
        )
        rt?.connect()
    }

    // ── 센서 ────────────────────────────────────────────────
    override fun onSensorChanged(e: SensorEvent) {
        val t = e.sensor.type
        if (t == Sensor.TYPE_LINEAR_ACCELERATION) {
            ax = e.values[0].toDouble(); ay = e.values[1].toDouble(); az = e.values[2].toDouble()
            return
        }
        if (t != Sensor.TYPE_GYROSCOPE && t != Sensor.TYPE_GYROSCOPE_UNCALIBRATED) return
        if (phase == Phase.IDLE) return

        val nowMs = e.timestamp / 1_000_000L
        val dt = if (lastGyroNano == 0L) 0.02
                 else ((e.timestamp - lastGyroNano) / 1_000_000_000.0).coerceIn(0.0, 0.06)
        lastGyroNano = e.timestamp
        val wx = e.values[0].toDouble()
        val wy = e.values[1].toDouble()
        val wz = e.values[2].toDouble()
        val w = Math.sqrt(wx * wx + wy * wy + wz * wz)
        val accMag = Math.sqrt(ax * ax + ay * ay + az * az)

        when (phase) {
            Phase.ADDRESSING -> {
                // 어드레스: 손목이 0.5초 연속 조용하면 자동으로 스윙 가능 상태로
                val stable = w < SwingDetector.ADDRESS_STABLE_W &&
                        (!hasAccel || accMag < SwingDetector.ADDRESS_STABLE_ACC)
                quietMs = if (stable) quietMs + (dt * 1000).toLong() else 0L
                if (quietMs >= ADDRESS_STABLE_MS) enterArmed()
            }
            Phase.ARMED -> {
                val r = det.feed(nowMs, wx, wy, wz, accMag, hasAccel, dt)
                if (r != null) {
                    wasTracking = false
                    onSwing(r.first, r.second, r.third)
                } else if (det.tracking != wasTracking) {
                    wasTracking = det.tracking
                    if (wasTracking) tvResult.text = "스윙 읽는 중… (끝까지)"
                }
            }
            Phase.IDLE -> { }
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}

    /** 스윙 1회 감지 → 폰으로 전송 → 곧바로 IDLE 복귀(다시 버튼을 누르기 전엔 재발사 없음) */
    private fun onSwing(power: Double, dev: Double, peak: Double) {
        val pw = power.coerceIn(SwingDetector.POWER_MIN, SwingDetector.POWER_MAX)
        val dv = dev.coerceIn(-25.0, 25.0)
        val payload = JSONObject()
            .put("power", Math.round(pw * 100) / 100.0)
            .put("dev", Math.round(dv * 10) / 10.0)
            .put("peak", Math.round(peak * 100) / 100.0)
            .put("sens", sens)
            .put("code", code)
            .put("t", System.currentTimeMillis())
        val ok = try { rt?.broadcast("swing", payload) ?: false } catch (e: Exception) { false }

        toIdle()          // ★ 한 번 쏘면 즉시 대기 — 재발사 방지
        buzz(45)
        val dir = if (Math.abs(dv) < 0.6) "정면"
                  else String.format(Locale.US, "%s %d°", if (dv > 0) "우" else "좌", Math.abs(dv).roundToInt())
        tvResult.text = String.format(Locale.US, "💥 파워 %d%% · %s", (pw * 100).roundToInt(), dir)
        hist.add(0, String.format(Locale.US, "%d%% %s%s", (pw * 100).roundToInt(), dir, if (ok) "" else " (폰 없음)"))
        while (hist.size > 3) hist.removeAt(hist.size - 1)
        tvHist.text = hist.joinToString("   ")
        if (!ok) buzz(120)
    }

    /** '삐' — 스윙 가능 신호음(880Hz, 180ms). 소리가 안 나도 진동은 따로 준다. */
    private fun beep() {
        val toneMs = 180
        var made: ToneGenerator? = null
        try {
            made = ToneGenerator(AudioManager.STREAM_MUSIC, 95)
            made.startTone(ToneGenerator.TONE_PROP_BEEP, toneMs)
        } catch (e: Exception) {
            try { made?.release() } catch (e2: Exception) {}
            made = null
            try {
                made = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 95)
                made.startTone(ToneGenerator.TONE_PROP_BEEP, toneMs)
            } catch (e2: Exception) {
                try { made?.release() } catch (e3: Exception) {}
                made = null
            }
        }
        val tg = made
        if (tg != null) ui.postDelayed({ try { tg.release() } catch (e: Exception) {} }, (toneMs + 250).toLong())
    }

    private fun buzz(ms: Long) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                vm.defaultVibrator.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                val v = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
                v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
            }
        } catch (e: Exception) {
        }
    }

    // ── 음성 인식 ("준비"/"레디" · "취소") ────────────────────
    private fun updateVoiceUi() {
        btnVoice.text = if (voiceOn) "🎙️ 음성 대기: ON (준비/취소)" else "🎙️ 음성 대기: OFF"
        btnVoice.setBackgroundColor(Color.parseColor(if (voiceOn) "#194a31" else "#1b2c3f"))
        btnVoice.setTextColor(Color.parseColor(if (voiceOn) "#9ef2b8" else "#cfe6ff"))
    }

    private fun toggleVoice() {
        if (voiceOn) {
            voiceOn = false
            stopVoice()
            updateVoiceUi()
            tvResult.text = "음성 대기를 껐어요"
            return
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_MIC)
            return
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            tvResult.text = "⚠️ 이 워치에서 음성 인식을 쓸 수 없어요"
            return
        }
        voiceOn = true
        updateVoiceUi()
        startVoice()
        tvResult.text = "\"준비\" 또는 \"취소\"라고 말하세요"
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_MIC) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                toggleVoice()
            } else {
                tvResult.text = "마이크 권한이 필요해요"
            }
        }
    }

    private val voiceRestart = Runnable { if (voiceOn) startVoice() }

    private fun startVoice() {
        if (!voiceOn) return
        ui.removeCallbacks(voiceRestart)
        try {
            sr?.destroy()
            val rec = SpeechRecognizer.createSpeechRecognizer(this)
            sr = rec
            rec.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {}
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onError(error: Int) {
                    if (voiceOn) ui.postDelayed(voiceRestart, 450)
                }
                override fun onResults(results: Bundle?) {
                    handleVoiceBundle(results)
                    if (voiceOn) ui.postDelayed(voiceRestart, 350)
                }
                override fun onPartialResults(partialResults: Bundle?) {
                    handleVoiceBundle(partialResults)
                }
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ko-KR")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3)
            }
            rec.startListening(intent)
        } catch (e: Exception) {
            voiceOn = false
            updateVoiceUi()
            tvResult.text = "음성 인식 시작 실패"
        }
    }

    private fun stopVoice() {
        ui.removeCallbacks(voiceRestart)
        try { sr?.stopListening(); sr?.destroy() } catch (e: Exception) {}
        sr = null
    }

    private fun handleVoiceBundle(b: Bundle?) {
        val list = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) ?: return
        val joined = list.joinToString(" ").lowercase(Locale.US)
        if (joined.contains("취소") || joined.contains("그만") || joined.contains("스톱") || joined.contains("cancel")) {
            if (phase != Phase.IDLE) toIdle("음성으로 취소했어요")
            return
        }
        if (joined.contains("준비") || joined.contains("레디") || joined.contains("ready") || joined.contains("스윙")) {
            if (phase == Phase.IDLE) startAddressing()
        }
    }

    override fun onResume() {
        super.onResume()
        ui.post(tick)
    }

    override fun onPause() {
        super.onPause()
        ui.removeCallbacks(tick)
        if (voiceOn) {
            voiceOn = false
            stopVoice()
            updateVoiceUi()
        }
        // 앱을 벗어나면 센서를 끄고 안전하게 대기로 (엉뚱한 발사 방지)
        if (phase != Phase.IDLE) toIdle()
        else sm.unregisterListener(this)
        lastGyroNano = 0L
        det.reset()
    }

    override fun onDestroy() {
        super.onDestroy()
        stopVoice()
        rt?.close()
        rt = null
    }
}
