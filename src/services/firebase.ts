import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  doc, 
  setDoc, 
  getDoc, 
  getDocs,
  updateDoc,
  deleteDoc, 
  onSnapshot, 
  collection, 
  query, 
  setLogLevel
} from 'firebase/firestore';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  signInWithPopup,
  signInWithRedirect,
  signInWithCredential,
  getRedirectResult,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  type User
} from 'firebase/auth';
import { Capacitor, registerPlugin } from '@capacitor/core';
import firebaseConfig from '../../firebase-applet-config.json';

interface NativeGoogleAuthResult {
  idToken: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
}

interface NativeGoogleAuthPlugin {
  signIn(options?: { webClientId?: string }): Promise<NativeGoogleAuthResult>;
  signOut(): Promise<void>;
  getSigningSha1(): Promise<{ sha1: string }>;
}

const NativeGoogleAuth = registerPlugin<NativeGoogleAuthPlugin>('NativeGoogleAuth');
const ANDROID_WEB_CLIENT_ID = '215196388756-amn359v7k8tfa50q26kqjtophqcidii3.apps.googleusercontent.com';

// Suppress non-critical connection retry warnings in offline/sandbox environments
try {
  setLogLevel('silent');
} catch {
  // Ignore if log level setting fails in some environments
}

// Initialize Firebase App safely
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with persistent local offline cache + long polling fallback
let cloudDbInstance;
const dbId = firebaseConfig.firestoreDatabaseId || "(default)";
try {
  cloudDbInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    experimentalForceLongPolling: true,
    ignoreUndefinedProperties: true
  }, dbId);
} catch {
  try {
    cloudDbInstance = initializeFirestore(app, {
      localCache: memoryLocalCache(),
      experimentalForceLongPolling: true,
      ignoreUndefinedProperties: true
    }, dbId);
  } catch {
    cloudDbInstance = getFirestore(app, dbId);
  }
}

export const firebaseApp = app;
export const cloudDb = cloudDbInstance;
export const CLOUD_PROJECT_ID = firebaseConfig.projectId;
export const CLOUD_DATABASE_ID = firebaseConfig.firestoreDatabaseId || "(default)";

let appCheckInstance: any = null;
let appCheckInitPromise: Promise<any> | null = null;

/**
 * Lazily initializes Firebase App Check on web when VITE_RECAPTCHA_SITE_KEY is configured.
 * Supports reCAPTCHA v3 (default) or reCAPTCHA Enterprise via VITE_RECAPTCHA_PROVIDER.
 * Never throws or blocks offline startup when no site key is configured.
 */
export async function ensureFirebaseAppCheck(): Promise<any> {
  if (appCheckInstance) return appCheckInstance;
  if (appCheckInitPromise) return appCheckInitPromise;
  if (typeof window === 'undefined') return null;

  const siteKey = String((import.meta as any)?.env?.VITE_RECAPTCHA_SITE_KEY || '').trim();
  if (!siteKey) return null;

  const providerMode = String((import.meta as any)?.env?.VITE_RECAPTCHA_PROVIDER || 'v3')
    .trim()
    .toLowerCase();

  appCheckInitPromise = (async () => {
    try {
      const {
        initializeAppCheck,
        ReCaptchaV3Provider,
        ReCaptchaEnterpriseProvider
      } = await import('firebase/app-check');

      const provider =
        providerMode === 'enterprise'
          ? new ReCaptchaEnterpriseProvider(siteKey)
          : new ReCaptchaV3Provider(siteKey);

      appCheckInstance = initializeAppCheck(app, {
        provider,
        isTokenAutoRefreshEnabled: true
      });
      return appCheckInstance;
    } catch (err) {
      console.warn('Firebase App Check initialization skipped:', err);
      return null;
    }
  })();

  return appCheckInitPromise;
}

if (typeof window !== 'undefined' && String((import.meta as any)?.env?.VITE_RECAPTCHA_SITE_KEY || '').trim()) {
  void ensureFirebaseAppCheck();
}

// Safe / Lazy Firebase Auth initialization with explicit persistent storage (IndexedDB -> localStorage)
let authInstance: any = null;
export function getCloudAuth(): any {
  if (!authInstance) {
    try {
      authInstance = initializeAuth(app, {
        persistence: [indexedDBLocalPersistence, browserLocalPersistence]
      });
    } catch {
      try {
        authInstance = getAuth(app);
      } catch (e) {
        console.warn("Firebase Auth initialization warning:", e);
      }
    }
  }
  return authInstance;
}

const CACHED_AUTH_PROFILE_KEY = '__cached_auth_profile_v2__';
const EXPLICIT_SIGNED_OUT_KEY = '__explicit_signed_out_v1__';
const LEGACY_CACHED_EMAIL_KEY = '__cached_auth_email__';
const LEGACY_CACHED_UID_KEY = '__cached_auth_uid__';
const LEGACY_CACHED_NAME_KEY = '__cached_auth_name__';
const ROLE_VERIFY_TTL_MS = 15 * 60 * 1000; // 15 minutes
const LAST_LOGIN_WRITE_THROTTLE_MS = 60 * 60 * 1000; // 1 hour

export interface CachedAuthProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  isOwner: boolean;
  role: 'owner' | 'user';
  savedAt: number;
  lastVerifiedAt: number;
}

let explicitSignOutInProgress = false;

export function isExplicitlySignedOut(): boolean {
  try {
    if (typeof localStorage === 'undefined') return explicitSignOutInProgress;
    return explicitSignOutInProgress || localStorage.getItem(EXPLICIT_SIGNED_OUT_KEY) === '1';
  } catch {
    return explicitSignOutInProgress;
  }
}

export function setExplicitSignedOut(flag: boolean): void {
  explicitSignOutInProgress = flag;
  try {
    if (typeof localStorage === 'undefined') return;
    if (flag) {
      localStorage.setItem(EXPLICIT_SIGNED_OUT_KEY, '1');
    } else {
      localStorage.removeItem(EXPLICIT_SIGNED_OUT_KEY);
    }
  } catch {}
}

