package com.haesun.watchswing

import android.app.Activity
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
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
 * 갤럭시 워치(Wear OS 3+) 스윙 앱.
 *  · 4자리 연결 코드를 크게 보여 주고, 폰의 '폰스윙 골프'에서 그 코드를 넣으면 붙는다.
 *  · ⛳ 스윙 대기 ON 이면 자이로·가속도로 손목 스윙을 읽어 파워/방향을 폰으로 방송한다.
 */
class MainActivity : Activity(), SensorEventListener {

    companion object {
        const val SB_URL = "wss://vozgiidslylrrhopemvv.supabase.co/realtime/v1/websocket" +
                "?apikey=sb_publishable_kCSfX7g5f9yhV_d827iHKg_4waXKsZY&vsn=1.0.0"
        const val PREFS = "watchswing"
        const val KEY_CODE = "code"
        const val KEY_SENS = "sens"
        const val KEY_ARMED = "armed"
        const val PHONE_ALIVE_MS = 12000L
    }

    private lateinit var sm: SensorManager
    private var gyro: Sensor? = null
    private var lin: Sensor? = null

    private val det = SwingDetector()
    private var armed = false
    private var sens = 100
    private var code = "0000"

    private var rt: RealtimeClient? = null
    private var rtState = "idle"
    private var rtDetail = ""
    private var lastPhone = 0L
    private var phoneName = ""

    private var lastGyroNano = 0L
    private var ax = 0.0
    private var ay = 0.0
    private var az = 0.0
    private var hasAccel = false
    private var sensorOk = false

    private lateinit var tvCode: TextView
    private lateinit var tvStatus: TextView
    private lateinit var tvResult: TextView
    private lateinit var tvHist: TextView
    private lateinit var tvSens: TextView
    private lateinit var btnArm: Button

    private val ui = Handler(Looper.getMainLooper())
    private val tick = object : Runnable {
        override fun run() {
            refreshStatus()
            ui.postDelayed(this, 1000)
        }
    }
    private var hist = ArrayList<String>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val p = getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        code = p.getString(KEY_CODE, null) ?: newCode()
        sens = p.getInt(KEY_SENS, 100)
        armed = p.getBoolean(KEY_ARMED, false)
        det.sensitivity = sens

        sm = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        gyro = sm.getDefaultSensor(Sensor.TYPE_GYROSCOPE)
        lin = sm.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION)
        sensorOk = gyro != null
        if (gyro == null) {
            gyro = sm.getDefaultSensor(Sensor.TYPE_GYROSCOPE_UNCALIBRATED)
            sensorOk = gyro != null
        }

        buildUi()
        if (armed) setArmed(true) else refreshStatus()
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
        tvCode.textSize = 42f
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

        btnArm = Button(this)
        btnArm.textSize = 13f
        btnArm.setTypeface(Typeface.DEFAULT_BOLD)
        btnArm.setOnClickListener { setArmed(!armed) }
        val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(52f))
        lp.topMargin = dp(6f)
        root.addView(btnArm, lp)

        tvResult = TextView(this)
        tvResult.setTextColor(Color.parseColor("#ffffff"))
        tvResult.textSize = 15f
        tvResult.gravity = Gravity.CENTER
        tvResult.text = "—"
        val lp2 = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lp2.topMargin = dp(6f)
        root.addView(tvResult, lp2)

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
        updateArmButton()
        updateSens()
    }

    private fun updateArmButton() {
        if (armed) {
            btnArm.text = "⛳ 스윙 대기 중 · 끄기"
            btnArm.setBackgroundColor(Color.parseColor("#1f7a45"))
            btnArm.setTextColor(Color.WHITE)
        } else {
            btnArm.text = "⛳ 스윙 대기 켜기"
            btnArm.setBackgroundColor(Color.parseColor("#ffcf3a"))
            btnArm.setTextColor(Color.parseColor("#12301f"))
        }
    }

    private fun updateSens() { tvSens.text = "민감도 $sens%" }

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
        btnArm.isEnabled = true
    }

    // ── 대기 ON/OFF ─────────────────────────────────────────
    private fun setArmed(on: Boolean) {
        armed = on
        getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY_ARMED, on).apply()
        updateArmButton()
        det.reset()
        if (on) {
            if (sensorOk) {
                gyro?.let {
                    val us = SensorManager.SENSOR_DELAY_GAME
                    sm.registerListener(this, it, us)
                }
                lin?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
                hasAccel = lin != null
            }
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            buzz(35)
            tvResult.text = "스윙하세요"
        } else {
            sm.unregisterListener(this)
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            tvResult.text = "—"
        }
    }

    private fun resetSensors() {
        sm.unregisterListener(this)
        lastGyroNano = 0L
        det.reset()
        if (armed) setArmed(true)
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
                runOnUiThread { refreshStatus() }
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
        if (!armed) return
        val nowMs = e.timestamp / 1_000_000L
        val dt = if (lastGyroNano == 0L) 0.01 else ((e.timestamp - lastGyroNano) / 1_000_000_000.0).coerceIn(0.0, 0.06)
        lastGyroNano = e.timestamp
        val accMag = Math.sqrt(ax * ax + ay * ay + az * az)
        val r = det.feed(nowMs, e.values[0].toDouble(), e.values[1].toDouble(), e.values[2].toDouble(), accMag, hasAccel, dt)
        if (r != null) onSwing(r.first, r.second, r.third)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}

    private fun onSwing(power: Double, dev: Double, peak: Double) {
        val pw = power.coerceIn(0.05, 1.3)
        val dv = dev.coerceIn(-25.0, 25.0)
        buzz(45)
        val payload = JSONObject()
            .put("power", Math.round(pw * 100) / 100.0)
            .put("dev", Math.round(dv * 10) / 10.0)
            .put("peak", Math.round(peak * 100) / 100.0)
            .put("sens", sens)
            .put("code", code)
            .put("t", System.currentTimeMillis())
        val ok = rt?.broadcast("swing", payload) ?: false
        runOnUiThread {
            val dir = if (Math.abs(dv) < 0.6) "정면" else String.format(Locale.US, "%s %d°", if (dv > 0) "우" else "좌", Math.abs(dv).roundToInt())
            tvResult.text = String.format(Locale.US, "💥 파워 %d%% · %s", (pw * 100).roundToInt(), dir)
            hist.add(0, String.format(Locale.US, "%d%% %s%s", (pw * 100).roundToInt(), dir, if (ok) "" else " (폰 없음)"))
            while (hist.size > 3) hist.removeAt(hist.size - 1)
            tvHist.text = hist.joinToString("   ")
            if (!ok) buzz(120)
        }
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
        ui.post(tick)
        if (armed && sensorOk) {
            gyro?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
            lin?.let { sm.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME) }
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    override fun onPause() {
        super.onPause()
        ui.removeCallbacks(tick)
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
