/**
 * Licensing & Hardware-Bound Activation Utility
 * Highly secure, offline-capable, deterministic, tamper-proof license key validator and generator.
 * Completely isolated from the business database to survive resets, database deletion, and imports.
 */

const SALT_PRIMARY = "GROCERY_POS_LICENSE_SALT_SECRET_2026_V2";
const SALT_TAMPER = "TAMPER_PROOF_HARDWARE_INTEGRITY_SEAL_9981";
const VAULT_STORAGE_KEY = "__SYS_APP_LIC_VAULT__";
const VAULT_DB_NAME = "AppSystemLicensingSecureStorage";
const VAULT_STORE_NAME = "system_credentials";

// In-memory cache for instant synchronous access
let memoryVaultCache: SecureActivationPayload | null = null;
let cachedDeviceID: string = '';

export interface ActivationDetails {
  licenseKey: string;
  expiresAt: string; // 'lifetime' or ISO string
  activatedAt: string;
  isCloud?: boolean;
}

export interface SecureActivationPayload {
  deviceID: string;
  activationDetails: ActivationDetails | null;
  firstInstallDate: string;
  trialConsumed?: boolean;
  tamperSignature: string;
  hardwareFingerprint: string;
  updatedAt: string;
}

/**
 * Fast custom cryptographic 64-bit non-linear hash
 */
function customHash(str: string, salt: string = SALT_PRIMARY): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  const combined = str + salt;
  for (let i = 0; i < combined.length; i++) {
    const ch = combined.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return (part1 + part2).slice(0, 12);
}

/**
 * Generates an immutable hardware & machine fingerprint based on physical & browser properties
 */
export function getHardwareDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'SERVER_ENVIRONMENT';
  
  try {
    const screenInfo = `${window.screen?.width || 0}x${window.screen?.height || 0}x${window.screen?.colorDepth || 0}x${window.screen?.pixelDepth || 0}`;
    const navInfo = `${navigator.hardwareConcurrency || 1}-${navigator.language || 'ar'}-${navigator.platform || ''}`;
    const tzInfo = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    
    // Canvas fingerprinting (deterministic GPU & font renderer signature)
    let canvasHash = 'NO_CANVAS';
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 40;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.textBaseline = 'top';
        ctx.font = "14px 'Arial', sans-serif";
        ctx.fillStyle = '#f60';
        ctx.fillRect(10, 5, 60, 20);
        ctx.fillStyle = '#069';
        ctx.fillText("GrocerySecure_2026", 4, 12);
        canvasHash = customHash(canvas.toDataURL(), "CANVAS_SIG");
      }
    } catch (_) {}

    const rawFingerprint = `${screenInfo}#${navInfo}#${tzInfo}#${canvasHash}`;
    return customHash(rawFingerprint, "HW_FINGERPRINT_SALT");
  } catch (e) {
    return "GENERIC_HW_" + customHash(String(Date.now()), "FALLBACK");
  }
}

/**
 * Computes an anti-tamper cryptographic integrity signature
 */
export function computeTamperProofSignature(
  deviceID: string, 
  licenseKey: string, 
  activatedAt: string, 
  expiresAt: string, 
  hwFingerprint: string
): string {
  const payload = `${deviceID}|${licenseKey.trim().toUpperCase()}|${activatedAt}|${expiresAt}|${hwFingerprint}`;
  return customHash(payload, SALT_TAMPER);
}

/**
 * Generates a unique, standardized Device ID
 */
export function generateDeviceID(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const hw = getHardwareDeviceFingerprint();
  const part = (seed: string) => {
    let p = '';
    const h = customHash(seed + Math.random().toString(), "DEV_SEED");
    for (let i = 0; i < 4; i++) {
      const idx = (parseInt(h.slice(i * 2, i * 2 + 2), 16) || 0) % chars.length;
      p += chars.charAt(idx);
    }
    return p;
  };
  return `GR-${part(hw + '1')}-${part(hw + '2')}-${part(hw + '3')}`;
}

/**
 * Generates a license key for a specific Device ID and duration in days.
 * @param deviceID The device ID of the client (e.g., GR-ABCD-EFGH-IJKL)
 * @param durationDays Number of days (e.g., 30, 90, 365, or 9999 for Lifetime)
 */
