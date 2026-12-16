# ⌚ 워치 스윙 (com.haesun.watchswing)

갤럭시 워치(Wear OS 3 이상 · 워치4~울트라)로 **손목 스윙을 읽어** 폰의 `폰스윙 골프`
(`https://golf-score-1905.web.app/golf-game`)로 파워와 좌우 방향을 보내는 앱입니다.

- 앱을 켜면 화면에 **4자리 연결 코드**가 크게 나옵니다(기기마다 고정, `🔄 코드`로 재발급).
- 폰의 폰스윙 골프에서 `⌚ 워치 차고 치기`를 고르고 그 4자리를 한 번 넣으면 다음부터 자동 연결됩니다.
- `⛳ 스윙 준비`를 누르면 **원샷 방식**으로 동작합니다(폰과 동일).
  1. `⛳ 스윙 준비` → 화면에 `어드레스 자세를 잡으세요`. 손목이 **0.5초 연속 조용**하면 자동으로 다음 단계.
  2. **삐** 소리 + 진동과 함께 `🟢 삐! 지금 스윙하세요` → 이때 **스윙 1회만** 인식해 파워·좌우를 보내고 곧바로 대기로 돌아갑니다(다시 버튼을 누르기 전에는 절대 발사되지 않음).
  3. 30초 동안 스윙이 없거나 `✋ 취소`를 누르면 대기로 복귀. 앱을 벗어나도 대기로 돌아갑니다.
- 오작동 방지 임계값: 시작 각속도 3.2rad/s, 피크 5.0rad/s, 회전 누적 70도, 선형가속도 9.0m/s².
  가벼운 손목 뒤척임·걷기·어드레스 미세 흔들림으로는 발사되지 않습니다.
- 백스윙 정점에서 헛짚지 않도록, 임팩트 후보가 **250ms 동안 끊기지 않고 감속이 이어질 때만** 발사합니다(다운스윙이 시작되면 후보 자동 취소).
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
