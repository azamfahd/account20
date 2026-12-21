package app.azamfahd.account20.twa;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "NativeAppUpdater")
public class NativeAppUpdaterPlugin extends Plugin {
    private static final String TAG = "NativeAppUpdater";
    private static final int MAX_REDIRECTS = 6;
    private static final int CONNECT_TIMEOUT_MS = 20000;
    private static final int READ_TIMEOUT_MS = 60000;
    private static final long MIN_VALID_APK_BYTES = 100 * 1024L;
    private static final String UPDATE_DIR_NAME = "updates";
    private static final String UPDATE_FILE_NAME = "smart-pos-update.apk";

    private static final Set<String> ALLOWED_HOSTS = new HashSet<>(Arrays.asList(
            "github.com",
            "api.github.com",
            "objects.githubusercontent.com",
            "github-releases.githubusercontent.com",
            "release-assets.githubusercontent.com",
            "raw.githubusercontent.com"
    ));

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile boolean isDownloading = false;
    private volatile boolean pendingInstallAfterPermission = false;

    private boolean isAllowedHttpsUrl(URL url) {
        if (url == null) return false;
        if (!"https".equalsIgnoreCase(url.getProtocol())) return false;
        String host = url.getHost();
        if (host == null) return false;
        String lower = host.toLowerCase(Locale.ROOT);
        if (ALLOWED_HOSTS.contains(lower)) return true;
        return lower.endsWith(".githubusercontent.com");
    }

    private File getTargetApkFile(Activity activity) {
        File dir = new File(activity.getCacheDir(), UPDATE_DIR_NAME);
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return new File(dir, UPDATE_FILE_NAME);
    }

    private boolean isValidApkFile(File file) {
        if (file == null || !file.exists() || file.length() < MIN_VALID_APK_BYTES) {
            return false;
        }
        // APK is a ZIP archive starting with magic bytes PK\x03\x04
        try (FileInputStream fis = new FileInputStream(file)) {
            byte[] header = new byte[4];
            if (fis.read(header) != 4) return false;
            return header[0] == 0x50 && header[1] == 0x4B && header[2] == 0x03 && header[3] == 0x04;
        } catch (Exception e) {
            return false;
        }
    }

    private void emitProgress(String status, int progress, long downloadedBytes, long totalBytes) {
        JSObject data = new JSObject();
        data.put("status", status);
        data.put("progress", Math.max(0, Math.min(100, progress)));
        data.put("downloadedBytes", downloadedBytes);
        data.put("totalBytes", totalBytes);
        notifyListeners("downloadProgress", data);
    }

    private void launchPackageInstaller(Activity activity, File apkFile) {
        Uri contentUri = FileProvider.getUriForFile(
                activity,
                activity.getPackageName() + ".fileprovider",
                apkFile
        );
        Intent installIntent = new Intent(Intent.ACTION_VIEW);
        installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
        installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        installIntent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
        activity.startActivity(installIntent);
    }

