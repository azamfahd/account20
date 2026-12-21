import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { cloudDb, getCloudAuth } from './firebase';
import {
  db,
  type AccountingVoucher,
  type AppUser,
  type CashBox,
  type CashBoxTransfer,
  type Customer,
  type Product,
  type StockAllocation,
  type StockTransfer,
  type SyncAuditLogRecord
} from '../db';
import {
  getPermanentDeviceID,
  getSavedWorkspaceEntitlementSync,
  saveWorkspaceEntitlement,
  verifySaltedSecret,
  type WorkspaceEntitlement
} from '../utils/licensing';

export interface CloudWorkspaceMetadata {
  workspaceId: string;
  workspaceCode: string;
  storeName: string;
  ownerUid: string;
  ownerEmail: string;
  ownerDisplayName?: string;
  primaryDeviceId: string;
  licenseKey: string;
  subscriptionExpiresAt: string; // 'lifetime' or ISO date string
  isActive: boolean;
  updatedAt: string;
  createdAt?: string;
}

export interface CloudWorkspaceSubUser {
  id: string;
  name: string;
  username: string;
  googleEmail?: string;
  role: 'admin' | 'cashier';
  roleTemplate?: 'assistant_manager' | 'senior_accountant' | 'standard_cashier' | 'warehouse_keeper' | 'sales_rep' | 'custom';
  actionPermissions?: Record<string, boolean>;
  passwordHash: string;
  pinHash?: string;
  assignedCashBoxId: string;
  assignedCashBoxName?: string;
  assignedSalesCeiling: number | null;
  assignedRemittanceCeiling: number | null;
  offlineStockOnly: boolean;
  canSwitchCashBox?: boolean;
  canTransferBetweenBoxes?: boolean;
  canSettleCashBox?: boolean;
  requireApprovalForVouchers: boolean;
  requireApprovalForTransfers: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface CloudLinkedDevice {
  deviceId: string;
  authorizedUid?: string;
  authorizedEmail?: string;
  subUserId: string;
  username: string;
  displayName: string;
  role: 'admin' | 'cashier';
  assignedCashBoxId: string;
  assignedCashBoxName: string;
  isApproved?: boolean;
  isBlocked: boolean;
  requireApprovalForVouchers?: boolean;
  requireApprovalForTransfers?: boolean;
  joinedAt: string;
  lastSeenAt: string;
}

export interface CloudWorkspaceJoinRequest {
  requesterUid: string;
  requesterEmail: string;
  requesterName: string;
  deviceId: string;
  requestedUsername: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  approvedAt?: string;
  subUserId?: string;
  username?: string;
  rejectReason?: string;
}

export class PendingWorkspaceApprovalError extends Error {
  workspaceId: string;
  workspaceCode: string;
  requesterUid: string;
  storeName: string;

  constructor(params: { workspaceId: string; workspaceCode: string; requesterUid: string; storeName: string; message?: string }) {
    super(
      params.message ||
        `تم إرسال طلب ربط جهازك إلى مدير «${params.storeName}» للموافقة والأمان. سيتم فتح حسابك تلقائياً فور اعتماد المدير.`
    );
    this.name = 'PendingWorkspaceApprovalError';
    this.workspaceId = params.workspaceId;
    this.workspaceCode = params.workspaceCode;
    this.requesterUid = params.requesterUid;
    this.storeName = params.storeName;
  }
}

export interface CloudBranchActivity {
  id: string;
  collectionName: 'vouchers' | 'cash_box_transfers' | 'stock_transfers' | 'sync_ledger';
  kind: 'sale' | 'voucher' | 'cash_transfer' | 'stock_transfer' | 'stock_adjustment' | 'device_joined';
  title: string;
  subtitle: string;
  amountLabel: string;
  userName: string;
  cashBoxName?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'info';
  sourceDeviceId?: string;
  createdAt: string;
  raw: Record<string, any>;
}

export interface ResolvedWorkspacePreview {
  workspaceCode: string;
  workspaceId: string;
  storeName: string;
  subscriptionExpiresAt: string;
  ownerDisplayName?: string;
}

export interface PendingSyncOperation {
  id: string;
  workspaceId: string;
  collectionName:
    | 'products_snapshot'
    | 'customers_snapshot'
    | 'vouchers'
    | 'cash_box_transfers'
    | 'stock_transfers'
    | 'sync_ledger';
  opType?: 'upsert' | 'delete';
  docId: string;
  payload: Record<string, any>;
  createdAt: string;
}

const LOCAL_WORKSPACE_META_KEY = '__SYS_PRIMARY_WORKSPACE_META__';
const PENDING_SYNC_QUEUE_KEY = '__WS_PENDING_SYNC_QUEUE__';
const APPLIED_LEDGER_IDS_KEY = '__WS_APPLIED_LEDGER_IDS__';
const DELETED_ENTITY_IDS_KEY = '__WS_DELETED_ENTITY_IDS__';
const APPLIED_LEDGER_SETTING_KEY = '__ws_applied_ledger_ids';
const DELETED_TOMBSTONES_SETTING_KEY = '__ws_deleted_tombstones';
const TOMBSTONE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

function parseTombstoneStorage(raw: unknown): Map<string, string> {
  const map = new Map<string, string>();
  const nowCutoff = Date.now() - TOMBSTONE_RETENTION_MS;
  const fallbackIso = new Date().toISOString();
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) {
      for (const id of parsed) {
        if (typeof id === 'string' && id) map.set(id, fallbackIso);
      }
    } else if (parsed && typeof parsed === 'object') {
      for (const [id, ts] of Object.entries(parsed as Record<string, unknown>)) {
        if (!id || typeof ts !== 'string') continue;
        const ms = new Date(ts).getTime();
        if (!Number.isFinite(ms) || ms >= nowCutoff) {
          map.set(id, ts);
        }
      }
    }
  } catch {}
  return map;
}

function loadDeletedEntityTombstonesSync(): Map<string, string> {
  if (typeof localStorage === 'undefined') return new Map();
  try {
    return parseTombstoneStorage(localStorage.getItem(DELETED_ENTITY_IDS_KEY));
  } catch {
    return new Map();
  }
}

function saveDeletedEntityTombstonesLocal(map: Map<string, string>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const entries = Array.from(map.entries()).slice(-1500);
    localStorage.setItem(DELETED_ENTITY_IDS_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {}
}

async function hydrateDeletedTombstones(): Promise<Map<string, string>> {
  const merged = loadDeletedEntityTombstonesSync();
  try {
    if (db.settings) {
      const rec = await db.settings.where('key').equals(DELETED_TOMBSTONES_SETTING_KEY).first();
      if (rec?.value) {
        const dbMap = parseTombstoneStorage(rec.value);
        for (const [id, ts] of dbMap.entries()) {
          const prev = merged.get(id);
          if (!prev || toEpochMs(ts) > toEpochMs(prev)) {
            merged.set(id, ts);
          }
        }
      }
    }
  } catch {}
  return merged;
}

async function persistDeletedTombstones(map: Map<string, string>): Promise<void> {
  const nowCutoff = Date.now() - TOMBSTONE_RETENTION_MS;
  const pruned = new Map<string, string>();
  for (const [id, ts] of map.entries()) {
    const ms = toEpochMs(ts);
    if (!ms || ms >= nowCutoff) pruned.set(id, ts);
  }
  saveDeletedEntityTombstonesLocal(pruned);
  try {
    if (db.settings) {
      const obj = Object.fromEntries(Array.from(pruned.entries()).slice(-1500));
      const existing = await db.settings.where('key').equals(DELETED_TOMBSTONES_SETTING_KEY).first();
      if (existing?.id) {
        await db.settings.update(existing.id, { value: obj });
      } else {
        await db.settings.add({ key: DELETED_TOMBSTONES_SETTING_KEY, value: obj });
      }
    }
  } catch {}
}

let inFlightQueueFlush: Promise<{ synced: number; remaining: number }> | null = null;

function notifySyncQueueChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ws-sync-queue-changed'));
  }
}

function toEpochMs(value?: string | null): number {
  if (!value) return 0;
  const t = new Date(value).getTime();
  return Number.isFinite(t) ? t : 0;
}

function roundMoney2(value: unknown): number {
  const n = Number(value || 0);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function normalizeEntityName(value?: string | null): string {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function normalizeBarcode(value?: string | null): string {
  return String(value || '').trim();
}

function normalizePhone(value?: string | null): string {
  return String(value || '').replace(/\s+/g, '').trim();
}

function buildStableCloudId(prefix: 'prod' | 'cust', localId: number | string | undefined, deviceId: string): string {
  const cleanDev = (deviceId || 'DEV').replace(/[^A-Z0-9]/gi, '').slice(-6) || 'DEV';
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}_${cleanDev}_${localId ?? '0'}_${Date.now().toString(36)}_${rand}`;
}

export async function recordSyncAuditLog(
  entry: Omit<SyncAuditLogRecord, 'id' | 'createdAt'> & { createdAt?: string }
): Promise<void> {
  try {
    if (!db.syncAuditLog) return;
    await db.syncAuditLog.add({
      ...entry,
      createdAt: entry.createdAt || new Date().toISOString()
    });
    // Keep audit log bounded to latest 500 entries so IndexedDB stays fast
    const count = await db.syncAuditLog.count();
    if (count > 550) {
      const oldest = await db.syncAuditLog.orderBy('id').limit(count - 500).toArray();
      const ids = oldest.map((o) => o.id).filter((id): id is number => typeof id === 'number');
      if (ids.length > 0) {
        await db.syncAuditLog.bulkDelete(ids);
      }
    }
  } catch (err) {
    console.warn('recordSyncAuditLog skipped:', err);
  }
}

function loadAppliedLedgerIds(): Set<string> {
  if (typeof localStorage === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(APPLIED_LEDGER_IDS_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveAppliedLedgerIds(ids: Set<string>): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const arr = Array.from(ids).slice(-2000);
    localStorage.setItem(APPLIED_LEDGER_IDS_KEY, JSON.stringify(arr));
  } catch {}
}

async function hydrateAppliedLedgerIds(): Promise<Set<string>> {
  const merged = loadAppliedLedgerIds();
  try {
    if (db.settings) {
      const rec = await db.settings.where('key').equals(APPLIED_LEDGER_SETTING_KEY).first();
      if (Array.isArray(rec?.value)) {
        for (const id of rec.value) {
          if (typeof id === 'string' && id) merged.add(id);
        }
      }
    }
  } catch {}
  return merged;
}

async function persistAppliedLedgerIds(ids: Set<string>): Promise<void> {
  const arr = Array.from(ids).slice(-2000);
  saveAppliedLedgerIds(ids);
  try {
    if (db.settings) {
      const existing = await db.settings.where('key').equals(APPLIED_LEDGER_SETTING_KEY).first();
      if (existing?.id) {
        await db.settings.update(existing.id, { value: arr });
      } else {
        await db.settings.add({ key: APPLIED_LEDGER_SETTING_KEY, value: arr });
      }
    }
  } catch {}
}

export function deriveWorkspaceCodeFromDevice(deviceID: string): string {
  const clean = (deviceID || 'STORE').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const suffix = clean.slice(-6).padStart(6, '0');
  return `WS-${suffix}`;
}

export function getSavedPrimaryWorkspaceMeta(): CloudWorkspaceMetadata | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCAL_WORKSPACE_META_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CloudWorkspaceMetadata;
  } catch {
    return null;
  }
}

export function savePrimaryWorkspaceMeta(meta: CloudWorkspaceMetadata): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_WORKSPACE_META_KEY, JSON.stringify(meta));
  } catch {}
}

function loadPendingSyncQueue(): PendingSyncOperation[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PENDING_SYNC_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingSyncOperation[]) : [];
  } catch {
    return [];
  }
}

function savePendingSyncQueue(items: PendingSyncOperation[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PENDING_SYNC_QUEUE_KEY, JSON.stringify(items));
  } catch {}
  notifySyncQueueChanged();
}

export function getPendingSyncQueueCount(): number {
  return loadPendingSyncQueue().length;
}

export function isWorkspaceCodeFormat(input: string): boolean {
  return /^WS-[A-Z0-9]{4,}$/i.test((input || '').trim());
}

export function enqueueWorkspaceSyncOperation(op: Omit<PendingSyncOperation, 'id' | 'createdAt'>): void {
  let queue = loadPendingSyncQueue();
  const deviceId = getPermanentDeviceID();
  const nowIso = new Date().toISOString();
  const opId = `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const shouldDeduplicate =
    op.collectionName === 'products_snapshot' ||
    op.collectionName === 'customers_snapshot' ||
    op.opType === 'delete';

  if (shouldDeduplicate) {
    queue = queue.filter(
      (q) =>
        !(
          q.workspaceId === op.workspaceId &&
          q.collectionName === op.collectionName &&
          q.docId === op.docId
        )
    );
  }

  queue.push({
    ...op,
    opType: op.opType || 'upsert',
    payload: {
      ...op.payload,
      sourceDeviceId: op.payload?.sourceDeviceId || deviceId,
      updatedAt: op.payload?.updatedAt || op.payload?.updated_at || op.payload?.created_at || nowIso
    },
    id: opId,
    createdAt: nowIso
  });
  savePendingSyncQueue(queue);

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const entityType: SyncAuditLogRecord['entityType'] =
      op.collectionName === 'vouchers'
        ? 'voucher'
        : op.collectionName === 'cash_box_transfers'
        ? 'cash_transfer'
        : op.collectionName === 'stock_transfers'
        ? 'stock_transfer'
        : op.collectionName === 'products_snapshot'
        ? 'product'
        : op.collectionName === 'customers_snapshot'
        ? 'customer'
        : 'workspace';
    void recordSyncAuditLog({
      entityType,
      entityId: op.docId,
      recordLabel: String(op.payload?.voucher_number || op.payload?.name || op.payload?.product_name || op.payload?.sale_id || op.docId),
      action: 'queued_offline',
      winnerSource: 'local',
      localUpdatedAt: nowIso,
      summary: 'تم حفظ العملية في طابور المزامنة المحلي لحين عودة الإنترنت',
      sourceDeviceId: deviceId,
      userName: op.payload?.user_name || op.payload?.requested_by
    });
  } else if (typeof navigator !== 'undefined' && navigator.onLine) {
    void syncPendingWorkspaceQueue().catch(() => {});
  }
}

function removeDeletedMarkers(idsToRemove: string[]): void {
  if (idsToRemove.length === 0) return;
  try {
    const map = loadDeletedEntityTombstonesSync();
    let changed = false;
    for (const id of idsToRemove) {
      if (map.delete(id)) changed = true;
    }
    if (changed) {
      saveDeletedEntityTombstonesLocal(map);
    }
  } catch {}
  void (async () => {
    try {
      if (!db.settings) return;
      const existing = await db.settings.where('key').equals(DELETED_TOMBSTONES_SETTING_KEY).first();
      if (existing?.value && typeof existing.value === 'object') {
        const map = parseTombstoneStorage(existing.value);
        let dbChanged = false;
        for (const id of idsToRemove) {
          if (map.delete(id)) dbChanged = true;
        }
        if (dbChanged) {
          await persistDeletedTombstones(map);
        }
      }
    } catch {}
  })();
}

/**
 * Checks strictly whether the current device is the Primary Workspace Owner (not a linked branch sub-user).
 */
export function isCurrentDeviceWorkspaceOwner(workspaceId: string): boolean {
  if (!workspaceId) return false;
  const entitlement = getSavedWorkspaceEntitlementSync();
  if (entitlement && entitlement.workspaceId === workspaceId) return false;
  const primaryMeta = getSavedPrimaryWorkspaceMeta();
  return Boolean(primaryMeta?.workspaceId === workspaceId);
}

