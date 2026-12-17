# Security Summary

Following a full codebase audit of the Smart Accounting POS System (React 19 + Vite + TypeScript + Dexie + Express + Capacitor 8 Android + Firebase Firestore), verified critical and high-severity vulnerabilities were remediated while preserving full offline POS operation, Google Sign-In, legacy salted/unsalted credential migration, and employee `WS-XXXXXX` workspace access.

## Verified Findings Fixed
1. **Removed Hardcoded Owner Passcodes (`src/utils/licensing.ts`, `src/App.tsx`, `server.ts`, `.env.example`)**:
   - Eliminated client-embedded owner master passcodes (`2525`, `0025`, `azamfahd25`, etc.) and hardcoded email spoofing in `handleOwnerPasscodeSubmit`.
   - Replaced with `verifyOwnerMasterPasscodeServer()` calling rate-limited `POST /api/owner/verify-passcode`, validated server-side via timing-safe SHA-256 comparison against `process.env.OWNER_MASTER_PASSCODE` (returning `503` when unset).
2. **Upgraded Secret Hashing & Added Persistent Brute-Force Lockout (`src/utils/licensing.ts`, `src/App.tsx`, `AppLockScreen.tsx`, `PinVerificationModal.tsx`, `PermissionsConfigModal.tsx`)**:
   - Upgraded `hashSecretSalted` to **PBKDF2-HMAC-SHA256** (`100,000` iterations, 16-byte random salt, 256-bit key) with constant-time verification and backward compatibility for legacy hashes.
   - Added persistent lockout (`getPinLockoutState`, `recordPinFailure`, `resetPinFailures`: 30s at 5 failures, 120s at 7, 300s at 10) across `AppLockScreen`, `PinVerificationModal`, `PermissionsConfigModal`, and the global keyboard PIN listener in `App.tsx`.
   - Raised minimum new admin PIN configuration length in `PermissionsConfigModal` from 2 to 4 characters.
3. **Trial Reset Guard (`src/utils/licensing.ts`, `src/App.tsx`)**:
   - Added `trialConsumed` tracking across both local storage and isolated IndexedDB vault (`active_vault`) so `resetTrialPeriod()` refuses re-granting free trials once already used or expired.
4. **Authenticated & Hardened Express Endpoints (`server.ts`, `src/App.tsx`)**:
   - Protected `/api/backup/status`, `GET /api/backup`, and `POST /api/backup` with `requireBackupAuth` (verifying Firebase ID tokens against Google Identity Toolkit `accounts:lookup`, `X-Backup-Secret`, or server-issued HMAC `X-Owner-Session`).
   - Replaced permissive `cors()` with an explicit origin allowlist, added `X-Content-Type-Options: nosniff` and `X-Frame-Options: SAMEORIGIN`, and sanitized `POST /api/export/download` filenames and active web MIME types.
   - Updated `App.tsx` backup calls to attach `Authorization: Bearer <idToken>` / `X-Owner-Session` and redact `pin_hash`, `password_hash`, and `adminPin` from plaintext disk/JSON backups.
5. **Tightened Firestore Security Rules & Eliminated Sub-User Enumeration (`firestore.rules`, `src/services/workspaceCloud.ts`)**:
   - Blocked unauthenticated collection `list` on `workspaces/{id}/sub_users`, `sub_user_logins`, and `linked_devices` (`allow list: if isWorkspaceOwner(workspaceId)`).
   - Added `sub_user_logins/{username}` for non-enumerable O(1) employee `getDoc` login verification.
   - Enforced `isActiveLinkedDevice(workspaceId, request.resource.data.sourceDeviceId)` on branch `create`/`update` operations in `vouchers`, `cash_box_transfers`, `stock_transfers`, and `sync_ledger`, restricted `delete` to `isWorkspaceOwner(workspaceId)`, blocked non-owner approval tampering, and prevented hijacking `workspace_directory` or resetting approved `activation_requests`.
6. **Android Least-Privilege Manifest & Network Security (`android/.../AndroidManifest.xml`, `MainActivity.java`, `res/xml/network_security_config.xml`, `SettingsView.tsx`)**:
   - Removed unused permissions (`READ_CONTACTS`, `WRITE_CONTACTS`, `RECORD_AUDIO`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `BLUETOOTH*`, `READ_MEDIA_*`, `MANAGE_EXTERNAL_STORAGE`, `READ/WRITE_EXTERNAL_STORAGE`) from both `AndroidManifest.xml` and `MainActivity.java`.
   - Disabled Android cloud/USB auto-backup (`android:allowBackup="false"`), removed `requestLegacyExternalStorage`, and replaced global `usesCleartextTraffic="true"` with `networkSecurityConfig` allowing cleartext only for local loopback hosts.