export function getCachedAuthProfile(): CachedAuthProfile | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CACHED_AUTH_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CachedAuthProfile>;
      if (parsed && typeof parsed.uid === 'string' && parsed.uid.trim() && typeof parsed.email === 'string') {
        const isOwner = Boolean(parsed.isOwner || isSuperOwner(parsed.email));
        return {
          uid: parsed.uid,
          email: parsed.email,
          displayName: parsed.displayName || 'مستخدم Google',
          photoURL: parsed.photoURL || '',
          isOwner,
          role: isOwner ? 'owner' : 'user',
          savedAt: Number(parsed.savedAt) || Date.now(),
          lastVerifiedAt: Number(parsed.lastVerifiedAt) || 0
        };
      }
    }
    // Migrate legacy v1 keys transparently so existing users stay signed in offline
    const legacyEmail = localStorage.getItem(LEGACY_CACHED_EMAIL_KEY);
    if (legacyEmail && legacyEmail.trim()) {
      const ownerFlag = isSuperOwner(legacyEmail);
      const migrated: CachedAuthProfile = {
        uid: localStorage.getItem(LEGACY_CACHED_UID_KEY) || 'cached_uid',
        email: legacyEmail.trim(),
        displayName: localStorage.getItem(LEGACY_CACHED_NAME_KEY) || 'مستخدم Google',
        photoURL: '',
        isOwner: ownerFlag,
        role: ownerFlag ? 'owner' : 'user',
        savedAt: Date.now(),
        lastVerifiedAt: 0
      };
      localStorage.setItem(CACHED_AUTH_PROFILE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {}
  return null;
}

export function saveCachedAuthProfile(profile: Partial<CachedAuthProfile> & { uid: string; email: string }): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const existing = getCachedAuthProfile();
    const sameUser = existing && existing.uid === profile.uid;
    const effectiveEmail = (profile.email || (sameUser ? existing.email : '')).trim();
    const isOwner = Boolean(isSuperOwner(effectiveEmail) || profile.isOwner);
    const next: CachedAuthProfile = {
      uid: profile.uid,
      email: effectiveEmail,
      displayName: profile.displayName || (sameUser ? existing.displayName : '') || 'مستخدم Google',
      photoURL: profile.photoURL ?? (sameUser ? existing.photoURL : '') ?? '',
      isOwner,
      role: isOwner ? 'owner' : 'user',
      savedAt: Date.now(),
      lastVerifiedAt: profile.lastVerifiedAt !== undefined ? profile.lastVerifiedAt : (sameUser ? existing.lastVerifiedAt : 0)
    };
    localStorage.setItem(CACHED_AUTH_PROFILE_KEY, JSON.stringify(next));
    // Clean legacy keys once v2 is stored
    localStorage.removeItem(LEGACY_CACHED_EMAIL_KEY);
    localStorage.removeItem(LEGACY_CACHED_UID_KEY);
    localStorage.removeItem(LEGACY_CACHED_NAME_KEY);
  } catch {}
}

export function clearCachedAuthProfile(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(CACHED_AUTH_PROFILE_KEY);
    localStorage.removeItem(LEGACY_CACHED_EMAIL_KEY);
    localStorage.removeItem(LEGACY_CACHED_UID_KEY);
    localStorage.removeItem(LEGACY_CACHED_NAME_KEY);
  } catch {}
}

const GOOGLE_WELCOME_SHOWN_KEY = 'has_shown_google_welcome_uids_v1';

/**
 * Returns true strictly ONCE per Google account UID (on first-ever Google sign-in),
 * and records it persistently in localStorage so reopening or reconnecting never repeats the welcome message.
 */
