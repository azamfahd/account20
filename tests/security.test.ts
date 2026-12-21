import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  hashSecretSalted,
  verifySaltedSecret,
  verifyOwnerMasterPasscode,
  getPinLockoutState,
  recordPinFailure,
  resetPinFailures,
  resetTrialPeriod,
} from '../src/utils/licensing';
import { escapeHtml, getLocalDateString } from '../src/utils/sanitize';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
  return store;
}

test('1. hashSecretSalted produces PBKDF2-HMAC-SHA256 hashes and verifies constant-time', async () => {
  const pin = '849201';
  const hash1 = await hashSecretSalted(pin);
  const hash2 = await hashSecretSalted(pin);

  assert.ok(hash1.startsWith('pbkdf2:100000:'), `Expected PBKDF2 prefix, got ${hash1}`);
  assert.notEqual(hash1, hash2, 'Different random salts must yield different hashes');
  assert.equal(await verifySaltedSecret(pin, hash1), true);
  assert.equal(await verifySaltedSecret('000000', hash1), false);
});

test('2. verifySaltedSecret maintains backward compatibility with legacy salted and unsalted SHA-256', async () => {
  // Legacy unsalted SHA-256 of "1234"
  const sha1234 = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';
  assert.equal(await verifySaltedSecret('1234', sha1234), true);
  assert.equal(await verifySaltedSecret('9999', sha1234), false);
});

test('3. Hardcoded owner master passcodes are rejected client-side', () => {
  const legacyPasscodes = ['2525', '0025', 'azamfahd25', 'azam2525', 'master2525', ''];
  for (const code of legacyPasscodes) {
    assert.equal(verifyOwnerMasterPasscode(code), false, `Must reject ${code}`);
  }
});

test('4. Persistent PIN lockout enforces exponential cooldown after 5 failed attempts', () => {
  installMemoryStorage();
  resetPinFailures('admin_pin');

  for (let i = 0; i < 4; i++) {
    const state = recordPinFailure('admin_pin');
    assert.equal(state.isLockedOut, false);
  }

  const fifth = recordPinFailure('admin_pin');
  assert.equal(fifth.isLockedOut, true);
  assert.ok(fifth.remainingSeconds >= 25 && fifth.remainingSeconds <= 30);

  const check = getPinLockoutState('admin_pin');
  assert.equal(check.isLockedOut, true);

  resetPinFailures('admin_pin');
  assert.equal(getPinLockoutState('admin_pin').isLockedOut, false);
});

test('5. Trial period cannot be infinitely reset once consumed', () => {
  installMemoryStorage();
  const first = resetTrialPeriod();
  assert.equal(first.success, true);

  const second = resetTrialPeriod();
  assert.equal(second.success, false);
  assert.equal(second.reason, 'already_consumed');
});

test('6. escapeHtml neutralizes XSS vectors in print and PDF templates', () => {
  const payload = '<img src=x onerror="alert(1)"><script>steal()</script>';
  const escaped = escapeHtml(payload);
  assert.ok(!escaped.includes('<'), 'Angle brackets must be escaped');
  assert.ok(!escaped.includes('>'), 'Angle brackets must be escaped');
  assert.ok(!escaped.includes('"'), 'Double quotes must be escaped');
  assert.ok(escaped.includes('&lt;script&gt;'));
});

test('7. getLocalDateString formats YYYY-MM-DD in local calendar time', () => {
  const d = new Date(2026, 11, 5, 23, 55, 0);
  assert.equal(getLocalDateString(d), '2026-12-05');
});

