package io.github.phoukiethseng.chounpor;

import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;

@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {
    private static final String DOWNLOAD_ROOT =
        "https://github.com/phoukiethseng/choun-por/releases/download/";
    private static final String EVENT_DOWNLOAD_PROGRESS = "downloadProgress";
    private static final long PROGRESS_INTERVAL_MS = 150;

    private boolean isDebugBuild() {
        return (getContext().getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
    }

    @PluginMethod
    public void isSupported(PluginCall call) {
        JSObject result = new JSObject();
        result.put("supported", !isDebugBuild());
        call.resolve(result);
    }

    @PluginMethod
    public void install(PluginCall call) {
        String tag = call.getString("tag", "");
        if (isDebugBuild() || !tag.matches("v[0-9]{1,4}\\.[0-9]{1,3}\\.[0-9]{1,3}")) {
            call.reject("No supported Android update was provided.");
            return;
        }

        String packageName = getContext().getPackageName();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getContext().getPackageManager().canRequestPackageInstalls()) {
            launch(call, new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + packageName)), true);
            return;
        }

        File directory = new File(getContext().getCacheDir(), "updates");
        File apk = new File(directory, tag + ".apk");
        try {
            if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Could not create the update folder.");
            if (!apk.isFile()) download(tag, apk);
            PackageInfo installed = getContext().getPackageManager().getPackageInfo(packageName, 0);
            PackageInfo candidate = getContext().getPackageManager().getPackageArchiveInfo(apk.getPath(), 0);
            if (candidate == null || !packageName.equals(candidate.packageName)
                    || !tag.substring(1).equals(candidate.versionName)
                    || PackageInfoCompat.getLongVersionCode(candidate) <= PackageInfoCompat.getLongVersionCode(installed)) {
                // A bad download should not prevent a retry.
                apk.delete();
                throw new IOException("The downloaded APK is not a newer Choun Por build.");
            }

            Uri uri = FileProvider.getUriForFile(getContext(), packageName + ".fileprovider", apk);
            Intent install = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            // Android verifies that the APK is signed by the installed app's signer.
            launch(call, install, false);
        } catch (Exception error) {
            call.reject("Could not prepare the Android update.", error);
        }
    }

    private void launch(PluginCall call, Intent intent, boolean needsPermission) {
        getActivity().runOnUiThread(() -> {
            try {
                getActivity().startActivity(intent);
                JSObject result = new JSObject();
                result.put("needsPermission", needsPermission);
                call.resolve(result);
            } catch (RuntimeException error) {
                call.reject("Could not open the Android installer settings.", error);
            }
        });
    }

    private HttpsURLConnection open(String url) throws IOException {
        HttpsURLConnection connection = (HttpsURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        connection.setInstanceFollowRedirects(true);
        connection.setRequestProperty("User-Agent", "ChounPor-Android");
        return connection;
    }

    private void notifyDownloadProgress(long downloaded, long total) {
        JSObject progress = new JSObject();
        progress.put("downloaded", downloaded);
        progress.put("total", Math.max(0, total));
        notifyListeners(EVENT_DOWNLOAD_PROGRESS, progress);
    }

    private void download(String tag, File apk) throws IOException {
        String filename = "chounpor-android-" + tag.substring(1) + ".apk";
        String expected = fetchChecksum(tag, filename);
        HttpsURLConnection connection = open(DOWNLOAD_ROOT + tag + "/" + filename);
        File temporary = File.createTempFile("download-", ".part", apk.getParentFile());
        try {
            if (connection.getResponseCode() != 200) throw new IOException("APK download failed.");
            long total = connection.getContentLengthLong();
            if (total < 0) total = 0;
            MessageDigest digest = sha256();
            long downloaded = 0;
            long lastReportedBytes = -1;
            long lastReportedAt = SystemClock.elapsedRealtime();
            notifyDownloadProgress(0, total);
            try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(temporary)) {
                byte[] buffer = new byte[32768];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    output.write(buffer, 0, count);
                    digest.update(buffer, 0, count);
                    downloaded += count;
                    long now = SystemClock.elapsedRealtime();
                    if (now - lastReportedAt >= PROGRESS_INTERVAL_MS || (total > 0 && downloaded >= total)) {
                        notifyDownloadProgress(downloaded, total);
                        lastReportedBytes = downloaded;
                        lastReportedAt = now;
                    }
                }
            }
            if (downloaded != lastReportedBytes) notifyDownloadProgress(downloaded, total);
            if (expected != null && !expected.equals(hex(digest.digest()))) {
                throw new IOException("The downloaded APK failed its checksum.");
            }
            if (!temporary.renameTo(apk)) throw new IOException("Could not finish the APK download.");
        } finally {
            connection.disconnect();
            temporary.delete();
        }
    }

    private String fetchChecksum(String tag, String filename) throws IOException {
        HttpsURLConnection connection = open(DOWNLOAD_ROOT + tag + "/SHA256SUMS.txt");
        try {
            int status = connection.getResponseCode();
            if (status == 404) return null;
            if (status != 200) throw new IOException("Update checksum download failed.");
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    String trimmed = line.trim();
                    int split = trimmed.indexOf("  ");
                    if (split != 64) continue;
                    String hash = trimmed.substring(0, split).toLowerCase(Locale.ROOT);
                    String name = trimmed.substring(split + 2).trim();
                    if (name.startsWith("*")) name = name.substring(1);
                    if (filename.equals(name) && hash.matches("[0-9a-f]{64}")) return hash;
                }
            }
            return null;
        } finally {
            connection.disconnect();
        }
    }

    private static MessageDigest sha256() throws IOException {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException error) {
            throw new IOException("SHA-256 is unavailable.", error);
        }
    }

    private static String hex(byte[] bytes) {
        StringBuilder result = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) result.append(String.format(Locale.ROOT, "%02x", value));
        return result.toString();
    }
}