export function consumeGoogleWelcomeNotice(uid?: string | null): boolean {
  const key = (uid || '').trim();
  if (!key) return false;
  try {
    if (typeof localStorage === 'undefined') return false;
    const raw = localStorage.getItem(GOOGLE_WELCOME_SHOWN_KEY);
    const parsed: string[] = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    if (list.includes(key)) {
      return false;
    }
    list.push(key);
    localStorage.setItem(GOOGLE_WELCOME_SHOWN_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

function buildCachedUserStub(cached: CachedAuthProfile): any {
  return {
    uid: cached.uid,
    email: cached.email,
    displayName: cached.displayName,
    photoURL: cached.photoURL || null,
    isOfflineCached: true
  };
}

export const OWNER_EMAIL = 'azamfahd25@gmail.com';

/**
 * Safely extracts a user's email from Firebase User, providerData, or fallback string.
 */
export function extractUserEmail(userOrEmail?: any, fallbackEmail?: string | null): string {
  if (!userOrEmail) return (fallbackEmail || '').trim();
  if (typeof userOrEmail === 'string') return userOrEmail.trim();
  if (typeof userOrEmail.resolvedEmail === 'string' && userOrEmail.resolvedEmail.trim()) {
    return userOrEmail.resolvedEmail.trim();
  }
  if (typeof userOrEmail.email === 'string' && userOrEmail.email.trim()) {
    return userOrEmail.email.trim();
  }
  if (Array.isArray(userOrEmail.providerData)) {
    for (const p of userOrEmail.providerData) {
      if (p && typeof p.email === 'string' && p.email.trim()) {
        return p.email.trim();
      }
    }
  }
  return (fallbackEmail || '').trim();
}

/**
 * Resolves user email including Firebase ID Token JWT claims (same claims used by Firestore Rules).
 */
export async function resolveUserEmailAsync(user: User | null | undefined, fallbackEmail?: string | null): Promise<string> {
  const syncEmail = extractUserEmail(user, fallbackEmail);
  if (syncEmail) return syncEmail;
  if (user && typeof user.getIdTokenResult === 'function') {
    try {
      const tokenRes = await user.getIdTokenResult();
      const claimEmail = tokenRes?.claims?.email;
      if (typeof claimEmail === 'string' && claimEmail.trim()) {
        return claimEmail.trim();
      }
    } catch {}
  }
  return '';
}

/**
 * Checks if a given email or Firebase User object is the system Super Owner
 */
export function isSuperOwner(emailOrUser?: string | any | null): boolean {
  const email = extractUserEmail(emailOrUser);
  if (!email) return false;
  return email.toLowerCase() === OWNER_EMAIL.toLowerCase();
}

/**
 * Verifies user role directly from Firestore Database (user_profiles collection)
 * Checks whether the account is registered as 'owner' or 'user' in the cloud database.
 */
export async function verifyUserRoleFromDatabase(
  user: User,
  fallbackEmail?: string | null
): Promise<{
  isOwner: boolean;
  role: 'owner' | 'user';
  profile: UserProfile | null;
  resolvedEmail: string;
}> {
  const resolvedEmail = await resolveUserEmailAsync(user, fallbackEmail);
  const isOwnerByEmail = isSuperOwner(resolvedEmail);

  // Short-circuit immediately when offline so startup never stalls waiting for Firestore timeouts
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const cached = getCachedAuthProfile();
    const effectiveEmail = resolvedEmail || (cached && cached.uid === user.uid ? cached.email : '');
    const offlineOwner = isSuperOwner(effectiveEmail);
    saveCachedAuthProfile({
      uid: user.uid,
      email: effectiveEmail,
      displayName: user.displayName || (cached && cached.uid === user.uid ? cached.displayName : 'مستخدم النظام'),
      photoURL: user.photoURL || (cached && cached.uid === user.uid ? cached.photoURL : ''),
      isOwner: offlineOwner,
      role: offlineOwner ? 'owner' : 'user'
    });
    return {
      isOwner: offlineOwner,
      role: offlineOwner ? 'owner' : 'user',
      profile: null,
      resolvedEmail: effectiveEmail
    };
  }

  try {
    const docRef = doc(cloudDb, 'user_profiles', user.uid);
    const docSnap = await getDoc(docRef);
    const nowIso = new Date().toISOString();

    let profile: UserProfile;
    let shouldWrite = false;
    if (docSnap.exists()) {
      const data = docSnap.data() as UserProfile;
      // SECURITY: Owner privilege MUST come strictly from verified Firebase Auth email claim, never mutable Firestore doc fields
      const isOwner = isOwnerByEmail;
      const effectiveEmail = resolvedEmail || '';
      const nextEmail = effectiveEmail || (isSuperOwner(data.email) ? '' : (data.email || ''));
      const nextDisplayName = user.displayName || data.displayName || 'مستخدم النظام';
      const nextPhotoURL = user.photoURL || data.photoURL || '';
      const nextRole: 'owner' | 'user' = isOwner ? 'owner' : 'user';
      const lastLoginMs = data.lastLoginAt ? new Date(data.lastLoginAt).getTime() : 0;
      const isLoginStale = !Number.isFinite(lastLoginMs) || (Date.now() - lastLoginMs) > LAST_LOGIN_WRITE_THROTTLE_MS;
      const identityChanged =
        data.email !== nextEmail ||
        data.displayName !== nextDisplayName ||
        (data.photoURL || '') !== nextPhotoURL ||
        Boolean(data.isOwner) !== isOwner ||
        data.role !== nextRole;

      profile = {
        ...data,
        uid: user.uid,
        email: nextEmail,
        displayName: nextDisplayName,
        photoURL: nextPhotoURL,
        isOwner,
        role: nextRole,
        lastLoginAt: isLoginStale ? nowIso : (data.lastLoginAt || nowIso),
        updatedAt: (identityChanged || isLoginStale) ? nowIso : (data.updatedAt || nowIso)
      };
      shouldWrite = identityChanged || isLoginStale;
    } else {
      profile = {
        uid: user.uid,
        displayName: user.displayName || 'مستخدم النظام',
        email: resolvedEmail,
        photoURL: user.photoURL || '',
        isOwner: isOwnerByEmail,
        role: isOwnerByEmail ? 'owner' : 'user',
        createdAt: nowIso,
        lastLoginAt: nowIso,
        updatedAt: nowIso
      };
      shouldWrite = true;
    }

    if (shouldWrite) {
      await setDoc(docRef, profile, { merge: true }).catch(() => {});
    }

    const effectiveResolvedEmail = resolvedEmail || profile.email;
    saveCachedAuthProfile({
      uid: user.uid,
      email: effectiveResolvedEmail,
      displayName: profile.displayName,
      photoURL: profile.photoURL || '',
      isOwner: isOwnerByEmail,
      role: isOwnerByEmail ? 'owner' : 'user',
      lastVerifiedAt: Date.now()
    });

    return {
      isOwner: isOwnerByEmail,
      role: isOwnerByEmail ? 'owner' : 'user',
      profile,
      resolvedEmail: effectiveResolvedEmail
    };
  } catch (err) {
    console.warn("verifyUserRoleFromDatabase error:", err);
    return {
      isOwner: isOwnerByEmail,
      role: isOwnerByEmail ? 'owner' : 'user',
      profile: null,
      resolvedEmail
    };
  }
}

/**
 * Signs in using Google Popup (with Redirect fallback) and verifies role from Firestore Database
 */
export async function signInWithGoogle(): Promise<{
  user: User;
  isOwner: boolean;
  role: 'owner' | 'user';
  profile: UserProfile | null;
  resolvedEmail: string;
}> {
  const auth = getCloudAuth();
  if (!auth) {
    throw new Error('خدمة المصادقة السحابية غير متوفرة حالياً.');
  }

  // 1. Native Android APK Path: Jetpack Credential Manager (eliminates WebView OAuth 403 blocks)
  if (Capacitor.isNativePlatform()) {
    try {
      const nativeRes = await NativeGoogleAuth.signIn({ webClientId: ANDROID_WEB_CLIENT_ID });
      if (!nativeRes?.idToken) {
        throw new Error('لم يتم استلام رمز التحقق من حساب Google.');
      }
      const credential = GoogleAuthProvider.credential(nativeRes.idToken);
      const prevExplicitSignedOut = isExplicitlySignedOut();
      setExplicitSignedOut(false);
      let result;
      try {
        result = await signInWithCredential(auth, credential);
      } catch (credErr) {
        if (prevExplicitSignedOut && !auth.currentUser) {
          setExplicitSignedOut(true);
        }
        throw credErr;
      }
      const dbCheck = await verifyUserRoleFromDatabase(result.user, nativeRes.email || undefined);
      saveCachedAuthProfile({
        uid: result.user.uid,
        email: dbCheck.resolvedEmail || nativeRes.email || extractUserEmail(result.user),
        displayName: result.user.displayName || nativeRes.displayName || 'مستخدم Google',
        photoURL: result.user.photoURL || nativeRes.photoUrl || '',
        isOwner: dbCheck.isOwner,
        role: dbCheck.role,
        lastVerifiedAt: dbCheck.profile ? Date.now() : 0
      });
      return {
        user: result.user,
        isOwner: dbCheck.isOwner,
        role: dbCheck.role,
        profile: dbCheck.profile,
        resolvedEmail: dbCheck.resolvedEmail
      };
    } catch (nativeErr: any) {
      const errCode = nativeErr?.code || '';
      const errMsg = String(nativeErr?.message || '');
      if (errCode === 'USER_CANCELLED') {
        throw new Error('تم إلغاء تسجيل الدخول بحساب Google.');
      }
      if (errCode !== 'UNIMPLEMENTED') {
        const shaMatch = errMsg.match(/SHA1=([A-F0-9:]+)/i);
        const shaHint = shaMatch ? `\nبصمة التوقيع الحالية (SHA-1): ${shaMatch[1]}` : '';
        if (errCode === 'NO_CREDENTIAL' || errMsg.includes('10:') || errMsg.toLowerCase().includes('developer')) {
          throw new Error(
            `تعذر تسجيل الدخول عبر Google في تطبيق الأندرويد. تأكد من وجود حساب Google مضاف على الهاتف وتحديث خدمات Google Play، وإذا كانت هذه نسخة APK بتوقيع جديد أضف بصمة SHA-1 في Firebase Console.${shaHint}`
          );
        }
        throw new Error(errMsg || 'تعذر تسجيل الدخول بحساب Google على الأندرويد.');
      }
      // Fall through to web redirect only if running an older APK binary without NativeGoogleAuth plugin
    }
  }

  // 2. Web / PWA Path: Standard Popup with Redirect fallback
  const provider = new GoogleAuthProvider();
  try {
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });
  } catch {}

  const prevExplicitSignedOut = isExplicitlySignedOut();
  setExplicitSignedOut(false);
  try {
    const result = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
    const user = result.user;
    let extraEmail: string | undefined;
    try {
      const info = getAdditionalUserInfo(result);
      if (info?.profile && typeof (info.profile as any).email === 'string') {
        extraEmail = (info.profile as any).email;
      }
    } catch {}
    const dbCheck = await verifyUserRoleFromDatabase(user, extraEmail);
    saveCachedAuthProfile({
      uid: user.uid,
      email: dbCheck.resolvedEmail || extraEmail || extractUserEmail(user),
      displayName: user.displayName || 'مستخدم Google',
      photoURL: user.photoURL || '',
      isOwner: dbCheck.isOwner,
      role: dbCheck.role,
      lastVerifiedAt: dbCheck.profile ? Date.now() : 0
    });
    return {
      user,
      isOwner: dbCheck.isOwner,
      role: dbCheck.role,
      profile: dbCheck.profile,
      resolvedEmail: dbCheck.resolvedEmail
    };
  } catch (err: any) {
    const code = err?.code || '';
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    let isEmbeddedIframe = false;
    try {
      isEmbeddedIframe = typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      isEmbeddedIframe = true;
    }

    if (code === 'auth/unauthorized-domain') {
      const errorMsg = `النطاق الحالي (${hostname}) غير مضاف ضمن Authorized domains في إعدادات Firebase Authentication. أضف هذا النطاق في لوحة Firebase ثم أعد المحاولة.`;
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('last_google_auth_error', errorMsg);
        sessionStorage.setItem('unauthorized_domain_host', hostname);
      }
      throw new Error(errorMsg);
    }
    if (code === 'auth/popup-blocked') {
      if (isEmbeddedIframe) {
        throw new Error(
          'نافذة المعاينة المدمجة تمنع نافذة تسجيل دخول Google. افتح رابط التطبيق في تبويب متصفح مستقل جديد ثم أعد المحاولة.'
        );
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('google_auth_redirect_inflight', 'true');
      }
      await signInWithRedirect(auth, provider, browserPopupRedirectResolver);
      throw new Error('تم التحويل إلى صفحة تسجيل الدخول بحساب Google...');
    }
    if (prevExplicitSignedOut && !auth.currentUser) {
      setExplicitSignedOut(true);
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('تم إغلاق نافذة تسجيل الدخول بحساب Google قبل إتمام العملية.');
    }
    if (code === 'auth/operation-not-supported-in-this-environment') {
      throw new Error(
        'البيئة الحالية (نافذة المعاينة المدمجة أو التصفح الخاص) لا تدعم نافذة Google المنبثقة. افتح رابط التطبيق في تبويب متصفح مستقل.'
      );
    }
    if (code === 'auth/network-request-failed') {
      throw new Error('تعذر الاتصال بخدمات المصادقة في Google. تأكد من الإنترنت أو إيقاف إضافات حظر النوافذ.');
    }
    console.warn("Popup sign in error:", err);
    throw err;
  }
}