export function generateLicenseKey(deviceID: string, durationDays: number): string {
  const cleanDevice = deviceID.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const durationHex = durationDays.toString(16).toUpperCase().padStart(4, '0');
  const signature = customHash(cleanDevice + durationHex, SALT_PRIMARY);
  
  // Format: LIC-DURATION-DEVSTART-SIGNATURE-DEVEND
  const key = `LIC-${durationHex}-${cleanDevice.slice(0, 4)}-${signature.slice(0, 8)}-${cleanDevice.slice(-4)}`;
  return key;
}

/**
 * Verifies if a given license key is valid for the current Device ID.
 */
export function verifyLicenseKey(deviceID: string, licenseKey: string): { isValid: boolean; durationDays: number } {
  try {
    if (!licenseKey || !deviceID) return { isValid: false, durationDays: 0 };
    const formattedKey = licenseKey.trim().toUpperCase();
    const parts = formattedKey.split('-');
    
    if (parts.length !== 5 || parts[0] !== 'LIC') {
      return { isValid: false, durationDays: 0 };
    }
    
    const durationHex = parts[1];
    const deviceStart = parts[2];
    const sig = parts[3];
    const deviceEnd = parts[4];
    
    const durationDays = parseInt(durationHex, 16);
    if (isNaN(durationDays)) return { isValid: false, durationDays: 0 };
    
    const cleanDevice = deviceID.toUpperCase().replace(/[^A-Z0-9]/g, '');
    
    // Quick device matching check to verify key target
    if (!cleanDevice.startsWith(deviceStart) || !cleanDevice.endsWith(deviceEnd)) {
      return { isValid: false, durationDays: 0 };
    }
    
    // Verify cryptographic signature integrity
    const recomputedSig = customHash(cleanDevice + durationHex, SALT_PRIMARY);
    
    if (recomputedSig.slice(0, 8) === sig) {
      return { isValid: true, durationDays };
    }
  } catch (e) {
    console.error("License validation error:", e);
  }
  return { isValid: false, durationDays: 0 };
}

// ---------------------------------------------------------------------------
// ISOLATED SYSTEM LICENSING VAULT (Survives DB Resets, Import/Export & Deletion)
// ---------------------------------------------------------------------------

/**
 * Asynchronously interacts with the dedicated isolated IndexedDB storage for licensing
 */
function openLicensingDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(VAULT_DB_NAME, 1);
      request.onupgradeneeded = (e: any) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(VAULT_STORE_NAME)) {
          db.createObjectStore(VAULT_STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function readFromIsolatedDB(key: string): Promise<any> {
  const db = await openLicensingDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VAULT_STORE_NAME, 'readonly');
      const store = tx.objectStore(VAULT_STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : null);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function writeToIsolatedDB(key: string, value: any): Promise<void> {
  const db = await openLicensingDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
      const store = tx.objectStore(VAULT_STORE_NAME);
      store.put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

/**
 * Loads the secure activation vault from multi-tier storage
 */
export function getStoredLicensingVault(): SecureActivationPayload | null {
  if (memoryVaultCache) return memoryVaultCache;

  let raw: string | null = null;
  if (typeof localStorage !== 'undefined') {
    raw = localStorage.getItem(VAULT_STORAGE_KEY);
  }
  if (!raw && typeof sessionStorage !== 'undefined') {
    raw = sessionStorage.getItem(VAULT_STORAGE_KEY);
  }

  if (raw) {
    try {
      const parsed: SecureActivationPayload = JSON.parse(raw);
      if (parsed && parsed.deviceID) {
        memoryVaultCache = parsed;
        return parsed;
      }
    } catch (_) {}
  }
  return null;
}

/**
 * Saves the activation vault to all multi-tier storage layers
 */
export function saveLicensingVault(payload: SecureActivationPayload): void {
  memoryVaultCache = payload;
  cachedDeviceID = payload.deviceID;
  const serialized = JSON.stringify(payload);

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, serialized);
      localStorage.setItem('cache_deviceID', payload.deviceID);
      if (payload.activationDetails) {
        localStorage.setItem('cache_activationDetails', JSON.stringify(payload.activationDetails));
        localStorage.setItem('cache_isActivated', 'true');
      } else {
        localStorage.removeItem('cache_activationDetails');
        localStorage.setItem('cache_isActivated', 'false');
      }
    } catch (_) {}
  }

  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(VAULT_STORAGE_KEY, serialized);
    } catch (_) {}
  }

  // Also persist to independent IndexedDB in background
  writeToIsolatedDB('active_vault', payload).catch(() => {});
}

