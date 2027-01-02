package io.github.phoukiethseng.chounpor;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.util.Base64InputStream;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "Share")
public class SharePlugin extends Plugin {
    @PluginMethod
    public void share(PluginCall call) {
        String filename = call.getString("filename");
        String data = call.getString("data");
        if (filename == null || data == null) {
            call.reject("Missing share data.");
            return;
        }
        String mimeType = call.getString("mimeType", "application/octet-stream");
        // Keep the shared file name simple; it is only used inside the app cache.
        String safeName = filename.replaceAll("[\\\\/:*?\"<>|]", "_");
        execute(() -> {
            try {
                File directory = new File(getContext().getCacheDir(), "shared");
                if (!directory.isDirectory() && !directory.mkdirs()) {
                    throw new IOException("Could not create the share folder.");
                }
                File[] stale = directory.listFiles();
                if (stale != null) {
                    for (File old : stale) old.delete();
                }
                File file = new File(directory, safeName);
                byte[] encoded = data.getBytes(StandardCharsets.US_ASCII);
                try (
                    Base64InputStream input = new Base64InputStream(new ByteArrayInputStream(encoded), Base64.DEFAULT);
                    FileOutputStream output = new FileOutputStream(file)
                ) {
                    byte[] buffer = new byte[8192];
                    int count;
                    while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
                }
                Uri uri = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    file
                );
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType(mimeType);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.setClipData(ClipData.newRawUri(safeName, uri));
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(send, null);
                getActivity().runOnUiThread(() -> {
                    getActivity().startActivity(chooser);
                    JSObject result = new JSObject();
                    result.put("shared", true);
                    call.resolve(result);
                });
            } catch (IOException | RuntimeException error) {
                call.reject("Could not share the export.", error);
            }
        });
    }
}