let redirectResultPromise: Promise<{
  user: User | null;
  isOwner: boolean;
  role: 'owner' | 'user';
  profile: UserProfile | null;
  resolvedEmail: string;
  error?: string;
}> | null = null;

/**
 * Processes redirect result from Google sign-in (if returning from a redirect flow)
 * Uses a singleton promise so getRedirectResult is called exactly once.
 */
export function checkAndProcessRedirectResult(): Promise<{
  user: User | null;
  isOwner: boolean;
  role: 'owner' | 'user';
  profile: UserProfile | null;
  resolvedEmail: string;
  error?: string;
}> {
  if (redirectResultPromise) {
    return redirectResultPromise;
  }
  redirectResultPromise = (async () => {
    const auth = getCloudAuth();
    if (!auth) {
      return { user: null, isOwner: false, role: 'user', profile: null, resolvedEmail: '' };
    }
    const redirectInFlight =
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem('google_auth_redirect_inflight') === 'true';
    // Only invoke getRedirectResult when returning from an explicit signInWithRedirect flow.
    // Calling it passively on startup opens Firebase's hidden __/auth/iframe which throws
    // auth/network-request-failed in sandboxed iframes, offline mode, and native WebViews.
    if (!redirectInFlight || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      return { user: null, isOwner: false, role: 'user', profile: null, resolvedEmail: '' };
    }
    try {
      const result = await getRedirectResult(auth, browserPopupRedirectResolver);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('google_auth_redirect_inflight');
      }
      if (!result?.user) {
        return { user: null, isOwner: false, role: 'user', profile: null, resolvedEmail: '' };
      }
      setExplicitSignedOut(false);
      const user = result.user;
      let extraEmail: string | undefined;
      try {
        const info = getAdditionalUserInfo(result);
        if (info?.profile && typeof (info.profile as any).email === 'string') {
          extraEmail = (info.profile as any).email;
        }
      } catch {}
      const dbCheck = await verifyUserRoleFromDatabase(user, extraEmail);
      saveCachedAuthProfile({
        uid: user.uid,
        email: dbCheck.resolvedEmail || extraEmail || extractUserEmail(user),
        displayName: user.displayName || 'مستخدم Google',
        photoURL: user.photoURL || '',
        isOwner: dbCheck.isOwner,
        role: dbCheck.role,
        lastVerifiedAt: dbCheck.profile ? Date.now() : 0
      });
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('last_google_auth_error');
        sessionStorage.removeItem('unauthorized_domain_host');
        sessionStorage.removeItem('google_auth_redirect_inflight');
      }
      return {
        user,
        isOwner: dbCheck.isOwner,
        role: dbCheck.role,
        profile: dbCheck.profile,
        resolvedEmail: dbCheck.resolvedEmail
      };
    } catch (err: any) {
      const code = err?.code || '';
      const rawMsg = String(err?.message || '');
      // Do not surface benign passive startup argument-error / no-redirect errors as user-facing alerts
      if (!redirectInFlight && (code === 'auth/argument-error' || rawMsg.includes('auth/argument-error'))) {
        if (typeof sessionStorage !== 'undefined') {
          const prev = sessionStorage.getItem('last_google_auth_error') || '';
          if (prev.includes('auth/argument-error')) {
            sessionStorage.removeItem('last_google_auth_error');
          }
        }
        return { user: null, isOwner: false, role: 'user', profile: null, resolvedEmail: '' };
      }
      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      let errorMsg = err?.message || 'تعذر استكمال تسجيل الدخول عبر Google.';
      if (code === 'auth/unauthorized-domain') {
        errorMsg = `النطاق الحالي (${hostname}) غير مضاف ضمن Authorized domains في إعدادات Firebase Authentication. أضف هذا النطاق في لوحة Firebase ثم أعد المحاولة.`;
      }
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('google_auth_redirect_inflight');
        sessionStorage.setItem('last_google_auth_error', errorMsg);
        if (code === 'auth/unauthorized-domain') {
          sessionStorage.setItem('unauthorized_domain_host', hostname);
        }
      }
      console.warn("Redirect sign-in error:", err);
      return {
        user: null,
        isOwner: false,
        role: 'user',
        profile: null,
        resolvedEmail: '',
        error: errorMsg
      };
    }
  })();
  return redirectResultPromise;
}