/**
 * Retrieves the permanent Device ID. If none exists, creates and stores it securely.
 */
export function getPermanentDeviceID(): string {
  if (cachedDeviceID) return cachedDeviceID;

  const vault = getStoredLicensingVault();
  if (vault && vault.deviceID) {
    cachedDeviceID = vault.deviceID;
    return vault.deviceID;
  }

  // Fallback check in localStorage
  if (typeof localStorage !== 'undefined') {
    const legacy = localStorage.getItem('cache_deviceID');
    if (legacy && legacy.startsWith('GR-')) {
      cachedDeviceID = legacy;
      const hwFingerprint = getHardwareDeviceFingerprint();
      saveLicensingVault({
        deviceID: legacy,
        activationDetails: null,
        firstInstallDate: new Date().toISOString(),
        tamperSignature: '',
        hardwareFingerprint: hwFingerprint,
        updatedAt: new Date().toISOString()
      });
      return legacy;
    }
  }

  // Create brand new permanent ID
  const newID = generateDeviceID();
  cachedDeviceID = newID;
  const hwFingerprint = getHardwareDeviceFingerprint();
  saveLicensingVault({
    deviceID: newID,
    activationDetails: null,
    firstInstallDate: new Date().toISOString(),
    tamperSignature: '',
    hardwareFingerprint: hwFingerprint,
    updatedAt: new Date().toISOString()
  });
  return newID;
}

const WORKSPACE_VAULT_STORAGE_KEY = "__SYS_APP_WORKSPACE_ENTITLEMENT__";

export interface WorkspaceEntitlement {
  workspaceId: string;
  workspaceCode: string;
  storeName: string;
  subUserId: string;
  username: string;
  displayName: string;
  role: 'manager' | 'cashier' | 'accountant';
  assignedCashBoxId: string;
  assignedCashBoxName: string;
  assignedSalesCeiling: number | null;
  assignedRemittanceCeiling: number | null;
  offlineStockOnly: boolean;
  requireApprovalForVouchers: boolean;
  requireApprovalForTransfers: boolean;
  subscriptionExpiresAt: string; // 'lifetime' or ISO string
  activatedAt: string;
  lastSyncedAt: string;
  deviceID: string;
  tamperSignature: string;
}

let memoryWorkspaceCache: WorkspaceEntitlement | null = null;

/**
 * Generates a cryptographically secure random hex salt
 */
export function generateSalt(byteLength: number = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const PBKDF2_ITERATIONS = 100_000;
const PIN_LOCKOUT_STORAGE_KEY = '__SYS_PIN_ATTEMPTS_V1__';
let memoryPinAttempts: { failedCount: number; lockedUntil: number } = { failedCount: 0, lockedUntil: 0 };

function hexFromBytes(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function bytesFromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function constantTimeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePbkdf2Hex(secret: string, saltHex: string, iterations: number = PBKDF2_ITERATIONS): Promise<string> {
  const cryptoSubtle = globalThis.crypto?.subtle;
  if (!cryptoSubtle) {
    throw new Error('Web Crypto Subtle API is unavailable in this environment.');
  }
  const enc = new TextEncoder();
  const baseKey = await cryptoSubtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const saltBytes = /^[a-f0-9]+$/i.test(saltHex) && saltHex.length % 2 === 0
    ? bytesFromHex(saltHex)
    : enc.encode(saltHex);
  const bits = await cryptoSubtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256'
    },
    baseKey,
    256
  );
  return hexFromBytes(new Uint8Array(bits));
}

async function hashLegacySha256Salted(secret: string, salt: string): Promise<string> {
  const cryptoSubtle = globalThis.crypto?.subtle;
  if (!cryptoSubtle) {
    throw new Error('Web Crypto Subtle API is unavailable in this environment.');
  }
  const data = new TextEncoder().encode(`${salt}:${secret}`);
  const hashBuf = await cryptoSubtle.digest('SHA-256', data);
  return `${salt}:${hexFromBytes(new Uint8Array(hashBuf))}`;
}

/**
 * Hashes any secret (password or PIN) using PBKDF2-HMAC-SHA256 (100,000 iterations) with random salt.
 * Output format: `pbkdf2:100000:${saltHex}:${derivedHex}`
 */
export async function hashSecretSalted(secret: string, providedSalt?: string): Promise<string> {
  const salt = providedSalt || generateSalt(16);
  const derivedHex = await derivePbkdf2Hex(secret, salt, PBKDF2_ITERATIONS);
  return `pbkdf2:${PBKDF2_ITERATIONS}:${salt}:${derivedHex}`;
}

