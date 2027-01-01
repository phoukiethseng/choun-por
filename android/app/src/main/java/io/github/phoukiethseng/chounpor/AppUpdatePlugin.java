package io.github.phoukiethseng.chounpor;

import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;

@CapacitorPlugin(name = "AppUpdate")
public class AppUpdatePlugin extends Plugin {
    private static final String DOWNLOAD_ROOT =
        "https://github.com/phoukiethseng/choun-por/releases/download/";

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

    private void download(String tag, File apk) throws IOException {
        HttpsURLConnection connection = (HttpsURLConnection)
            new URL(DOWNLOAD_ROOT + tag + "/chounpor-android-" + tag.substring(1) + ".apk").openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        File temporary = File.createTempFile("download-", ".part", apk.getParentFile());
        try {
            if (connection.getResponseCode() != 200) throw new IOException("APK download failed.");
            try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(temporary)) {
                byte[] buffer = new byte[32768];
                int count;
                while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            }
            if (!temporary.renameTo(apk)) throw new IOException("Could not finish the APK download.");
        } finally {
            connection.disconnect();
            temporary.delete();
        }
    }
}
