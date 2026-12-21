import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  saveCachedAuthProfile,
  getCachedAuthProfile,
  clearCachedAuthProfile,
  consumeGoogleWelcomeNotice,
  isExplicitlySignedOut,
  setExplicitSignedOut,
  OWNER_EMAIL,
} from '../src/services/firebase';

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

test('1. Offline auth cache persists full profile including photoURL and clears cleanly on sign-out', () => {
  installMemoryStorage();
  assert.equal(getCachedAuthProfile(), null);

  saveCachedAuthProfile({
    uid: 'uid_user_123',
    email: 'cashier@example.com',
    displayName: 'أحمد الكاشير',
    photoURL: 'https://example.com/avatar.png',
    isOwner: false,
    role: 'user',
    lastVerifiedAt: 1234567890,
  });

  const cached = getCachedAuthProfile();
  assert.ok(cached);
  assert.equal(cached.uid, 'uid_user_123');
  assert.equal(cached.email, 'cashier@example.com');
  assert.equal(cached.displayName, 'أحمد الكاشير');
  assert.equal(cached.photoURL, 'https://example.com/avatar.png');
  assert.equal(cached.isOwner, false);
  assert.equal(cached.role, 'user');
  assert.equal(cached.lastVerifiedAt, 1234567890);

  clearCachedAuthProfile();
  assert.equal(getCachedAuthProfile(), null);
});

test('2. Legacy v1 offline auth keys migrate transparently to v2 profile', () => {
  const store = installMemoryStorage();
  store.set('__cached_auth_email__', OWNER_EMAIL);
  store.set('__cached_auth_uid__', 'owner_uid_1');
  store.set('__cached_auth_name__', 'عزام');

  const migrated = getCachedAuthProfile();
  assert.ok(migrated);
  assert.equal(migrated.uid, 'owner_uid_1');
  assert.equal(migrated.email, OWNER_EMAIL);
  assert.equal(migrated.isOwner, true);
  assert.equal(migrated.role, 'owner');
  assert.ok(store.has('__cached_auth_profile_v2__'));
});

test('3. Security and reliability regression checks for firebase.ts and main.tsx', () => {
  const root = process.cwd();
  const firebaseSrc = fs.readFileSync(path.join(root, 'src/services/firebase.ts'), 'utf8');
  assert.ok(firebaseSrc.includes('indexedDBLocalPersistence'), 'Firebase Auth must configure indexedDBLocalPersistence');
  assert.ok(firebaseSrc.includes('browserLocalPersistence'), 'Firebase Auth must include browserLocalPersistence fallback');
  assert.ok(firebaseSrc.includes('signInWithPopup(auth, provider, browserPopupRedirectResolver)'), 'signInWithPopup must pass browserPopupRedirectResolver explicitly');
  assert.ok(firebaseSrc.includes('getRedirectResult(auth, browserPopupRedirectResolver)'), 'getRedirectResult must pass browserPopupRedirectResolver explicitly');
  assert.ok(firebaseSrc.includes('if (!redirectInFlight'), 'checkAndProcessRedirectResult must skip passive startup iframe polling');
  assert.ok(!firebaseSrc.includes('popupRedirectResolver: browserPopupRedirectResolver'), 'initializeAuth must not eagerly initialize hidden auth iframe');
  assert.ok(firebaseSrc.includes('if (!isExplicitlySignedOut() && cached)'), 'subscribeToAuth must preserve cached account unless user explicitly signed out');
  assert.ok(!firebaseSrc.includes('LIC-270F-GR8B-679A8BD1-ZVMU'), 'Hardcoded license key must be removed from firebase.ts');
  assert.ok(!firebaseSrc.includes('GR-8BJB-3SQQ-ZVMU'), 'Hardcoded owner device doc must be removed from firebase.ts');

  const mainSrc = fs.readFileSync(path.join(root, 'src/main.tsx'), 'utf8');
  assert.ok(!mainSrc.includes("code.includes('auth/')"), 'Global unhandledrejection must not swallow all auth/ errors');
});

test('4. Google welcome notice fires strictly once per account UID and explicit sign-out persists', () => {
  installMemoryStorage();
  setExplicitSignedOut(false);
  assert.equal(isExplicitlySignedOut(), false);
  setExplicitSignedOut(true);
  assert.equal(isExplicitlySignedOut(), true);
  setExplicitSignedOut(false);
  assert.equal(isExplicitlySignedOut(), false);

  assert.equal(consumeGoogleWelcomeNotice('uid_alpha'), true);
  assert.equal(consumeGoogleWelcomeNotice('uid_alpha'), false);
  assert.equal(consumeGoogleWelcomeNotice('uid_beta'), true);
  assert.equal(consumeGoogleWelcomeNotice('uid_beta'), false);
  assert.equal(consumeGoogleWelcomeNotice(''), false);
});

test('5. Google Sign-In never auto-links or auto-publishes a workspace until the user clicks the link button', () => {
  const root = process.cwd();
  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

  const handleGoogleStart = appSrc.indexOf('const handleGoogleSignIn = async () => {');
  const handleGoogleEnd = appSrc.indexOf('const handleGoogleSignOut = async () => {');
  assert.ok(handleGoogleStart !== -1 && handleGoogleEnd > handleGoogleStart);
  const handleGoogleBody = appSrc.slice(handleGoogleStart, handleGoogleEnd);
  assert.ok(!handleGoogleBody.includes('publishPrimaryWorkspaceToCloud'), 'handleGoogleSignIn must not auto-publish workspace');

  const subscribeStart = appSrc.indexOf('const unsubscribe = subscribeToAuth(');
  const subscribeEnd = appSrc.indexOf('// Ensure owner device auto-activation runs once');
  assert.ok(subscribeStart !== -1 && subscribeEnd > subscribeStart);
  const subscribeBody = appSrc.slice(subscribeStart, subscribeEnd);
  assert.ok(!subscribeBody.includes('syncWorkspaceByGoogleUser'), 'subscribeToAuth must not auto-link existing workspace');

  for (const rel of [
    'src/features/settings/SettingsView.tsx',
    'src/components/modals/GoogleAccountModal.tsx',
    'src/features/security/SecurityTeamView.tsx',
    'src/components/modals/PermissionsConfigModal.tsx',
  ]) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.ok(content.includes('الربط بمساحة العمل وتوليد الكود'), `${rel} must display explicit workspace link button label`);
  }
});

