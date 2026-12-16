package com.grouperlogic.bizpro;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Biz Pro Team – Android app for the Grouper Logic Biz Pro team / customer app.
 * It shows the server's /team/ app in a WebView and adds what a browser tab cannot do well on a phone:
 * sending report PDFs straight into WhatsApp or email, saving PDFs to Downloads, camera photos and printing.
 */
public class MainActivity extends Activity {
    private static final int REQ_FILE = 11, REQ_PERM = 12;
    private static final String PREFS = "bizpro", KEY_SERVER = "server";
    private static final String SETUP = "file:///android_asset/setup.html";
    private static final String OFFLINE = "file:///android_asset/offline.html";

    private WebView web;
    private ValueCallback<Uri[]> fileCb;
    private Uri cameraUri;
    private GeolocationPermissions.Callback geoCb;
    private String geoOrigin;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#0b3d22"));
        w.setNavigationBarColor(Color.parseColor("#0b3d22"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#f3f5f4"));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setGeolocationEnabled(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setUserAgentString(s.getUserAgentString() + " BizProApp/" + BuildConfig.VERSION_NAME);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.addJavascriptInterface(new Bridge(), "BizApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener((url, ua, disposition, mime, length) -> download(url, disposition, mime));

        if (state != null) web.restoreState(state);
        else openStart(getIntent());
    }

    private String server() {
        return getSharedPreferences(PREFS, MODE_PRIVATE).getString(KEY_SERVER, "");
    }

    private void openStart(Intent intent) {
        String srv = server();
        if (srv.isEmpty()) { web.loadUrl(SETUP); return; }
        Uri data = intent != null ? intent.getData() : null;
        if (data != null && data.toString().startsWith(srv)) web.loadUrl(data.toString());
        else web.loadUrl(srv + "/team/");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent != null && intent.getData() != null) openStart(intent);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    private void toast(String msg) {
        runOnUiThread(() -> Toast.makeText(this, msg, Toast.LENGTH_LONG).show());
    }

    /* ---------------- links ---------------- */
    private boolean isOwn(Uri u) {
        String srv = server();
        if (srv.isEmpty() || u == null || u.getHost() == null) return false;
        Uri s = Uri.parse(srv);
        return u.getHost().equalsIgnoreCase(s.getHost());
    }

    private boolean openOutside(Uri u) {
        try {
            Intent i;
            if ("intent".equals(u.getScheme())) {
                i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
            } else {
                i = new Intent(Intent.ACTION_VIEW, u);
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
            return true;
        } catch (Exception e) {
            toast("No app found to open this link");
            return true;
        }
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            String scheme = u.getScheme() == null ? "" : u.getScheme();
            if (scheme.equals("file") || scheme.equals("blob") || scheme.equals("data") || scheme.equals("about")) return false;
            if ((scheme.equals("http") || scheme.equals("https")) && isOwn(u)) return false;
            return openOutside(u);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
            if (req.isForMainFrame() && !req.getUrl().toString().startsWith("file:")) {
                view.loadUrl(OFFLINE + "?u=" + Uri.encode(req.getUrl().toString()) + "&e=" + Uri.encode(String.valueOf(err.getDescription())));
            }
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            super.onPageStarted(view, url, favicon);
        }
    }

    /* ---------------- file upload, camera, location ---------------- */
    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (fileCb != null) fileCb.onReceiveValue(null);
            fileCb = cb;
            Intent pick;
            try { pick = params.createIntent(); } catch (Exception e) { pick = new Intent(Intent.ACTION_GET_CONTENT); pick.setType("*/*"); }
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);

