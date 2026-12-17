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
  deleteDoc, 
  onSnapshot, 
  collection, 
  query, 
  setLogLevel
} from 'firebase/firestore';
import {
  getAuth,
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

export const cloudDb = cloudDbInstance;
export const CLOUD_PROJECT_ID = firebaseConfig.projectId;
export const CLOUD_DATABASE_ID = firebaseConfig.firestoreDatabaseId || "(default)";

// Safe / Lazy Firebase Auth initialization
let authInstance: any = null;
export function getCloudAuth(): any {
  if (!authInstance) {
    try {
      authInstance = getAuth(app);
    } catch (e) {
      console.warn("Firebase Auth initialization warning:", e);
    }
  }
  return authInstance;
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

  try {
    const docRef = doc(cloudDb, 'user_profiles', user.uid);
    const docSnap = await getDoc(docRef);

    let profile: UserProfile;
    if (docSnap.exists()) {
      const data = docSnap.data() as UserProfile;
      // SECURITY: Owner privilege MUST come strictly from verified Firebase Auth email claim, never mutable Firestore doc fields
      const isOwner = isOwnerByEmail;
      const effectiveEmail = resolvedEmail || '';
      profile = {
        ...data,
        uid: user.uid,
        email: effectiveEmail || (isSuperOwner(data.email) ? '' : (data.email || '')),
        displayName: user.displayName || data.displayName || 'مستخدم النظام',
        photoURL: user.photoURL || data.photoURL || '',
        isOwner,
        role: isOwner ? 'owner' : 'user',
        lastLoginAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await setDoc(docRef, profile, { merge: true }).catch(() => {});
    } else {
      profile = {
        uid: user.uid,
        displayName: user.displayName || 'مستخدم النظام',
        email: resolvedEmail,
        photoURL: user.photoURL || '',
        isOwner: isOwnerByEmail,
        role: isOwnerByEmail ? 'owner' : 'user',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await setDoc(docRef, profile, { merge: true }).catch(() => {});
    }

    const isConfirmedOwner = isOwnerByEmail;
    return {
      isOwner: isConfirmedOwner,
      role: isConfirmedOwner ? 'owner' : 'user',
      profile,
      resolvedEmail: resolvedEmail || profile.email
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
      const result = await signInWithCredential(auth, credential);
      const dbCheck = await verifyUserRoleFromDatabase(result.user, nativeRes.email || undefined);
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

  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    let extraEmail: string | undefined;
    try {
      const info = getAdditionalUserInfo(result);
      if (info?.profile && typeof (info.profile as any).email === 'string') {
        extraEmail = (info.profile as any).email;
      }
    } catch {}
    const dbCheck = await verifyUserRoleFromDatabase(user, extraEmail);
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
      await signInWithRedirect(auth, provider);
      throw new Error('تم التحويل إلى صفحة تسجيل الدخول بحساب Google...');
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
    try {
      const result = await getRedirectResult(auth);
      if (!result?.user) {
        return { user: null, isOwner: false, role: 'user', profile: null, resolvedEmail: '' };
      }
      const user = result.user;
      let extraEmail: string | undefined;
      try {
        const info = getAdditionalUserInfo(result);
        if (info?.profile && typeof (info.profile as any).email === 'string') {
          extraEmail = (info.profile as any).email;
        }
      } catch {}
      const dbCheck = await verifyUserRoleFromDatabase(user, extraEmail);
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
      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
      let errorMsg = err?.message || 'تعذر استكمال تسجيل الدخول عبر Google.';
      if (code === 'auth/unauthorized-domain') {
        errorMsg = `النطاق الحالي (${hostname}) غير مضاف ضمن Authorized domains في إعدادات Firebase Authentication. أضف هذا النطاق في لوحة Firebase ثم أعد المحاولة.`;
      }
      if (typeof sessionStorage !== 'undefined') {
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
 * Signs out from Google Firebase Auth
 */
export async function signOutGoogle(): Promise<void> {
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
 * Listens for auth state changes & verifies role directly from Firestore Database
 */
export function subscribeToAuth(
  callback: (user: User | null, isOwner: boolean, role: 'owner' | 'user', resolvedEmail?: string) => void
): () => void {
  try {
    const auth = getCloudAuth();
    if (!auth) {
      callback(null, false, 'user', '');
      return () => {};
    }

    // Emit instant cached offline user state if available to prevent any startup delay or sign-out flash
    let emittedCached = false;
    try {
      const cachedEmail = localStorage.getItem('__cached_auth_email__');
      if (cachedEmail) {
        const ownerFlag = isSuperOwner(cachedEmail);
        callback(
          { email: cachedEmail, uid: localStorage.getItem('__cached_auth_uid__') || 'cached_uid', displayName: localStorage.getItem('__cached_auth_name__') || 'مستخدم Google' } as any,
          ownerFlag,
          ownerFlag ? 'owner' : 'user',
          cachedEmail
        );
        emittedCached = true;
      }
    } catch {}

    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        try {
          localStorage.removeItem('__cached_auth_email__');
          localStorage.removeItem('__cached_auth_uid__');
          localStorage.removeItem('__cached_auth_name__');
        } catch {}
        callback(null, false, 'user', '');
        return;
      }

      const resolvedEmail = extractUserEmail(user);
      if (resolvedEmail) {
        try {
          localStorage.setItem('__cached_auth_email__', resolvedEmail);
          localStorage.setItem('__cached_auth_uid__', user.uid);
          if (user.displayName) {
            localStorage.setItem('__cached_auth_name__', user.displayName);
          }
        } catch {}
      }

      // 1. Instant optimistic callback (zero network wait)
      const instantOwner = isSuperOwner(user) || isSuperOwner(resolvedEmail);
      callback(user, instantOwner, instantOwner ? 'owner' : 'user', resolvedEmail);

      // 2. Background verification from database
      try {
        const dbCheck = await verifyUserRoleFromDatabase(user);
        callback(user, dbCheck.isOwner, dbCheck.role, dbCheck.resolvedEmail);
      } catch {
        // Fallback already emitted instantly
      }
    }, (err) => {
      console.warn("Auth state change error:", err);
      if (!emittedCached) {
        callback(null, false, 'user', '');
      }
    });
  } catch {
    callback(null, false, 'user', '');
    return () => {};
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

/**
 * Approves a user's activation request and signs a license key
 */
export async function approveRequestInCloud(deviceId: string, durationDays: number, licenseKey: string): Promise<void> {
  try {
    const docRef = doc(cloudDb, 'activation_requests', deviceId);
    await setDoc(docRef, {
      id: deviceId,
      deviceId,
      status: 'approved',
      licenseKey,
      durationDays,
      approvedAt: new Date().toISOString(),
      rejectReason: ''
    }, { merge: true });
  } catch (err) {
    console.warn("Firestore approveRequestInCloud warning:", err);
    throw err;
  }
}

/**
 * Rejects a user's activation request
 */
export async function rejectRequestInCloud(deviceId: string, rejectReason?: string): Promise<void> {
  try {
    const docRef = doc(cloudDb, 'activation_requests', deviceId);
    await setDoc(docRef, {
      id: deviceId,
      deviceId,
      status: 'rejected',
      approvedAt: null,
      licenseKey: null,
      rejectReason: rejectReason || ''
    }, { merge: true });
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

    const ownerDocRef = doc(cloudDb, 'activation_requests', 'GR-8BJB-3SQQ-ZVMU');
    const ownerSnap = await getDoc(ownerDocRef);
    if (!ownerSnap.exists()) {
      await setDoc(ownerDocRef, {
        id: "GR-8BJB-3SQQ-ZVMU",
        deviceId: "GR-8BJB-3SQQ-ZVMU",
        requesterUid: auth.currentUser.uid,
        requesterEmail: extractUserEmail(auth.currentUser) || OWNER_EMAIL,
        storeName: "انا المالك ",
        phone: "",
        requestType: "renewal",
        requestedDuration: 9999,
        durationDays: 9999,
        status: "approved",
        licenseKey: "LIC-270F-GR8B-679A8BD1-ZVMU",
        requestedAt: "2026-08-16T20:39:48.884Z",
        approvedAt: "2026-08-16T20:42:06.386Z"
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