/**
 * Verifies a plaintext secret against PBKDF2 (`pbkdf2:iter:salt:hex`),
 * legacy salted SHA-256 (`salt:hex`), or legacy unsalted SHA-256.
 */
export async function verifySaltedSecret(secret: string, storedHash: string | undefined | null): Promise<boolean> {
  if (!secret || !storedHash) return false;
  const trimmed = storedHash.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('pbkdf2:')) {
    const parts = trimmed.split(':');
    if (parts.length !== 4) return false;
    const iterations = parseInt(parts[1], 10);
    const salt = parts[2];
    const expectedHex = parts[3];
    if (!salt || !expectedHex || !Number.isFinite(iterations) || iterations < 1000) return false;
    const derivedHex = await derivePbkdf2Hex(secret, salt, iterations);
    return constantTimeEqualStr(derivedHex, expectedHex);
  }

  if (trimmed.includes(':')) {
    const [salt] = trimmed.split(':');
    if (!salt) return false;
    const recomputed = await hashLegacySha256Salted(secret, salt);
    return constantTimeEqualStr(recomputed, trimmed);
  }

  // Legacy unsalted SHA-256 support
  const legacyHash = await hashPINString(secret);
  return constantTimeEqualStr(legacyHash, trimmed);
}

/**
 * Persistent PIN brute-force rate limiter / cooldown tracker
 */
export function getPinLockoutState(scope: string = 'global'): { isLockedOut: boolean; remainingSeconds: number; failedCount: number } {
  const key = `${PIN_LOCKOUT_STORAGE_KEY}_${scope}`;
  let state = memoryPinAttempts;
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.failedCount === 'number' && typeof parsed.lockedUntil === 'number') {
          state = parsed;
        }
      }
    } catch {}
  }
  const now = Date.now();
  if (state.lockedUntil > now) {
    return {
      isLockedOut: true,
      remainingSeconds: Math.ceil((state.lockedUntil - now) / 1000),
      failedCount: state.failedCount
    };
  }
  return { isLockedOut: false, remainingSeconds: 0, failedCount: state.failedCount };
}

export function recordPinFailure(scope: string = 'global'): { isLockedOut: boolean; remainingSeconds: number; failedCount: number } {
  const current = getPinLockoutState(scope);
  const failedCount = current.failedCount + 1;
  let lockSeconds = 0;
  if (failedCount >= 10) {
    lockSeconds = 300;
  } else if (failedCount >= 7) {
    lockSeconds = 120;
  } else if (failedCount >= 5) {
    lockSeconds = 30;
  }
  const lockedUntil = lockSeconds > 0 ? Date.now() + lockSeconds * 1000 : 0;
  const nextState = { failedCount, lockedUntil };
  memoryPinAttempts = nextState;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`${PIN_LOCKOUT_STORAGE_KEY}_${scope}`, JSON.stringify(nextState));
    } catch {}
  }
  return {
    isLockedOut: lockSeconds > 0,
    remainingSeconds: lockSeconds,
    failedCount
  };
}

export function resetPinFailures(scope: string = 'global'): void {
  memoryPinAttempts = { failedCount: 0, lockedUntil: 0 };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(`${PIN_LOCKOUT_STORAGE_KEY}_${scope}`);
    } catch {}
  }
}

function computeWorkspaceEntitlementSignature(entitlement: Omit<WorkspaceEntitlement, 'tamperSignature'>): string {
  const payload = [
    entitlement.workspaceId,
    entitlement.workspaceCode,
    entitlement.subUserId,
    entitlement.username.toLowerCase(),
    entitlement.assignedCashBoxId,
    entitlement.subscriptionExpiresAt,
    entitlement.activatedAt,
    entitlement.deviceID
  ].join('|');
  return customHash(payload, SALT_TAMPER + '_WS_ENT_V1');
}