/**
 * Syncs a single local Product upsert (add/edit/stock change/sale deduction/refund) immediately to products_snapshot
 * when the current device is the Primary Workspace Owner (or queues offline until connected).
 */
export async function syncProductSnapshotToCloud(workspaceId: string, product: Product): Promise<void> {
  if (!workspaceId || !product?.id) return;
  if (!isCurrentDeviceWorkspaceOwner(workspaceId)) return;

  const deviceId = getPermanentDeviceID();
  const nowIso = product.updated_at || new Date().toISOString();
  let cloudId = product.cloud_id;
  if (!cloudId) {
    cloudId = buildStableCloudId('prod', product.id, deviceId);
    try {
      await db.products.update(product.id, { cloud_id: cloudId, updated_at: nowIso });
    } catch {}
  }

  removeDeletedMarkers([cloudId, `legacy_prod_${product.id}`]);

  enqueueWorkspaceSyncOperation({
    workspaceId,
    collectionName: 'products_snapshot',
    opType: 'upsert',
    docId: cloudId,
    payload: {
      id: product.id,
      cloud_id: cloudId,
      name: product.name,
      category: product.category || 'عام',
      barcode: product.barcode || '',
      sale_price: roundMoney2(product.sale_price),
      cost_price: roundMoney2(product.cost_price),
      stock_quantity: roundMoney2(product.stock_quantity),
      unit: product.unit || 'حبة',
      __deleted: false,
      sourceDeviceId: deviceId,
      updatedAt: nowIso
    }
  });
}

/**
 * Syncs a single local Customer upsert (add/edit/payment/debt/refund/adjustment) immediately to customers_snapshot
 * when the current device is the Primary Workspace Owner (or queues offline until connected).
 */
export async function syncCustomerSnapshotToCloud(workspaceId: string, customer: Customer): Promise<void> {
  if (!workspaceId || !customer?.id) return;
  if (!isCurrentDeviceWorkspaceOwner(workspaceId)) return;

  const deviceId = getPermanentDeviceID();
  const nowIso = customer.updated_at || new Date().toISOString();
  let cloudId = customer.cloud_id;
  if (!cloudId) {
    cloudId = buildStableCloudId('cust', customer.id, deviceId);
    try {
      await db.customers.update(customer.id, { cloud_id: cloudId, updated_at: nowIso });
    } catch {}
  }

  removeDeletedMarkers([cloudId, `legacy_cust_${customer.id}`]);

  enqueueWorkspaceSyncOperation({
    workspaceId,
    collectionName: 'customers_snapshot',
    opType: 'upsert',
    docId: cloudId,
    payload: {
      id: customer.id,
      cloud_id: cloudId,
      name: customer.name,
      phone: customer.phone || '',
      balance: roundMoney2(customer.balance),
      __deleted: false,
      sourceDeviceId: deviceId,
      updatedAt: nowIso
    }
  });
}

/**
 * Publishes or updates the primary activated subscriber's Cloud Workspace to Firebase Firestore.
 * Never uploads plaintext passwords or plaintext PINs — only salted hashes!
 */
export async function publishPrimaryWorkspaceToCloud(params: {
  deviceID: string;
  licenseKey: string;
  subscriptionExpiresAt: string;
  storeName: string;
  ownerUid: string;
  ownerEmail: string;
  ownerDisplayName?: string;
  cashBoxes: CashBox[];
  appUsers: AppUser[];
  products?: Product[];
  customers?: Customer[];
  stockAllocations?: StockAllocation[];
  vouchers?: AccountingVoucher[];
  cashBoxTransfers?: CashBoxTransfer[];
  stockTransfers?: StockTransfer[];
}): Promise<CloudWorkspaceMetadata> {
  const auth = getCloudAuth();
  if (!auth?.currentUser || auth.currentUser.uid !== params.ownerUid) {
    throw new Error('يجب تسجيل الدخول بحساب Google المالك للمساحة أولاً.');
  }
  if (!params.licenseKey) {
    throw new Error('يجب أن يكون البرنامج مفعّلاً بترخيص ساري لنشر مساحة العمل السحابية.');
  }

  const workspaceCode = getSavedPrimaryWorkspaceMeta()?.workspaceCode || deriveWorkspaceCodeFromDevice(params.deviceID);
  const workspaceId = `ws_${params.deviceID.replace(/[^A-Z0-9]/gi, '_')}`;
  const now = new Date().toISOString();

  const meta: CloudWorkspaceMetadata = {
    workspaceId,
    workspaceCode,
    storeName: params.storeName || 'متجري الذكي',
    ownerUid: params.ownerUid,
    ownerEmail: params.ownerEmail || '',
    ownerDisplayName: params.ownerDisplayName || '',
    primaryDeviceId: params.deviceID,
    licenseKey: params.licenseKey,
    subscriptionExpiresAt: params.subscriptionExpiresAt || 'lifetime',
    isActive: true,
    updatedAt: now,
    createdAt: getSavedPrimaryWorkspaceMeta()?.createdAt || now
  };

  // Guard: suspended or revoked Store Owners cannot republish or reactivate workspaces
  const [issuedSnap, existingWsSnap] = await Promise.all([
    getDoc(doc(cloudDb, 'issued_licenses', params.deviceID)).catch(() => null),
    getDoc(doc(cloudDb, 'workspaces', workspaceId)).catch(() => null)
  ]);
  if (issuedSnap?.exists() && (issuedSnap.data() as any)?.status === 'revoked') {
    throw new Error('تم إيقاف أو سحب ترخيص هذا المتجر من قِبل إدارة البرنامج ولا يمكن ربط أو مزامنة مساحة العمل.');
  }
  if (existingWsSnap?.exists()) {
    const existingWs = existingWsSnap.data() as { isActive?: boolean; suspendReason?: string };
    if (existingWs.isActive === false) {
      const reason = (existingWs.suspendReason || '').trim();
      throw new Error(
        reason
          ? `تم إيقاف صلاحية مساحة عمل المتجر من قِبل إدارة البرنامج.\nالسبب: ${reason}`
          : 'تم إيقاف صلاحية مساحة عمل المتجر من قِبل إدارة البرنامج.'
      );
    }
  }

  // 1. Save main workspace doc & public directory pointer
  await setDoc(doc(cloudDb, 'workspaces', workspaceId), meta, { merge: true });
  await setDoc(doc(cloudDb, 'workspace_directory', workspaceCode), {
    workspaceCode,
    workspaceId,
    ownerUid: params.ownerUid,
    storeName: meta.storeName,
    isActive: true,
    subscriptionExpiresAt: meta.subscriptionExpiresAt,
    updatedAt: now
  }, { merge: true });

  // 2. Sync Cash Boxes (and prune removed boxes from cloud)
  const activeBoxIds = new Set<string>();
  for (const box of params.cashBoxes) {
    const boxId = String(box.cloud_id || box.id);
    activeBoxIds.add(boxId);
    const boxOwner = params.appUsers.find((u) => u.id === box.assigned_user_id || u.assigned_cash_box_id === box.id);
    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'cash_boxes', boxId), {
      id: box.id || boxId,
      cloud_id: boxId,
      name: box.name,
      box_type: box.box_type,
      assigned_user_id: box.assigned_user_id ?? null,
      assigned_user_name: boxOwner?.name || '',
      opening_balance: Number(box.opening_balance || 0),
      sales_ceiling: box.sales_ceiling ?? null,
      remittance_ceiling: box.remittance_ceiling ?? null,
      require_approval_above: box.require_approval_above ?? null,
      is_default: !!box.is_default,
      is_active: box.is_active !== false,
      updatedAt: now
    }, { merge: true });
  }
  try {
    const cloudBoxesSnap = await getDocs(collection(cloudDb, 'workspaces', workspaceId, 'cash_boxes'));
    for (const d of cloudBoxesSnap.docs) {
      if (!activeBoxIds.has(d.id)) {
        await deleteDoc(d.ref).catch(() => {});
      }
    }
  } catch {}

  // 3. Sync Sub-Users (Strictly salted hashes only — NEVER plaintext pin/password! Prune removed users/logins/invites)
  const activeSubUserDocIds = new Set<string>();
  const activeSubUserLogins = new Set<string>();
  const activeAuthorizedEmails = new Set<string>();
  for (const user of params.appUsers) {
    if (!user.id) continue;
    const assignedBox = params.cashBoxes.find((b) => String(b.id) === String(user.assigned_cash_box_id));
    const subDocId = user.cloud_id || `sub_${user.id}`;
    const username = (user.username || `user_${user.id}`).trim().toLowerCase();
    const cleanGoogleEmail = (user.google_email || '').trim().toLowerCase();
    activeSubUserDocIds.add(subDocId);
    const subPayload: CloudWorkspaceSubUser = {
      id: String(user.id),
      name: user.name,
      username,
      ...(cleanGoogleEmail ? { googleEmail: cleanGoogleEmail } : {}),
      role: user.role,
      roleTemplate: user.role_template || (user.role === 'admin' ? 'assistant_manager' : 'standard_cashier'),
      actionPermissions: user.action_permissions || {},
      passwordHash: user.password_hash || user.pin_hash || '',
      pinHash: user.pin_hash || '',
      assignedCashBoxId: String(user.assigned_cash_box_id || ''),
      assignedCashBoxName: assignedBox?.name || '',
      assignedSalesCeiling: user.assigned_sales_ceiling ?? null,
      assignedRemittanceCeiling: user.assigned_remittance_ceiling ?? null,
      offlineStockOnly: !!user.offline_stock_only,
      canSwitchCashBox: !!user.can_switch_cash_box,
      canTransferBetweenBoxes: user.can_transfer_between_boxes !== false,
      canSettleCashBox: user.can_settle_cash_box !== false,
      requireApprovalForVouchers: user.require_approval_for_vouchers !== false,
      requireApprovalForTransfers: user.require_approval_for_transfers !== false,
      isActive: user.is_active !== false,
      updatedAt: now
    };
    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'sub_users', subDocId), subPayload, { merge: true });
    const cleanUsername = (user.username || '').trim().toLowerCase();
    if (cleanUsername) {
      activeSubUserLogins.add(cleanUsername);
      await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'sub_user_logins', cleanUsername), subPayload, { merge: true });
    }
    if (cleanGoogleEmail && cleanGoogleEmail.includes('@')) {
      activeAuthorizedEmails.add(cleanGoogleEmail);
      await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'authorized_emails', cleanGoogleEmail), {
        email: cleanGoogleEmail,
        subUserId: subDocId,
        subNumericId: String(user.id),
        username,
        displayName: user.name,
        role: user.role,
        assignedCashBoxId: String(user.assigned_cash_box_id || ''),
        assignedCashBoxName: assignedBox?.name || '',
        requireApprovalForVouchers: user.require_approval_for_vouchers !== false,
        requireApprovalForTransfers: user.require_approval_for_transfers !== false,
        isActive: user.is_active !== false,
        updatedAt: now
      }, { merge: true });
    }
  }
  try {
    const [cloudSubsSnap, cloudLoginsSnap, cloudAuthEmailsSnap] = await Promise.all([
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'sub_users')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'sub_user_logins')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'authorized_emails'))
    ]);
    for (const d of cloudSubsSnap.docs) {
      if (!activeSubUserDocIds.has(d.id)) {
        await deleteDoc(d.ref).catch(() => {});
      }
    }
    for (const d of cloudLoginsSnap.docs) {
      if (!activeSubUserLogins.has(d.id)) {
        await deleteDoc(d.ref).catch(() => {});
      }
    }
    for (const d of cloudAuthEmailsSnap.docs) {
      if (!activeAuthorizedEmails.has(d.id)) {
        await deleteDoc(d.ref).catch(() => {});
      }
    }
  } catch {}

  // 4. Sync Stock Allocations (and prune removed allocations)
  const activeAllocIds = new Set<string>();
  for (const alloc of params.stockAllocations || []) {
    const allocId = `alloc_${alloc.user_id}_${alloc.product_id}`;
    activeAllocIds.add(allocId);
    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'stock_allocations', allocId), {
      user_id: String(alloc.user_id),
      user_name: alloc.user_name || '',
      product_id: String(alloc.product_id),
      product_name: alloc.product_name || '',
      allocated_quantity: Number(alloc.allocated_quantity || 0),
      updated_at: alloc.updated_at || now
    }, { merge: true });
  }
  try {
    const cloudAllocsSnap = await getDocs(collection(cloudDb, 'workspaces', workspaceId, 'stock_allocations'));
    for (const d of cloudAllocsSnap.docs) {
      if (!activeAllocIds.has(d.id)) {
        await deleteDoc(d.ref).catch(() => {});
      }
    }
  } catch {}

  // 5. Sync Product Catalog & Customers snapshots (Tombstone-aware, queue-guarded, chunked batching without slice caps)
  const tombstones = await hydrateDeletedTombstones();
  const queuedKeys = new Set(
    loadPendingSyncQueue()
      .filter((q) => q.workspaceId === workspaceId)
      .map((q) => `${q.collectionName}:${q.docId}`)
  );

  const commitFirestoreOps = async (
    ops: Array<{ ref: any; type: 'set' | 'delete'; data?: Record<string, any> }>
  ) => {
    const CHUNK = 350;
    for (let i = 0; i < ops.length; i += CHUNK) {
      const batch = writeBatch(cloudDb);
      for (const op of ops.slice(i, i + CHUNK)) {
        if (op.type === 'delete') batch.delete(op.ref);
        else batch.set(op.ref, op.data || {}, { merge: true });
      }
      await batch.commit();
    }
  };

  const existingCloudProds: Array<{ docId: string; data: any }> = [];
  const existingCloudCusts: Array<{ docId: string; data: any }> = [];
  const cleanupOps: Array<{ ref: any; type: 'set' | 'delete'; data?: Record<string, any> }> = [];
  try {
    const [cloudProdSnap, cloudCustSnap] = await Promise.all([
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'products_snapshot')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'customers_snapshot'))
    ]);
    for (const d of cloudProdSnap.docs) {
      const data = d.data() as any;
      if (data.__deleted) {
        const delTs = data.deletedAt || data.updatedAt || now;
        if (toEpochMs(delTs) > 0 && Date.now() - toEpochMs(delTs) > TOMBSTONE_RETENTION_MS) {
          cleanupOps.push({ ref: d.ref, type: 'delete' });
        } else {
          tombstones.set(d.id, delTs);
          if (data.id != null) tombstones.set(`legacy_prod_${data.id}`, delTs);
        }
        continue;
      }
      const localTombTs =
        tombstones.get(d.id) || (data.id != null ? tombstones.get(`legacy_prod_${data.id}`) : undefined);
      if (localTombTs && toEpochMs(localTombTs) >= toEpochMs(data.updatedAt || data.updated_at)) {
        cleanupOps.push({
          ref: d.ref,
          type: 'set',
          data: { __deleted: true, deletedAt: localTombTs, updatedAt: localTombTs, sourceDeviceId: params.deviceID }
        });
        continue;
      }
      existingCloudProds.push({ docId: d.id, data });
    }
    for (const d of cloudCustSnap.docs) {
      const data = d.data() as any;
      if (data.__deleted) {
        const delTs = data.deletedAt || data.updatedAt || now;
        if (toEpochMs(delTs) > 0 && Date.now() - toEpochMs(delTs) > TOMBSTONE_RETENTION_MS) {
          cleanupOps.push({ ref: d.ref, type: 'delete' });
        } else {
          tombstones.set(d.id, delTs);
          if (data.id != null) tombstones.set(`legacy_cust_${data.id}`, delTs);
        }
        continue;
      }
      const localTombTs =
        tombstones.get(d.id) || (data.id != null ? tombstones.get(`legacy_cust_${data.id}`) : undefined);
      if (localTombTs && toEpochMs(localTombTs) >= toEpochMs(data.updatedAt || data.updated_at)) {
        cleanupOps.push({
          ref: d.ref,
          type: 'set',
          data: { __deleted: true, deletedAt: localTombTs, updatedAt: localTombTs, sourceDeviceId: params.deviceID }
        });
        continue;
      }
      existingCloudCusts.push({ docId: d.id, data });
    }
  } catch {}

  const writeOps: Array<{ ref: any; type: 'set' | 'delete'; data?: Record<string, any> }> = [...cleanupOps];

  for (const prod of params.products || []) {
    if (!prod.id) continue;
    const prodBarcode = normalizeBarcode(prod.barcode);
    const prodNameNorm = normalizeEntityName(prod.name);
    const matchedCloud = existingCloudProds.find(
      (c) =>
        (prod.cloud_id && c.docId === prod.cloud_id) ||
        (prodBarcode && normalizeBarcode(c.data.barcode) === prodBarcode) ||
        (prodNameNorm && normalizeEntityName(c.data.name) === prodNameNorm)
    );
    const resolvedDocId = matchedCloud?.docId || prod.cloud_id || buildStableCloudId('prod', prod.id, params.deviceID);

    // Check if tombstoned in cloud/local after local edit -> delete locally instead of resurrecting
    const tombTs = tombstones.get(resolvedDocId) || tombstones.get(`legacy_prod_${prod.id}`);
    if (tombTs && toEpochMs(tombTs) >= toEpochMs(prod.updated_at)) {
      await db.products.delete(prod.id).catch(() => {});
      continue;
    }
    if (queuedKeys.has(`products_snapshot:${resolvedDocId}`)) continue;

    const cloudProd = matchedCloud?.data;
    const cloudTs = cloudProd?.updatedAt || cloudProd?.updated_at;
    const localTs = prod.updated_at || cloudTs || now;

    if (prod.cloud_id !== resolvedDocId) {
      await db.products.update(prod.id, { cloud_id: resolvedDocId, updated_at: localTs }).catch(() => {});
    }

    if (
      cloudProd &&
      cloudTs &&
      prod.updated_at &&
      toEpochMs(cloudTs) > toEpochMs(prod.updated_at) + 1000 &&
      (roundMoney2(cloudProd.sale_price ?? prod.sale_price) !== roundMoney2(prod.sale_price) ||
        roundMoney2(cloudProd.stock_quantity ?? prod.stock_quantity) !== roundMoney2(prod.stock_quantity) ||
        roundMoney2(cloudProd.cost_price ?? prod.cost_price) !== roundMoney2(prod.cost_price) ||
        normalizeEntityName(cloudProd.name) !== prodNameNorm)
    ) {
      await db.products.update(prod.id, {
        cloud_id: resolvedDocId,
        name: cloudProd.name || prod.name,
        category: cloudProd.category || prod.category,
        barcode: cloudProd.barcode || prod.barcode,
        sale_price: roundMoney2(cloudProd.sale_price ?? prod.sale_price),
        cost_price: roundMoney2(cloudProd.cost_price ?? prod.cost_price),
        stock_quantity: roundMoney2(cloudProd.stock_quantity ?? prod.stock_quantity),
        unit: cloudProd.unit || prod.unit,
        updated_at: cloudTs
      });
      await recordSyncAuditLog({
        entityType: 'product',
        entityId: resolvedDocId,
        recordLabel: prod.name,
        action: 'conflict_resolved',
        winnerSource: 'cloud',
        localUpdatedAt: prod.updated_at,
        cloudUpdatedAt: cloudTs,
        summary: `اعتماد نسخة السحابة الأحدث للصنف «${prod.name}» (السعر: ${cloudProd.sale_price}، الكمية: ${cloudProd.stock_quantity})`,
        previousSnapshot: JSON.stringify({ sale_price: prod.sale_price, stock_quantity: prod.stock_quantity }),
        winningSnapshot: JSON.stringify({ sale_price: cloudProd.sale_price, stock_quantity: cloudProd.stock_quantity }),
        sourceDeviceId: cloudProd.sourceDeviceId
      });
      continue;
    }

    writeOps.push({
      ref: doc(cloudDb, 'workspaces', workspaceId, 'products_snapshot', resolvedDocId),
      type: 'set',
      data: {
        id: prod.id,
        cloud_id: resolvedDocId,
        name: prod.name,
        category: prod.category,
        barcode: prod.barcode || '',
        sale_price: roundMoney2(prod.sale_price),
        cost_price: roundMoney2(prod.cost_price),
        stock_quantity: roundMoney2(prod.stock_quantity),
        unit: prod.unit || 'حبة',
        __deleted: false,
        sourceDeviceId: params.deviceID,
        updatedAt: localTs
      }
    });
  }

  // 6. Sync Customers snapshot (all records, tombstone-aware)
  for (const cust of params.customers || []) {
    if (!cust.id) continue;
    const custPhone = normalizePhone(cust.phone);
    const custNameNorm = normalizeEntityName(cust.name);
    const matchedCloud = existingCloudCusts.find(
      (c) =>
        (cust.cloud_id && c.docId === cust.cloud_id) ||
        (custPhone && normalizePhone(c.data.phone) === custPhone) ||
        (custNameNorm && normalizeEntityName(c.data.name) === custNameNorm)
    );
    const resolvedDocId = matchedCloud?.docId || cust.cloud_id || buildStableCloudId('cust', cust.id, params.deviceID);

    const tombTs = tombstones.get(resolvedDocId) || tombstones.get(`legacy_cust_${cust.id}`);
    if (tombTs && toEpochMs(tombTs) >= toEpochMs(cust.updated_at)) {
      await db.customers.delete(cust.id).catch(() => {});
      continue;
    }
    if (queuedKeys.has(`customers_snapshot:${resolvedDocId}`)) continue;

    const cloudCust = matchedCloud?.data;
    const cloudTs = cloudCust?.updatedAt || cloudCust?.updated_at;
    const localTs = cust.updated_at || cloudTs || now;

    if (cust.cloud_id !== resolvedDocId) {
      await db.customers.update(cust.id, { cloud_id: resolvedDocId, updated_at: localTs }).catch(() => {});
    }

    if (
      cloudCust &&
      cloudTs &&
      cust.updated_at &&
      toEpochMs(cloudTs) > toEpochMs(cust.updated_at) + 1000 &&
      (roundMoney2(cloudCust.balance ?? cust.balance) !== roundMoney2(cust.balance) ||
        normalizePhone(cloudCust.phone) !== custPhone ||
        normalizeEntityName(cloudCust.name) !== custNameNorm)
    ) {
      await db.customers.update(cust.id, {
        cloud_id: resolvedDocId,
        name: cloudCust.name || cust.name,
        phone: cloudCust.phone ?? cust.phone,
        balance: roundMoney2(cloudCust.balance ?? cust.balance),
        updated_at: cloudTs
      });
      await recordSyncAuditLog({
        entityType: 'customer',
        entityId: resolvedDocId,
        recordLabel: cust.name,
        action: 'conflict_resolved',
        winnerSource: 'cloud',
        localUpdatedAt: cust.updated_at,
        cloudUpdatedAt: cloudTs,
        summary: `اعتماد نسخة السحابة الأحدث للعميل «${cust.name}» (الرصيد: ${cloudCust.balance})`,
        previousSnapshot: JSON.stringify({ balance: cust.balance, phone: cust.phone }),
        winningSnapshot: JSON.stringify({ balance: cloudCust.balance, phone: cloudCust.phone }),
        sourceDeviceId: cloudCust.sourceDeviceId
      });
      continue;
    }

    writeOps.push({
      ref: doc(cloudDb, 'workspaces', workspaceId, 'customers_snapshot', resolvedDocId),
      type: 'set',
      data: {
        id: cust.id,
        cloud_id: resolvedDocId,
        name: cust.name,
        phone: cust.phone || '',
        balance: roundMoney2(cust.balance),
        __deleted: false,
        sourceDeviceId: params.deviceID,
        updatedAt: localTs
      }
    });
  }

  // 7. Sync ALL Vouchers (tombstone-aware, no 200 cap)
  for (const v of params.vouchers || []) {
    const vId = String(v.cloud_id || v.voucher_number || `v_${v.id}`);
    const tombTs = tombstones.get(vId) || (v.id != null ? tombstones.get(`legacy_v_${v.id}`) : undefined);
    if (tombTs && toEpochMs(tombTs) >= toEpochMs(v.approved_at || v.created_at)) {
      if (v.id) await db.vouchers?.delete(v.id).catch(() => {});
      continue;
    }
    if (queuedKeys.has(`vouchers:${vId}`)) continue;
    const vBox = params.cashBoxes.find((b) => b.id === v.cash_box_id);
    const tBox = v.target_cash_box_id != null ? params.cashBoxes.find((b) => b.id === v.target_cash_box_id) : undefined;
    writeOps.push({
      ref: doc(cloudDb, 'workspaces', workspaceId, 'vouchers', vId),
      type: 'set',
      data: {
        voucher_number: v.voucher_number,
        voucher_type: v.voucher_type,
        target_type: v.target_type,
        amount: Number(v.amount || 0),
        cash_box_id: v.cash_box_id ?? null,
        cash_box_name: vBox?.name || '',
        target_cash_box_id: v.target_cash_box_id ?? null,
        target_cash_box_name: tBox?.name || '',
        party_name: v.party_name || '',
        notes: v.notes || '',
        user_id: v.user_id ?? null,
        user_name: v.user_name || '',
        approval_status: v.approval_status,
        approved_by: v.approved_by || null,
        approved_at: v.approved_at || null,
        rejection_reason: v.rejection_reason || null,
        __deleted: false,
        created_at: v.created_at
      }
    });
  }

  await commitFirestoreOps(writeOps);
  await persistDeletedTombstones(tombstones);

  savePrimaryWorkspaceMeta(meta);
  return meta;
}