/**
 * Signs out from Google Firebase Auth and explicitly clears the offline cached auth profile
 */
export async function signOutGoogle(): Promise<void> {
  setExplicitSignedOut(true);
  clearCachedAuthProfile();
  try {
    if (Capacitor.isNativePlatform()) {
      await NativeGoogleAuth.signOut().catch(() => {});
    }
    const auth = getCloudAuth();
    if (auth) {
      await firebaseSignOut(auth);
    }
  } catch (e) {
    console.warn("Sign out error ignored:", e);
  }
}

/**
 * Listens for auth state changes & verifies role directly from Firestore Database.
 * Keeps the cached Google account permanently active across restarts and network drops
 * until the user explicitly presses Sign Out.
 */
export function subscribeToAuth(
  callback: (user: User | null, isOwner: boolean, role: 'owner' | 'user', resolvedEmail?: string) => void
): () => void {
  let isActive = true;
  try {
    const auth = getCloudAuth();
    if (!auth) {
      const cached = !isExplicitlySignedOut() ? getCachedAuthProfile() : null;
      if (cached) {
        callback(buildCachedUserStub(cached), cached.isOwner, cached.role, cached.email);
      } else {
        callback(null, false, 'user', '');
      }
      return () => { isActive = false; };
    }

    // Emit instant cached offline user state if available (0ms startup, includes photoURL)
    let emittedCached = false;
    const initialCached = !isExplicitlySignedOut() ? getCachedAuthProfile() : null;
    if (initialCached) {
      callback(
        buildCachedUserStub(initialCached),
        initialCached.isOwner,
        initialCached.role,
        initialCached.email
      );
      emittedCached = true;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!isActive) return;

      if (!user) {
        const cached = getCachedAuthProfile();
        // NEVER auto sign-out or wipe cached account unless the user explicitly clicked Sign Out
        if (!isExplicitlySignedOut() && cached) {
          callback(buildCachedUserStub(cached), cached.isOwner, cached.role, cached.email);
          return;
        }
        clearCachedAuthProfile();
        callback(null, false, 'user', '');
        return;
      }

      // If the user explicitly pressed Sign Out earlier (e.g., while offline), do not resurrect stale token
      if (isExplicitlySignedOut()) {
        clearCachedAuthProfile();
        try {
          await firebaseSignOut(auth);
        } catch {}
        callback(null, false, 'user', '');
        return;
      }

      const cachedBefore = getCachedAuthProfile();
      const resolvedEmail = extractUserEmail(user, cachedBefore && cachedBefore.uid === user.uid ? cachedBefore.email : null);
      const instantOwner = isSuperOwner(user) || isSuperOwner(resolvedEmail);

      // Persist full account profile immediately (including photoURL)
      saveCachedAuthProfile({
        uid: user.uid,
        email: resolvedEmail,
        displayName: user.displayName || (cachedBefore && cachedBefore.uid === user.uid ? cachedBefore.displayName : 'مستخدم Google'),
        photoURL: user.photoURL || (cachedBefore && cachedBefore.uid === user.uid ? cachedBefore.photoURL : ''),
        isOwner: instantOwner,
        role: instantOwner ? 'owner' : 'user'
      });

      // 1. Instant optimistic callback with the real Firebase User object (zero network wait)
      callback(user, instantOwner, instantOwner ? 'owner' : 'user', resolvedEmail);

      // 2. Skip network verification while offline or if verified recently within TTL
      const isOnlineNow = typeof navigator === 'undefined' || navigator.onLine;
      const recentlyVerified =
        cachedBefore &&
        cachedBefore.uid === user.uid &&
        cachedBefore.lastVerifiedAt > 0 &&
        (Date.now() - cachedBefore.lastVerifiedAt) < ROLE_VERIFY_TTL_MS;
      if (!isOnlineNow || recentlyVerified) {
        return;
      }

      try {
        const dbCheck = await verifyUserRoleFromDatabase(user, resolvedEmail);
        if (!isActive) return;
        callback(user, dbCheck.isOwner, dbCheck.role, dbCheck.resolvedEmail);
      } catch {
        // Fallback already emitted instantly
      }
    }, (err) => {
      console.warn("Auth state change error:", err);
      const cached = !isExplicitlySignedOut() ? getCachedAuthProfile() : null;
      if (isActive && cached) {
        callback(buildCachedUserStub(cached), cached.isOwner, cached.role, cached.email);
      } else if (isActive && !emittedCached) {
        callback(null, false, 'user', '');
      }
    });

    return () => {
      isActive = false;
      unsub();
    };
  } catch {
    const cached = !isExplicitlySignedOut() ? getCachedAuthProfile() : null;
    if (cached) {
      callback(buildCachedUserStub(cached), cached.isOwner, cached.role, cached.email);
    } else {
      callback(null, false, 'user', '');
    }
    return () => { isActive = false; };
  }
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  isOwner?: boolean;
  role?: 'owner' | 'user';
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
  deviceId?: string;
}