7. **Atomic Stock Deduction, Double-Submit Lock, XSS Escaping & PIN Export Redaction (`src/App.tsx`, `src/utils/sanitize.ts`, `printUtils.ts`, `SmartAnalytics.tsx`, `ExpiryReportModal.tsx`, `NoteDetailsModal.tsx`, `dataSanitizer.ts`, `encryptedBackup.ts`, `accounting.ts`)**:
   - Guarded `handleCheckout` with `isCheckingOutRef` and enforced inside-transaction stock/quota checks so concurrent or excessive sales roll back atomically without negative stock.
   - Escaped all dynamic values via `escapeHtml()` before print/PDF HTML interpolation and removed raw DOM `innerHTML` print fallback injection in `printUtils.ts`.
   - Redacted `pin_hash` / `password_hash` in unencrypted Excel/JSON exports while preserving full restore inside AES-GCM encrypted `.smartpos.json` containers.
   - Replaced UTC `toISOString().split('T')[0]` business date checks with local-timezone `getLocalDateString()`.
8. **Zero-Trust Firestore Authentication, Member-Scoped Reads & Device Approval Gate (`firestore.rules`, `firebase-blueprint.json`, `src/services/firebase.ts`, `src/services/workspaceCloud.ts`, `src/App.tsx`, `src/features/security/SecurityTeamView.tsx`, `src/components/modals/PermissionsConfigModal.tsx`, `src/features/settings/SettingsView.tsx`)**:
   - Eliminated unauthenticated `get` exposure across `activation_requests/{deviceId}` (now gated strictly by `isOwner() || (isSignedIn() && requesterUid == request.auth.uid)`), `workspace_directory/{workspaceCode}` (`isSignedIn()`), and `workspaces/{workspaceId}` (`isWorkspaceOwner || isWorkspaceMember`).
   - Added global default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) and isolated `sub_user_logins/{username}` credential hashes (`passwordHash`/`pinHash`) exclusively to `isWorkspaceOwner(workspaceId)`.
   - Replaced unauthenticated self-registration in `linked_devices/{deviceId}` with an authenticated membership and approval workflow (`member_uids/{uid}`, owner-managed `authorized_emails/{email}` pre-invites, and `join_requests/{uid}` with live auto-join completion once approved by the workspace manager).
   - Bound `isActiveLinkedDevice(workspaceId, devId)` strictly to `authorizedUid == request.auth.uid && isApproved == true && isBlocked != true`, and enforced branch voucher/transfer `approval_status` rules at the database boundary.
   - Deployed updated security rules directly to Firebase project `smart-account20`.

## Dependency Audit Notes (`npm audit --omit=dev --json`)
- Executed read-only audit (`45` advisories in transitive/sheet dependencies, notably `xlsx` `<0.20.2` Prototype Pollution/ReDoS with `fixAvailable: false` on npm). Excel parsing and generation remain isolated behind lazy imports (`xlsx`) for explicit user-triggered local spreadsheets only.

## PoC Verification
1. **Security & Business Logic Unit Tests (`npx tsx --test tests/*.test.ts`)**:
   - Verified PBKDF2-HMAC-SHA256 (`pbkdf2:100000:...`) random salting + verification and legacy SHA-256 fallback compatibility.
   - Confirmed `verifyOwnerMasterPasscode` rejects all previously hardcoded secrets (`2525`, `azamfahd25`, etc.).
   - Confirmed 5 failed PIN checks trigger `getPinLockoutState().isLockedOut === true` cooldown and `resetPinFailures` restores normal state.
   - Confirmed `resetTrialPeriod()` refuses second invocation once consumed (`reason: 'already_consumed'`).
   - Confirmed `escapeHtml('<img src=x onerror="alert(1)"><script>steal()</script>')` neutralizes active HTML/attribute characters.
   - Confirmed `AndroidManifest.xml` omits prohibited/unused permissions and enables `allowBackup="false"` + `networkSecurityConfig`.
   - Confirmed `firestore.rules` restricts `list` on `sub_users` and validates `isActiveLinkedDevice` on ledger writes.
   - Confirmed `firestore.rules` eliminates public `allow get: if true;` exposure, isolates `sub_user_logins` to owners, enforces `isWorkspaceMember(workspaceId)` and `authorizedUid == request.auth.uid`, and rejects unauthenticated `resolveWorkspaceByCode` / `submitActivationRequest` calls (`39/39` unit tests passing).
2. **TypeScript, Build & Live Rules Deployment Verification**:
   - Verified clean compilation via `npm run lint` (`tsc --noEmit`), production bundle build (`npm run build`), and live Firestore rules deployment to project `smart-account20`.