/**
 * Looks up a Google user's existing workspace in Firestore when signing in on their primary device
 */
export async function syncWorkspaceByGoogleUser(ownerUid: string): Promise<CloudWorkspaceMetadata | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const q = query(collection(cloudDb, 'workspaces'), where('ownerUid', '==', ownerUid));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const meta = snap.docs[0].data() as CloudWorkspaceMetadata;
    savePrimaryWorkspaceMeta(meta);
    return meta;
  } catch (err) {
    console.warn('syncWorkspaceByGoogleUser warning:', err);
    return null;
  }
}

function isSubscriptionStillValid(expiresAt: string): boolean {
  if (!expiresAt) return false;
  if (expiresAt === 'lifetime') return true;
  const t = new Date(expiresAt).getTime();
  return !Number.isNaN(t) && t > Date.now();
}

/**
 * Resolves a workspace code (WS-XXXXXX) from workspace_directory and verifies subscription status
 * (requires authenticated Google session).
 */
export async function resolveWorkspaceByCode(workspaceCode: string): Promise<ResolvedWorkspacePreview> {
  const auth = getCloudAuth();
  if (!auth?.currentUser) {
    throw new Error('يرجى تسجيل الدخول بحساب Google أولاً للتحقق من كود مساحة العمل.');
  }

  const cleanCode = (workspaceCode || '').trim().toUpperCase();
  if (!cleanCode) {
    throw new Error('يرجى إدخال كود مساحة العمل أولاً.');
  }

  const dirSnap = await getDoc(doc(cloudDb, 'workspace_directory', cleanCode));
  if (!dirSnap.exists()) {
    throw new Error('كود مساحة العمل غير موجود. تأكد من الكود الصحيح من المدير.');
  }

  const dirData = dirSnap.data() as {
    workspaceId: string;
    storeName: string;
    isActive: boolean;
    subscriptionExpiresAt: string;
    suspendReason?: string;
  };

  if (!dirData.isActive) {
    const reason = (dirData.suspendReason || '').trim();
    throw new Error(
      reason
        ? `تم إيقاف صلاحية متجر «${dirData.storeName || 'الرئيسي'}» من قِبل إدارة البرنامج.\nالسبب: ${reason}`
        : `تم إيقاف صلاحية متجر «${dirData.storeName || 'الرئيسي'}» من قِبل إدارة البرنامج.`
    );
  }
  if (!isSubscriptionStillValid(dirData.subscriptionExpiresAt)) {
    throw new Error('انتهى اشتراك مساحة العمل الرئيسية. يرجى التواصل مع مدير المتجر لتجديد الصلاحية.');
  }

  return {
    workspaceCode: cleanCode,
    workspaceId: dirData.workspaceId,
    storeName: dirData.storeName || 'متجر مرتبط',
    subscriptionExpiresAt: dirData.subscriptionExpiresAt
  };
}

/**
 * Secondary-Device Sub-User Cloud Join ("الارتباط السحابي بمساحة عمل"):
 * Requires verified Google Firebase Auth (`auth.currentUser`).
 * Checks either pre-approved `member_uids/{uid}` OR Owner-issued `authorized_emails/{email}`.
 * If neither is provisioned yet, submits a secure `join_requests/{uid}` for 1-click Manager approval
 * and throws `PendingWorkspaceApprovalError` so the device awaits authorization cleanly.
 */
