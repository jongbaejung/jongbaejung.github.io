# 📱 뉴젠365 라이브 스코어 (Android APK)

`https://jongbaejung.github.io/newgen-score.html` (뉴젠365 라이브 스코어카드)를
전체 화면 Android WebView로 감싼 **직접 설치용(sideload) APK** 프로젝트입니다.

| 항목 | 값 |
|---|---|
| 앱 이름 | 뉴젠365 라이브 스코어 |
| 패키지 ID | `kr.co.newgen365.score` |
| 버전 | `1.0.1` (versionCode 2) |
| 최소 / 대상 SDK | minSdk 24 (Android 7.0) / targetSdk 36 (Android 16) |
| 시작 주소 | `https://jongbaejung.github.io/newgen-score.html` |
| 서명 | 자체 서명 키 `keystore/newgen-score.jks` (alias `newgen365`, 비밀번호 `newgen365`) |

## 기능

- **전체 화면 WebView**: JavaScript, DOM 저장소(localStorage), 데이터베이스, 파일 접근, 미디어 자동 재생 허용.
- **외부 링크 처리**: `tel:`(전화 앱 다이얼), `새 창 링크·https://newgen365.co.kr`(기본 브라우저), `kakaotalk://`, `intent://`(가능한 앱으로, 없으면 브라우저 대체 주소)를 외부 앱으로 연결. `jongbaejung.github.io` 페이지는 WebView 안에서 이동.
- **뒤로 가기**: 
  - 페이지 안 팝업(홀 팝업·공유·함께 입력 등)이 열려 있으면 페이지의 기존 뒤로 가기 처리로 먼저 닫힘.
  - 페이지 히스토리 끝에서 뒤로 가기를 누르면 **"앱을 종료할까요?"** 확인창(종료/취소)을 띄움 — 바로 나가지 않음.
- **JS 대화상자 지원**: `alert` / `confirm` / `prompt`를 안드로이드 다이얼로그로 표시(점수 비우기·플레이어 삭제 확인, 초대 문구 복사 프롬프트 등이 그대로 동작).
- **파일 선택창**(`onShowFileChooser`)과 **스코어카드 이미지 저장**: 공유 화면의 `💾 이미지 저장`(data URL 다운로드)을 `내 파일 › 다운로드 › Newgen365Score` 폴더에 PNG로 저장.
- **Edge-to-edge 대응(Android 15/16)**: targetSdk 36에서 강제되는 전체 화면(상태바·내비게이션바 뒤까지 그리기) 환경에서 `WindowInsets` 리스너가 상태바·내비게이션바·디스플레이 컷아웃·키보드(IME) 높이만큼 컨테이너에 패딩을 넣어 상단 메뉴와 하단 전화 버튼이 가려지지 않게 합니다.
- **오프라인 안내**: 네트워크 오류 시 "인터넷에 연결되지 않았어요 + 다시 시도" 페이지 표시.

## 설치 방법 (휴대폰)

1. 휴대폰에서 APK 파일(`newgen-score-v1.0.1.apk`)을 내려받습니다.
2. 파일을 열면 브라우저·파일 관리자가 **"출처를 알 수 없는 앱 설치"** 허용을 요청합니다 → 허용 후 설치.
   (설정 › 애플리케이션 › 특별한 접근 › 출처를 알 수 없는 앱 설치 에서 사용하는 앱(크롬·내 파일 등)을 허용해도 됩니다.)
3. 홈 화면의 **뉴젠365 라이브 스코어** 아이콘을 누르면 바로 스코어카드가 열립니다.

## 빌드

로컬(Gradle 8.7 + JDK 17 + Android SDK platform 36 / build-tools 36.0.0):

```bash
export JAVA_HOME=/path/to/jdk-17
export ANDROID_HOME=/path/to/android-sdk
./gradlew assembleRelease          # → app/build/outputs/apk/release/app-release.apk (AAB: ./gradlew bundleRelease)
```

빌드된 APK는 이 폴더에 `newgen-score-v1.0.1.apk`로 함께 두며, GitHub Pages 주소
`https://jongbaejung.github.io/newgen-score-android/newgen-score-v1.0.1.apk` 로도 바로 내려받을 수 있습니다.

GitHub Actions 빌드 워크플로는 `docs/build-newgen-apk.yml`에 준비돼 있습니다.
(GitHub 앱 연결 토큰에는 `workflows` 권한이 없어 이 저장소의 `.github/workflows/`로는 직접 올리지 못했습니다.
GitHub 웹 화면에서 이 파일을 `.github/workflows/build-newgen-apk.yml`로 추가하거나 
`workflows` 권한을 주면, `newgen-score-android/`를 고친 뒤 자동으로 APK를 빌드해 아티팩트(`newgen-score-v1.0.1`)와
GitHub Release(`newgen-apk-v1.0.1`)에 올립니다.)

> 서명 키(`keystore/newgen-score.jks`)는 업데이트 설치 시 같은 키여야 하므로 이 저장소에 함께 보관합니다.
> 비밀번호를 바꾸려면 `app/build.gradle.kts`의 `signingConfigs.release`도 함께 수정하세요.

## 아이콘

`scripts/make_icons.py` (Python PIL)가 적응형 아이콘(전경 PNG + 배경색 `#074F7E`)과 레거시 아이콘
(mipmap-*dpi)을 생성합니다. 미리보기: `docs/icon-512.png`.