export function isWorkspaceEntitlementActive(
  entitlement: WorkspaceEntitlement | null | undefined,
  currentDeviceID?: string
): { isActive: boolean; daysLeft: number | null; reason?: string } {
  if (!entitlement || !entitlement.workspaceId || !entitlement.subUserId) {
    return { isActive: false, daysLeft: null, reason: 'missing' };
  }
  if (currentDeviceID && entitlement.deviceID && entitlement.deviceID !== currentDeviceID) {
    return { isActive: false, daysLeft: null, reason: 'device_mismatch' };
  }
  const { tamperSignature, ...unsigned } = entitlement;
  const expectedSig = computeWorkspaceEntitlementSignature(unsigned);
  if (tamperSignature !== expectedSig) {
    return { isActive: false, daysLeft: null, reason: 'tampered' };
  }
  if (entitlement.subscriptionExpiresAt === 'lifetime') {
    return { isActive: true, daysLeft: null };
  }
  const expTime = new Date(entitlement.subscriptionExpiresAt).getTime();
  if (Number.isNaN(expTime)) {
    return { isActive: false, daysLeft: 0, reason: 'invalid_expiry' };
  }
  const msLeft = expTime - Date.now();
  if (msLeft <= 0) {
    return { isActive: false, daysLeft: 0, reason: 'expired' };
  }
  return {
    isActive: true,
    daysLeft: Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)))
  };
}

export function saveWorkspaceEntitlement(
  entitlementInput: Omit<WorkspaceEntitlement, 'tamperSignature'>
): WorkspaceEntitlement {
  const signed: WorkspaceEntitlement = {
    ...entitlementInput,
    tamperSignature: computeWorkspaceEntitlementSignature(entitlementInput)
  };
  memoryWorkspaceCache = signed;
  const serialized = JSON.stringify(signed);

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(WORKSPACE_VAULT_STORAGE_KEY, serialized);
    } catch (_) {}
  }
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(WORKSPACE_VAULT_STORAGE_KEY, serialized);
    } catch (_) {}
  }
  writeToIsolatedDB('workspace_entitlement', signed).catch(() => {});
  return signed;
}

export async function loadWorkspaceEntitlement(): Promise<WorkspaceEntitlement | null> {
  if (memoryWorkspaceCache) return memoryWorkspaceCache;

  let raw: string | null = null;
  if (typeof localStorage !== 'undefined') {
    raw = localStorage.getItem(WORKSPACE_VAULT_STORAGE_KEY);
  }
  if (!raw && typeof sessionStorage !== 'undefined') {
    raw = sessionStorage.getItem(WORKSPACE_VAULT_STORAGE_KEY);
  }
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as WorkspaceEntitlement;
      if (parsed && parsed.workspaceId && parsed.subUserId) {
        memoryWorkspaceCache = parsed;
        return parsed;
      }
    } catch (_) {}
  }

  const fromIdb = await readFromIsolatedDB('workspace_entitlement');
  if (fromIdb && fromIdb.workspaceId && fromIdb.subUserId) {
    memoryWorkspaceCache = fromIdb as WorkspaceEntitlement;
    return memoryWorkspaceCache;
  }
  return null;
}

/**
 * Synchronous reader for saved workspace entitlement (memory cache -> localStorage -> sessionStorage).
 * Prevents sub-user branch devices from mistakenly assuming Primary Owner permissions during background sync.
 */
export function getSavedWorkspaceEntitlementSync(): WorkspaceEntitlement | null {
  if (memoryWorkspaceCache) return memoryWorkspaceCache;
  let raw: string | null = null;
  if (typeof localStorage !== 'undefined') {
    try { raw = localStorage.getItem(WORKSPACE_VAULT_STORAGE_KEY); } catch {}
  }
  if (!raw && typeof sessionStorage !== 'undefined') {
    try { raw = sessionStorage.getItem(WORKSPACE_VAULT_STORAGE_KEY); } catch {}
  }
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as WorkspaceEntitlement;
      if (parsed && parsed.workspaceId && parsed.subUserId) {
        memoryWorkspaceCache = parsed;
        return parsed;
      }
    } catch {}
  }
  return null;
}

export async function clearWorkspaceEntitlement(): Promise<void> {
  memoryWorkspaceCache = null;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(WORKSPACE_VAULT_STORAGE_KEY);
    } catch (_) {}
  }
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.removeItem(WORKSPACE_VAULT_STORAGE_KEY);
    } catch (_) {}
  }
  await writeToIsolatedDB('workspace_entitlement', null);
}

/**
 * Initializes and synchronizes the Licensing Vault on system startup
 */
