package com.haesun.watchswing

import android.app.Activity
import android.content.Context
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
 * 갤럭시 워치(Wear OS 3+) 스윙 앱 v1.6.
 *  · 앱을 열면 바로 스윙 준비 버튼이 맨 위에 뜨고, 코드·센서 초기화·민감도는 ⚙️ 설정 화면으로 분리.
 *  · 스윙 준비 버튼 안에 최근 샷 파워·방향과 현재 어드레스/스윙 안내를 함께 표시.
 *  · 클럽 [◀][▶] · 에임 [↶][↷] · 🔄 멀리건 지원.
 */
class MainActivity : Activity(), SensorEventListener {

    companion object {
        const val SB_URL = "wss://vozgiidslylrrhopemvv.supabase.co/realtime/v1/websocket" +
                "?apikey=sb_publishable_kCSfX7g5f9yhV_d827iHKg_4waXKsZY&vsn=1.0.0"
        const val PREFS = "watchswing"
        const val KEY_CODE = "code"
        const val KEY_SENS = "sens"
        const val PHONE_ALIVE_MS = 12000L
        const val ADDRESS_STABLE_MS = 500L
        const val ARMED_TIMEOUT_MS = 30000L
        const val ADDRESS_TIMEOUT_MS = 20000L
        const val CMD_BTN_DP = 44f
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
    private var clubName = "클럽"
    private var remStr = ""
    private var lieStr = ""
    private var windStr = ""
    private var aimDeg = 0
    private var aimKnown = false
    private var canMull = false
    private var mullLeft = 0
    private var wasTracking = false
    private var lastShotInfo = ""

    private var lastGyroNano = 0L
    private var ax = 0.0
    private var ay = 0.0
    private var az = 0.0
    private var hasAccel = false
    private var sensorOk = false
    private var quietMs = 0L
    private var shakeCount = 0
    private var shakeSign = 0
    private var shakeAxis = -1
    private var lastShakePeakMs = 0L
    private var lastIdleMs = 0L

    private lateinit var playPane: LinearLayout
    private lateinit var setPane: LinearLayout
    private lateinit var scrollView: ScrollView

    private lateinit var tvCode: TextView
    private lateinit var tvStatus: TextView
    private lateinit var tvInfo: TextView
    private lateinit var tvSetNote: TextView
    private lateinit var tvHist: TextView
    private lateinit var tvSens: TextView
    private lateinit var tvClub: TextView
    private lateinit var tvAim: TextView
    private lateinit var btnArm: Button
    private lateinit var btnMull: Button

    private val ui = Handler(Looper.getMainLooper())
    private val tick = object : Runnable {
        override fun run() {
            refreshStatus()
            ui.postDelayed(this, 1000)
        }
    }
    private val armTimeout = Runnable {
        if (phase == Phase.ARMED) toIdle("30초 지나 대기 복귀")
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

        phase = Phase.IDLE
        setVolumeControlStream(AudioManager.STREAM_MUSIC)

        buildUi()
        paintShotInfo()
        updatePhaseUi()
        refreshStatus()
        startRealtime()
        ui.post(tick)
    }

    private fun dp(v: Float): Int = (v * resources.displayMetrics.density).roundToInt()

    private fun buildUi() {
        val root = LinearLayout(this)
        root.orientation = LinearLayout.VERTICAL
        root.setBackgroundColor(Color.parseColor("#08111d"))

        // ── 1) 메인 플레이 화면 (켜자마자 바로 스윙 준비)
        playPane = LinearLayout(this)
        playPane.orientation = LinearLayout.VERTICAL
        playPane.gravity = Gravity.CENTER_HORIZONTAL
        playPane.setPadding(dp(12f), dp(12f), dp(12f), dp(18f))

        val topBar = LinearLayout(this)
        topBar.orientation = LinearLayout.HORIZONTAL
        topBar.gravity = Gravity.CENTER_VERTICAL
        tvStatus = TextView(this)
        tvStatus.setTextColor(Color.parseColor("#a9c3dd"))
        tvStatus.textSize = 11f
        tvStatus.gravity = Gravity.START or Gravity.CENTER_VERTICAL
        topBar.addView(tvStatus, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))

        val btnSet = Button(this)
        btnSet.text = "⚙️ 설정"
        btnSet.textSize = 10.5f
        btnSet.setBackgroundColor(Color.parseColor("#1b2c3f"))
        btnSet.setTextColor(Color.parseColor("#cfe6ff"))
        btnSet.setPadding(dp(6f), 0, dp(6f), 0)
        btnSet.setOnClickListener { openSettings(true) }
        topBar.addView(btnSet, LinearLayout.LayoutParams(dp(64f), dp(30f)))
        playPane.addView(topBar, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))

