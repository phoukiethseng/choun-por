package io.github.phoukiethseng.chounpor;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.util.Base64InputStream;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "DocumentExport")
public class DocumentExportPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String filename = call.getString("filename");
        if (filename == null || call.getString("data") == null) {
            call.reject("Missing export data.");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(call.getString("mimeType", "application/octet-stream"));
        intent.putExtra(Intent.EXTRA_TITLE, filename);
        startActivityForResult(call, intent, "saveResult");
    }

    @ActivityCallback
    private void saveResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject response = new JSObject();
        response.put("filename", call.getString("filename"));

        if (result.getResultCode() != Activity.RESULT_OK) {
            response.put("canceled", true);
            call.resolve(response);
            return;
        }

        Intent intent = result.getData();
        Uri destination = intent == null ? null : intent.getData();
        if (destination == null) {
            call.reject("No export destination was provided.");
            return;
        }
        execute(() -> {
            byte[] encoded = call.getString("data", "").getBytes(StandardCharsets.US_ASCII);
            try (
                Base64InputStream input = new Base64InputStream(new ByteArrayInputStream(encoded), Base64.DEFAULT);
                OutputStream output = getContext().getContentResolver().openOutputStream(destination, "wt")
            ) {
                if (output == null) throw new IOException("Could not open the export destination.");
                byte[] buffer = new byte[8192];
                int count;
                while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            } catch (IOException | RuntimeException error) {
                call.reject("Could not save the export.", error);
                return;
            }
            call.resolve(response);
        });
    }
}