/**
 * Listens for all user profiles in Firestore (Admin/Owner only)
 */
export function subscribeToAllUserProfiles(
  callback: (profiles: UserProfile[]) => void,
  onError?: (err: any) => void
): () => void {
  try {
    const colRef = collection(cloudDb, 'user_profiles');
    const q = query(colRef);
    return onSnapshot(q, (snapshot) => {
      const profiles: UserProfile[] = [];
      snapshot.forEach((docSnap) => {
        profiles.push(docSnap.data() as UserProfile);
      });
      callback(profiles);
    }, (err) => {
      console.warn("Firestore subscribeToAllUserProfiles error:", err);
      onError?.(err);
    });
  } catch (e) {
    console.warn("Firestore subscribeToAllUserProfiles failed:", e);
    onError?.(e);
    return () => {};
  }
}

export interface ActivationRequest {
  id: string; // same as deviceId
  deviceId: string;
  requesterUid?: string;
  requesterEmail?: string;
  storeName: string;
  phone: string;
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  licenseKey?: string;
  durationDays?: number;
  approvedAt?: string;
  rejectReason?: string;
  requestType?: 'initial' | 'renewal';
  requestedDuration?: number;
}

function sortActivationRequestsDesc(requests: ActivationRequest[]): ActivationRequest[] {
  return [...requests].sort((a, b) => {
    const ta = a?.requestedAt ? new Date(a.requestedAt).getTime() : 0;
    const tb = b?.requestedAt ? new Date(b.requestedAt).getTime() : 0;
    return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
  });
}

/**
 * Creates or replaces an activation request in Firestore cleanly without stale approval fields.
 * Requires an active Google Firebase Auth user so requests are strictly bound to requesterUid.
 */
export async function submitActivationRequest(
  deviceId: string, 
  storeName: string, 
  phone: string,
  requestType: 'initial' | 'renewal' = 'initial',
  requestedDuration: number = 365
): Promise<ActivationRequest> {
  const auth = getCloudAuth();
  const user = auth?.currentUser;
  if (!user) {
    throw new Error('يجب تسجيل الدخول بحساب Google أولاً لإرسال طلب التفعيل وحماية بيانات جهازك.');
  }

  try {
    const docRef = doc(cloudDb, 'activation_requests', deviceId);
    const requestData: ActivationRequest = {
      id: deviceId,
      deviceId,
      requesterUid: user.uid,
      requesterEmail: extractUserEmail(user) || '',
      storeName: storeName.trim() || 'محل تجاري جديد',
      phone: phone.trim() || '',
      requestedAt: new Date().toISOString(),
      status: 'pending',
      requestType,
      requestedDuration
    };

    await setDoc(docRef, requestData);
    return requestData;
  } catch (err) {
    console.warn("Firestore submitActivationRequest warning:", err);
    throw err;
  }
}

/**
 * Gets a specific activation request by deviceId (requires authenticated user)
 */
export async function getActivationRequest(deviceId: string): Promise<ActivationRequest | null> {
  const auth = getCloudAuth();
  if (!auth?.currentUser) {
    return null;
  }
  try {
    const docRef = doc(cloudDb, 'activation_requests', deviceId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      return docSnap.data() as ActivationRequest;
    }
    return null;
  } catch (err) {
    console.warn("Firestore getActivationRequest warning:", err);
    return null;
  }
}

/**
 * Subscribes to changes on a specific device's activation request (requires authenticated user).
 * Useful for real-time auto-activation when owner approves or resets UI when deleted.
 */
export function subscribeToDeviceActivation(
  deviceId: string,
  callback: (request: ActivationRequest | null) => void,
  onError?: (err: any) => void
) {
  const auth = getCloudAuth();
  if (!auth?.currentUser) {
    return () => {};
  }
  try {
    const docRef = doc(cloudDb, 'activation_requests', deviceId);
    return onSnapshot(docRef, (docSnap) => {
      const isFromCache = docSnap.metadata?.fromCache;
      if (docSnap.exists()) {
        callback(docSnap.data() as ActivationRequest);
      } else if (!isFromCache) {
        callback(null);
      }
    }, (error) => {
      console.warn("Firestore listening error (handled gracefully):", error);
      onError?.(error);
    });
  } catch (err) {
    console.warn("Failed to subscribe to device activation:", err);
    onError?.(err);
    return () => {};
  }
}

/**
 * One-shot fetch of all activation requests (Owner manual refresh / fallback)
 */
export async function fetchAllActivationRequestsOnce(): Promise<ActivationRequest[]> {
  const snapshot = await getDocs(collection(cloudDb, 'activation_requests'));
  const requests: ActivationRequest[] = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as ActivationRequest;
    requests.push({
      ...data,
      id: data.id || docSnap.id,
      deviceId: data.deviceId || docSnap.id
    });
  });
  return sortActivationRequestsDesc(requests);
}

/**
 * Subscribes to all activation requests (for the developer/admin dashboard)
 */