export async function joinWorkspaceAsSubUser(params: {
  workspaceCode: string;
  username: string;
  password: string;
}): Promise<{ entitlement: WorkspaceEntitlement; localUser: AppUser }> {
  const auth = getCloudAuth();
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('يجب تسجيل الدخول بحساب Google أولاً لحماية وربط جهاز الموظف بمساحة العمل.');
  }

  const cleanCode = params.workspaceCode.trim().toUpperCase();
  const cleanUsername = params.username.trim().toLowerCase();
  const cleanPassword = params.password.trim();

  if (!cleanCode || !cleanUsername || !cleanPassword) {
    throw new Error('يرجى إدخال كود مساحة العمل، اسم المستخدم، وكلمة المرور.');
  }

  // 1. Resolve workspaceId from workspace_directory/{workspaceCode}
  const dirSnap = await getDoc(doc(cloudDb, 'workspace_directory', cleanCode));
  if (!dirSnap.exists()) {
    throw new Error('كود مساحة العمل غير موجود. تأكد من الكود الصحيح من المدير.');
  }
  const dirData = dirSnap.data() as {
    workspaceId: string;
    storeName: string;
    isActive: boolean;
    subscriptionExpiresAt: string;
    suspendReason?: string;
  };

  if (!dirData.isActive) {
    const reason = (dirData.suspendReason || '').trim();
    throw new Error(
      reason
        ? `تم إيقاف صلاحية متجر «${dirData.storeName || 'الرئيسي'}» من قِبل إدارة البرنامج.\nالسبب: ${reason}`
        : `تم إيقاف صلاحية متجر «${dirData.storeName || 'الرئيسي'}» من قِبل إدارة البرنامج.`
    );
  }
  if (!isSubscriptionStillValid(dirData.subscriptionExpiresAt)) {
    throw new Error('انتهى اشتراك مساحة العمل الرئيسية. يرجى التواصل مع مدير المتجر لتجديد الصلاحية.');
  }

  const deviceID = getPermanentDeviceID();
  const uid = currentUser.uid;
  const userEmail = (currentUser.email || '').trim().toLowerCase();
  const nowIso = new Date().toISOString();

  // 2. Verify owner-authorized membership (`member_uids/{uid}`) or Owner-issued email invite (`authorized_emails/{email}`)
  let assignedSubUserId = '';
  const memberRef = doc(cloudDb, 'workspaces', dirData.workspaceId, 'member_uids', uid);
  const memberSnap = await getDoc(memberRef).catch(() => null);

  if (memberSnap && memberSnap.exists()) {
    const mData = memberSnap.data() as any;
    if (mData.isActive === false) {
      throw new Error('تم إيقاف عضوية حسابك في مساحة العمل من قِبل المدير.');
    }
    assignedSubUserId = String(mData.subUserId || '');
  } else if (userEmail) {
    const inviteSnap = await getDoc(doc(cloudDb, 'workspaces', dirData.workspaceId, 'authorized_emails', userEmail)).catch(() => null);
    if (inviteSnap && inviteSnap.exists()) {
      const inv = inviteSnap.data() as any;
      if (inv.isActive === false) {
        throw new Error('تم إيقاف صلاحية الدعوة لحسابك من قِبل المدير.');
      }
      assignedSubUserId = String(inv.subUserId || '');
      // Claim authorized UID membership and register approved linked_device
      await setDoc(memberRef, {
        uid,
        subUserId: assignedSubUserId,
        username: inv.username || cleanUsername,
        deviceId: deviceID,
        isActive: true,
        approvedAt: nowIso
      }, { merge: true });

      const devRef = doc(cloudDb, 'workspaces', dirData.workspaceId, 'linked_devices', deviceID);
      const devSnap = await getDoc(devRef).catch(() => null);
      if (!devSnap || !devSnap.exists()) {
        await setDoc(devRef, {
          deviceId: deviceID,
          authorizedUid: uid,
          authorizedEmail: userEmail,
          subUserId: assignedSubUserId,
          username: inv.username || cleanUsername,
          displayName: inv.displayName || cleanUsername,
          role: inv.role === 'admin' ? 'admin' : 'cashier',
          assignedCashBoxId: String(inv.assignedCashBoxId || ''),
          assignedCashBoxName: String(inv.assignedCashBoxName || ''),
          isApproved: true,
          isBlocked: false,
          requireApprovalForVouchers: inv.requireApprovalForVouchers !== false,
          requireApprovalForTransfers: inv.requireApprovalForTransfers !== false,
          joinedAt: nowIso,
          lastSeenAt: nowIso
        });
      }
    }
  }

  if (!assignedSubUserId) {
    // Submit pending join request awaiting Owner approval (cannot bypass security rules without owner authorization)
    const joinReqRef = doc(cloudDb, 'workspaces', dirData.workspaceId, 'join_requests', uid);
    const existingJoinSnap = await getDoc(joinReqRef).catch(() => null);
    if (existingJoinSnap && existingJoinSnap.exists() && (existingJoinSnap.data() as any)?.status === 'rejected') {
      const rejReason = (existingJoinSnap.data() as any)?.rejectReason;
      throw new Error(rejReason ? `تم رفض طلب ربط هذا الجهاز: ${rejReason}` : 'تم رفض طلب ربط هذا الجهاز من قِبل مدير مساحة العمل.');
    }
    await setDoc(joinReqRef, {
      requesterUid: uid,
      requesterEmail: userEmail,
      requesterName: currentUser.displayName || cleanUsername,
      deviceId: deviceID,
      requestedUsername: cleanUsername,
      status: 'pending',
      requestedAt: nowIso
    });
    throw new PendingWorkspaceApprovalError({
      workspaceId: dirData.workspaceId,
      workspaceCode: cleanCode,
      requesterUid: uid,
      storeName: dirData.storeName || 'مساحة العمل'
    });
  }

  // 3. Verify linked_device is approved and not blocked
  const devSnap = await getDoc(doc(cloudDb, 'workspaces', dirData.workspaceId, 'linked_devices', deviceID));
  if (devSnap.exists()) {
    const devData = devSnap.data() as any;
    if (devData?.isBlocked === true) {
      throw new Error('تم إيقاف أو تجميد هذا الجهاز سحابياً من قبل مدير مساحة العمل.');
    }
    if (devData?.isApproved !== true || (devData?.authorizedUid && devData.authorizedUid !== uid)) {
      throw new Error('هذا الجهاز غير معتمد أو مرتبط بحساب Google مختلف لدى مدير مساحة العمل.');
    }
  } else {
    // Member approved on another device — submit join request to authorize this deviceID too
    await setDoc(doc(cloudDb, 'workspaces', dirData.workspaceId, 'join_requests', uid), {
      requesterUid: uid,
      requesterEmail: userEmail,
      requesterName: currentUser.displayName || cleanUsername,
      deviceId: deviceID,
      requestedUsername: cleanUsername,
      status: 'pending',
      requestedAt: nowIso
    });
    throw new PendingWorkspaceApprovalError({
      workspaceId: dirData.workspaceId,
      workspaceCode: cleanCode,
      requesterUid: uid,
      storeName: dirData.storeName || 'مساحة العمل'
    });
  }

  // 4. Fetch ONLY this member's own assigned sub_users/{subUserId} record and verify credential
  const subSnap = await getDoc(doc(cloudDb, 'workspaces', dirData.workspaceId, 'sub_users', assignedSubUserId));
  const matchedSubUser: CloudWorkspaceSubUser | null = subSnap.exists()
    ? (subSnap.data() as CloudWorkspaceSubUser)
    : null;

  if (!matchedSubUser) {
    throw new Error('تعذر العثور على ملف صلاحية الموظف المخصص لك في مساحة العمل.');
  }
  if (!matchedSubUser.isActive) {
    throw new Error('تم إيقاف حسابك الفرعي من قبل مدير المساحة.');
  }
  if (matchedSubUser.username && matchedSubUser.username.trim().toLowerCase() !== cleanUsername) {
    throw new Error('اسم المستخدم المدخل لا يطابق الصلاحية المخصصة لحساب Google الخاص بك.');
  }

  const secretMatches =
    (await verifySaltedSecret(cleanPassword, matchedSubUser.passwordHash)) ||
    (await verifySaltedSecret(cleanPassword, matchedSubUser.pinHash));

  if (!secretMatches) {
    throw new Error('كلمة المرور غير صحيحة لحساب الموظف.');
  }

  // 5. Hydrate local Cash Boxes, Stock Allocations, Products & Customers from cloud workspace
  const [boxesSnap, allocsSnap, productsSnap, customersSnap] = await Promise.all([
    getDocs(collection(cloudDb, 'workspaces', dirData.workspaceId, 'cash_boxes')),
    getDocs(collection(cloudDb, 'workspaces', dirData.workspaceId, 'stock_allocations')),
    getDocs(collection(cloudDb, 'workspaces', dirData.workspaceId, 'products_snapshot')),
    getDocs(collection(cloudDb, 'workspaces', dirData.workspaceId, 'customers_snapshot'))
  ]);

  let localAssignedCashBoxId: number | null = null;
  let assignedCashBoxName = matchedSubUser.assignedCashBoxName || 'صندوق الموظف';

  await db.transaction('rw', [db.cashBoxes, db.appUsers, db.stockAllocations, db.products, db.customers, db.settings], async () => {
    // Sync store name setting
    const existingStore = await db.settings.where('key').equals('storeName').first();
    if (existingStore?.id) {
      await db.settings.update(existingStore.id, { value: dirData.storeName });
    } else {
      await db.settings.add({ key: 'storeName', value: dirData.storeName });
    }

    // Sync assigned / workspace Cash Boxes
    for (const bDoc of boxesSnap.docs) {
      const b = bDoc.data() as any;
      const existingBox = await db.cashBoxes.where('name').equals(b.name).first();
      let resolvedId: number;
      const resolvedBoxType: 'main' | 'sub' = b.box_type === 'main' ? 'main' : 'sub';
      if (existingBox?.id !== undefined) {
        resolvedId = existingBox.id;
        await db.cashBoxes.update(existingBox.id, {
          sales_ceiling: b.sales_ceiling ?? null,
          remittance_ceiling: b.remittance_ceiling ?? null,
          require_approval_above: b.require_approval_above ?? null,
          is_active: b.is_active !== false,
          cloud_id: b.cloud_id || bDoc.id
        });
      } else {
        resolvedId = await db.cashBoxes.add({
          name: b.name,
          box_type: resolvedBoxType,
          opening_balance: Number(b.opening_balance || 0),
          sales_ceiling: b.sales_ceiling ?? null,
          remittance_ceiling: b.remittance_ceiling ?? null,
          require_approval_above: b.require_approval_above ?? null,
          is_default: !!b.is_default,
          is_active: b.is_active !== false,
          cloud_id: b.cloud_id || bDoc.id,
          created_at: new Date().toISOString()
        });
      }

      if (String(b.id) === String(matchedSubUser!.assignedCashBoxId) || b.cloud_id === matchedSubUser!.assignedCashBoxId) {
        localAssignedCashBoxId = resolvedId;
        assignedCashBoxName = b.name;
      }
    }

    // Create/Update local AppUser record cleanly bound to the linked cash box
    const existingLocalUser = await db.appUsers
      .filter((u) => (u.username || '').toLowerCase() === cleanUsername)
      .first();

    const resolvedRole: 'admin' | 'cashier' = matchedSubUser!.role === 'admin' ? 'admin' : 'cashier';

    const userPayload: AppUser = {
      name: matchedSubUser!.name,
      username: cleanUsername,
      role: resolvedRole,
      role_template: matchedSubUser!.roleTemplate || (resolvedRole === 'admin' ? 'assistant_manager' : 'standard_cashier'),
      action_permissions: matchedSubUser!.actionPermissions && Object.keys(matchedSubUser!.actionPermissions).length > 0
        ? matchedSubUser!.actionPermissions
        : undefined,
      password_hash: matchedSubUser!.passwordHash,
      pin_hash: matchedSubUser!.pinHash || matchedSubUser!.passwordHash,
      assigned_cash_box_id: localAssignedCashBoxId,
      can_switch_cash_box: !!matchedSubUser!.canSwitchCashBox,
      can_transfer_between_boxes: matchedSubUser!.canTransferBetweenBoxes !== false,
      can_settle_cash_box: matchedSubUser!.canSettleCashBox !== false,
      assigned_sales_ceiling: matchedSubUser!.assignedSalesCeiling,
      assigned_remittance_ceiling: matchedSubUser!.assignedRemittanceCeiling,
      offline_stock_only: matchedSubUser!.offlineStockOnly,
      require_approval_for_vouchers: matchedSubUser!.requireApprovalForVouchers,
      require_approval_for_transfers: matchedSubUser!.requireApprovalForTransfers,
      workspace_id: dirData.workspaceId,
      cloud_id: matchedSubUser!.id,
      is_active: true,
      created_at: existingLocalUser?.created_at || new Date().toISOString()
    };

    let resolvedUserId: number;
    if (existingLocalUser?.id) {
      resolvedUserId = existingLocalUser.id;
      await db.appUsers.put({ ...userPayload, id: existingLocalUser.id });
    } else {
      resolvedUserId = await db.appUsers.add(userPayload);
    }

    // Sync Products with stable cloud_id & timestamp
    const existingLocalProds = await db.products.toArray();
    const productCloudToLocalId = new Map<string, number>();
    for (const pDoc of productsSnap.docs) {
      const p = pDoc.data() as any;
      if (p.__deleted) continue;
      const pBarcode = normalizeBarcode(p.barcode);
      const pNameNorm = normalizeEntityName(p.name);
      const existingProd = existingLocalProds.find(
        (lp) =>
          lp.cloud_id === pDoc.id ||
          (pBarcode && normalizeBarcode(lp.barcode) === pBarcode) ||
          (pNameNorm && normalizeEntityName(lp.name) === pNameNorm)
      );
      const pTs = p.updatedAt || p.updated_at || new Date().toISOString();
      if (existingProd?.id) {
        await db.products.update(existingProd.id, {
          cloud_id: pDoc.id,
          sale_price: roundMoney2(p.sale_price ?? p.price_retail ?? existingProd.sale_price),
          cost_price: roundMoney2(p.cost_price ?? existingProd.cost_price),
          stock_quantity: roundMoney2(p.stock_quantity ?? existingProd.stock_quantity),
          unit: p.unit || existingProd.unit,
          updated_at: pTs
        });
        productCloudToLocalId.set(String(p.id), existingProd.id);
        productCloudToLocalId.set(pDoc.id, existingProd.id);
      } else {
        const newProdId = await db.products.add({
          name: p.name,
          category: p.category || 'عام',
          barcode: p.barcode || undefined,
          sale_price: roundMoney2(p.sale_price ?? p.price_retail ?? 0),
          cost_price: roundMoney2(p.cost_price || 0),
          stock_quantity: roundMoney2(p.stock_quantity || 0),
          unit: p.unit || 'حبة',
          cloud_id: pDoc.id,
          source_device_id: p.sourceDeviceId,
          updated_at: pTs
        });
        const newObj: Product = {
          id: newProdId,
          name: p.name,
          category: p.category || 'عام',
          barcode: p.barcode || undefined,
          sale_price: roundMoney2(p.sale_price ?? p.price_retail ?? 0),
          cost_price: roundMoney2(p.cost_price || 0),
          stock_quantity: roundMoney2(p.stock_quantity || 0),
          unit: p.unit || 'حبة',
          cloud_id: pDoc.id,
          updated_at: pTs
        };
        existingLocalProds.push(newObj);
        productCloudToLocalId.set(String(p.id), newProdId);
        productCloudToLocalId.set(pDoc.id, newProdId);
      }
    }

    // Sync Customers with stable cloud_id & timestamp
    const existingLocalCusts = await db.customers.toArray();
    for (const cDoc of customersSnap.docs) {
      const c = cDoc.data() as any;
      if (c.__deleted) continue;
      const cPhone = normalizePhone(c.phone);
      const cNameNorm = normalizeEntityName(c.name);
      const existingCust = existingLocalCusts.find(
        (lc) =>
          lc.cloud_id === cDoc.id ||
          (cPhone && normalizePhone(lc.phone) === cPhone) ||
          (cNameNorm && normalizeEntityName(lc.name) === cNameNorm)
      );
      const cTs = c.updatedAt || c.updated_at || new Date().toISOString();
      if (existingCust?.id) {
        await db.customers.update(existingCust.id, {
          cloud_id: cDoc.id,
          phone: c.phone ?? existingCust.phone,
          balance: roundMoney2(c.balance ?? c.total_debt ?? existingCust.balance),
          updated_at: cTs
        });
      } else {
        const newCustId = await db.customers.add({
          name: c.name,
          phone: c.phone || '',
          balance: roundMoney2(c.balance ?? c.total_debt ?? 0),
          cloud_id: cDoc.id,
          source_device_id: c.sourceDeviceId,
          updated_at: cTs
        });
        existingLocalCusts.push({
          id: newCustId,
          name: c.name,
          phone: c.phone || '',
          balance: roundMoney2(c.balance ?? c.total_debt ?? 0),
          cloud_id: cDoc.id,
          updated_at: cTs
        });
      }
    }

    // Sync this user's Stock Allocations
    for (const aDoc of allocsSnap.docs) {
      const a = aDoc.data() as any;
      if (String(a.user_id) !== String(matchedSubUser!.id)) continue;
      const localProdId = productCloudToLocalId.get(String(a.product_id));
      if (!localProdId) continue;

      const existingAlloc = await db.stockAllocations
        .filter((x) => x.user_id === resolvedUserId && x.product_id === localProdId)
        .first();

      const allocRecord: StockAllocation = {
        user_id: resolvedUserId,
        user_name: matchedSubUser!.name,
        product_id: localProdId,
        product_name: a.product_name,
        allocated_quantity: Math.max(0, Number(a.allocated_quantity || 0) - Number(a.sold_quantity || 0)),
        updated_at: a.updated_at || new Date().toISOString()
      };

      if (existingAlloc?.id) {
        await db.stockAllocations.update(existingAlloc.id, allocRecord);
      } else {
        await db.stockAllocations.add(allocRecord);
      }
    }
  });

  const savedUser = await db.appUsers
    .filter((u) => (u.username || '').toLowerCase() === cleanUsername)
    .first();

  const now = new Date().toISOString();
  const entitlement = saveWorkspaceEntitlement({
    workspaceId: dirData.workspaceId,
    workspaceCode: cleanCode,
    storeName: dirData.storeName,
    subUserId: matchedSubUser.id,
    username: cleanUsername,
    displayName: matchedSubUser.name,
    role: matchedSubUser.role === 'admin' ? 'manager' : matchedSubUser.role,
    assignedCashBoxId: String(localAssignedCashBoxId || ''),
    assignedCashBoxName,
    assignedSalesCeiling: matchedSubUser.assignedSalesCeiling,
    assignedRemittanceCeiling: matchedSubUser.assignedRemittanceCeiling,
    offlineStockOnly: matchedSubUser.offlineStockOnly,
    requireApprovalForVouchers: matchedSubUser.requireApprovalForVouchers,
    requireApprovalForTransfers: matchedSubUser.requireApprovalForTransfers,
    subscriptionExpiresAt: dirData.subscriptionExpiresAt,
    activatedAt: now,
    lastSyncedAt: now,
    deviceID
  });

  // Update heartbeat on approved linked_device & notify manager ledger
  try {
    const devRef = doc(cloudDb, 'workspaces', dirData.workspaceId, 'linked_devices', deviceID);
    await setDoc(devRef, {
      displayName: matchedSubUser.name,
      assignedCashBoxId: String(localAssignedCashBoxId || matchedSubUser.assignedCashBoxId || ''),
      assignedCashBoxName,
      lastSeenAt: now
    }, { merge: true });

    await setDoc(doc(cloudDb, 'workspaces', dirData.workspaceId, 'sync_ledger', `join_${deviceID}_${Date.now()}`), {
      kind: 'device_joined',
      user_id: matchedSubUser.id,
      user_name: matchedSubUser.name,
      username: cleanUsername,
      cash_box_name: assignedCashBoxName,
      sourceDeviceId: deviceID,
      created_at: now
    }, { merge: true });
  } catch (err) {
    console.warn('Could not update linked_device heartbeat:', err);
  }

  return {
    entitlement,
    localUser: savedUser!
  };
}

