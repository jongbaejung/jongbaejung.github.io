package kr.co.newgen365.score;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.text.InputType;
import android.util.Base64;
import android.util.TypedValue;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.DownloadListener;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.net.URLDecoder;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * 뉴젠365 라이브 스코어 — https://jongbaejung.github.io/newgen-score.html 를
 * 전체 화면 WebView로 감싸는 직접 설치용(sideload) 앱.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "https://jongbaejung.github.io/newgen-score.html";
    private static final String INTERNAL_HOST = "jongbaejung.github.io";
    private static final String APP_VERSION = "1.0.1";

    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_WRITE_STORAGE = 1002;

    private WebView webView;
    private ValueCallback<Uri[]> pendingFileCallback;
    private String pendingDataUrl;
    private String pendingDataMime;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#074f7e"));
        window.setNavigationBarColor(Color.parseColor("#074f7e"));

        // Android 15(API 35)부터는 targetSdk 35+ 앱에 edge-to-edge가 강제된다(상태바·내비게이션바 뒤까지 그려짐).
        // API 30+에서는 이전 버전도 똑같이 edge-to-edge로 두고, 아래 WindowInsets 리스너가
        // 상태바·내비게이션바·디스플레이 컷아웃·키보드(IME) 높이만큼 루트 컨테이너에 패딩을 넣어
        // 상단 메뉴가 상태바에, 하단 전화 버튼이 내비게이션바·키보드에 가리지 않게 한다.
        if (Build.VERSION.SDK_INT >= 29) {
            window.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
        }

        FrameLayout root = new FrameLayout(this);
        root.setLayoutParams(new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        // 바 뒤로 보이는 영역은 기존 상태바·내비게이션바와 같은 헤더 색(#074f7e)으로 채운다
        root.setBackgroundColor(Color.parseColor("#074f7e"));

        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        webView.setBackgroundColor(Color.parseColor("#f1f5f9"));
        root.addView(webView);
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return insets;
            });
            root.requestApplyInsets();
        }

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        // 새 창(target=_blank) 링크도 같은 WebView로 넘겨 shouldOverrideUrlLoading에서 외부 앱/브라우저로 보낸다
        s.setSupportMultipleWindows(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " Newgen365ScoreApp/" + APP_VERSION);

        webView.setWebViewClient(new ScoreWebViewClient());
        webView.setWebChromeClient(new ScoreChromeClient());
        webView.setDownloadListener(new ScoreDownloadListener());

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    // ---------------------------------------------------------------------
    // 뒤로 가기: 페이지 안 히스토리가 있으면 페이지가 자체 처리(팝업 닫기/나가기 확인),
    // 히스토리 끝이면 앱 종료 확인창을 띄운다.
    // ---------------------------------------------------------------------
    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        confirmExit();
    }

    private void confirmExit() {
        new AlertDialog.Builder(this)
                .setTitle("앱을 종료할까요?")
                .setMessage("뉴젠365 라이브 스코어를 닫습니다.")
                .setPositiveButton("종료", (dialog, which) -> finish())
                .setNegativeButton("취소", null)
                .show();
    }

    // ---------------------------------------------------------------------
    // WebViewClient: 같은 사이트는 WebView 안에서, 나머지(전화·외부 링크·앱 스킴)는 외부 앱으로
    // ---------------------------------------------------------------------
    private class ScoreWebViewClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleUri(request.getUrl());
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            super.onPageStarted(view, url, favicon);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            super.onReceivedError(view, request, error);
            if (Build.VERSION.SDK_INT >= 23 && request != null && request.isForMainFrame()) {
                showOfflinePage();
            }
        }

        @Override
        public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
            // API 23 미만 호환용(현재 minSdk 24라 실제로는 거의 불리지 않음)
            showOfflinePage();
        }
    }

    private void showOfflinePage() {
        String html = "<!doctype html><html lang='ko'><head><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<style>body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#f1f5f9;font-family:sans-serif;color:#0f172a;text-align:center}"
                + ".box{padding:28px}h1{font-size:18px;margin:14px 0 10px}p{color:#64748b;font-size:13.5px;line-height:1.6;margin:0 0 20px}"
                + "a{display:inline-block;background:#0966a0;color:#fff;text-decoration:none;font-weight:800;padding:12px 24px;border-radius:10px;font-size:14px}</style>"
                + "</head><body><div class='box'><div style='font-size:44px'>📡</div>"
                + "<h1>인터넷에 연결되지 않았어요</h1>"
                + "<p>와이파이나 모바일 데이터를 확인한 뒤<br>다시 시도해 주세요.</p>"
                + "<a href='" + START_URL + "'>다시 시도</a></div></body></html>";
        if (webView != null) {
            webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
        }
    }

    /** true를 돌려주면 WebView가 그 URL을 직접 열지 않고 우리가 처리한 것. */
    private boolean handleUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);

        if (("https".equals(scheme) || "http".equals(scheme)) && INTERNAL_HOST.equals(host)) {
            return false; // 같은 사이트는 WebView 안에서
        }
        if ("about".equals(scheme) || "javascript".equals(scheme) || "data".equals(scheme) || "blob".equals(scheme)) {
            return false;
        }
        if ("intent".equals(scheme)) {
            openIntentUri(uri.toString());
            return true;
        }

        Intent intent;
        if ("tel".equals(scheme)) {
            intent = new Intent(Intent.ACTION_DIAL, uri);
        } else if ("sms".equals(scheme) || "smsto".equals(scheme)) {
            intent = new Intent(Intent.ACTION_SENDTO, uri);
        } else {
            intent = new Intent(Intent.ACTION_VIEW, uri);
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "이 링크를 열 수 있는 앱이 없어요", Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Toast.makeText(this, "링크를 여는 중 문제가 생겼어요", Toast.LENGTH_SHORT).show();
        }
        return true;
    }

    private void openIntentUri(String url) {
        try {
            Intent intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
            return;
        } catch (ActivityNotFoundException e) {
            // 아래 fallback 처리로
        } catch (Exception e) {
            // 아래 fallback 처리로
        }
        try {
            Intent parsed = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
            String fallback = parsed.getStringExtra("browser_fallback_url");
            if (fallback != null && !fallback.isEmpty()) {
                Intent b = new Intent(Intent.ACTION_VIEW, Uri.parse(fallback));
                b.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(b);
                return;
            }
        } catch (Exception ignore) {
            // 아래 토스트
        }
        Toast.makeText(this, "링크를 열 수 있는 앱이 없어요", Toast.LENGTH_SHORT).show();
    }

    // ---------------------------------------------------------------------
    // WebChromeClient: alert/confirm/prompt 다이얼로그, 파일 선택창
    // ---------------------------------------------------------------------
    private class ScoreChromeClient extends WebChromeClient {
        @Override
        public boolean onJsAlert(WebView view, String url, String message, final JsResult result) {
            if (isFinishing()) { result.cancel(); return true; }
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setPositiveButton("확인", (dialog, which) -> result.confirm())
                    .setOnCancelListener(dialog -> result.cancel())
                    .show();
            return true;
        }

        @Override
        public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
            if (isFinishing()) { result.cancel(); return true; }
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setPositiveButton("확인", (dialog, which) -> result.confirm())
                    .setNegativeButton("취소", (dialog, which) -> result.cancel())
                    .setOnCancelListener(dialog -> result.cancel())
                    .show();
            return true;
        }

        @Override
        public boolean onJsPrompt(WebView view, String url, String message, String defaultValue, final JsPromptResult result) {
            if (isFinishing()) { result.cancel(); return true; }
            final EditText input = new EditText(MainActivity.this);
            input.setText(defaultValue == null ? "" : defaultValue);
            input.setSelection(input.getText().length());
            input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE);
            int pad = (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 18, getResources().getDisplayMetrics());
            FrameLayout wrap = new FrameLayout(MainActivity.this);
            wrap.setPadding(pad, pad / 2, pad, 0);
            wrap.addView(input, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            new AlertDialog.Builder(MainActivity.this)
                    .setTitle(message)
                    .setView(wrap)
                    .setPositiveButton("확인", (dialog, which) -> result.confirm(input.getText().toString()))
                    .setNegativeButton("취소", (dialog, which) -> result.cancel())
                    .setOnCancelListener(dialog -> result.cancel())
                    .show();
            return true;
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
            if (pendingFileCallback != null) {
                pendingFileCallback.onReceiveValue(null);
                pendingFileCallback = null;
            }
            pendingFileCallback = filePathCallback;
            try {
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                if (fileChooserParams != null) {
                    if (fileChooserParams.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    }
                    String[] accept = fileChooserParams.getAcceptTypes();
                    if (accept != null) {
                        List<String> types = new ArrayList<>();
                        for (String t : accept) {
                            if (t != null && !t.trim().isEmpty()) types.add(t.trim());
                        }
                        if (types.size() == 1) {
                            intent.setType(types.get(0));
                        } else if (types.size() > 1) {
                            intent.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
                        }
                    }
                }
                startActivityForResult(Intent.createChooser(intent, "파일 선택"), REQ_FILE_CHOOSER);
                return true;
            } catch (Exception e) {
                pendingFileCallback = null;
                filePathCallback.onReceiveValue(null);
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER) {
            if (pendingFileCallback == null) return;
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) {
                        results[i] = data.getClipData().getItemAt(i).getUri();
                    }
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }
            pendingFileCallback.onReceiveValue(results);
            pendingFileCallback = null;
        }
    }

    // ---------------------------------------------------------------------
    // 다운로드: 스코어카드 이미지 저장(data: URL) → Download/Newgen365Score 폴더
    // ---------------------------------------------------------------------
    private class ScoreDownloadListener implements DownloadListener {
        @Override
        public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) {
            if (url != null && url.startsWith("data:")) {
                saveDataUrl(url, mimetype);
                return;
            }
            if (url != null) {
                handleUri(Uri.parse(url));
            }
        }
    }

    private void saveDataUrl(String url, String mimeHint) {
        if (Build.VERSION.SDK_INT < 29 && checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            pendingDataUrl = url;
            pendingDataMime = mimeHint;
            requestPermissions(new String[]{android.Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_WRITE_STORAGE);
            return;
        }
        doSaveDataUrl(url, mimeHint);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_WRITE_STORAGE) {
            String u = pendingDataUrl, m = pendingDataMime;
            pendingDataUrl = null;
            pendingDataMime = null;
            if (u != null && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                doSaveDataUrl(u, m);
            } else {
                Toast.makeText(this, "저장 권한이 없어 이미지를 저장하지 못했어요", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private void doSaveDataUrl(String url, String mimeHint) {
        try {
            int comma = url.indexOf(',');
            if (comma < 0) throw new IllegalArgumentException("bad data url");
            String header = url.substring(5, comma);
            String payload = url.substring(comma + 1);
            byte[] bytes;
            if (header.toLowerCase(Locale.ROOT).contains(";base64")) {
                bytes = Base64.decode(payload, Base64.DEFAULT);
            } else {
                bytes = URLDecoder.decode(payload, "UTF-8").getBytes("UTF-8");
            }
            String mime = header.split(";")[0].trim();
            if (mime.isEmpty()) mime = (mimeHint != null && !mimeHint.isEmpty()) ? mimeHint : "image/png";
            String ext = "png";
            if (mime.contains("jpeg") || mime.contains("jpg")) ext = "jpg";
            else if (mime.contains("png")) ext = "png";
            else if (mime.contains("webp")) ext = "webp";

            String stamp = new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.KOREA).format(new Date());
            String fileName = "newgen365-scorecard-" + stamp + "." + ext;
            String folder = "Newgen365Score";

            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/" + folder);
                cv.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) throw new IllegalStateException("insert failed");
                try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                    if (os == null) throw new IllegalStateException("openOutputStream failed");
                    os.write(bytes);
                    os.flush();
                }
                cv.clear();
                cv.put(MediaStore.MediaColumns.IS_PENDING, 0);
                getContentResolver().update(uri, cv, null, null);
                Toast.makeText(this, "스코어카드 이미지를 저장했어요\n내 파일 › 다운로드 › " + folder, Toast.LENGTH_LONG).show();
            } else {
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), folder);
                if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("mkdirs failed");
                File out = new File(dir, fileName);
                try (FileOutputStream fos = new FileOutputStream(out)) {
                    fos.write(bytes);
                    fos.flush();
                }
                sendBroadcast(new Intent(Intent.ACTION_MEDIA_SCANNER_SCAN_FILE, Uri.fromFile(out)));
                Toast.makeText(this, "스코어카드 이미지를 저장했어요\nDownloads/" + folder + "/" + fileName, Toast.LENGTH_LONG).show();
            }
        } catch (Exception e) {
            Toast.makeText(this, "이미지를 저장하지 못했어요", Toast.LENGTH_SHORT).show();
        }
    }
}