export function subscribeToAllActivationRequests(
  callback: (requests: ActivationRequest[]) => void,
  onError?: (err: any) => void
) {
  try {
    const colRef = collection(cloudDb, 'activation_requests');
    return onSnapshot(colRef, (querySnapshot) => {
      const requests: ActivationRequest[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data() as ActivationRequest;
        requests.push({
          ...data,
          id: data.id || docSnap.id,
          deviceId: data.deviceId || docSnap.id
        });
      });
      callback(sortActivationRequestsDesc(requests));
    }, (error) => {
      console.warn("Firestore loading requests error:", error);
      onError?.(error);
    });
  } catch (err) {
    console.warn("Failed to subscribe to all activation requests:", err);
    onError?.(err);
    return () => {};
  }
}

export interface IssuedLicenseRecord {
  deviceId: string;
  licenseKey: string;
  durationDays: number;
  status: 'active' | 'revoked';
  issuedAt: string;
  expiresAt: string;
  issuedBy?: string;
  revokedAt?: string;
  notes?: string;
}

function computeLicenseExpiresAt(durationDays: number, baseDate: Date = new Date()): string {
  if (!Number.isFinite(durationDays) || durationDays >= 9999) {
    return 'lifetime';
  }
  const safeDays = Math.max(1, Math.min(36500, Math.round(durationDays)));
  return new Date(baseDate.getTime() + safeDays * 24 * 60 * 60 * 1000).toISOString();
}


/**
 * Checks if a device's registered license has been explicitly revoked in the cloud.
 * Returns 'unknown' when offline or on transient errors so local offline operation is never interrupted.
 */
export async function checkIssuedLicenseStatusInCloud(
  deviceId: string
): Promise<'active' | 'revoked' | 'missing' | 'unknown'> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'unknown';
  if (!getCloudAuth()?.currentUser) return 'unknown';
  const cleanDeviceId = String(deviceId || '').trim();
  if (!cleanDeviceId) return 'unknown';

  try {
    const snap = await getDoc(doc(cloudDb, 'issued_licenses', cleanDeviceId));
    if (!snap.exists()) return 'missing';
    const data = snap.data() as Partial<IssuedLicenseRecord>;
    if (data.status === 'revoked') return 'revoked';
    if (data.status === 'active') return 'active';
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

function buildWorkspaceIdForDevice(deviceId: string): string {
  return `ws_${String(deviceId || '').replace(/[^A-Z0-9]/gi, '_')}`;
}

function buildFallbackWorkspaceCode(deviceId: string): string {
  const clean = String(deviceId || 'STORE').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const suffix = clean.slice(-6).padStart(6, '0');
  return `WS-${suffix}`;
}

/**
 * Approves a user's activation request, registers in issued_licenses, and restores any linked workspace/branches.
 */
export async function approveRequestInCloud(deviceId: string, durationDays: number, licenseKey: string): Promise<void> {
  try {
    const now = new Date();
    const nowIso = now.toISOString();
    const cleanKey = String(licenseKey || '').trim().toUpperCase();
    const safeDuration = Number.isFinite(durationDays)
      ? Math.max(1, Math.min(36500, Math.round(durationDays)))
      : 365;
    const expiresAt = computeLicenseExpiresAt(safeDuration, now);
    const issuerEmail = extractUserEmail(getCloudAuth()?.currentUser);

    const docRef = doc(cloudDb, 'activation_requests', deviceId);
    await setDoc(docRef, {
      id: deviceId,
      deviceId,
      status: 'approved',
      licenseKey: cleanKey,
      durationDays: safeDuration,
      approvedAt: nowIso,
      rejectReason: ''
    }, { merge: true });

    const issuedRef = doc(cloudDb, 'issued_licenses', deviceId);
    const issuedRecord: IssuedLicenseRecord = {
      deviceId,
      licenseKey: cleanKey,
      durationDays: safeDuration,
      status: 'active',
      issuedAt: nowIso,
      expiresAt,
      ...(issuerEmail ? { issuedBy: issuerEmail } : {})
    };
    await setDoc(issuedRef, issuedRecord);

    // Cascade reactivation to the Store Owner's cloud workspace and all linked branches/employees
    try {
      const workspaceId = buildWorkspaceIdForDevice(deviceId);
      const wsRef = doc(cloudDb, 'workspaces', workspaceId);
      const wsSnap = await getDoc(wsRef);
      if (wsSnap.exists()) {
        const wsData = wsSnap.data() as { workspaceCode?: string };
        const wsCode = String(wsData?.workspaceCode || buildFallbackWorkspaceCode(deviceId)).trim().toUpperCase();
        await setDoc(wsRef, {
          isActive: true,
          subscriptionExpiresAt: expiresAt,
          suspendReason: '',
          suspendedAt: '',
          updatedAt: nowIso
        }, { merge: true });
        await setDoc(doc(cloudDb, 'workspace_directory', wsCode), {
          isActive: true,
          subscriptionExpiresAt: expiresAt,
          suspendReason: '',
          suspendedAt: '',
          updatedAt: nowIso
        }, { merge: true });
      }
    } catch (wsErr) {
      console.warn("Firestore workspace cascade approve warning:", wsErr);
    }
  } catch (err) {
    console.warn("Firestore approveRequestInCloud warning:", err);
    throw err;
  }
}

/**
 * Rejects/suspends a Store Owner's license, revokes issued_licenses, and cascades suspension
 * (with reason message) to their cloud workspace and ALL linked branches/employees.
 */
export async function rejectRequestInCloud(deviceId: string, rejectReason?: string): Promise<void> {
  try {
    const nowIso = new Date().toISOString();
    const cleanReason = String(rejectReason || '').trim() || 'تم إيقاف صلاحية هذا المتجر من قِبل إدارة البرنامج.';

    const docRef = doc(cloudDb, 'activation_requests', deviceId);
    await setDoc(docRef, {
      id: deviceId,
      deviceId,
      status: 'rejected',
      approvedAt: null,
      licenseKey: null,
      rejectReason: cleanReason
    }, { merge: true });

    // Revoke authoritative issued_licenses record
    try {
      const issuedRef = doc(cloudDb, 'issued_licenses', deviceId);
      const issuedSnap = await getDoc(issuedRef);
      if (issuedSnap.exists()) {
        await updateDoc(issuedRef, {
          status: 'revoked',
          revokedAt: nowIso
        });
      }
    } catch (revokeErr) {
      console.warn("Firestore issued_licenses revoke warning:", revokeErr);
    }

    // Cascade suspension with reason to the Store Owner's workspace and ALL linked branches/employees
    try {
      const workspaceId = buildWorkspaceIdForDevice(deviceId);
      const wsRef = doc(cloudDb, 'workspaces', workspaceId);
      const wsSnap = await getDoc(wsRef);
      if (wsSnap.exists()) {
        const wsData = wsSnap.data() as { workspaceCode?: string };
        const wsCode = String(wsData?.workspaceCode || buildFallbackWorkspaceCode(deviceId)).trim().toUpperCase();
        await setDoc(wsRef, {
          isActive: false,
          suspendReason: cleanReason,
          suspendedAt: nowIso,
          updatedAt: nowIso
        }, { merge: true });
        await setDoc(doc(cloudDb, 'workspace_directory', wsCode), {
          isActive: false,
          suspendReason: cleanReason,
          suspendedAt: nowIso,
          updatedAt: nowIso
        }, { merge: true });
      }
    } catch (wsErr) {
      console.warn("Firestore workspace cascade suspend warning:", wsErr);
    }
  } catch (err) {
    console.warn("Firestore rejectRequestInCloud warning:", err);
    throw err;
  }
}

/**
 * Deletes a request from Firestore
 */
export async function deleteRequestFromCloud(deviceId: string): Promise<void> {
  try {
    const docRef = doc(cloudDb, 'activation_requests', deviceId);
    await deleteDoc(docRef);
  } catch (err) {
    console.warn("Firestore deleteRequestFromCloud warning:", err);
    throw err;
  }
}

export interface AppVersionConfig {
  latestVersion: string;
  apkUrl: string;
  updateMessage: string;
  mandatory: boolean;
  updatedAt: string;
}

export interface OwnerNotice {
  id: string;
  title: string;
  message: string;
  priority: 'info' | 'warning' | 'important';
  targetDeviceId: string; // 'all' or specific deviceId
  createdAt: string;
  createdBy?: string;
  isActive: boolean;
}

/**
 * Publishes a notice/note from the Owner to all users or a specific device
 */
export async function publishOwnerNotice(input: {
  title: string;
  message: string;
  priority: 'info' | 'warning' | 'important';
  targetDeviceId?: string;
  createdBy?: string;
}): Promise<OwnerNotice> {
  const colRef = collection(cloudDb, 'user_notices');
  const docRef = doc(colRef);
  const notice: OwnerNotice = {
    id: docRef.id,
    title: input.title.trim() || 'ملاحظة من إدارة البرنامج',
    message: input.message.trim(),
    priority: input.priority || 'info',
    targetDeviceId: (input.targetDeviceId || 'all').trim() || 'all',
    createdAt: new Date().toISOString(),
    createdBy: input.createdBy || OWNER_EMAIL,
    isActive: true
  };
  await setDoc(docRef, notice);
  return notice;
}

/**
 * Deletes an owner notice from Firestore
 */
export async function deleteOwnerNotice(noticeId: string): Promise<void> {
  const docRef = doc(cloudDb, 'user_notices', noticeId);
  await deleteDoc(docRef);
}

/**
 * Subscribes to owner notices in real-time (sorted newest first)
 */
export function subscribeToOwnerNotices(
  callback: (notices: OwnerNotice[]) => void,
  onError?: (err: any) => void
): () => void {
  try {
    const colRef = collection(cloudDb, 'user_notices');
    return onSnapshot(colRef, (snapshot) => {
      const list: OwnerNotice[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as OwnerNotice;
        list.push({
          ...data,
          id: data.id || docSnap.id
        });
      });
      list.sort((a, b) => {
        const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
        return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
      });
      callback(list);
    }, (error) => {
      console.warn("Firestore subscribeToOwnerNotices error:", error);
      onError?.(error);
    });
  } catch (err) {
    console.warn("Failed to subscribe to owner notices:", err);
    onError?.(err);
    return () => {};
  }
}