/**
 * Verifies whether a linked sub-user device is still authorized (authenticated UID, approved device, not blocked, sub-user active, workspace active)
 */
export async function verifyLinkedDeviceStatus(params: {
  workspaceId: string;
  workspaceCode: string;
  subUserId: string;
  username?: string;
  deviceID: string;
}): Promise<{ valid: boolean; reason?: string }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { valid: true };
  }
  try {
    const auth = getCloudAuth();
    if (auth && typeof auth.authStateReady === 'function') {
      await auth.authStateReady().catch(() => {});
    }
    const currentUser = auth?.currentUser;
    if (!currentUser) {
      return { valid: false, reason: 'يتطلب التحقق السحابي تسجيل الدخول بحساب Google المرتبط بجهازك.' };
    }

    const dirSnap = await getDoc(doc(cloudDb, 'workspace_directory', params.workspaceCode));
    if (!dirSnap.exists()) {
      return { valid: false, reason: 'لم تعد مساحة العمل متاحة.' };
    }
    const dirData = dirSnap.data() as {
      isActive?: boolean;
      subscriptionExpiresAt?: string;
      storeName?: string;
      suspendReason?: string;
    };
    if (!dirData.isActive) {
      const reason = (dirData.suspendReason || '').trim();
      return {
        valid: false,
        reason: reason
          ? `تم إيقاف صلاحية متجر «${dirData.storeName || 'الرئيسي'}» من قِبل إدارة البرنامج.\nالسبب: ${reason}`
          : `تم إيقاف صلاحية متجر «${dirData.storeName || 'الرئيسي'}» من قِبل إدارة البرنامج.`
      };
    }
    if (!isSubscriptionStillValid(dirData.subscriptionExpiresAt || '')) {
      return { valid: false, reason: 'انتهى اشتراك مساحة العمل الرئيسية. يرجى التواصل مع مدير المتجر للتجديد.' };
    }

    const memberSnap = await getDoc(doc(cloudDb, 'workspaces', params.workspaceId, 'member_uids', currentUser.uid));
    if (!memberSnap.exists() || (memberSnap.data() as any)?.isActive === false) {
      return { valid: false, reason: 'تم إيقاف عضوية حسابك في مساحة العمل من قِبل المدير.' };
    }
    const memberSubUserId = String((memberSnap.data() as any)?.subUserId || '');

    const devRef = doc(cloudDb, 'workspaces', params.workspaceId, 'linked_devices', params.deviceID);
    const devSnap = await getDoc(devRef);
    if (!devSnap.exists()) {
      return { valid: false, reason: 'تم إزالة هذا الجهاز من قائمة الأجهزة المعتمدة في مساحة العمل.' };
    }
    const devData = devSnap.data() as any;
    if (devData?.isBlocked === true) {
      return { valid: false, reason: 'تم إيقاف أو تجميد صلاحية هذا الجهاز سحابياً من قِبل المدير.' };
    }
    if (devData?.isApproved !== true || (devData?.authorizedUid && devData.authorizedUid !== currentUser.uid)) {
      return { valid: false, reason: 'هذا الجهاز غير معتمد أو مرتبط بحساب Google مختلف.' };
    }

    if (memberSubUserId) {
      const subSnap = await getDoc(
        doc(cloudDb, 'workspaces', params.workspaceId, 'sub_users', memberSubUserId)
      );
      if (subSnap.exists() && !(subSnap.data() as CloudWorkspaceSubUser).isActive) {
        return { valid: false, reason: 'تم إيقاف حساب الموظف الخاص بك من قِبل المدير.' };
      }
    }

    await setDoc(devRef, { lastSeenAt: new Date().toISOString() }, { merge: true }).catch(() => {});

    return { valid: true };
  } catch (err: any) {
    if (err?.code === 'permission-denied') {
      return { valid: false, reason: 'تم سحب أو تجميد صلاحية الوصول لمساحة العمل من قِبل المدير.' };
    }
    return { valid: true };
  }
}

/**
 * Real-time listener on workspace_directory/{workspaceCode} so all linked branches/employees
 * are stopped IMMEDIATELY (with the exact suspendReason) when the App Owner suspends the Store Owner.
 */
export function subscribeToWorkspaceDirectoryStatus(
  workspaceCode: string,
  callback: (status: { isActive: boolean; subscriptionExpiresAt?: string; storeName?: string; suspendReason?: string } | null) => void
): () => void {
  const cleanCode = String(workspaceCode || '').trim().toUpperCase();
  if (!cleanCode || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return () => {};
  }
  try {
    return onSnapshot(
      doc(cloudDb, 'workspace_directory', cleanCode),
      (snap) => {
        if (!snap.exists()) {
          callback(null);
          return;
        }
        const d = snap.data() as {
          isActive?: boolean;
          subscriptionExpiresAt?: string;
          storeName?: string;
          suspendReason?: string;
        };
        callback({
          isActive: d.isActive !== false,
          subscriptionExpiresAt: d.subscriptionExpiresAt,
          storeName: d.storeName,
          suspendReason: d.suspendReason || ''
        });
      },
      (err) => {
        console.warn('subscribeToWorkspaceDirectoryStatus warning:', err);
      }
    );
  } catch {
    return () => {};
  }
}

/**
 * Subscribes in real time to pending join requests on the Manager's workspace
 */
export function subscribeToWorkspaceJoinRequests(
  workspaceId: string,
  callback: (requests: CloudWorkspaceJoinRequest[]) => void,
  onError?: (err: any) => void
): () => void {
  if (!workspaceId || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return () => {};
  }
  try {
    const colRef = collection(cloudDb, 'workspaces', workspaceId, 'join_requests');
    return onSnapshot(colRef, (snap) => {
      const list: CloudWorkspaceJoinRequest[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as CloudWorkspaceJoinRequest;
        list.push({ ...d, requesterUid: d.requesterUid || docSnap.id });
      });
      list.sort((a, b) => new Date(b.requestedAt || 0).getTime() - new Date(a.requestedAt || 0).getTime());
      callback(list);
    }, (err) => {
      console.warn('subscribeToWorkspaceJoinRequests error:', err);
      onError?.(err);
    });
  } catch {
    return () => {};
  }
}

/**
 * Subscribes an employee's device to its own join_requests/{uid} approval status
 */
export function subscribeToOwnJoinRequest(
  workspaceId: string,
  requesterUid: string,
  callback: (request: CloudWorkspaceJoinRequest | null) => void,
  onError?: (err: any) => void
): () => void {
  if (!workspaceId || !requesterUid) {
    return () => {};
  }
  try {
    const docRef = doc(cloudDb, 'workspaces', workspaceId, 'join_requests', requesterUid);
    return onSnapshot(docRef, (docSnap) => {
      callback(docSnap.exists() ? (docSnap.data() as CloudWorkspaceJoinRequest) : null);
    }, (err) => {
      onError?.(err);
    });
  } catch {
    return () => {};
  }
}

/**
 * Manager approves a pending employee device join request and binds member_uids/{uid} + linked_devices/{deviceId}
 */
export async function approveWorkspaceJoinRequest(params: {
  workspaceId: string;
  request: CloudWorkspaceJoinRequest;
  assignedUser: AppUser;
  cashBoxes: CashBox[];
}): Promise<void> {
  const { workspaceId, request, assignedUser, cashBoxes } = params;
  const subDocId = assignedUser.cloud_id || `sub_${assignedUser.id}`;
  const username = (assignedUser.username || request.requestedUsername || `user_${assignedUser.id}`).trim().toLowerCase();
  const assignedBox = cashBoxes.find((b) => String(b.id) === String(assignedUser.assigned_cash_box_id));
  const nowIso = new Date().toISOString();

  await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'member_uids', request.requesterUid), {
    uid: request.requesterUid,
    subUserId: subDocId,
    username,
    deviceId: request.deviceId,
    isActive: true,
    approvedAt: nowIso
  }, { merge: true });

  await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'linked_devices', request.deviceId), {
    deviceId: request.deviceId,
    authorizedUid: request.requesterUid,
    authorizedEmail: request.requesterEmail || '',
    subUserId: subDocId,
    username,
    displayName: assignedUser.name || request.requesterName,
    role: assignedUser.role,
    assignedCashBoxId: String(assignedUser.assigned_cash_box_id || ''),
    assignedCashBoxName: assignedBox?.name || '',
    isApproved: true,
    isBlocked: false,
    requireApprovalForVouchers: assignedUser.require_approval_for_vouchers !== false,
    requireApprovalForTransfers: assignedUser.require_approval_for_transfers !== false,
    joinedAt: nowIso,
    lastSeenAt: nowIso
  }, { merge: true });

  await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'join_requests', request.requesterUid), {
    status: 'approved',
    subUserId: subDocId,
    username,
    approvedAt: nowIso
  }, { merge: true });
}

/**
 * Manager rejects a pending employee device join request
 */
export async function rejectWorkspaceJoinRequest(
  workspaceId: string,
  requesterUid: string,
  rejectReason?: string
): Promise<void> {
  await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'join_requests', requesterUid), {
    status: 'rejected',
    rejectReason: rejectReason || 'تم رفض طلب الربط من قِبل مدير مساحة العمل.'
  }, { merge: true });
}

/**
 * Subscribes in real time to all devices linked to the manager's workspace
 */
export function subscribeToLinkedDevices(
  workspaceId: string,
  callback: (devices: CloudLinkedDevice[]) => void,
  onError?: (err: any) => void
): () => void {
  if (!workspaceId || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return () => {};
  }
  try {
    const colRef = collection(cloudDb, 'workspaces', workspaceId, 'linked_devices');
    return onSnapshot(colRef, (snap) => {
      const devices: CloudLinkedDevice[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as CloudLinkedDevice;
        devices.push({
          ...d,
          deviceId: d.deviceId || docSnap.id
        });
      });
      devices.sort((a, b) => new Date(b.lastSeenAt || 0).getTime() - new Date(a.lastSeenAt || 0).getTime());
      callback(devices);
    }, (err) => {
      console.warn('subscribeToLinkedDevices error:', err);
      onError?.(err);
    });
  } catch {
    return () => {};
  }
}

/**
 * Blocks or unblocks a linked sub-user device remotely from the Manager dashboard
 */
export async function setLinkedDeviceBlocked(
  workspaceId: string,
  deviceId: string,
  isBlocked: boolean
): Promise<void> {
  await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'linked_devices', deviceId), {
    isBlocked,
    updatedAt: new Date().toISOString()
  }, { merge: true });
}

/**
 * Removes a linked device entry (and its member_uids binding if present) from the Manager's workspace
 */
export async function removeLinkedDevice(workspaceId: string, deviceId: string): Promise<void> {
  const devRef = doc(cloudDb, 'workspaces', workspaceId, 'linked_devices', deviceId);
  try {
    const devSnap = await getDoc(devRef);
    const authorizedUid = devSnap.exists() ? (devSnap.data() as any)?.authorizedUid : null;
    if (authorizedUid) {
      await deleteDoc(doc(cloudDb, 'workspaces', workspaceId, 'member_uids', String(authorizedUid))).catch(() => {});
    }
  } catch {}
  await deleteDoc(devRef);
}

/**
 * Subscribes in real time to all operations pushed from branch/employee devices across
 * sync_ledger (sales, stock adjustments, device joins), vouchers, cash_box_transfers, and stock_transfers
 */