        // 간소화된 라이·바람 1줄 표시 (누르는 버튼 아님)
        tvInfo = TextView(this)
        tvInfo.setTextColor(Color.parseColor("#bfe7cc"))
        tvInfo.textSize = 10.5f
        tvInfo.typeface = Typeface.DEFAULT_BOLD
        tvInfo.gravity = Gravity.CENTER
        tvInfo.maxLines = 1
        tvInfo.ellipsize = android.text.TextUtils.TruncateAt.END
        tvInfo.text = "라이 · 바람 대기중"
        val lpInfo = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lpInfo.topMargin = dp(3f)
        playPane.addView(tvInfo, lpInfo)

        // 큰 스윙 준비 버튼 (파워·방향 결과도 버튼 안에 함께 표시)
        btnArm = Button(this)
        btnArm.textSize = 13.5f
        btnArm.setTypeface(Typeface.DEFAULT_BOLD)
        btnArm.setLineSpacing(dp(2f).toFloat(), 1.0f)
        btnArm.setOnClickListener { onArmButton() }
        val lpArm = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(62f))
        lpArm.topMargin = dp(4f)
        playPane.addView(btnArm, lpArm)

        // 클럽 선택
        tvClub = TextView(this)
        tvClub.setTextColor(Color.parseColor("#e8f4ff"))
        tvClub.textSize = 11.5f
        tvClub.typeface = Typeface.DEFAULT_BOLD
        tvClub.gravity = Gravity.CENTER
        tvClub.maxLines = 1
        tvClub.ellipsize = android.text.TextUtils.TruncateAt.END
        tvClub.text = clubName
        playPane.addView(cmdRow("◀", tvClub, "▶",
                { sendCmd("club", -1) }, { sendCmd("club", 1) }), rowLp())

        // 에이밍 조절
        tvAim = TextView(this)
        tvAim.setTextColor(Color.parseColor("#e8f4ff"))
        tvAim.textSize = 11.5f
        tvAim.typeface = Typeface.DEFAULT_BOLD
        tvAim.gravity = Gravity.CENTER
        tvAim.maxLines = 1
        tvAim.text = "방향"
        playPane.addView(cmdRow("↶", tvAim, "↷",
                { sendCmd("aim", -2) }, { sendCmd("aim", 2) }), rowLp())

        // 멀리건
        btnMull = Button(this)
        btnMull.text = "🔄 멀리건"
        btnMull.textSize = 12f
        btnMull.setTypeface(Typeface.DEFAULT_BOLD)
        btnMull.setBackgroundColor(Color.parseColor("#2a2210"))
        btnMull.setTextColor(Color.parseColor("#ffe6a8"))
        btnMull.setOnClickListener { sendCmd("mulligan", 0) }
        val lpM = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(40f))
        lpM.topMargin = dp(5f)
        playPane.addView(btnMull, lpM)

        root.addView(playPane, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))

        // ── 2) ⚙️ 설정 화면 (코드 · 센서 초기화 · 민감도 · 기록)
        setPane = LinearLayout(this)
        setPane.orientation = LinearLayout.VERTICAL
        setPane.gravity = Gravity.CENTER_HORIZONTAL
        setPane.setPadding(dp(14f), dp(14f), dp(14f), dp(22f))
        setPane.visibility = View.GONE

        val btnBack = Button(this)
        btnBack.text = "← 돌아가기"
        btnBack.textSize = 12f
        btnBack.setTypeface(Typeface.DEFAULT_BOLD)
        btnBack.setBackgroundColor(Color.parseColor("#ffcf3a"))
        btnBack.setTextColor(Color.parseColor("#12301f"))
        btnBack.setOnClickListener { openSettings(false) }
        setPane.addView(btnBack, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(40f)))

        val codeLabel = TextView(this)
        codeLabel.text = "폰 연결 코드"
        codeLabel.setTextColor(Color.parseColor("#7fe0a6"))
        codeLabel.textSize = 11f
        codeLabel.gravity = Gravity.CENTER
        val lpCl = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lpCl.topMargin = dp(8f)
        setPane.addView(codeLabel, lpCl)

        tvCode = TextView(this)
        tvCode.text = code
        tvCode.setTextColor(Color.parseColor("#ffd93a"))
        tvCode.textSize = 36f
        tvCode.typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
        tvCode.letterSpacing = 0.16f
        tvCode.gravity = Gravity.CENTER
        setPane.addView(tvCode)

        val codeRow = LinearLayout(this)
        codeRow.orientation = LinearLayout.HORIZONTAL
        codeRow.gravity = Gravity.CENTER
        val btnRe = Button(this)
        btnRe.text = "🔄 새 코드"
        btnRe.textSize = 10.5f
        btnRe.setBackgroundColor(Color.parseColor("#1b2c3f"))
        btnRe.setTextColor(Color.parseColor("#cfe6ff"))
        btnRe.setOnClickListener { newCodeAndSave() }
        codeRow.addView(btnRe, LinearLayout.LayoutParams(dp(82f), dp(36f)))
        val pad = View(this); codeRow.addView(pad, LinearLayout.LayoutParams(dp(6f), dp(1f)))
        val btnReset = Button(this)
        btnReset.text = "⏻ 센서 초기화"
        btnReset.textSize = 10.5f
        btnReset.setBackgroundColor(Color.parseColor("#1b2c3f"))
        btnReset.setTextColor(Color.parseColor("#cfe6ff"))
        btnReset.setOnClickListener { resetSensors() }
        codeRow.addView(btnReset, LinearLayout.LayoutParams(dp(96f), dp(36f)))
        setPane.addView(codeRow)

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
        val lpSr = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lpSr.topMargin = dp(8f)
        setPane.addView(sensRow, lpSr)

        tvSetNote = TextView(this)
        tvSetNote.setTextColor(Color.parseColor("#a9c3dd"))
        tvSetNote.textSize = 10.5f
        tvSetNote.gravity = Gravity.CENTER
        val lpSn = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lpSn.topMargin = dp(6f)
        setPane.addView(tvSetNote, lpSn)

        tvHist = TextView(this)
        tvHist.setTextColor(Color.parseColor("#8296ab"))
        tvHist.textSize = 9.5f
        tvHist.gravity = Gravity.CENTER
        val lpH = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lpH.topMargin = dp(6f)
        setPane.addView(tvHist, lpH)

        root.addView(setPane, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))

        scrollView = ScrollView(this)
        scrollView.setBackgroundColor(Color.parseColor("#08111d"))
        scrollView.addView(root)
        setContentView(scrollView)
        updateSens()
    }

    private fun openSettings(show: Boolean) {
        playPane.visibility = if (show) View.GONE else View.VISIBLE
        setPane.visibility = if (show) View.VISIBLE else View.GONE
        scrollView.scrollTo(0, 0)
        buzz(15)
    }

    private fun rowLp(): LinearLayout.LayoutParams {
        val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(CMD_BTN_DP))
        lp.topMargin = dp(5f)
        return lp
    }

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

    private fun sendCmd(type: String, delta: Int) {
        val payload = JSONObject()
            .put("type", type)
            .put("delta", delta)
            .put("code", code)
            .put("t", System.currentTimeMillis())
        val ok = try { rt?.broadcast("cmd", payload) ?: false } catch (e: Exception) { false }
        if (ok) {
            buzz(15)
            lastShotInfo = when (type) {
                "club" -> "클럽 변경 중…"
                "mulligan" -> "멀리건 요청 중…"
                else -> "에임 변경 중…"
            }
            updatePhaseUi()
        } else {
            buzz(60)
            lastShotInfo = "폰 연결 후 이용 가능"
            updatePhaseUi()
        }
    }

    private fun paintShotInfo() {
        val cnShort = clubName.substringBefore("(").ifBlank { "클럽" }
        tvClub.text = if (remStr.isNotBlank()) "$cnShort · 남 $remStr" else if (clubName.isBlank()) "클럽" else clubName
        val infoParts = listOfNotNull(
            lieStr.takeIf { it.isNotBlank() },
            windStr.takeIf { it.isNotBlank() }?.let { "💨$it" }
        )
        tvInfo.text = if (infoParts.isNotEmpty()) infoParts.joinToString(" · ") else "라이 · 바람 대기중"
        if (!aimKnown) tvAim.text = "방향"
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

    private fun updatePhaseUi(extra: String? = null) {
        when (phase) {
            Phase.IDLE -> {
                val sub = extra ?: lastShotInfo.ifBlank { "손목 좌우 3번 흔들기" }
                btnArm.text = "⛳ 스윙 준비\n$sub"
                btnArm.setBackgroundColor(Color.parseColor("#ffcf3a"))
                btnArm.setTextColor(Color.parseColor("#12301f"))
            }
            Phase.ADDRESSING -> {
                btnArm.text = "✋ 취소\n어드레스 자세를 잡으세요"
                btnArm.setBackgroundColor(Color.parseColor("#2a3a4d"))
                btnArm.setTextColor(Color.parseColor("#cfe6ff"))
            }
            Phase.ARMED -> {
                val sub = extra ?: "🟢 삐! 지금 스윙하세요"
                btnArm.text = "✋ 취소\n$sub"
                btnArm.setBackgroundColor(Color.parseColor("#7a2a33"))
                btnArm.setTextColor(Color.WHITE)
            }
        }
        btnArm.isEnabled = true
    }

    private fun updateSens() { tvSens.text = "민감도 $sens%" }

    private fun refreshStatus() {
        val phone = System.currentTimeMillis() - lastPhone < PHONE_ALIVE_MS
        val sb = StringBuilder()
        when {
            phone -> sb.append("🟢 폰 연결")
            rtState == "joined" -> sb.append("🟡 폰 대기")
            rtState == "connecting" || rtState == "open" -> sb.append("🟡 연결 중")
            rtState == "error" -> sb.append("🔴 재접속 중")
            else -> sb.append("🟡 대기")
        }
        if (!sensorOk) sb.append(" · ⚠️ 자이로 없음")
        tvStatus.text = sb.toString()
    }

    private fun onArmButton() {
        when (phase) {
            Phase.IDLE -> startAddressing()
            Phase.ADDRESSING, Phase.ARMED -> toIdle("취소됨")
        }
    }

    private fun startAddressing() {
        if (!sensorOk) {
            buzz(60)
            lastShotInfo = "⚠️ 자이로 센서 없음"
            updatePhaseUi()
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
    }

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
    }

    private fun toIdle(msg: String? = null) {
        phase = Phase.IDLE
        wasTracking = false
        lastIdleMs = System.currentTimeMillis()
        shakeCount = 0
        shakeSign = 0
        shakeAxis = -1
        ui.removeCallbacks(armTimeout)
        ui.removeCallbacks(addrTimeout)
        lastGyroNano = 0L
        det.reset()
        window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (msg != null) lastShotInfo = msg
        updatePhaseUi()
    }

    private fun resetSensors() {
        sm.unregisterListener(this)
        lastGyroNano = 0L
        det.reset()
        toIdle("센서 초기화됨")
        gyro?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
        buzz(25)
        tvSetNote.text = "센서를 초기화했어요"
    }

    private fun setSens(v: Int) {
        sens = v.coerceIn(70, 160)
        det.sensitivity = sens
        getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt(KEY_SENS, sens).apply()
        updateSens()
        buzz(20)
    }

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
        tvSetNote.text = "새 코드 $code 생성됨"
    }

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
                if (p.has("rem")) remStr = p.optString("rem", "")
                if (p.has("lie")) lieStr = p.optString("lie", "")
                if (p.has("wind")) windStr = p.optString("wind", "")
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

    override fun onSensorChanged(e: SensorEvent) {
        val t = e.sensor.type
        if (t == Sensor.TYPE_LINEAR_ACCELERATION) {
            ax = e.values[0].toDouble(); ay = e.values[1].toDouble(); az = e.values[2].toDouble()
            return
        }
        if (t != Sensor.TYPE_GYROSCOPE && t != Sensor.TYPE_GYROSCOPE_UNCALIBRATED) return

        val nowMs = e.timestamp / 1_000_000L
        val dt = if (lastGyroNano == 0L) 0.02
                 else ((e.timestamp - lastGyroNano) / 1_000_000_000.0).coerceIn(0.0, 0.06)
        lastGyroNano = e.timestamp
        val wx = e.values[0].toDouble()
        val wy = e.values[1].toDouble()
        val wz = e.values[2].toDouble()

        if (phase == Phase.IDLE) {
            detectWristShake(nowMs, wx, wy, wz)
            return
        }

        val w = Math.sqrt(wx * wx + wy * wy + wz * wz)
        val accMag = Math.sqrt(ax * ax + ay * ay + az * az)

        when (phase) {
            Phase.ADDRESSING -> {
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
                    if (wasTracking) updatePhaseUi("스윙 읽는 중… (끝까지)")
                }
            }
            Phase.IDLE -> { }
        }
    }

    /** IDLE 상태에서 손목을 좌우로 3번(방향 전환 3피크) 확실하게 흔들면 자동 스윙 준비 */
    private fun detectWristShake(nowMs: Long, wx: Double, wy: Double, wz: Double) {
        val wallNow = System.currentTimeMillis()
        if (wallNow - lastIdleMs < 1500L) return
        if (wallNow - lastPhone >= PHONE_ALIVE_MS) return
        val ax0 = Math.abs(wx)
        val ax1 = Math.abs(wy)
        val ax2 = Math.abs(wz)
        val (axisIdx, v) = when {
            ax0 >= ax1 && ax0 >= ax2 -> 0 to wx
            ax1 >= ax0 && ax1 >= ax2 -> 1 to wy
            else -> 2 to wz
        }
        if (Math.abs(v) < 2.8) {
            if (shakeCount > 0 && nowMs - lastShakePeakMs > 650L) {
                shakeCount = 0; shakeSign = 0; shakeAxis = -1
            }
            return
        }
        val sgn = if (v > 0) 1 else -1
        val gap = nowMs - lastShakePeakMs
        if (shakeCount == 0 || gap > 650L || axisIdx != shakeAxis) {
            shakeAxis = axisIdx; shakeSign = sgn; shakeCount = 1; lastShakePeakMs = nowMs
        } else if (sgn != shakeSign && gap >= 90L) {
            shakeSign = sgn; shakeCount++; lastShakePeakMs = nowMs
            if (shakeCount >= 3) {
                shakeCount = 0; shakeSign = 0; shakeAxis = -1; lastIdleMs = wallNow
                runOnUiThread { if (phase == Phase.IDLE) startAddressing() }
            }
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}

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

        val dir = if (Math.abs(dv) < 0.6) "정면"
                  else String.format(Locale.US, "%s %d°", if (dv > 0) "우" else "좌", Math.abs(dv).roundToInt())
        lastShotInfo = String.format(Locale.US, "💥 %d%% · %s%s", (pw * 100).roundToInt(), dir, if (ok) "" else " (미연결)")
        toIdle()
        buzz(45)
        hist.add(0, String.format(Locale.US, "%d%% %s", (pw * 100).roundToInt(), dir))
        while (hist.size > 3) hist.removeAt(hist.size - 1)
        tvHist.text = if (hist.isEmpty()) "" else "최근: " + hist.joinToString("  ·  ")
        if (!ok) buzz(120)
    }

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

    override fun onResume() {
        super.onResume()
        gyro?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
        ui.post(tick)
    }

    override fun onPause() {
        super.onPause()
        ui.removeCallbacks(tick)
        if (phase != Phase.IDLE) toIdle()
        sm.unregisterListener(this)
        lastGyroNano = 0L
        det.reset()
    }

    override fun onDestroy() {
        super.onDestroy()
        rt?.close()
        rt = null
    }
}
