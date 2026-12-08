package app.azamfahd.account20.twa;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.os.CancellationSignal;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException;

import java.security.MessageDigest;

@CapacitorPlugin(name = "NativeGoogleAuth")
public class NativeGoogleAuthPlugin extends Plugin {
    private static final String TAG = "NativeGoogleAuth";

    @PluginMethod
    public void signIn(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity not available", "NO_ACTIVITY");
            return;
        }

        String webClientId = call.getString("webClientId");
        if (webClientId == null || webClientId.trim().isEmpty()) {
            try {
                webClientId = activity.getString(R.string.default_web_client_id);
            } catch (Exception e) {
                call.reject("Missing default_web_client_id", "MISSING_CLIENT_ID", e);
                return;
            }
        }

        CredentialManager credentialManager = CredentialManager.create(activity);
        GetSignInWithGoogleOption signInOption =
                new GetSignInWithGoogleOption.Builder(webClientId).build();

        GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(signInOption)
                .build();

        CancellationSignal cancellationSignal = new CancellationSignal();

        credentialManager.getCredentialAsync(
                activity,
                request,
                cancellationSignal,
                ContextCompat.getMainExecutor(activity),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse result) {
                        Credential credential = result.getCredential();
                        if (credential instanceof CustomCredential) {
                            CustomCredential customCredential = (CustomCredential) credential;
                            if (GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(customCredential.getType())) {
                                try {
                                    GoogleIdTokenCredential googleCred =
                                            GoogleIdTokenCredential.createFrom(customCredential.getData());

                                    JSObject ret = new JSObject();
                                    ret.put("idToken", googleCred.getIdToken());
                                    ret.put("email", googleCred.getId());
                                    ret.put("displayName", googleCred.getDisplayName());
                                    if (googleCred.getProfilePictureUri() != null) {
                                        ret.put("photoUrl", googleCred.getProfilePictureUri().toString());
                                    }
                                    call.resolve(ret);
                                    return;
                                } catch (GoogleIdTokenParsingException e) {
                                    Log.e(TAG, "Failed to parse Google ID token", e);
                                    call.reject("Invalid Google ID token response", "TOKEN_PARSE_ERROR", e);
                                    return;
                                }
                            }
                        }
                        call.reject("Unexpected credential type returned", "UNEXPECTED_CREDENTIAL");
                    }

                    @Override
                    public void onError(@NonNull GetCredentialException e) {
                        if (e instanceof GetCredentialCancellationException) {
                            Log.w(TAG, "Google Sign-In cancelled or dismissed: " + e.getMessage());
                            call.reject("User cancelled Google Sign-In", "USER_CANCELLED", e);
                            return;
                        }

                        String sha1 = getSigningSha1Hex(activity);
                        String code = (e instanceof NoCredentialException) ? "NO_CREDENTIAL" : "CREDENTIAL_ERROR";
                        String detail = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
                        Log.e(TAG, "CredentialManager error (" + code + ", sha1=" + sha1 + "): " + detail, e);
                        call.reject("CODE=" + code + "|SHA1=" + sha1 + "|MSG=" + detail, code, e);
                    }
                }
        );
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        try {
            CredentialManager credentialManager = CredentialManager.create(activity);
            ClearCredentialStateRequest clearRequest = new ClearCredentialStateRequest();
            credentialManager.clearCredentialStateAsync(
                    clearRequest,
                    null,
                    ContextCompat.getMainExecutor(activity),
                    new CredentialManagerCallback<Void, ClearCredentialException>() {
                        @Override
                        public void onResult(Void result) {
                            call.resolve();
                        }

                        @Override
                        public void onError(@NonNull ClearCredentialException e) {
                            Log.w(TAG, "clearCredentialState warning: " + e.getMessage());
                            call.resolve();
                        }
                    }
            );
        } catch (Exception e) {
            Log.w(TAG, "signOut exception ignored: " + e.getMessage());
            call.resolve();
        }
    }

    @PluginMethod
    public void getSigningSha1(PluginCall call) {
        Activity activity = getActivity();
        JSObject ret = new JSObject();
        ret.put("sha1", activity != null ? getSigningSha1Hex(activity) : "");
        call.resolve(ret);
    }

    @SuppressWarnings("deprecation")
    private static String getSigningSha1Hex(Context context) {
        try {
            PackageManager pm = context.getPackageManager();
            String packageName = context.getPackageName();
            Signature[] signatures = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo info = pm.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES);
                if (info.signingInfo != null) {
                    signatures = info.signingInfo.hasMultipleSigners()
                            ? info.signingInfo.getApkContentsSigners()
                            : info.signingInfo.getSigningCertificateHistory();
                }
            } else {
                PackageInfo info = pm.getPackageInfo(packageName, PackageManager.GET_SIGNATURES);
                signatures = info.signatures;
            }
            if (signatures == null || signatures.length == 0) {
                return "";
            }
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest(signatures[0].toByteArray());
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < digest.length; i++) {
                if (i > 0) sb.append(":");
                sb.append(String.format("%02X", digest[i]));
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }
}