export function subscribeToWorkspaceLiveActivities(
  workspaceId: string,
  callback: (activities: CloudBranchActivity[]) => void,
  onError?: (err: any) => void
): () => void {
  if (!workspaceId || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return () => {};
  }

  const buckets: Record<string, CloudBranchActivity[]> = {
    sync_ledger: [],
    vouchers: [],
    cash_box_transfers: [],
    stock_transfers: []
  };

  const emitMerged = () => {
    const all = [
      ...buckets.sync_ledger,
      ...buckets.vouchers,
      ...buckets.cash_box_transfers,
      ...buckets.stock_transfers
    ].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    callback(all);
  };

  const unsubs: Array<() => void> = [];

  try {
    unsubs.push(
      onSnapshot(collection(cloudDb, 'workspaces', workspaceId, 'sync_ledger'), (snap) => {
        const list: CloudBranchActivity[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as any;
          const kindRaw = d.kind || 'sale';
          let kind: CloudBranchActivity['kind'] = 'sale';
          let title = 'عملية جديدة';
          let subtitle = d.user_name || 'موظف';
          let amountLabel = '';

          if (kindRaw === 'device_joined') {
            kind = 'device_joined';
            title = `ارتباط جهاز فرعي: ${d.user_name || d.username || 'موظف'}`;
            subtitle = `الصندوق: ${d.cash_box_name || 'غير محدد'} • جهاز ${String(d.sourceDeviceId || '').slice(-6)}`;
            amountLabel = 'متصل 🟢';
          } else if (kindRaw === 'stock_adjustment') {
            kind = 'stock_adjustment';
            title = `تحديث مخزون: ${d.product_name || 'صنف'}`;
            subtitle = `${d.user_name || 'موظف'} • ${d.reason || 'تعديل كمية'}`;
            amountLabel = `${Number(d.quantity_delta ?? d.stock_quantity ?? 0)} وحدة`;
          } else {
            kind = 'sale';
            title = `فاتورة مبيعات #${d.sale_id || docSnap.id}`;
            subtitle = `${d.user_name || 'موظف'}${d.customer_name ? ` • ${d.customer_name}` : ''}${d.cash_box_name ? ` • ${d.cash_box_name}` : ''}`;
            amountLabel = `${Number(d.total_amount || 0).toLocaleString('en-US')}`;
          }

          list.push({
            id: `sl_${docSnap.id}`,
            collectionName: 'sync_ledger',
            kind,
            title,
            subtitle,
            amountLabel,
            userName: d.user_name || 'موظف',
            cashBoxName: d.cash_box_name,
            status: 'info',
            sourceDeviceId: d.sourceDeviceId,
            createdAt: d.created_at || '',
            raw: { ...d, docId: docSnap.id }
          });
        });
        buckets.sync_ledger = list;
        emitMerged();
      }, (err) => onError?.(err))
    );

    unsubs.push(
      onSnapshot(collection(cloudDb, 'workspaces', workspaceId, 'vouchers'), (snap) => {
        const list: CloudBranchActivity[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as any;
          const vType = d.voucher_type === 'receipt' ? 'سند قبض' : 'سند صرف';
          list.push({
            id: `v_${docSnap.id}`,
            collectionName: 'vouchers',
            kind: 'voucher',
            title: `${vType} #${d.voucher_number || docSnap.id}`,
            subtitle: `${d.user_name || 'موظف'} • ${d.party_name || ''}${d.cash_box_name ? ` • ${d.cash_box_name}` : ''}`,
            amountLabel: `${Number(d.amount || 0).toLocaleString('en-US')}`,
            userName: d.user_name || 'موظف',
            cashBoxName: d.cash_box_name,
            status: d.approval_status === 'pending' ? 'pending' : d.approval_status === 'rejected' ? 'rejected' : 'approved',
            sourceDeviceId: d.sourceDeviceId,
            createdAt: d.created_at || '',
            raw: { ...d, docId: docSnap.id }
          });
        });
        buckets.vouchers = list;
        emitMerged();
      }, (err) => onError?.(err))
    );

    unsubs.push(
      onSnapshot(collection(cloudDb, 'workspaces', workspaceId, 'cash_box_transfers'), (snap) => {
        const list: CloudBranchActivity[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as any;
          list.push({
            id: `cbt_${docSnap.id}`,
            collectionName: 'cash_box_transfers',
            kind: 'cash_transfer',
            title: `تحويل نقدي #${d.voucher_number || docSnap.id}`,
            subtitle: `${d.user_name || 'موظف'} • بين الصناديق`,
            amountLabel: `${Number(d.amount || 0).toLocaleString('en-US')}`,
            userName: d.user_name || 'موظف',
            status: d.approval_status === 'pending' ? 'pending' : d.approval_status === 'rejected' ? 'rejected' : 'approved',
            sourceDeviceId: d.sourceDeviceId,
            createdAt: d.created_at || '',
            raw: { ...d, docId: docSnap.id }
          });
        });
        buckets.cash_box_transfers = list;
        emitMerged();
      }, (err) => onError?.(err))
    );

    unsubs.push(
      onSnapshot(collection(cloudDb, 'workspaces', workspaceId, 'stock_transfers'), (snap) => {
        const list: CloudBranchActivity[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as any;
          list.push({
            id: `st_${docSnap.id}`,
            collectionName: 'stock_transfers',
            kind: 'stock_transfer',
            title: `حركة مخزون: ${d.product_name || docSnap.id}`,
            subtitle: `${d.requested_by || d.to_user_name || 'موظف'} • ${d.to_user_name || ''}`,
            amountLabel: `${Number(d.quantity || 0)} وحدة`,
            userName: d.requested_by || d.to_user_name || 'موظف',
            status: d.approval_status === 'pending' ? 'pending' : d.approval_status === 'rejected' ? 'rejected' : 'approved',
            sourceDeviceId: d.sourceDeviceId,
            createdAt: d.created_at || '',
            raw: { ...d, docId: docSnap.id }
          });
        });
        buckets.stock_transfers = list;
        emitMerged();
      }, (err) => onError?.(err))
    );
  } catch {
    // fallback cleanup
  }

  return () => {
    unsubs.forEach(u => {
      try { u(); } catch {}
    });
  };
}

/**
 * Pulls latest cloud snapshots, vouchers, allocations, and branch sync_ledger events,
 * propagating deletions via tombstones, reconciling differences with Latest-Timestamp Wins,
 * and guaranteeing monotonic timestamps on incremental branch deltas.
 */