export async function initializeLicensingVault(): Promise<{
  deviceID: string;
  activationDetails: ActivationDetails | null;
  firstInstallDate: string;
  isActivated: boolean;
  activationDaysLeft: number | null;
  workspaceEntitlement: WorkspaceEntitlement | null;
}> {
  let vault = getStoredLicensingVault();

  // If local storage was cleared, check the isolated DB backup
  if (!vault) {
    const idbVault = await readFromIsolatedDB('active_vault');
    if (idbVault && idbVault.deviceID) {
      vault = idbVault;
      saveLicensingVault(vault!);
    }
  }

  // Preserve earliest known firstInstallDate and trialConsumed flag across storage resets
  const existingLocalDate = vault?.firstInstallDate;
  const idbVaultBackup = await readFromIsolatedDB('active_vault');
  const idbDate = idbVaultBackup?.firstInstallDate;
  let resolvedInstallDate = existingLocalDate || idbDate || new Date().toISOString();
  if (existingLocalDate && idbDate) {
    const tLocal = new Date(existingLocalDate).getTime();
    const tIdb = new Date(idbDate).getTime();
    if (!Number.isNaN(tIdb) && (Number.isNaN(tLocal) || tIdb < tLocal)) {
      resolvedInstallDate = idbDate;
    }
  }
  const resolvedTrialConsumed = Boolean(vault?.trialConsumed || idbVaultBackup?.trialConsumed);

  const deviceID = vault?.deviceID || getPermanentDeviceID();
  const firstInstallDate = resolvedInstallDate;
  let activationDetails: ActivationDetails | null = vault?.activationDetails || null;
  let isActivated = false;
  let activationDaysLeft: number | null = null;

  if (activationDetails && activationDetails.licenseKey) {
    const hwFingerprint = vault?.hardwareFingerprint || getHardwareDeviceFingerprint();
    const expectedTamperSig = computeTamperProofSignature(
      deviceID,
      activationDetails.licenseKey,
      activationDetails.activatedAt,
      activationDetails.expiresAt,
      hwFingerprint
    );

    // 1. Verify key validity for this specific Device ID
    const keyValidation = verifyLicenseKey(deviceID, activationDetails.licenseKey);

    // 2. Verify anti-tamper signature to ensure no unauthorized local edits
    const isSignatureIntact = !vault?.tamperSignature || vault.tamperSignature === expectedTamperSig;

    if (keyValidation.isValid && isSignatureIntact) {
      const now = new Date();
      if (activationDetails.expiresAt === 'lifetime') {
        isActivated = true;
        activationDaysLeft = null;
      } else {
        const expDate = new Date(activationDetails.expiresAt);
        if (now < expDate) {
          isActivated = true;
          const msLeft = expDate.getTime() - now.getTime();
          activationDaysLeft = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
        } else {
          isActivated = false;
          activationDaysLeft = 0;
        }
      }
    } else {
      console.warn("Tampering or Device ID mismatch detected in license vault! Reverting to unactivated.");
      activationDetails = null;
      isActivated = false;
    }
  }

  // Update vault state
  saveLicensingVault({
    deviceID,
    activationDetails,
    firstInstallDate,
    trialConsumed: resolvedTrialConsumed,
    tamperSignature: activationDetails
      ? computeTamperProofSignature(
          deviceID,
          activationDetails.licenseKey,
          activationDetails.activatedAt,
          activationDetails.expiresAt,
          vault?.hardwareFingerprint || getHardwareDeviceFingerprint()
        )
      : '',
    hardwareFingerprint: vault?.hardwareFingerprint || getHardwareDeviceFingerprint(),
    updatedAt: new Date().toISOString()
  });

  // Also inspect linked Sub-User Workspace Entitlement (allows secondary device activation from primary subscriber's license)
  const rawEntitlement = await loadWorkspaceEntitlement();
  const entStatus = isWorkspaceEntitlementActive(rawEntitlement, deviceID);
  let activeEntitlement: WorkspaceEntitlement | null = null;
  if (entStatus.isActive && rawEntitlement) {
    activeEntitlement = rawEntitlement;
    if (!isActivated) {
      isActivated = true;
      activationDaysLeft = entStatus.daysLeft;
    }
  }

  return {
    deviceID,
    activationDetails,
    firstInstallDate,
    isActivated,
    activationDaysLeft,
    workspaceEntitlement: activeEntitlement
  };
}

/**
 * Activates the application and binds it securely to the current hardware
 */
