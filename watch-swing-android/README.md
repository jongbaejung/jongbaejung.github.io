# ⌚ 워치 스윙 (com.haesun.watchswing)

갤럭시 워치(Wear OS 3 이상 · 워치4~울트라)로 **손목 스윙을 읽어** 폰의 `폰스윙 골프`
(`https://golf-score-1905.web.app/golf-game`)로 파워와 좌우 방향을 보내는 앱입니다.

- 앱을 켜면 화면에 **4자리 연결 코드**가 크게 나옵니다(기기마다 고정, `🔄 코드`로 재발급).
- 폰의 폰스윙 골프에서 `⌚ 워치 차고 치기`를 고르고 그 4자리를 한 번 넣으면 다음부터 자동 연결됩니다.
- `⛳ 스윙 대기 켜기`를 누르면 자이로·가속도로 손목 스윙을 읽고, 임팩트 순간(2.5초 쿨다운)에
  파워(0~130%)와 좌우 각도를 보냅니다. 전송할 때 짧게 진동합니다.
- `민감도 − / +`: 같은 스윙에서 파워가 얼마로 잡히는지 조절합니다(70~160%).

## 연결 방식

폰과 워치가 같은 Wi‑Fi가 아니어도(LTE·5G 포함) 됩니다. Supabase Realtime **Broadcast**
(WebSocket) 채널 `wsgolf-<4자리>`로 메모리 중계만 하므로 서버에 저장되는 데이터가 없습니다.
평소 왕복 지연은 30ms 안팎입니다.

- 서버: `wss://vozgiidslylrrhopemvv.supabase.co/realtime/v1/websocket` (publishable key 사용)
- 워치 → 폰: `swing` (power, dev, peak, code, t) · `watch` (살아 있음 표시, 20초마다)
- 폰 → 워치: `phone` (5초마다). 워치는 이 신호가 12초 안에 오면 `🟢 폰 연결됨`으로 표시합니다.

## 빌드

빌드 산출물 `WatchSwing.apk`(서명된 release, minSdk 30 / targetSdk 33)가 이 폴더에 들어 있습니다.
다시 빌드할 때는 **같은 서명 키**(`watchswing.jks`, store/key 비밀번호 `watchswing`)를 써야
워치에서 업데이트 설치가 됩니다.

```bash
# JDK 17 + Android SDK(platform 34, build-tools 34.0.0) + Gradle 8.7
export JAVA_HOME=/path/to/jdk-17
export ANDROID_SDK_ROOT=/path/to/android-sdk
gradle assembleRelease     # → app/build/outputs/apk/release/app-release.apk
```

## 워치에 처음 설치하기

1. 폰에서 `https://jongbaejung.github.io/watch-swing-android/WatchSwing.apk` 를 내려받습니다.
2. 워치: `설정 → 워치 정보 → 소프트웨어 정보 → 빌드번호`를 7번 눌러 개발자 옵션을 켜고,
   `개발자 옵션 → 무선 디버깅`을 켭니다(폰과 같은 Wi‑Fi에서).
3. 폰에 `Wear Installer 2`(또는 `Bugjaeger`)를 설치하고, 앱이 안내하는 대로
   워치의 디버깅 IP·포트와 페어링 코드를 넣습니다.
4. APK를 골라 설치하면 워치 앱 목록에 **워치 스윙**이 생깁니다.