export async function pullAndReconcileWorkspaceFromCloud(
  workspaceId: string,
  options?: { isPrimaryOwner?: boolean }
): Promise<{ pulled: number; conflicts: number }> {
  if (!workspaceId || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return { pulled: 0, conflicts: 0 };
  }

  let pulled = 0;
  let conflicts = 0;
  const selfDeviceId = getPermanentDeviceID();
  const isPrimaryOwner = Boolean(options?.isPrimaryOwner && isCurrentDeviceWorkspaceOwner(workspaceId));

  try {
    // Wait for any in-flight/queued local pushes to settle first so we don't flag phantom conflicts
    if (inFlightQueueFlush || loadPendingSyncQueue().some((q) => q.workspaceId === workspaceId)) {
      await syncPendingWorkspaceQueue().catch(() => {});
    }

    const pendingDocKeys = new Set(
      loadPendingSyncQueue()
        .filter((q) => q.workspaceId === workspaceId)
        .map((q) => `${q.collectionName}:${q.docId}`)
    );

    const entitlement = getSavedWorkspaceEntitlementSync();
    const [boxesSnap, productsSnap, customersSnap, vouchersSnap, ledgerSnap, allocsSnap, tombstones] = await Promise.all([
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'cash_boxes')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'products_snapshot')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'customers_snapshot')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'vouchers')),
      isPrimaryOwner
        ? getDocs(collection(cloudDb, 'workspaces', workspaceId, 'sync_ledger'))
        : Promise.resolve(null),
      !isPrimaryOwner && db.stockAllocations
        ? getDocs(collection(cloudDb, 'workspaces', workspaceId, 'stock_allocations'))
        : Promise.resolve(null),
      hydrateDeletedTombstones()
    ]);

    // 1. Reconcile Products (Soft-Delete Tombstones + Latest-Timestamp Wins, queue-guarded)
    const localProducts = await db.products.toArray();
    for (const pDoc of productsSnap.docs) {
      if (pendingDocKeys.has(`products_snapshot:${pDoc.id}`)) continue;
      const cp = pDoc.data() as any;
      const cpBarcode = normalizeBarcode(cp.barcode);
      const cpNameNorm = normalizeEntityName(cp.name);
      const localTombTs =
        tombstones.get(pDoc.id) || (cp.id != null ? tombstones.get(`legacy_prod_${cp.id}`) : undefined);
      const cloudDeletedAt = cp.__deleted ? cp.deletedAt || cp.updatedAt || new Date().toISOString() : '';
      const effectiveTombTs =
        cloudDeletedAt && (!localTombTs || toEpochMs(cloudDeletedAt) >= toEpochMs(localTombTs))
          ? cloudDeletedAt
          : localTombTs || '';

      const existingIdx = localProducts.findIndex(
        (lp) =>
          lp.cloud_id === pDoc.id ||
          (cpBarcode && normalizeBarcode(lp.barcode) === cpBarcode) ||
          (cpNameNorm && normalizeEntityName(lp.name) === cpNameNorm)
      );
      const existing = existingIdx >= 0 ? localProducts[existingIdx] : undefined;

      if (Boolean(cp.__deleted) || Boolean(localTombTs)) {
        const tombMs = toEpochMs(effectiveTombTs);
        if (effectiveTombTs) {
          tombstones.set(pDoc.id, effectiveTombTs);
          if (cp.id != null) tombstones.set(`legacy_prod_${cp.id}`, effectiveTombTs);
        }
        if (existing?.id && (!existing.updated_at || tombMs >= toEpochMs(existing.updated_at))) {
          await db.products.delete(existing.id);
          localProducts.splice(existingIdx, 1);
          pulled++;
          await recordSyncAuditLog({
            entityType: 'product',
            entityId: pDoc.id,
            recordLabel: existing.name || cp.name || pDoc.id,
            action: 'pulled_from_cloud',
            winnerSource: 'cloud',
            cloudUpdatedAt: effectiveTombTs,
            summary: `حذف الصنف «${existing.name || pDoc.id}» محلياً تطبيقاً لحذفه من السحابة`,
            sourceDeviceId: cp.sourceDeviceId
          });
        }
        if (isPrimaryOwner && tombMs > 0 && Date.now() - tombMs > TOMBSTONE_RETENTION_MS) {
          void deleteDoc(pDoc.ref).catch(() => {});
        }
        continue;
      }

      const cloudTs = cp.updatedAt || cp.updated_at || '';

      if (!existing) {
        const addedPayload: Product = {
          name: cp.name,
          category: cp.category || 'عام',
          barcode: cp.barcode || undefined,
          sale_price: roundMoney2(cp.sale_price ?? cp.price_retail ?? 0),
          cost_price: roundMoney2(cp.cost_price || 0),
          stock_quantity: roundMoney2(cp.stock_quantity || 0),
          unit: cp.unit || 'حبة',
          cloud_id: pDoc.id,
          source_device_id: cp.sourceDeviceId,
          updated_at: cloudTs || new Date().toISOString()
        };
        const newId = await db.products.add(addedPayload);
        localProducts.push({ ...addedPayload, id: newId as number });
        pulled++;
        await recordSyncAuditLog({
          entityType: 'product',
          entityId: pDoc.id,
          recordLabel: cp.name || pDoc.id,
          action: 'pulled_from_cloud',
          winnerSource: 'cloud',
          cloudUpdatedAt: cloudTs,
          summary: `استيراد صنف جديد من السحابة: «${cp.name}»`,
          sourceDeviceId: cp.sourceDeviceId
        });
        continue;
      }

      if (!existing.id) continue;
      if (!existing.cloud_id) {
        existing.cloud_id = pDoc.id;
        existing.updated_at = existing.updated_at || cloudTs || new Date().toISOString();
        await db.products.update(existing.id, {
          cloud_id: pDoc.id,
          updated_at: existing.updated_at
        });
      }

      const cpSale = roundMoney2(cp.sale_price ?? existing.sale_price);
      const cpStock = roundMoney2(cp.stock_quantity ?? existing.stock_quantity);
      const cpCost = roundMoney2(cp.cost_price ?? existing.cost_price);
      const cpUnit = cp.unit || existing.unit;
      const hasDiff =
        cpSale !== roundMoney2(existing.sale_price) ||
        cpStock !== roundMoney2(existing.stock_quantity) ||
        cpCost !== roundMoney2(existing.cost_price) ||
        cpUnit !== (existing.unit || 'حبة') ||
        (cpNameNorm && cpNameNorm !== normalizeEntityName(existing.name));

      if (!hasDiff) continue;

      const localMs = toEpochMs(existing.updated_at);
      const cloudMs = toEpochMs(cloudTs);

      if (cloudMs > localMs) {
        const nextUpdatedAt = cloudTs || new Date().toISOString();
        const prevLocalUpdatedAt = existing.updated_at;
        const prevSnap = { sale_price: existing.sale_price, stock_quantity: existing.stock_quantity };
        await db.products.update(existing.id, {
          name: cp.name || existing.name,
          sale_price: cpSale,
          cost_price: cpCost,
          stock_quantity: cpStock,
          unit: cpUnit,
          cloud_id: pDoc.id,
          updated_at: nextUpdatedAt
        });
        existing.name = cp.name || existing.name;
        existing.sale_price = cpSale;
        existing.cost_price = cpCost;
        existing.stock_quantity = cpStock;
        existing.unit = cpUnit;
        existing.updated_at = nextUpdatedAt;
        pulled++;
        if (localMs > 0 && cloudMs - localMs > 1000) {
          conflicts++;
          await recordSyncAuditLog({
            entityType: 'product',
            entityId: pDoc.id,
            recordLabel: existing.name,
            action: 'conflict_resolved',
            winnerSource: 'cloud',
            localUpdatedAt: prevLocalUpdatedAt,
            cloudUpdatedAt: cloudTs,
            summary: `تعارض مخزون/سعر للصنف «${existing.name}» — تم اعتماد نسخة السحابة الأحدث`,
            previousSnapshot: JSON.stringify(prevSnap),
            winningSnapshot: JSON.stringify({ sale_price: cpSale, stock_quantity: cpStock }),
            sourceDeviceId: cp.sourceDeviceId
          });
        }
      } else if (localMs > cloudMs && isPrimaryOwner) {
        const winnerTs = existing.updated_at || new Date().toISOString();
        await setDoc(pDoc.ref, {
          id: existing.id,
          cloud_id: pDoc.id,
          name: existing.name,
          category: existing.category || 'عام',
          barcode: existing.barcode || '',
          sale_price: roundMoney2(existing.sale_price),
          cost_price: roundMoney2(existing.cost_price),
          stock_quantity: roundMoney2(existing.stock_quantity),
          unit: existing.unit || 'حبة',
          __deleted: false,
          sourceDeviceId: selfDeviceId,
          updatedAt: winnerTs
        }, { merge: true });
        if (cloudMs > 0 && localMs - cloudMs > 1000) {
          conflicts++;
          await recordSyncAuditLog({
            entityType: 'product',
            entityId: pDoc.id,
            recordLabel: existing.name,
            action: 'conflict_resolved',
            winnerSource: 'local',
            localUpdatedAt: winnerTs,
            cloudUpdatedAt: cloudTs,
            summary: `تعارض مخزون/سعر للصنف «${existing.name}» — تم اعتماد التعديل المحلي الأحدث ومزامنته للسحابة`,
            previousSnapshot: JSON.stringify({ sale_price: cpSale, stock_quantity: cpStock }),
            winningSnapshot: JSON.stringify({ sale_price: existing.sale_price, stock_quantity: existing.stock_quantity }),
            sourceDeviceId: selfDeviceId
          });
        }
      }
    }

    // 2. Reconcile Customers (Soft-Delete Tombstones + Latest-Timestamp Wins, queue-guarded)
    const localCustomers = await db.customers.toArray();
    for (const cDoc of customersSnap.docs) {
      if (pendingDocKeys.has(`customers_snapshot:${cDoc.id}`)) continue;
      const cc = cDoc.data() as any;
      const ccPhone = normalizePhone(cc.phone);
      const ccNameNorm = normalizeEntityName(cc.name);
      const localTombTs =
        tombstones.get(cDoc.id) || (cc.id != null ? tombstones.get(`legacy_cust_${cc.id}`) : undefined);
      const cloudDeletedAt = cc.__deleted ? cc.deletedAt || cc.updatedAt || new Date().toISOString() : '';
      const effectiveTombTs =
        cloudDeletedAt && (!localTombTs || toEpochMs(cloudDeletedAt) >= toEpochMs(localTombTs))
          ? cloudDeletedAt
          : localTombTs || '';

      const existingIdx = localCustomers.findIndex(
        (lc) =>
          lc.cloud_id === cDoc.id ||
          (ccPhone && normalizePhone(lc.phone) === ccPhone) ||
          (ccNameNorm && normalizeEntityName(lc.name) === ccNameNorm)
      );
      const existing = existingIdx >= 0 ? localCustomers[existingIdx] : undefined;

      if (Boolean(cc.__deleted) || Boolean(localTombTs)) {
        const tombMs = toEpochMs(effectiveTombTs);
        if (effectiveTombTs) {
          tombstones.set(cDoc.id, effectiveTombTs);
          if (cc.id != null) tombstones.set(`legacy_cust_${cc.id}`, effectiveTombTs);
        }
        if (existing?.id && (!existing.updated_at || tombMs >= toEpochMs(existing.updated_at))) {
          await db.customers.delete(existing.id);
          localCustomers.splice(existingIdx, 1);
          pulled++;
          await recordSyncAuditLog({
            entityType: 'customer',
            entityId: cDoc.id,
            recordLabel: existing.name || cc.name || cDoc.id,
            action: 'pulled_from_cloud',
            winnerSource: 'cloud',
            cloudUpdatedAt: effectiveTombTs,
            summary: `حذف العميل «${existing.name || cDoc.id}» محلياً تطبيقاً لحذفه من السحابة`,
            sourceDeviceId: cc.sourceDeviceId
          });
        }
        if (isPrimaryOwner && tombMs > 0 && Date.now() - tombMs > TOMBSTONE_RETENTION_MS) {
          void deleteDoc(cDoc.ref).catch(() => {});
        }
        continue;
      }

      const cloudTs = cc.updatedAt || cc.updated_at || '';

      if (!existing) {
        const addedCust: Customer = {
          name: cc.name,
          phone: cc.phone || '',
          balance: roundMoney2(cc.balance ?? cc.total_debt ?? 0),
          cloud_id: cDoc.id,
          source_device_id: cc.sourceDeviceId,
          updated_at: cloudTs || new Date().toISOString()
        };
        const newId = await db.customers.add(addedCust);
        localCustomers.push({ ...addedCust, id: newId as number });
        pulled++;
        continue;
      }

      if (!existing.id) continue;
      if (!existing.cloud_id) {
        existing.cloud_id = cDoc.id;
        existing.updated_at = existing.updated_at || cloudTs || new Date().toISOString();
        await db.customers.update(existing.id, {
          cloud_id: cDoc.id,
          updated_at: existing.updated_at
        });
      }

      const ccBal = roundMoney2(cc.balance ?? existing.balance);
      const hasDiff =
        ccBal !== roundMoney2(existing.balance) ||
        ccPhone !== normalizePhone(existing.phone) ||
        (ccNameNorm && ccNameNorm !== normalizeEntityName(existing.name));

      if (!hasDiff) continue;
      const localMs = toEpochMs(existing.updated_at);
      const cloudMs = toEpochMs(cloudTs);

      if (cloudMs > localMs) {
        const prevBal = existing.balance;
        const prevLocalUpdatedAt = existing.updated_at;
        const nextTs = cloudTs || new Date().toISOString();
        await db.customers.update(existing.id, {
          name: cc.name || existing.name,
          balance: ccBal,
          phone: cc.phone ?? existing.phone,
          cloud_id: cDoc.id,
          updated_at: nextTs
        });
        existing.name = cc.name || existing.name;
        existing.balance = ccBal;
        existing.phone = cc.phone ?? existing.phone;
        existing.updated_at = nextTs;
        pulled++;
        if (localMs > 0 && cloudMs - localMs > 1000) {
          conflicts++;
          await recordSyncAuditLog({
            entityType: 'customer',
            entityId: cDoc.id,
            recordLabel: existing.name,
            action: 'conflict_resolved',
            winnerSource: 'cloud',
            localUpdatedAt: prevLocalUpdatedAt,
            cloudUpdatedAt: cloudTs,
            summary: `تعارض حساب العميل «${existing.name}» — تم اعتماد الرصيد الأحدث من السحابة (${ccBal})`,
            previousSnapshot: JSON.stringify({ balance: prevBal }),
            winningSnapshot: JSON.stringify({ balance: ccBal }),
            sourceDeviceId: cc.sourceDeviceId
          });
        }
      } else if (localMs > cloudMs && isPrimaryOwner) {
        const winnerTs = existing.updated_at || new Date().toISOString();
        await setDoc(cDoc.ref, {
          id: existing.id,
          cloud_id: cDoc.id,
          name: existing.name,
          phone: existing.phone || '',
          balance: roundMoney2(existing.balance),
          __deleted: false,
          sourceDeviceId: selfDeviceId,
          updatedAt: winnerTs
        }, { merge: true });
        if (cloudMs > 0 && localMs - cloudMs > 1000) {
          conflicts++;
          await recordSyncAuditLog({
            entityType: 'customer',
            entityId: cDoc.id,
            recordLabel: existing.name,
            action: 'conflict_resolved',
            winnerSource: 'local',
            localUpdatedAt: winnerTs,
            cloudUpdatedAt: cloudTs,
            summary: `تعارض حساب العميل «${existing.name}» — تم اعتماد الرصيد المحلي الأحدث ومزامنته للسحابة (${existing.balance})`,
            previousSnapshot: JSON.stringify({ balance: ccBal }),
            winningSnapshot: JSON.stringify({ balance: existing.balance }),
            sourceDeviceId: selfDeviceId
          });
        }
      }
    }

    // 3. Reconcile Cash Boxes (both additions & policy updates)
    const localBoxes = await db.cashBoxes.toArray();
    for (const bDoc of boxesSnap.docs) {
      const cb = bDoc.data() as any;
      const existing = localBoxes.find(
        (lb) => lb.cloud_id === bDoc.id || String(lb.id) === String(cb.id) || normalizeEntityName(lb.name) === normalizeEntityName(cb.name)
      );
      if (existing?.id) {
        const localMs = toEpochMs(existing.updated_at);
        const cloudMs = toEpochMs(cb.updatedAt);
        if (cloudMs > localMs) {
          await db.cashBoxes.update(existing.id, {
            name: cb.name || existing.name,
            assigned_user_id: cb.assigned_user_id ?? existing.assigned_user_id,
            sales_ceiling: cb.sales_ceiling ?? existing.sales_ceiling,
            remittance_ceiling: cb.remittance_ceiling ?? existing.remittance_ceiling,
            require_approval_above: cb.require_approval_above ?? existing.require_approval_above,
            is_active: cb.is_active !== false,
            cloud_id: bDoc.id,
            updated_at: cb.updatedAt
          });
          pulled++;
        }
      } else if (!isPrimaryOwner && cb.name) {
        const newBox: CashBox = {
          name: cb.name,
          box_type: cb.box_type === 'main' ? 'main' : 'sub',
          opening_balance: Number(cb.opening_balance || 0),
          is_default: Boolean(cb.is_default),
          is_active: cb.is_active !== false,
          assigned_user_id: cb.assigned_user_id != null ? Number(cb.assigned_user_id) : null,
          sales_ceiling: cb.sales_ceiling ?? null,
          remittance_ceiling: cb.remittance_ceiling ?? null,
          require_approval_above: cb.require_approval_above ?? null,
          cloud_id: bDoc.id,
          updated_at: cb.updatedAt || new Date().toISOString(),
          created_at: cb.updatedAt || new Date().toISOString()
        };
        const boxId = await db.cashBoxes.add(newBox);
        localBoxes.push({ ...newBox, id: boxId as number });
        pulled++;
      }
    }

    // 3b. Reconcile Stock Allocations on branch devices
    if (!isPrimaryOwner && allocsSnap && db.stockAllocations) {
      const localAllocs = await db.stockAllocations.toArray();
      const rawSubUserId = entitlement?.subUserId ? String(entitlement.subUserId).replace(/^sub_/, '') : '';
      const parsedSubUserId = Number(rawSubUserId);
      const targetSubNumericId = Number.isFinite(parsedSubUserId) && parsedSubUserId > 0 ? parsedSubUserId : null;
      for (const aDoc of allocsSnap.docs) {
        const ca = aDoc.data() as any;
        const userIdNum = Number(ca.user_id || 0);
        if (targetSubNumericId && userIdNum !== targetSubNumericId) continue;
        const prodIdNum = Number(ca.product_id || 0);
        const existingAlloc = localAllocs.find(
          (a) => Number(a.user_id) === userIdNum && Number(a.product_id) === prodIdNum
        );
        const cloudQty = Math.max(0, Number(ca.allocated_quantity || 0));
        const cloudAllocTs = ca.updated_at || new Date().toISOString();
        if (existingAlloc?.id) {
          if (toEpochMs(cloudAllocTs) > toEpochMs(existingAlloc.updated_at)) {
            await db.stockAllocations.update(existingAlloc.id, {
              allocated_quantity: cloudQty,
              product_name: ca.product_name || existingAlloc.product_name,
              user_name: ca.user_name || existingAlloc.user_name,
              updated_at: cloudAllocTs
            });
            pulled++;
          }
        } else if (userIdNum > 0 && prodIdNum > 0) {
          await db.stockAllocations.add({
            user_id: userIdNum,
            user_name: ca.user_name || '',
            product_id: prodIdNum,
            product_name: ca.product_name || '',
            allocated_quantity: cloudQty,
            updated_at: cloudAllocTs
          });
          pulled++;
        }
      }
    }

    // 4. Reconcile Voucher approvals & deletions from Cloud
    if (db.vouchers) {
      const localVouchers = await db.vouchers.toArray();
      for (const vDoc of vouchersSnap.docs) {
        if (pendingDocKeys.has(`vouchers:${vDoc.id}`)) continue;
        const cv = vDoc.data() as any;
        const existingIdx = localVouchers.findIndex(
          (lv) => lv.cloud_id === vDoc.id || (cv.voucher_number && lv.voucher_number === cv.voucher_number)
        );
        const existing = existingIdx >= 0 ? localVouchers[existingIdx] : undefined;

        const localVTomb = tombstones.get(vDoc.id) || (cv.id != null ? tombstones.get(`legacy_v_${cv.id}`) : undefined);
        if (cv.__deleted || localVTomb) {
          const delTs = cv.deletedAt || cv.updatedAt || localVTomb || new Date().toISOString();
          tombstones.set(vDoc.id, delTs);
          if (existing?.id && toEpochMs(delTs) >= toEpochMs(existing.approved_at || existing.created_at)) {
            await db.vouchers.delete(existing.id);
            localVouchers.splice(existingIdx, 1);
            pulled++;
          }
          continue;
        }

        if (existing?.id && cv.approval_status && cv.approval_status !== existing.approval_status) {
          const localMs = toEpochMs(existing.approved_at || existing.created_at);
          const cloudMs = toEpochMs(cv.approved_at || cv.updatedAt || cv.created_at);
          if (cloudMs >= localMs) {
            await db.vouchers.update(existing.id, {
              approval_status: cv.approval_status,
              approved_by: cv.approved_by || existing.approved_by,
              approved_at: cv.approved_at || existing.approved_at,
              rejection_reason: cv.rejection_reason || existing.rejection_reason
            });
            pulled++;
            await recordSyncAuditLog({
              entityType: 'voucher',
              entityId: existing.voucher_number,
              recordLabel: `سند #${existing.voucher_number}`,
              action: 'pulled_from_cloud',
              winnerSource: 'cloud',
              cloudUpdatedAt: cv.approved_at || cv.updatedAt,
              summary: `تحديث حالة اعتماد السند #${existing.voucher_number} إلى «${cv.approval_status}»`,
              sourceDeviceId: cv.sourceDeviceId
            });
          }
        }
      }
    }

    // 5. Reconcile remote branch stock adjustments, sales & customer payments from sync_ledger (Owner only)
    if (ledgerSnap && !ledgerSnap.empty) {
      const appliedIds = await hydrateAppliedLedgerIds();
      let idsChanged = false;
      const freshProducts = await db.products.toArray();
      const freshCustomers = await db.customers.toArray();

      for (const lDoc of ledgerSnap.docs) {
        if (appliedIds.has(lDoc.id)) continue;
        const entry = lDoc.data() as any;
        if (!entry.sourceDeviceId || entry.sourceDeviceId === selfDeviceId) {
          appliedIds.add(lDoc.id);
          idsChanged = true;
          continue;
        }

        if (entry.kind === 'stock_adjustment' && entry.product_name) {
          const targetProd = freshProducts.find(
            (p) =>
              (entry.cloud_id && p.cloud_id === entry.cloud_id) ||
              (entry.product_id && String(p.id) === String(entry.product_id)) ||
              normalizeEntityName(p.name) === normalizeEntityName(entry.product_name)
          );
          if (targetProd?.id) {
            const isDeltaAdjustment =
              typeof entry.quantity_delta === 'number' &&
              (entry.adjustment_mode === 'delta' ||
                (entry.adjustment_mode !== 'absolute' && String(entry.reason || '').includes('مرتجع')));
            const entryTs = entry.updatedAt || entry.created_at || new Date().toISOString();

            if (isDeltaAdjustment) {
              const prevQty = roundMoney2(targetProd.stock_quantity);
              const prevLocalTs = targetProd.updated_at;
              const updatedQty = Math.max(0, roundMoney2(prevQty + Number(entry.quantity_delta)));
              // Monotonic timestamp guarantees branch delta never rolls updated_at backward
              const nextTs = new Date(Math.max(Date.now(), toEpochMs(prevLocalTs), toEpochMs(entryTs))).toISOString();
              await db.products.update(targetProd.id, {
                stock_quantity: updatedQty,
                updated_at: nextTs
              });
              targetProd.stock_quantity = updatedQty;
              targetProd.updated_at = nextTs;
              await syncProductSnapshotToCloud(workspaceId, targetProd);
              pulled++;
              await recordSyncAuditLog({
                entityType: 'product',
                entityId: targetProd.cloud_id || String(targetProd.id),
                recordLabel: targetProd.name,
                action: 'pulled_from_cloud',
                winnerSource: 'cloud',
                localUpdatedAt: prevLocalTs,
                cloudUpdatedAt: entryTs,
                summary: `تسوية مخزون (${Number(entry.quantity_delta) > 0 ? `+${entry.quantity_delta}` : entry.quantity_delta}) من (${entry.user_name || 'موظف'}) للصنف «${targetProd.name}»`,
                previousSnapshot: JSON.stringify({ stock_quantity: prevQty }),
                winningSnapshot: JSON.stringify({ stock_quantity: updatedQty }),
                sourceDeviceId: entry.sourceDeviceId,
                userName: entry.user_name
              });
            } else if (typeof entry.stock_quantity === 'number') {
              const entryMs = toEpochMs(entryTs);
              const localMs = toEpochMs(targetProd.updated_at);
              if (entryMs > localMs) {
                const prevQty = roundMoney2(targetProd.stock_quantity);
                const prevLocalTs = targetProd.updated_at;
                const updatedQty = Math.max(0, roundMoney2(entry.stock_quantity));
                const nextTs = new Date(Math.max(Date.now(), localMs, entryMs)).toISOString();
                await db.products.update(targetProd.id, {
                  stock_quantity: updatedQty,
                  updated_at: nextTs
                });
                targetProd.stock_quantity = updatedQty;
                targetProd.updated_at = nextTs;
                await syncProductSnapshotToCloud(workspaceId, targetProd);
                pulled++;
                conflicts++;
                await recordSyncAuditLog({
                  entityType: 'product',
                  entityId: targetProd.cloud_id || String(targetProd.id),
                  recordLabel: targetProd.name,
                  action: 'conflict_resolved',
                  winnerSource: 'cloud',
                  localUpdatedAt: prevLocalTs,
                  cloudUpdatedAt: entryTs,
                  summary: `مزامنة تعديل مخزون من جهاز فرعي (${entry.user_name || 'موظف'}) للصنف «${targetProd.name}»`,
                  previousSnapshot: JSON.stringify({ stock_quantity: prevQty }),
                  winningSnapshot: JSON.stringify({ stock_quantity: updatedQty }),
                  sourceDeviceId: entry.sourceDeviceId,
                  userName: entry.user_name
                });
              }
            }
          }
        } else if (entry.kind === 'sale') {
          const saleTs = entry.updatedAt || entry.created_at || new Date().toISOString();
          if (Array.isArray(entry.items) && !entry.offline_stock_only) {
            for (const soldItem of entry.items) {
              const qty = Math.max(0, Number(soldItem?.quantity || 0));
              if (qty <= 0) continue;
              const targetProd = freshProducts.find(
                (p) =>
                  (soldItem.cloud_id && p.cloud_id === soldItem.cloud_id) ||
                  (soldItem.product_id && String(p.id) === String(soldItem.product_id)) ||
                  (soldItem.product_name && normalizeEntityName(p.name) === normalizeEntityName(soldItem.product_name))
              );
              if (targetProd?.id) {
                const nextStock = Math.max(0, roundMoney2(Number(targetProd.stock_quantity || 0) - qty));
                const nextTs = new Date(Math.max(Date.now(), toEpochMs(targetProd.updated_at), toEpochMs(saleTs))).toISOString();
                await db.products.update(targetProd.id, {
                  stock_quantity: nextStock,
                  updated_at: nextTs
                });
                targetProd.stock_quantity = nextStock;
                targetProd.updated_at = nextTs;
                await syncProductSnapshotToCloud(workspaceId, targetProd);
                pulled++;
              }
            }
          }
          const remDelta = roundMoney2(entry.remaining_amount);
          if (remDelta !== 0 && (entry.customer_cloud_id || (entry.customer_name && entry.customer_name !== 'عميل نقدي'))) {
            const targetCust = freshCustomers.find(
              (c) =>
                (entry.customer_cloud_id && c.cloud_id === entry.customer_cloud_id) ||
                (entry.customer_name && normalizeEntityName(c.name) === normalizeEntityName(entry.customer_name))
            );
            if (targetCust?.id) {
              const nextBal = roundMoney2(Number(targetCust.balance || 0) + remDelta);
              const nextTs = new Date(Math.max(Date.now(), toEpochMs(targetCust.updated_at), toEpochMs(saleTs))).toISOString();
              await db.customers.update(targetCust.id, {
                balance: nextBal,
                updated_at: nextTs
              });
              targetCust.balance = nextBal;
              targetCust.updated_at = nextTs;
              await syncCustomerSnapshotToCloud(workspaceId, targetCust);
              pulled++;
            }
          }
        } else if (entry.kind === 'customer_payment' && typeof entry.balance_delta === 'number') {
          const payTs = entry.updatedAt || entry.created_at || new Date().toISOString();
          const targetCust = freshCustomers.find(
            (c) =>
              (entry.customer_cloud_id && c.cloud_id === entry.customer_cloud_id) ||
              (entry.customer_name && normalizeEntityName(c.name) === normalizeEntityName(entry.customer_name))
          );
          if (targetCust?.id) {
            const nextBal = roundMoney2(Number(targetCust.balance || 0) + Number(entry.balance_delta));
            const nextTs = new Date(Math.max(Date.now(), toEpochMs(targetCust.updated_at), toEpochMs(payTs))).toISOString();
            await db.customers.update(targetCust.id, {
              balance: nextBal,
              updated_at: nextTs
            });
            targetCust.balance = nextBal;
            targetCust.updated_at = nextTs;
            await syncCustomerSnapshotToCloud(workspaceId, targetCust);
            pulled++;
          }
        }
        appliedIds.add(lDoc.id);
        idsChanged = true;
      }

      if (idsChanged) {
        await persistAppliedLedgerIds(appliedIds);
      }
    }

    await persistDeletedTombstones(tombstones);
  } catch (err) {
    console.warn('pullAndReconcileWorkspaceFromCloud warning:', err);
  }

  return { pulled, conflicts };
}