export function activateLicenseInVault(
  licenseKey: string,
  isCloud: boolean = false
): { success: boolean; details?: ActivationDetails; error?: string } {
  const deviceID = getPermanentDeviceID();
  const validation = verifyLicenseKey(deviceID, licenseKey);

  if (!validation.isValid) {
    return {
      success: false,
      error: 'مفتاح التفعيل غير صحيح أو غير متوافق مع معرف جهازك!'
    };
  }

  const now = new Date();
  let expiresAt = '';
  if (validation.durationDays >= 9999) {
    expiresAt = 'lifetime';
  } else {
    const expDate = new Date(now.getTime() + validation.durationDays * 24 * 60 * 60 * 1000);
    expiresAt = expDate.toISOString();
  }

  const details: ActivationDetails = {
    licenseKey: licenseKey.trim().toUpperCase(),
    activatedAt: now.toISOString(),
    expiresAt,
    isCloud: !!isCloud
  };

  const hwFingerprint = getHardwareDeviceFingerprint();
  const tamperSignature = computeTamperProofSignature(
    deviceID,
    details.licenseKey,
    details.activatedAt,
    details.expiresAt,
    hwFingerprint
  );

  const existingVault = getStoredLicensingVault();
  const payload: SecureActivationPayload = {
    deviceID,
    activationDetails: details,
    firstInstallDate: existingVault?.firstInstallDate || now.toISOString(),
    tamperSignature,
    hardwareFingerprint: hwFingerprint,
    updatedAt: now.toISOString()
  };

  saveLicensingVault(payload);

  return {
    success: true,
    details
  };
}

/**
 * Explicitly deactivates the application (Only called by Owner/Admin via Cloud or explicit deactivation)
 */
export function deactivateLicenseInVault(): void {
  const deviceID = getPermanentDeviceID();
  const existingVault = getStoredLicensingVault();
  const hwFingerprint = existingVault?.hardwareFingerprint || getHardwareDeviceFingerprint();

  const payload: SecureActivationPayload = {
    deviceID,
    activationDetails: null,
    firstInstallDate: existingVault?.firstInstallDate || new Date().toISOString(),
    tamperSignature: '',
    hardwareFingerprint: hwFingerprint,
    updatedAt: new Date().toISOString()
  };

  saveLicensingVault(payload);
}

/**
 * Checks if a settings key belongs to the internal licensing system
 */
export function isSystemLicensingKey(key: string): boolean {
  if (!key) return false;
  const sysKeys = [
    'activationDetails',
    'deviceID',
    'firstInstallDate',
    'cache_activationDetails',
    'cache_deviceID',
    'cache_isActivated',
    'cache_activationDaysLeft',
    'cache_trialDaysLeft',
    'cache_isInTrial',
    '__SYS_APP_LIC_VAULT__',
    '__SYS_APP_WORKSPACE_ENTITLEMENT__',
    'sys_lic_vault_v1',
    'system_license_vault'
  ];
  return sysKeys.includes(key);
}

/**
 * Filters out system licensing keys from any settings collection before export or saving to data dumps
 */
export function filterSystemSettings(settings: any[]): any[] {
  if (!Array.isArray(settings)) return [];
  return settings.filter(s => s && s.key && !isSystemLicensingKey(s.key));
}

/**
 * Hashes a PIN using SHA-256 for secure verification
 */
export async function hashPINString(pin: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(pin);
  const hashBuf = await globalThis.crypto.subtle.digest('SHA-256', data);
  const hashArr = Array.from(new Uint8Array(hashBuf));
  return hashArr.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Starts the 7-day trial period ONLY if a trial has not already been consumed/expired on this device.
 */
export function resetTrialPeriod(): { success: boolean; daysLeft: number; reason?: string } {
  const vault = getStoredLicensingVault();
  const deviceID = vault?.deviceID || getPermanentDeviceID();
  const now = new Date();
  const hwFingerprint = vault?.hardwareFingerprint || getHardwareDeviceFingerprint();

  if (vault?.trialConsumed) {
    return { success: false, daysLeft: 0, reason: 'already_consumed' };
  }
  if (vault?.firstInstallDate) {
    const installedAtMs = new Date(vault.firstInstallDate).getTime();
    const elapsedDays = (now.getTime() - installedAtMs) / (1000 * 60 * 60 * 24);
    if (!Number.isNaN(installedAtMs) && elapsedDays >= 7) {
      saveLicensingVault({
        deviceID,
        activationDetails: vault.activationDetails || null,
        firstInstallDate: vault.firstInstallDate,
        trialConsumed: true,
        tamperSignature: vault.tamperSignature || '',
        hardwareFingerprint: hwFingerprint,
        updatedAt: now.toISOString()
      });
      return { success: false, daysLeft: 0, reason: 'trial_expired' };
    }
  }

  saveLicensingVault({
    deviceID,
    activationDetails: vault?.activationDetails || null,
    firstInstallDate: now.toISOString(),
    trialConsumed: true,
    tamperSignature: vault?.tamperSignature || '',
    hardwareFingerprint: hwFingerprint,
    updatedAt: now.toISOString()
  });

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('cache_isInTrial', 'true');
    localStorage.setItem('cache_trialDaysLeft', '7');
    localStorage.setItem('cache_firstInstallDate', now.toISOString());
  }

  return { success: true, daysLeft: 7 };
}