/**
 * Subscribes to app version configuration updates from Firestore.
 */
export function subscribeToAppVersion(callback: (config: AppVersionConfig | null) => void) {
  try {
    const docRef = doc(cloudDb, 'app_config', 'version_info');
    return onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        callback(docSnap.data() as AppVersionConfig);
      } else {
        callback(null);
      }
    }, (error) => {
      console.warn("Firestore listening error for app version:", error);
    });
  } catch (err) {
    console.warn("Failed to subscribe to app version:", err);
    return () => {};
  }
}

/**
 * Gets the latest app version configuration directly from Firestore
 */
export async function getLatestAppVersion(): Promise<AppVersionConfig | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }
  try {
    const docRef = doc(cloudDb, 'app_config', 'version_info');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as AppVersionConfig;
    }
  } catch (err) {
    console.warn("Firestore getLatestAppVersion warning:", err);
  }
  return null;
}

/**
 * Automatically ensures default app_config/version_info exists in Firestore (Owner only)
 */
export async function ensureDefaultAppVersionConfig(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  const auth = getCloudAuth();
  if (!auth?.currentUser || !isSuperOwner(auth.currentUser)) {
    return;
  }
  try {
    const docRef = doc(cloudDb, 'app_config', 'version_info');
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) {
      await setDoc(docRef, {
        latestVersion: "1.0.5",
        apkUrl: "https://github.com/azamfahd/account20/releases/download/latest-v2/app-release.apk",
        updateMessage: "يتوفر تحديث جديد يحتوي على تحسينات واسعة وإصلاحات ممتازة للتطبيق.",
        mandatory: false,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    }
  } catch (err) {
    console.warn("Firestore ensureDefaultAppVersionConfig warning:", err);
  }
}

/**
 * Tests Firestore connectivity and measures response latency
 */
export async function testCloudConnection(): Promise<{ success: boolean; latencyMs: number; error?: string; latestConfig?: AppVersionConfig | null }> {
  const startTime = Date.now();
  try {
    const docRef = doc(cloudDb, 'app_config', 'version_info');
    const docSnap = await getDoc(docRef);
    const latency = Date.now() - startTime;
    return {
      success: true,
      latencyMs: latency,
      latestConfig: docSnap.exists() ? (docSnap.data() as AppVersionConfig) : null
    };
  } catch (err: any) {
    const latency = Date.now() - startTime;
    return {
      success: false,
      latencyMs: latency,
      error: err?.message || 'تعذر الاتصال بقاعدة البيانات'
    };
  }
}