            boolean images = false;
            for (String a : params.getAcceptTypes()) if (a == null || a.isEmpty() || a.startsWith("image") || a.equals("*/*")) images = true;
            List<Intent> extra = new ArrayList<>();
            cameraUri = null;
            if (images) {
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    try {
                        File dir = new File(getCacheDir(), "camera");
                        dir.mkdirs();
                        File f = new File(dir, "photo_" + System.currentTimeMillis() + ".jpg");
                        cameraUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                        Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        cam.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
                        cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        extra.add(cam);
                    } catch (Exception e) { cameraUri = null; }
                } else {
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_PERM);
                }
            }
            Intent chooser = Intent.createChooser(pick, "Choose photos");
            if (!extra.isEmpty()) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, extra.toArray(new Intent[0]));
            try {
                startActivityForResult(chooser, REQ_FILE);
            } catch (ActivityNotFoundException e) {
                fileCb = null;
                toast("No app found to choose files");
                return false;
            }
            return true;
        }

        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                cb.invoke(origin, true, false);
            } else {
                geoCb = cb;
                geoOrigin = origin;
                requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_PERM);
            }
        }

        @Override
        public void onPermissionRequest(PermissionRequest request) {
            runOnUiThread(() -> request.grant(request.getResources()));
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_FILE || fileCb == null) return;
        Uri[] out = null;
        if (res == RESULT_OK) {
            if (data != null && data.getClipData() != null) {
                ClipData c = data.getClipData();
                out = new Uri[c.getItemCount()];
                for (int i = 0; i < c.getItemCount(); i++) out[i] = c.getItemAt(i).getUri();
            } else if (data != null && data.getData() != null) {
                out = new Uri[]{data.getData()};
            } else if (cameraUri != null) {
                out = new Uri[]{cameraUri};
            }
        }
        fileCb.onReceiveValue(out);
        fileCb = null;
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        super.onRequestPermissionsResult(req, perms, results);
        if (geoCb != null) {
            boolean ok = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
            geoCb.invoke(geoOrigin, ok, false);
            geoCb = null;
        }
    }

    /* ---------------- downloads ---------------- */
    private void download(String url, String disposition, String mime) {
        if (url.startsWith("blob:") || url.startsWith("data:")) {
            String name = URLUtil.guessFileName(url, disposition, mime);
            String js = "(function(){fetch('" + url.replace("'", "\\'") + "').then(r=>r.blob()).then(b=>{var f=new FileReader();f.onload=function(){BizApp.saveFile(String(f.result).split(',')[1],'" + name.replace("'", "") + "',b.type||'application/octet-stream')};f.readAsDataURL(b)})})()";
            web.evaluateJavascript(js, null);
            return;
        }
        try {
            DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
            String name = URLUtil.guessFileName(url, disposition, mime);
            String cookie = CookieManager.getInstance().getCookie(url);
            if (cookie != null) r.addRequestHeader("Cookie", cookie);
            r.setMimeType(mime);
            r.setTitle(name);
            r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            r.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
            ((DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE)).enqueue(r);
            toast("Downloading " + name);
        } catch (Exception e) {
            openOutside(Uri.parse(url));
        }
    }

    /** Writes the file to the app's share folder and returns a content:// address other apps can read. */
    private Uri shareable(byte[] bytes, String name) throws Exception {
        File dir = new File(getCacheDir(), "share");
        dir.mkdirs();
        File f = new File(dir, safeName(name));
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(bytes); }
        return FileProvider.getUriForFile(this, getPackageName() + ".files", f);
    }

    private static String safeName(String n) {
        String s = n == null ? "file" : n.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return s.isEmpty() ? "file" : s;
    }

    /** Saves to Downloads; returns the saved file's address. */
    private Uri saveToDownloads(byte[] bytes, String name, String mime) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName(name));
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Biz Pro");
            Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new Exception("Could not save the file");
            try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(bytes); }
            return u;
        }
        File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) dir = new File(getFilesDir(), "downloads");
        dir.mkdirs();
        File f = new File(dir, safeName(name));
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(bytes); }
        return FileProvider.getUriForFile(this, getPackageName() + ".files", f);
    }

    private static String digits(String p) {
        String d = p == null ? "" : p.replaceAll("[^0-9]", "");
        if (d.startsWith("00")) d = d.substring(2);
        return d;
    }

    /* ---------------- bridge used by the web app (window.BizApp) ---------------- */
    private class Bridge {
        @JavascriptInterface
        public String version() { return BuildConfig.VERSION_NAME; }

        @JavascriptInterface
        public String getServer() { return server(); }

        @JavascriptInterface
        public void setServer(String url) {
            String u = url == null ? "" : url.trim();
            if (u.isEmpty()) return;
            if (!u.matches("(?i)^https?://.*")) u = "https://" + u;
            u = u.replaceAll("/+$", "").replaceAll("(?i)/team$", "").replaceAll("/+$", "");
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(KEY_SERVER, u).apply();
            final String go = u + "/team/";
            runOnUiThread(() -> { web.clearHistory(); web.loadUrl(go); });
        }

        @JavascriptInterface
        public void changeServer() {
            runOnUiThread(() -> web.loadUrl(SETUP + "?change=1"));
        }

        @JavascriptInterface
        public void retry(String url) {
            final String u = (url == null || url.isEmpty()) ? server() + "/team/" : url;
            runOnUiThread(() -> web.loadUrl(u));
        }

        @JavascriptInterface
        public void saveFile(String b64, String name, String mime) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                Uri u = saveToDownloads(bytes, name, mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                toast("Saved to Downloads: " + name);
                Intent v = new Intent(Intent.ACTION_VIEW);
                v.setDataAndType(u, mime);
                v.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                try { startActivity(v); } catch (ActivityNotFoundException ignored) { }
            } catch (Exception e) {
                toast("Could not save: " + e.getMessage());
            }
        }

        /** target: "wa" (WhatsApp chat of phone), "mail" (email app), anything else: share sheet. */
        @JavascriptInterface
        public void shareFile(String b64, String name, String mime, String text, String target, String phone, String email, String subject) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                Uri u = shareable(bytes, name);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime == null || mime.isEmpty() ? "application/pdf" : mime);
                i.putExtra(Intent.EXTRA_STREAM, u);
                if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                i.setClipData(ClipData.newRawUri(name, u));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                if ("wa".equals(target)) {
                    String d = digits(phone);
                    for (String pkg : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
                        Intent x = new Intent(i);
                        x.setPackage(pkg);
                        if (!d.isEmpty()) x.putExtra("jid", d + "@s.whatsapp.net");
                        try { startActivity(x); return; } catch (ActivityNotFoundException ignored) { }
                    }
                    toast("WhatsApp is not installed – choose an app");
                    startActivity(Intent.createChooser(i, "Send " + name));
                    return;
                }
                if ("mail".equals(target)) {
                    if (email != null && !email.isEmpty()) i.putExtra(Intent.EXTRA_EMAIL, new String[]{email});
                    if (subject != null && !subject.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, subject);
                    startActivity(Intent.createChooser(i, "Email " + name));
                    return;
                }
                startActivity(Intent.createChooser(i, "Send " + name));
            } catch (Exception e) {
                toast("Could not send: " + e.getMessage());
            }
        }

        @JavascriptInterface
        public void print(String title) {
            runOnUiThread(() -> {
                try {
                    PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                    String job = (title == null || title.isEmpty()) ? "Biz Pro report" : title;
                    PrintDocumentAdapter a = web.createPrintDocumentAdapter(job);
                    pm.print(job, a, new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                } catch (Exception e) {
                    toast("Printing is not available: " + e.getMessage());
                }
            });
        }

        @JavascriptInterface
        public void openExternal(String url) {
            runOnUiThread(() -> openOutside(Uri.parse(url)));
        }
    }
}