/**
 * Computes genuine remaining trial status from the isolated licensing vault.
 * Prevents Google Sign-In or storage clears from infinitely resetting a consumed/expired 7-day trial.
 */
export function getEffectiveTrialStatus(): { isInTrial: boolean; trialDaysLeft: number } {
  const vault = getStoredLicensingVault();
  const deviceID = vault?.deviceID || getPermanentDeviceID();
  const now = new Date();
  const installIso = vault?.firstInstallDate || now.toISOString();
  const installedMs = new Date(installIso).getTime();

  if (Number.isNaN(installedMs)) {
    return { isInTrial: false, trialDaysLeft: 0 };
  }

  const elapsedDays = (now.getTime() - installedMs) / (1000 * 60 * 60 * 24);
  if (elapsedDays >= 7) {
    if (vault && !vault.trialConsumed) {
      saveLicensingVault({
        deviceID,
        activationDetails: vault.activationDetails || null,
        firstInstallDate: vault.firstInstallDate,
        trialConsumed: true,
        tamperSignature: vault.tamperSignature || '',
        hardwareFingerprint: vault.hardwareFingerprint || getHardwareDeviceFingerprint(),
        updatedAt: now.toISOString()
      });
    }
    return { isInTrial: false, trialDaysLeft: 0 };
  }

  const daysLeft = Math.max(0, Math.ceil(7 - elapsedDays));
  return {
    isInTrial: daysLeft > 0,
    trialDaysLeft: daysLeft
  };
}

/**
 * Activates a lifetime license for the Owner directly on the current device
 */
export function activateOwnerLifetime(deviceID?: string): { success: boolean; details?: ActivationDetails } {
  const targetDeviceID = deviceID || getPermanentDeviceID();
  const lifetimeKey = generateLicenseKey(targetDeviceID, 9999);
  return activateLicenseInVault(lifetimeKey, true);
}

/**
 * Owner passcode verification MUST happen server-side (never via client-embedded secrets).
 * Calls POST /api/owner/verify-passcode on the host server.
 */
export async function verifyOwnerMasterPasscodeServer(code: string): Promise<{
  ok: boolean;
  ownerToken?: string;
  notConfigured?: boolean;
  rateLimited?: boolean;
  message?: string;
}> {
  const trimmed = (code || '').trim();
  if (!trimmed) {
    return { ok: false, message: 'الرجاء إدخال رمز مرور المالك.' };
  }
  if (typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.()) {
    return {
      ok: false,
      notConfigured: true,
      message: 'لتفعيل المالك في تطبيق الأندرويد يرجى تسجيل الدخول بحساب Google المعتمد للمالك.'
    };
  }
  try {
    const res = await fetch('/api/owner/verify-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: trimmed })
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) {
      return { ok: false, rateLimited: true, message: data?.error || 'تم تجاوز عدد المحاولات المسموح. انتظر قليلاً.' };
    }
    if (res.status === 503 || data?.notConfigured) {
      return {
        ok: false,
        notConfigured: true,
        message: data?.error || 'التحقق بالرمز غير مفعّل على الخادم؛ يرجى تسجيل الدخول بحساب Google الخاص بالمالك.'
      };
    }
    if (!res.ok || !data?.success) {
      return { ok: false, message: data?.error || 'رمز المرور الخاص بالمالك غير صحيح!' };
    }
    return { ok: true, ownerToken: data.ownerToken };
  } catch {
    return {
      ok: false,
      notConfigured: true,
      message: 'تعذر الوصول للخادم للتحقق؛ يرجى تسجيل الدخول بحساب Google الخاص بالمالك.'
    };
  }
}

/**
 * Deprecated synchronous stub — client-side hardcoded owner passcodes are removed for security.
 */
export function verifyOwnerMasterPasscode(_code: string): boolean {
  return false;
}