/**
 * Flushes queued offline operations back to Firestore workspace when connected (deduplicated single-flight)
 */
export async function syncPendingWorkspaceQueue(): Promise<{ synced: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const current = loadPendingSyncQueue();
    return { synced: 0, remaining: current.length };
  }

  if (inFlightQueueFlush) {
    return inFlightQueueFlush;
  }

  inFlightQueueFlush = (async () => {
    const queue = loadPendingSyncQueue();
    if (queue.length === 0) return { synced: 0, remaining: 0 };

    const auth = getCloudAuth();
    const remaining: PendingSyncOperation[] = [];
    let synced = 0;

    for (const op of queue) {
      const isOwnerOnlySnapshot =
        op.collectionName === 'products_snapshot' || op.collectionName === 'customers_snapshot';
      if (isOwnerOnlySnapshot) {
        if (!isCurrentDeviceWorkspaceOwner(op.workspaceId)) {
          // Drop snapshot ops if device switched to sub-user branch mode
          continue;
        }
        if (!auth?.currentUser) {
          remaining.push(op);
          continue;
        }
      }

      try {
        const docRef = doc(cloudDb, 'workspaces', op.workspaceId, op.collectionName, op.docId);
        if (op.opType === 'delete') {
          const delTs = op.payload?.deletedAt || op.payload?.updatedAt || new Date().toISOString();
          const tombPayload: Record<string, any> = {
            __deleted: true,
            deletedAt: delTs,
            updatedAt: delTs,
            sourceDeviceId: op.payload?.sourceDeviceId || getPermanentDeviceID(),
            ...(op.collectionName === 'vouchers' ? { created_at: op.payload?.created_at || delTs } : {})
          };
          await setDoc(docRef, tombPayload, { merge: true });
          if (op.payload?.legacyDocId && String(op.payload.legacyDocId) !== String(op.docId)) {
            await setDoc(
              doc(cloudDb, 'workspaces', op.workspaceId, op.collectionName, String(op.payload.legacyDocId)),
              tombPayload,
              { merge: true }
            ).catch(() => {});
          }
        } else {
          await setDoc(docRef, op.payload, { merge: true });
        }
        synced++;
      } catch (err: any) {
        if (err?.code === 'permission-denied') {
          console.warn('Dropping non-permitted sync operation:', op.collectionName, op.docId);
        } else {
          remaining.push(op);
        }
      }
    }

    savePendingSyncQueue(remaining);

    if (synced > 0) {
      await recordSyncAuditLog({
        entityType: 'workspace',
        entityId: queue[0]?.workspaceId || 'workspace',
        recordLabel: `مزامنة ${synced} عملية أوفلاين`,
        action: 'pushed_to_cloud',
        winnerSource: 'local',
        localUpdatedAt: new Date().toISOString(),
        summary: `تم رفع ومزامنة ${synced} عملية معلقة إلى قاعدة البيانات السحابية بنجاح`
      });
    }

    return { synced, remaining: remaining.length };
  })().finally(() => {
    inFlightQueueFlush = null;
  });

  return inFlightQueueFlush;
}

const WORKSPACE_SUBCOLLECTIONS = [
  'products_snapshot',
  'customers_snapshot',
  'cash_boxes',
  'sub_users',
  'sub_user_logins',
  'authorized_emails',
  'member_uids',
  'join_requests',
  'stock_allocations',
  'vouchers',
  'cash_box_transfers',
  'stock_transfers',
  'sync_ledger',
  'linked_devices'
] as const;

/**
 * Clears all local cloud-sync state (localStorage markers, pending offline queue,
 * cached tombstones/ledger IDs in db.settings) and notifies UI listeners.
 * Never deletes local store business records (products, customers, sales, etc.).
 */
export async function clearLocalWorkspaceSyncState(): Promise<void> {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(LOCAL_WORKSPACE_META_KEY);
      localStorage.removeItem(PENDING_SYNC_QUEUE_KEY);
      localStorage.removeItem(APPLIED_LEDGER_IDS_KEY);
      localStorage.removeItem(DELETED_ENTITY_IDS_KEY);
    } catch {}
    notifySyncQueueChanged();
  }
  try {
    if (db.settings) {
      await db.settings
        .filter((s) => s.key === APPLIED_LEDGER_SETTING_KEY || s.key === DELETED_TOMBSTONES_SETTING_KEY)
        .delete();
    }
  } catch {}
}

/**
 * Completely wipes the cloud workspace and ALL its subcollections from Firestore.
 * Fail-closed: rejects explicitly if offline, unauthenticated, or Firestore delete fails,
 * WITHOUT wiping local cloud state before confirmation.
 */
export async function deleteCloudWorkspace(workspaceId: string, workspaceCode?: string): Promise<void> {
  if (!workspaceId) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('لا يمكن حذف مساحة العمل السحابية دون اتصال بالإنترنت.');
  }

  const auth = getCloudAuth();
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('يجب تسجيل الدخول بحساب Google المالك لحذف مساحة العمل السحابية.');
  }

  const mapPermissionError = (err: any): Error => {
    const code = String(err?.code || '');
    if (code === 'permission-denied' || /insufficient permissions/i.test(String(err?.message || ''))) {
      return new Error(
        'تعذر حذف مساحة العمل السحابية: تأكد من تسجيل الدخول بحساب Google المالك للمساحة وأن ترخيص المتجر غير موقوف من قِبل الإدارة.'
      );
    }
    return err instanceof Error ? err : new Error(String(err?.message || 'حدث خطأ أثناء حذف التخزين السحابي'));
  };

  let resolvedCode = workspaceCode?.trim().toUpperCase();
  if (resolvedCode) {
    try {
      const dirPreSnap = await getDoc(doc(cloudDb, 'workspace_directory', resolvedCode));
      if (dirPreSnap.exists()) {
        const dirData = dirPreSnap.data() as { ownerUid?: string; isActive?: boolean };
        if (dirData.ownerUid && dirData.ownerUid !== currentUser.uid && (currentUser.email || '').toLowerCase() !== 'azamfahd25@gmail.com') {
          throw new Error('لا يمكن حذف مساحة العمل: الحساب المسجّل حالياً ليس مالك هذه المساحة.');
        }
        if (dirData.isActive === false && (currentUser.email || '').toLowerCase() !== 'azamfahd25@gmail.com') {
          throw new Error('لا يمكن حذف مساحة عمل موقوفة من قِبل إدارة البرنامج.');
        }
      }
    } catch (err: any) {
      if (err instanceof Error && /لا يمكن حذف مساحة العمل/.test(err.message)) throw err;
    }
  }

  try {
    if (!resolvedCode) {
      const wsSnap = await getDoc(doc(cloudDb, 'workspaces', workspaceId));
      if (wsSnap.exists()) {
        resolvedCode = String((wsSnap.data() as any).workspaceCode || '').trim().toUpperCase();
      }
    }

    // 1. Delete every document inside all workspace subcollections while workspaces/{workspaceId} exists
    //    so Firestore security rule isWorkspaceOwner(workspaceId) evaluates cleanly to true.
    for (const subCol of WORKSPACE_SUBCOLLECTIONS) {
      const subSnap = await getDocs(collection(cloudDb, 'workspaces', workspaceId, subCol));
      if (!subSnap.empty) {
        for (let i = 0; i < subSnap.docs.length; i += 350) {
          const batch = writeBatch(cloudDb);
          for (const d of subSnap.docs.slice(i, i + 350)) {
            batch.delete(d.ref);
          }
          await batch.commit();
        }
      }
    }

    // 2. Delete the directory pointer first (only if it still exists) so no orphaned entry remains
    if (resolvedCode) {
      const dirRef = doc(cloudDb, 'workspace_directory', resolvedCode);
      const dirSnap = await getDoc(dirRef);
      if (dirSnap.exists()) {
        await deleteDoc(dirRef);
      }
    }

    // 3. Delete the workspace parent document
    await deleteDoc(doc(cloudDb, 'workspaces', workspaceId));
  } catch (err: any) {
    throw mapPermissionError(err);
  }

  // 4. Clear local cloud sync markers ONLY AFTER remote deletion succeeded
  await clearLocalWorkspaceSyncState();
}

export function deleteWorkspaceEntityCloud(params: {
  workspaceId: string;
  collectionName: 'products_snapshot' | 'customers_snapshot' | 'vouchers';
  docId: string;
  localId?: number | string;
  recordLabel?: string;
}): void {
  const docIdStr = String(params.docId);
  const legacyPrefix =
    params.collectionName === 'products_snapshot'
      ? 'legacy_prod_'
      : params.collectionName === 'customers_snapshot'
      ? 'legacy_cust_'
      : 'legacy_v_';
  const legacyMarker = params.localId != null ? `${legacyPrefix}${params.localId}` : null;
  const legacyDocId = params.localId != null ? String(params.localId) : undefined;
  const nowIso = new Date().toISOString();

  const map = loadDeletedEntityTombstonesSync();
  map.set(docIdStr, nowIso);
  if (legacyMarker) map.set(legacyMarker, nowIso);
  saveDeletedEntityTombstonesLocal(map);
  void persistDeletedTombstones(map);

  // Remove any pending upserts for this entity so a queued edit doesn't resurrect it
  const cleanedQueue = loadPendingSyncQueue().filter(
    (q) =>
      !(
        q.workspaceId === params.workspaceId &&
        q.collectionName === params.collectionName &&
        (q.docId === docIdStr || (legacyDocId && q.docId === legacyDocId))
      )
  );
  savePendingSyncQueue(cleanedQueue);

  const deviceId = getPermanentDeviceID();
  const auth = getCloudAuth();
  const isOwner = isCurrentDeviceWorkspaceOwner(params.workspaceId);
  const canDeleteDirectly =
    params.collectionName === 'vouchers' ||
    Boolean(auth?.currentUser && isOwner);

  const tombstonePayload: Record<string, any> = {
    __deleted: true,
    deletedAt: nowIso,
    updatedAt: nowIso,
    cloud_id: docIdStr,
    id: params.localId ?? null,
    sourceDeviceId: deviceId,
    ...(params.collectionName === 'vouchers' ? { created_at: nowIso } : {})
  };

  if (canDeleteDirectly && typeof navigator !== 'undefined' && navigator.onLine) {
    void setDoc(
      doc(cloudDb, 'workspaces', params.workspaceId, params.collectionName, docIdStr),
      tombstonePayload,
      { merge: true }
    ).catch(() => {
      enqueueWorkspaceSyncOperation({
        workspaceId: params.workspaceId,
        collectionName: params.collectionName,
        opType: 'delete',
        docId: docIdStr,
        payload: {
          ...tombstonePayload,
          legacyDocId
        }
      });
    });
    if (legacyDocId && legacyDocId !== docIdStr) {
      void setDoc(
        doc(cloudDb, 'workspaces', params.workspaceId, params.collectionName, legacyDocId),
        tombstonePayload,
        { merge: true }
      ).catch(() => {});
    }
  } else if (params.collectionName === 'vouchers' || isOwner) {
    enqueueWorkspaceSyncOperation({
      workspaceId: params.workspaceId,
      collectionName: params.collectionName,
      opType: 'delete',
      docId: docIdStr,
      payload: {
        ...tombstonePayload,
        legacyDocId
      }
    });
  }

  void recordSyncAuditLog({
    entityType:
      params.collectionName === 'products_snapshot'
        ? 'product'
        : params.collectionName === 'customers_snapshot'
        ? 'customer'
        : 'voucher',
    entityId: docIdStr,
    recordLabel: params.recordLabel || docIdStr,
    action: 'pushed_to_cloud',
    winnerSource: 'local',
    localUpdatedAt: nowIso,
    summary: `تم حذف «${params.recordLabel || docIdStr}» محلياً وتسجيل حذفه في السحابة`,
    sourceDeviceId: deviceId
  });
}


