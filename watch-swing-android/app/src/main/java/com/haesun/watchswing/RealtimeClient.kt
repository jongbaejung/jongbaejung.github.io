package com.haesun.watchswing

import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject
import java.util.Timer
import java.util.TimerTask
import java.util.concurrent.TimeUnit

/**
 * Supabase Realtime Broadcast 클라이언트 (Phoenix 채널 프로토콜).
 * 채널: realtime:wsgolf-<4자리>
 *  · 서버에 아무것도 저장하지 않고 메모리로만 중계한다(용량 0).
 *  · 폰 브라우저는 같은 채널에 붙어 'swing' 방송을 받는다.
 */
class RealtimeClient(
    private val url: String,
    private val channel: String,
    private val onState: (String, String) -> Unit,
    private val onPhone: (JSONObject) -> Unit,
    private val presence: (() -> JSONObject)? = null
) {
    private val client = OkHttpClient.Builder()
        .pingInterval(15, TimeUnit.SECONDS)
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .retryOnConnectionFailure(true)
        .build()

    private var ws: WebSocket? = null
    private var refN = 0
    private var hbTimer: Timer? = null
    private var prTimer: Timer? = null
    private var closedByUs = false
    @Volatile var joined = false
    private val topic = "realtime:$channel"

    private fun nextRef(): String { refN += 1; return refN.toString() }

    fun connect() {
        closedByUs = false
        onState("connecting", "")
        val req = Request.Builder().url(url).build()
        ws = client.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                onState("open", "")
                val join = JSONObject()
                    .put("topic", topic)
                    .put("event", "phx_join")
                    .put("ref", nextRef())
                    .put("payload", JSONObject()
                        .put("config", JSONObject()
                            .put("broadcast", JSONObject().put("self", true))
                            .put("presence", JSONObject().put("key", ""))))
                webSocket.send(join.toString())
                startHeartbeat()
                startPresence()
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                try {
                    val o = JSONObject(text)
                    when (o.optString("event")) {
                        "phx_reply" -> {
                            val st = o.optJSONObject("payload")?.optString("status") ?: ""
                            if (st == "ok" && !joined) { joined = true; onState("joined", "") }
                        }
                        "broadcast" -> {
                            val p = o.optJSONObject("payload") ?: return
                            if (p.optString("event") == "phone") {
                                onPhone(p.optJSONObject("payload") ?: JSONObject())
                            }
                        }
                        "phx_error", "phx_close" -> {
                            joined = false
                            onState("closed", "")
                            if (!closedByUs) ws?.close(1000, "rejoin")
                        }
                    }
                } catch (e: Exception) {
                }
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                joined = false
                stopHeartbeat()
                onState("error", t.message ?: t.javaClass.simpleName)
                if (!closedByUs) scheduleReconnect()
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                joined = false
                stopHeartbeat()
                onState("closed", "")
                if (!closedByUs) scheduleReconnect()
            }
        })
    }

    private fun scheduleReconnect() {
        val w = ws ?: return
        Timer().schedule(object : TimerTask() {
            override fun run() {
                if (!closedByUs) { try { w.cancel() } catch (e: Exception) {}; ws = null; connect() }
            }
        }, 2500)
    }

    private fun startHeartbeat() {
        stopHeartbeat()
        hbTimer = Timer()
        hbTimer?.scheduleAtFixedRate(object : TimerTask() {
            override fun run() {
                val hb = JSONObject().put("topic", "phoenix").put("event", "heartbeat")
                    .put("payload", JSONObject()).put("ref", nextRef())
                ws?.send(hb.toString())
            }
        }, 20000, 20000)
    }

    private fun startPresence() {
        stopPresence()
        prTimer = Timer()
        prTimer?.scheduleAtFixedRate(object : TimerTask() {
            override fun run() {
                val p = presence?.invoke() ?: return
                broadcast("watch", p)
            }
        }, 800, 6000)
    }

    private fun stopPresence() {
        try { prTimer?.cancel() } catch (e: Exception) {}
        prTimer = null
    }

    private fun stopHeartbeat() {
        try { hbTimer?.cancel() } catch (e: Exception) {}
        hbTimer = null
        stopPresence()
    }

    /** 채널로 방송한다. joined 가 아니면 false. */
    fun broadcast(event: String, payload: JSONObject): Boolean {
        val w = ws ?: return false
        if (!joined) return false
        val msg = JSONObject()
            .put("topic", topic)
            .put("event", "broadcast")
            .put("ref", nextRef())
            .put("payload", JSONObject()
                .put("type", "broadcast")
                .put("event", event)
                .put("payload", payload))
        return w.send(msg.toString())
    }

    fun close() {
        closedByUs = true
        stopHeartbeat()
        try { ws?.close(1000, "bye") } catch (e: Exception) {}
        ws = null
        joined = false
    }
}