    private boolean canInstallPackages(Activity activity) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return activity.getPackageManager().canRequestPackageInstalls();
        }
        return true;
    }

    private void openUnknownSourcesSettings(Activity activity) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
            intent.setData(Uri.parse("package:" + activity.getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(intent);
        }
    }

    @PluginMethod
    public void installCachedApk(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity not available", "NO_ACTIVITY");
            return;
        }

        File apkFile = getTargetApkFile(activity);
        if (!isValidApkFile(apkFile)) {
            JSObject res = new JSObject();
            res.put("installed", false);
            res.put("hasCachedApk", false);
            res.put("message", "لا يوجد ملف تحديث محمّل جاهز حالياً.");
            call.resolve(res);
            return;
        }

        if (!canInstallPackages(activity)) {
            pendingInstallAfterPermission = true;
            try {
                openUnknownSourcesSettings(activity);
            } catch (Exception e) {
                Log.w(TAG, "Unable to open unknown sources settings", e);
            }
            JSObject res = new JSObject();
            res.put("installed", false);
            res.put("hasCachedApk", true);
            res.put("needsPermission", true);
            res.put("message", "يرجى تفعيل خيار «السماح بتثبيت التطبيقات من هذا المصدر» وسيتم تشغيل التثبيت تلقائياً فور العودة للتطبيق.");
            call.resolve(res);
            return;
        }

        pendingInstallAfterPermission = false;

        activity.runOnUiThread(() -> {
            try {
                emitProgress("installing", 100, apkFile.length(), apkFile.length());
                launchPackageInstaller(activity, apkFile);
                JSObject res = new JSObject();
                res.put("installed", true);
                res.put("hasCachedApk", true);
                res.put("needsPermission", false);
                res.put("message", "تم فتح مثبت النظام لتثبيت التحديث فوق النسخة الحالية بأمان.");
                call.resolve(res);
            } catch (Exception e) {
                Log.e(TAG, "Failed to launch installer for cached APK", e);
                call.reject("تعذر فتح مثبت التحديث: " + e.getMessage(), "INSTALL_ERROR", e);
            }
        });
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity not available", "NO_ACTIVITY");
            return;
        }

        String rawUrl = call.getString("url");
        if (rawUrl == null || rawUrl.trim().isEmpty()) {
            call.reject("رابط التحديث غير صالح.", "INVALID_URL");
            return;
        }

        if (isDownloading) {
            JSObject busy = new JSObject();
            busy.put("started", false);
            busy.put("busy", true);
            busy.put("message", "جاري تنزيل التحديث بالفعل...");
            call.resolve(busy);
            return;
        }

        final String startUrl = rawUrl.trim();
        isDownloading = true;

        executor.execute(() -> {
            HttpURLConnection connection = null;
            File tempFile = null;
            try {
                URL currentUrl = new URL(startUrl);
                if (!isAllowedHttpsUrl(currentUrl)) {
                    throw new SecurityException("مصدر التحديث غير موثوق.");
                }

                emitProgress("downloading", 0, 0, -1);

                int redirects = 0;
                int responseCode;
                while (true) {
                    connection = (HttpURLConnection) currentUrl.openConnection();
                    connection.setInstanceFollowRedirects(false);
                    connection.setConnectTimeout(CONNECT_TIMEOUT_MS);
                    connection.setReadTimeout(READ_TIMEOUT_MS);
                    connection.setRequestProperty("Accept", "application/vnd.android.package-archive, application/octet-stream, */*");
                    connection.setRequestProperty("User-Agent", "SmartPosAndroidUpdater/1.0");
                    connection.connect();

                    responseCode = connection.getResponseCode();
                    if (responseCode == HttpURLConnection.HTTP_MOVED_TEMP
                            || responseCode == HttpURLConnection.HTTP_MOVED_PERM
                            || responseCode == HttpURLConnection.HTTP_SEE_OTHER
                            || responseCode == 307
                            || responseCode == 308) {
                        String location = connection.getHeaderField("Location");
                        connection.disconnect();
                        connection = null;
                        if (location == null || location.trim().isEmpty() || redirects >= MAX_REDIRECTS) {
                            throw new IllegalStateException("تعذر تتبع رابط تحميل التحديث.");
                        }
                        URL nextUrl = new URL(currentUrl, location);
                        if (!isAllowedHttpsUrl(nextUrl)) {
                            throw new SecurityException("تم رفض إعادة التوجيه إلى نطاق غير موثوق.");
                        }
                        currentUrl = nextUrl;
                        redirects++;
                        continue;
                    }
                    break;
                }

                if (responseCode != HttpURLConnection.HTTP_OK) {
                    throw new IllegalStateException("فشل تنزيل التحديث (HTTP " + responseCode + ").");
                }

                long totalBytes = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N
                        ? connection.getContentLengthLong()
                        : connection.getContentLength();

                File targetFile = getTargetApkFile(activity);
                tempFile = new File(targetFile.getParentFile(), UPDATE_FILE_NAME + ".part");
                if (tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }

                long downloadedBytes = 0L;
                int lastReportedPercent = -1;
                byte[] buffer = new byte[16 * 1024];

                try (InputStream in = new BufferedInputStream(connection.getInputStream());
                     FileOutputStream out = new FileOutputStream(tempFile)) {
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        downloadedBytes += read;
                        if (totalBytes > 0) {
                            int percent = (int) Math.min(99, (downloadedBytes * 100L) / totalBytes);
                            if (percent != lastReportedPercent) {
                                lastReportedPercent = percent;
                                emitProgress("downloading", percent, downloadedBytes, totalBytes);
                            }
                        } else if (downloadedBytes % (256 * 1024) < buffer.length) {
                            emitProgress("downloading", 0, downloadedBytes, -1);
                        }
                    }
                    out.flush();
                }

                if (!isValidApkFile(tempFile)) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                    throw new IllegalStateException("ملف التحديث الذي تم تنزيله غير صالح أو ناقص.");
                }

                if (targetFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    targetFile.delete();
                }
                if (!tempFile.renameTo(targetFile)) {
                    throw new IllegalStateException("تعذر حفظ ملف التحديث داخل الذاكرة المؤقتة للتطبيق.");
                }
                tempFile = null;

                emitProgress("downloaded", 100, downloadedBytes, totalBytes > 0 ? totalBytes : downloadedBytes);

                if (!canInstallPackages(activity)) {
                    pendingInstallAfterPermission = true;
                    try {
                        openUnknownSourcesSettings(activity);
                    } catch (Exception e) {
                        Log.w(TAG, "Unable to open unknown sources settings", e);
                    }
                    JSObject res = new JSObject();
                    res.put("installed", false);
                    res.put("needsPermission", true);
                    res.put("hasCachedApk", true);
                    res.put("message", "تم تنزيل التحديث داخل التطبيق. يرجى السماح بتثبيت التطبيقات من هذا المصدر وسيبدأ التثبيت تلقائياً عند العودة.");
                    call.resolve(res);
                    return;
                }

                pendingInstallAfterPermission = false;
                final File readyApk = targetFile;
                final long finalSize = downloadedBytes;
                activity.runOnUiThread(() -> {
                    try {
                        emitProgress("installing", 100, finalSize, finalSize);
                        launchPackageInstaller(activity, readyApk);
                        JSObject res = new JSObject();
                        res.put("installed", true);
                        res.put("needsPermission", false);
                        res.put("hasCachedApk", true);
                        res.put("message", "اكتمل تنزيل التحديث وجارٍ تثبيته الآن فوق النسخة الحالية بأمان.");
                        call.resolve(res);
                    } catch (Exception installErr) {
                        Log.e(TAG, "Failed to launch installer", installErr);
                        call.reject("تم تنزيل التحديث لكن تعذر فتح مثبت النظام.", "INSTALL_ERROR", installErr);
                    }
                });
            } catch (Exception e) {
                Log.e(TAG, "APK update failed", e);
                if (tempFile != null && tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }
                emitProgress("error", 0, 0, -1);
                String safeMsg = "تعذر تنزيل التحديث حالياً، تأكد من اتصال الإنترنت وأعد المحاولة.";
                call.reject(safeMsg, "DOWNLOAD_ERROR", e);
            } finally {
                if (connection != null) {
                    connection.disconnect();
                }
                isDownloading = false;
            }
        });
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (!pendingInstallAfterPermission) return;
        Activity activity = getActivity();
        if (activity == null) return;
        if (!canInstallPackages(activity)) return;

        File apkFile = getTargetApkFile(activity);
        if (!isValidApkFile(apkFile)) {
            pendingInstallAfterPermission = false;
            return;
        }

        pendingInstallAfterPermission = false;
        activity.runOnUiThread(() -> {
            try {
                emitProgress("installing", 100, apkFile.length(), apkFile.length());
                launchPackageInstaller(activity, apkFile);
            } catch (Exception e) {
                Log.e(TAG, "Auto-resume installer launch failed", e);
                emitProgress("error", 0, 0, -1);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