test('8. AndroidManifest and Firestore rules adhere to least-privilege baselines', () => {
  const root = process.cwd();
  const manifest = fs.readFileSync(path.join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.ok(manifest.includes('android:allowBackup="false"'));
  assert.ok(manifest.includes('android:networkSecurityConfig="@xml/network_security_config"'));
  for (const forbidden of [
    'READ_CONTACTS',
    'WRITE_CONTACTS',
    'RECORD_AUDIO',
    'ACCESS_FINE_LOCATION',
    'MANAGE_EXTERNAL_STORAGE',
    'READ_MEDIA_IMAGES',
  ]) {
    assert.ok(!manifest.includes(forbidden), `Forbidden unused permission present: ${forbidden}`);
  }

  const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  assert.ok(rules.includes('allow list: if isWorkspaceOwner(workspaceId);'));
  assert.ok(rules.includes('isActiveLinkedDevice'));
  assert.ok(!rules.includes("allow write: if isWorkspaceOwner(workspaceId) || ("));

  // Defect #1 Hardening Regression Checks (Zero-Trust Firestore Rules)
  assert.ok(!rules.includes('allow get: if true;'), 'Public unauthenticated get: if true must not exist on sensitive collections');
  assert.ok(rules.includes('isWorkspaceMember(workspaceId)'), 'Workspace data must require explicit workspace membership');
  assert.ok(rules.includes('match /member_uids/{memberUid}'), 'Explicit member_uids subcollection must exist');
  assert.ok(rules.includes('match /authorized_emails/{memberEmail}'), 'Owner-managed authorized_emails subcollection must exist');
  assert.ok(rules.includes('match /join_requests/{requesterUid}'), 'Approval-gated join_requests subcollection must exist');
  assert.ok(
    rules.includes('match /sub_user_logins/{username}') && rules.includes('allow read: if isWorkspaceOwner(workspaceId);'),
    'sub_user_logins credential hashes must be strictly Owner-only'
  );
  assert.ok(
    rules.includes("authorizedUid == request.auth.uid"),
    'linked_devices must bind device identity strictly to authenticated UID'
  );
});

test('9. Unauthenticated cloud calls fail closed without network leakage', async () => {
  const { resolveWorkspaceByCode, PendingWorkspaceApprovalError } = await import('../src/services/workspaceCloud');
  const { submitActivationRequest } = await import('../src/services/firebase');

  await assert.rejects(
    () => resolveWorkspaceByCode('WS-8F2K9A'),
    /Google/,
    'resolveWorkspaceByCode must reject when Firebase Auth currentUser is absent'
  );

  await assert.rejects(
    () => submitActivationRequest('DEV-TEST-001', 'Test Store', '777000111', 'initial', 365),
    /Google/,
    'submitActivationRequest must reject when Firebase Auth currentUser is absent'
  );

  const err = new PendingWorkspaceApprovalError({
    workspaceId: 'ws_1',
    workspaceCode: 'WS-123456',
    requesterUid: 'uid_abc',
    storeName: 'متجر الاختبار'
  });
  assert.equal(err.name, 'PendingWorkspaceApprovalError');
  assert.equal(err.workspaceCode, 'WS-123456');
});

test('10. issued_licenses Firestore rules lock issuance and listing strictly to Owner', () => {
  const root = process.cwd();
  const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');

  assert.ok(rules.includes('function isValidIssuedLicense(data, deviceId)'), 'Schema validator for issued_licenses must exist');
  assert.ok(rules.includes('match /issued_licenses/{deviceId}'), 'issued_licenses collection rule must exist');

  const blockStart = rules.indexOf('match /issued_licenses/{deviceId}');
  const block = rules.slice(blockStart, blockStart + 420);
  assert.ok(block.includes('allow list: if isOwner();'), 'Listing issued licenses must be strictly Owner-only');
  assert.ok(block.includes('allow create, update: if isOwner()'), 'Creating/updating issued licenses must be strictly Owner-only');
  assert.ok(block.includes('allow delete: if isOwner();'), 'Deleting issued licenses must be strictly Owner-only');
  assert.ok(block.includes('isValidIssuedLicense(incoming(), deviceId)'), 'Writes must enforce isValidIssuedLicense');
});

test('11. Manual license key entry, WhatsApp activation requests, Owner key generator, and passcode bypass UI are completely removed', () => {
  const root = process.cwd();
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const settingsSrc = fs.readFileSync(path.join(root, 'src/features/settings/SettingsView.tsx'), 'utf8');
  const ownerModalSrc = fs.readFileSync(path.join(root, 'src/components/modals/OwnerDashboardModal.tsx'), 'utf8');
  const firebaseSrc = fs.readFileSync(path.join(root, 'src/services/firebase.ts'), 'utf8');

  assert.ok(!appSrc.includes('handleLockScreenActivateKey'), 'Lock screen manual key handler must be removed');
  assert.ok(!appSrc.includes('showLockKeyInput'), 'Lock screen manual key toggle must be removed');
  assert.ok(!appSrc.includes('طلب التفعيل الفوري (واتساب)'), 'Lock screen WhatsApp activation request button must be removed');
  assert.ok(!appSrc.includes('activateLicenseInVault(key, false)'), 'Unverified offline manual activation must not exist');
  assert.ok(!appSrc.includes('دخول المالك المعتمد'), 'Manual passcode bypass button must be removed from Lock Screen');
  assert.ok(!appSrc.includes('showOwnerPasscodeModal'), 'Dead owner passcode modal must be removed');
  assert.ok(!appSrc.includes('handleDeactivateApp'), 'Dead manual deactivate handler must be removed');
  assert.ok(!appSrc.includes('!isSuperOwnerUser && !authenticatedUser)'), 'Lock screen must NOT bypass activation check for any signed-in Google user');
  assert.ok(!settingsSrc.includes('LIC-XXXX-...'), 'Settings manual license key placeholder must be removed');
  assert.ok(!settingsSrc.includes('المفتاح الصادر:'), 'Settings raw license key exposure must be removed');
  assert.ok(!ownerModalSrc.includes("activeTab === 'generator'"), 'Owner Dashboard manual key generator tab must be removed');
  assert.ok(!ownerModalSrc.includes('توليد مفتاح الترخيص'), 'Owner Dashboard manual key generator button must be removed');
  assert.ok(!firebaseSrc.includes('verifyManualLicenseWithCloud'), 'Dead manual key verification helper must be removed');
  assert.ok(!firebaseSrc.includes('registerIssuedLicenseInCloud'), 'Dead manual key registration helper must be removed');
});

test('12. Store Owner suspension cascades to workspaces and workspace_directory with server anti-bypass rules & live branch reason display', () => {
  const root = process.cwd();
  const firebaseSrc = fs.readFileSync(path.join(root, 'src/services/firebase.ts'), 'utf8');
  const workspaceSrc = fs.readFileSync(path.join(root, 'src/services/workspaceCloud.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const rulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');

  // Cascading approve/reject sync in firebase.ts
  assert.ok(firebaseSrc.includes('buildWorkspaceIdForDevice'), 'firebase.ts must resolve Store Owner workspaceId from deviceId');
  assert.ok(firebaseSrc.includes('suspendReason: cleanReason'), 'rejectRequestInCloud must persist suspendReason');
  assert.ok(firebaseSrc.includes("doc(cloudDb, 'workspace_directory', wsCode)"), 'approve/reject must cascade to workspace_directory');

  // Server-side anti-bypass rules and client pre-publish check
  assert.ok(rulesSrc.includes('function isDeviceLicenseNotRevoked(deviceId)'), 'firestore.rules must prevent revoked Store Owners from recreating workspaces');
  assert.ok(rulesSrc.includes('existing().isActive == true'), 'firestore.rules must prevent suspended Store Owners from self-reactivating workspaces');
  assert.ok(workspaceSrc.includes("issued_licenses"), 'publishPrimaryWorkspaceToCloud must check issued_licenses revocation before publishing');

  // Branch/employee verification & real-time listener surface exact suspendReason
  assert.ok(workspaceSrc.includes('export function subscribeToWorkspaceDirectoryStatus'), 'workspaceCloud.ts must export real-time directory status listener');
  assert.ok(workspaceSrc.includes('dirData.suspendReason'), 'workspaceCloud.ts must display suspendReason on join and verify');

  // App.tsx wires real-time listener and renders persistent suspension reason banner on Lock Screen
  assert.ok(appSrc.includes('subscribeToWorkspaceDirectoryStatus(workspaceEntitlement.workspaceCode'), 'App.tsx must listen to workspace_directory status live');
  assert.ok(appSrc.includes('workspaceSuspensionReason'), 'App.tsx must render persistent workspaceSuspensionReason on Lock Screen');
});

