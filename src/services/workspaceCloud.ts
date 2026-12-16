import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where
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
  subUserId: string;
  username: string;
  displayName: string;
  role: 'admin' | 'cashier';
  assignedCashBoxId: string;
  assignedCashBoxName: string;
  isBlocked: boolean;
  joinedAt: string;
  lastSeenAt: string;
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
  collectionName: 'vouchers' | 'cash_box_transfers' | 'stock_transfers' | 'sync_ledger';
  docId: string;
  payload: Record<string, any>;
  createdAt: string;
}

const LOCAL_WORKSPACE_META_KEY = '__SYS_PRIMARY_WORKSPACE_META__';
const PENDING_SYNC_QUEUE_KEY = '__WS_PENDING_SYNC_QUEUE__';
const APPLIED_LEDGER_IDS_KEY = '__WS_APPLIED_LEDGER_IDS__';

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
    const arr = Array.from(ids).slice(-500);
    localStorage.setItem(APPLIED_LEDGER_IDS_KEY, JSON.stringify(arr));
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
  const queue = loadPendingSyncQueue();
  const deviceId = getPermanentDeviceID();
  const nowIso = new Date().toISOString();
  const opId = `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  queue.push({
    ...op,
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
        : 'workspace';
    void recordSyncAuditLog({
      entityType,
      entityId: op.docId,
      recordLabel: String(op.payload?.voucher_number || op.payload?.product_name || op.payload?.sale_id || op.docId),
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

  // 2. Sync Cash Boxes
  for (const box of params.cashBoxes) {
    const boxId = String(box.cloud_id || box.id);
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

  // 3. Sync Sub-Users (Strictly salted hashes only — NEVER plaintext pin/password!)
  for (const user of params.appUsers) {
    if (!user.id) continue;
    const assignedBox = params.cashBoxes.find((b) => String(b.id) === String(user.assigned_cash_box_id));
    const subDocId = user.cloud_id || `sub_${user.id}`;
    const username = (user.username || `user_${user.id}`).trim().toLowerCase();
    const subPayload: CloudWorkspaceSubUser = {
      id: String(user.id),
      name: user.name,
      username,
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
      await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'sub_user_logins', cleanUsername), subPayload, { merge: true });
    }
  }

  // 4. Sync Stock Allocations
  for (const alloc of params.stockAllocations || []) {
    const allocId = `alloc_${alloc.user_id}_${alloc.product_id}`;
    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'stock_allocations', allocId), {
      user_id: String(alloc.user_id),
      user_name: alloc.user_name || '',
      product_id: String(alloc.product_id),
      product_name: alloc.product_name || '',
      allocated_quantity: Number(alloc.allocated_quantity || 0),
      updated_at: alloc.updated_at || now
    }, { merge: true });
  }

  // 5. Sync Product Catalog snapshot with Latest-Timestamp Wins check
  const existingCloudProds = new Map<string, any>();
  const existingCloudCusts = new Map<string, any>();
  try {
    const [cloudProdSnap, cloudCustSnap] = await Promise.all([
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'products_snapshot')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'customers_snapshot'))
    ]);
    cloudProdSnap.forEach((d) => existingCloudProds.set(d.id, d.data()));
    cloudCustSnap.forEach((d) => existingCloudCusts.set(d.id, d.data()));
  } catch {}

  for (const prod of (params.products || []).slice(0, 300)) {
    if (!prod.id) continue;
    const prodIdStr = String(prod.id);
    const cloudProd = existingCloudProds.get(prodIdStr);
    const localTs = prod.updated_at || now;
    const cloudTs = cloudProd?.updatedAt || cloudProd?.updated_at;

    if (
      cloudProd &&
      cloudTs &&
      prod.updated_at &&
      toEpochMs(cloudTs) > toEpochMs(prod.updated_at) &&
      (Number(cloudProd.sale_price ?? 0) !== Number(prod.sale_price || 0) ||
        Number(cloudProd.stock_quantity ?? 0) !== Number(prod.stock_quantity || 0) ||
        String(cloudProd.name || '') !== String(prod.name || ''))
    ) {
      // Cloud holds a newer edit -> adopt cloud winner locally & log conflict
      await db.products.update(prod.id, {
        name: cloudProd.name || prod.name,
        category: cloudProd.category || prod.category,
        barcode: cloudProd.barcode || prod.barcode,
        sale_price: Number(cloudProd.sale_price ?? prod.sale_price),
        cost_price: Number(cloudProd.cost_price ?? prod.cost_price),
        stock_quantity: Number(cloudProd.stock_quantity ?? prod.stock_quantity),
        unit: cloudProd.unit || prod.unit,
        updated_at: cloudTs
      });
      await recordSyncAuditLog({
        entityType: 'product',
        entityId: prodIdStr,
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

    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'products_snapshot', prodIdStr), {
      id: prod.id,
      name: prod.name,
      category: prod.category,
      barcode: prod.barcode || '',
      sale_price: Number(prod.sale_price || 0),
      cost_price: Number(prod.cost_price || 0),
      stock_quantity: Number(prod.stock_quantity || 0),
      unit: prod.unit || 'حبة',
      sourceDeviceId: params.deviceID,
      updatedAt: localTs
    }, { merge: true });
  }

  // 6. Sync Customers snapshot with Latest-Timestamp Wins check
  for (const cust of (params.customers || []).slice(0, 300)) {
    if (!cust.id) continue;
    const custIdStr = String(cust.id);
    const cloudCust = existingCloudCusts.get(custIdStr);
    const localTs = cust.updated_at || now;
    const cloudTs = cloudCust?.updatedAt || cloudCust?.updated_at;

    if (
      cloudCust &&
      cloudTs &&
      cust.updated_at &&
      toEpochMs(cloudTs) > toEpochMs(cust.updated_at) &&
      (Number(cloudCust.balance ?? 0) !== Number(cust.balance || 0) ||
        String(cloudCust.phone || '') !== String(cust.phone || '') ||
        String(cloudCust.name || '') !== String(cust.name || ''))
    ) {
      await db.customers.update(cust.id, {
        name: cloudCust.name || cust.name,
        phone: cloudCust.phone ?? cust.phone,
        balance: Number(cloudCust.balance ?? cust.balance),
        updated_at: cloudTs
      });
      await recordSyncAuditLog({
        entityType: 'customer',
        entityId: custIdStr,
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

    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'customers_snapshot', custIdStr), {
      id: cust.id,
      name: cust.name,
      phone: cust.phone || '',
      balance: Number(cust.balance || 0),
      sourceDeviceId: params.deviceID,
      updatedAt: localTs
    }, { merge: true });
  }

  // 7. Sync Vouchers
  for (const v of (params.vouchers || []).slice(0, 200)) {
    const vId = v.cloud_id || v.voucher_number || `v_${v.id}`;
    const vBox = params.cashBoxes.find((b) => b.id === v.cash_box_id);
    const tBox = v.target_cash_box_id != null ? params.cashBoxes.find((b) => b.id === v.target_cash_box_id) : undefined;
    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'vouchers', String(vId)), {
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
      created_at: v.created_at
    }, { merge: true });
  }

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
 * before prompting the employee for their personal username/password.
 */
export async function resolveWorkspaceByCode(workspaceCode: string): Promise<ResolvedWorkspacePreview> {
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
  };

  if (!dirData.isActive || !isSubscriptionStillValid(dirData.subscriptionExpiresAt)) {
    throw new Error('اشتراك مساحة العمل الرئيسية منتهٍ أو موقوف حالياً.');
  }

  let ownerDisplayName = '';
  try {
    const wsSnap = await getDoc(doc(cloudDb, 'workspaces', dirData.workspaceId));
    if (wsSnap.exists()) {
      const ws = wsSnap.data() as CloudWorkspaceMetadata;
      ownerDisplayName = ws.ownerDisplayName || ws.ownerEmail || '';
    }
  } catch {}

  return {
    workspaceCode: cleanCode,
    workspaceId: dirData.workspaceId,
    storeName: dirData.storeName || 'متجر مرتبط',
    subscriptionExpiresAt: dirData.subscriptionExpiresAt,
    ownerDisplayName
  };
}

/**
 * Secondary-Device Sub-User Cloud Join ("الارتباط السحابي بمساحة عمل"):
 * Authenticates via workspaceCode + username + password against Firestore WITHOUT needing a new license key,
 * verifies parent workspace subscription is active & unexpired, checks device isn't blocked,
 * downloads assigned cash box & stock quotas, registers device in linked_devices,
 * and saves local Dexie state + WorkspaceEntitlement so device works 100% offline.
 */
export async function joinWorkspaceAsSubUser(params: {
  workspaceCode: string;
  username: string;
  password: string;
}): Promise<{ entitlement: WorkspaceEntitlement; localUser: AppUser }> {
  const cleanCode = params.workspaceCode.trim().toUpperCase();
  const cleanUsername = params.username.trim().toLowerCase();
  const cleanPassword = params.password.trim();

  if (!cleanCode || !cleanUsername || !cleanPassword) {
    throw new Error('يرجى إدخال كود مساحة العمل، اسم المستخدم، وكلمة المرور.');
  }

  // 1. Resolve workspaceId from public workspace_directory/{workspaceCode}
  const dirSnap = await getDoc(doc(cloudDb, 'workspace_directory', cleanCode));
  if (!dirSnap.exists()) {
    throw new Error('كود مساحة العمل غير موجود. تأكد من الكود الصحيح من المدير.');
  }
  const dirData = dirSnap.data() as {
    workspaceId: string;
    storeName: string;
    isActive: boolean;
    subscriptionExpiresAt: string;
  };

  if (!dirData.isActive || !isSubscriptionStillValid(dirData.subscriptionExpiresAt)) {
    throw new Error('اشتراك مساحة العمل الرئيسية منتهٍ أو موقوف حالياً.');
  }

  const deviceID = getPermanentDeviceID();
  try {
    const existingDeviceSnap = await getDoc(doc(cloudDb, 'workspaces', dirData.workspaceId, 'linked_devices', deviceID));
    if (existingDeviceSnap.exists() && (existingDeviceSnap.data() as any)?.isBlocked === true) {
      throw new Error('تم إيقاف أو تجميد هذا الجهاز سحابياً من قبل مدير مساحة العمل.');
    }
  } catch (err: any) {
    if (err?.message?.includes('تجميد')) throw err;
  }

  // 2. Fetch workspace sub-user record by exact username (single-doc get, non-enumerable)
  const loginDocSnap = await getDoc(doc(cloudDb, 'workspaces', dirData.workspaceId, 'sub_user_logins', cleanUsername));
  let matchedSubUser: CloudWorkspaceSubUser | null = loginDocSnap.exists()
    ? (loginDocSnap.data() as CloudWorkspaceSubUser)
    : null;

  if (!matchedSubUser) {
    throw new Error('اسم المستخدم غير مسجل ضمن فريق مساحة العمل هذه.');
  }
  if (!matchedSubUser.isActive) {
    throw new Error('تم إيقاف حسابك الفرعي من قبل مدير المساحة.');
  }

  const secretMatches =
    (await verifySaltedSecret(cleanPassword, matchedSubUser.passwordHash)) ||
    (await verifySaltedSecret(cleanPassword, matchedSubUser.pinHash));

  if (!secretMatches) {
    throw new Error('كلمة المرور غير صحيحة لحساب الموظف.');
  }

  // 3. Hydrate local Cash Boxes, Stock Allocations, Products & Customers from cloud workspace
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

    // Sync Products if empty or missing
    const productCloudToLocalId = new Map<string, number>();
    for (const pDoc of productsSnap.docs) {
      const p = pDoc.data() as any;
      const existingProd = await db.products.where('name').equals(p.name).first();
      if (existingProd?.id) {
        productCloudToLocalId.set(String(p.id), existingProd.id);
      } else {
        const newProdId = await db.products.add({
          name: p.name,
          category: p.category || 'عام',
          barcode: p.barcode || undefined,
          sale_price: Number(p.sale_price ?? p.price_retail ?? 0),
          cost_price: Number(p.cost_price || 0),
          stock_quantity: Number(p.stock_quantity || 0),
          unit: p.unit || 'حبة'
        });
        productCloudToLocalId.set(String(p.id), newProdId);
      }
    }

    // Sync Customers
    for (const cDoc of customersSnap.docs) {
      const c = cDoc.data() as any;
      const existingCust = await db.customers.where('name').equals(c.name).first();
      if (!existingCust) {
        await db.customers.add({
          name: c.name,
          phone: c.phone || '',
          balance: Number(c.balance ?? c.total_debt ?? 0)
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

  // Register device in linked_devices and notify manager
  try {
    const devRef = doc(cloudDb, 'workspaces', dirData.workspaceId, 'linked_devices', deviceID);
    const devSnap = await getDoc(devRef);
    const joinedAt = devSnap.exists() ? ((devSnap.data() as any).joinedAt || now) : now;
    const deviceRecord: CloudLinkedDevice = {
      deviceId: deviceID,
      subUserId: matchedSubUser.id,
      username: cleanUsername,
      displayName: matchedSubUser.name,
      role: matchedSubUser.role,
      assignedCashBoxId: String(localAssignedCashBoxId || matchedSubUser.assignedCashBoxId || ''),
      assignedCashBoxName,
      isBlocked: false,
      joinedAt,
      lastSeenAt: now
    };
    await setDoc(devRef, deviceRecord, { merge: true });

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
    console.warn('Could not register linked_device record:', err);
  }

  return {
    entitlement,
    localUser: savedUser!
  };
}

/**
 * Verifies whether a linked sub-user device is still authorized (not blocked, sub-user active, workspace active)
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
    const dirSnap = await getDoc(doc(cloudDb, 'workspace_directory', params.workspaceCode));
    if (!dirSnap.exists()) {
      return { valid: false, reason: 'لم تعد مساحة العمل متاحة.' };
    }
    const dirData = dirSnap.data() as any;
    if (!dirData.isActive || !isSubscriptionStillValid(dirData.subscriptionExpiresAt)) {
      return { valid: false, reason: 'انتهى اشتراك مساحة العمل الرئيسية أو تم إيقافه.' };
    }

    const devRef = doc(cloudDb, 'workspaces', params.workspaceId, 'linked_devices', params.deviceID);
    const devSnap = await getDoc(devRef);
    if (devSnap.exists() && (devSnap.data() as any)?.isBlocked === true) {
      return { valid: false, reason: 'تم إيقاف أو تجميد صلاحية هذا الجهاز سحابياً من قِبل المدير.' };
    }

    let matched: CloudWorkspaceSubUser | null = null;
    if (params.username) {
      const loginSnap = await getDoc(
        doc(cloudDb, 'workspaces', params.workspaceId, 'sub_user_logins', params.username.trim().toLowerCase())
      );
      if (loginSnap.exists()) matched = loginSnap.data() as CloudWorkspaceSubUser;
    } else if (params.subUserId) {
      const subSnap = await getDoc(
        doc(cloudDb, 'workspaces', params.workspaceId, 'sub_users', String(params.subUserId))
      );
      if (subSnap.exists()) matched = subSnap.data() as CloudWorkspaceSubUser;
    }

    if (matched && !matched.isActive) {
      return { valid: false, reason: 'تم إيقاف حساب الموظف الخاص بك من قِبل المدير.' };
    }

    if (devSnap.exists()) {
      await setDoc(devRef, { lastSeenAt: new Date().toISOString() }, { merge: true }).catch(() => {});
    }

    return { valid: true };
  } catch {
    return { valid: true };
  }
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
 * Removes a linked device entry from the Manager's workspace
 */
export async function removeLinkedDevice(workspaceId: string, deviceId: string): Promise<void> {
  await deleteDoc(doc(cloudDb, 'workspaces', workspaceId, 'linked_devices', deviceId));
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
 * Pulls latest cloud snapshots, vouchers, and branch sync_ledger events,
 * reconciling differences using Latest-Timestamp Wins (updatedAt) and saving an audit trail.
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

  try {
    const [boxesSnap, productsSnap, customersSnap, vouchersSnap, ledgerSnap] = await Promise.all([
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'cash_boxes')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'products_snapshot')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'customers_snapshot')),
      getDocs(collection(cloudDb, 'workspaces', workspaceId, 'vouchers')),
      options?.isPrimaryOwner
        ? getDocs(collection(cloudDb, 'workspaces', workspaceId, 'sync_ledger'))
        : Promise.resolve(null)
    ]);

    // 1. Reconcile Products (Latest-Timestamp Wins)
    const localProducts = await db.products.toArray();
    const deletedIds = loadDeletedEntityIds();
    for (const pDoc of productsSnap.docs) {
      const cp = pDoc.data() as any;
      if (deletedIds.has(pDoc.id) || cp.__deleted) continue;
      const cloudTs = cp.updatedAt || cp.updated_at || '';
      const existing = localProducts.find(
        (lp) =>
          String(lp.id) === String(cp.id) ||
          (cp.barcode && lp.barcode === cp.barcode) ||
          lp.name === cp.name
      );

      if (!existing) {
        await db.products.add({
          name: cp.name,
          category: cp.category || 'عام',
          barcode: cp.barcode || undefined,
          sale_price: Number(cp.sale_price ?? cp.price_retail ?? 0),
          cost_price: Number(cp.cost_price || 0),
          stock_quantity: Number(cp.stock_quantity || 0),
          unit: cp.unit || 'حبة',
          cloud_id: pDoc.id,
          source_device_id: cp.sourceDeviceId,
          updated_at: cloudTs || new Date().toISOString()
        });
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
      const hasDiff =
        Number(cp.sale_price ?? existing.sale_price) !== Number(existing.sale_price) ||
        Number(cp.stock_quantity ?? existing.stock_quantity) !== Number(existing.stock_quantity) ||
        Number(cp.cost_price ?? existing.cost_price) !== Number(existing.cost_price);

      if (!hasDiff) continue;

      const localMs = toEpochMs(existing.updated_at);
      const cloudMs = toEpochMs(cloudTs);

      if (cloudMs > localMs) {
        await db.products.update(existing.id, {
          sale_price: Number(cp.sale_price ?? existing.sale_price),
          cost_price: Number(cp.cost_price ?? existing.cost_price),
          stock_quantity: Number(cp.stock_quantity ?? existing.stock_quantity),
          unit: cp.unit || existing.unit,
          updated_at: cloudTs
        });
        pulled++;
        if (localMs > 0) {
          conflicts++;
          await recordSyncAuditLog({
            entityType: 'product',
            entityId: String(existing.id),
            recordLabel: existing.name,
            action: 'conflict_resolved',
            winnerSource: 'cloud',
            localUpdatedAt: existing.updated_at,
            cloudUpdatedAt: cloudTs,
            summary: `تعارض مخزون/سعر للصنف «${existing.name}» — تم اعتماد نسخة السحابة الأحدث`,
            previousSnapshot: JSON.stringify({ sale_price: existing.sale_price, stock_quantity: existing.stock_quantity }),
            winningSnapshot: JSON.stringify({ sale_price: cp.sale_price, stock_quantity: cp.stock_quantity }),
            sourceDeviceId: cp.sourceDeviceId
          });
        }
      } else if (localMs > cloudMs && options?.isPrimaryOwner) {
        conflicts++;
        await recordSyncAuditLog({
          entityType: 'product',
          entityId: String(existing.id),
          recordLabel: existing.name,
          action: 'conflict_resolved',
          winnerSource: 'local',
          localUpdatedAt: existing.updated_at,
          cloudUpdatedAt: cloudTs,
          summary: `تعارض مخزون/سعر للصنف «${existing.name}» — التعديل المحلي أحدث وسيتم اعتماده`,
          previousSnapshot: JSON.stringify({ sale_price: cp.sale_price, stock_quantity: cp.stock_quantity }),
          winningSnapshot: JSON.stringify({ sale_price: existing.sale_price, stock_quantity: existing.stock_quantity }),
          sourceDeviceId: selfDeviceId
        });
      }
    }

    // 2. Reconcile Customers (Latest-Timestamp Wins)
    const localCustomers = await db.customers.toArray();
    for (const cDoc of customersSnap.docs) {
      const cc = cDoc.data() as any;
      if (deletedIds.has(cDoc.id) || cc.__deleted) continue;
      const cloudTs = cc.updatedAt || cc.updated_at || '';
      const existing = localCustomers.find(
        (lc) =>
          String(lc.id) === String(cc.id) ||
          (cc.phone && lc.phone === cc.phone) ||
          lc.name === cc.name
      );

      if (!existing) {
        await db.customers.add({
          name: cc.name,
          phone: cc.phone || '',
          balance: Number(cc.balance ?? cc.total_debt ?? 0),
          cloud_id: cDoc.id,
          source_device_id: cc.sourceDeviceId,
          updated_at: cloudTs || new Date().toISOString()
        });
        pulled++;
        continue;
      }

      if (!existing.id) continue;
      const hasDiff =
        Number(cc.balance ?? existing.balance) !== Number(existing.balance) ||
        String(cc.phone || '') !== String(existing.phone || '');

      if (!hasDiff) continue;
      const localMs = toEpochMs(existing.updated_at);
      const cloudMs = toEpochMs(cloudTs);

      if (cloudMs > localMs) {
        await db.customers.update(existing.id, {
          balance: Number(cc.balance ?? existing.balance),
          phone: cc.phone ?? existing.phone,
          updated_at: cloudTs
        });
        pulled++;
        if (localMs > 0) {
          conflicts++;
          await recordSyncAuditLog({
            entityType: 'customer',
            entityId: String(existing.id),
            recordLabel: existing.name,
            action: 'conflict_resolved',
            winnerSource: 'cloud',
            localUpdatedAt: existing.updated_at,
            cloudUpdatedAt: cloudTs,
            summary: `تعارض حساب العميل «${existing.name}» — تم اعتماد الرصيد الأحدث من السحابة (${cc.balance})`,
            previousSnapshot: JSON.stringify({ balance: existing.balance }),
            winningSnapshot: JSON.stringify({ balance: cc.balance }),
            sourceDeviceId: cc.sourceDeviceId
          });
        }
      }
    }

    // 3. Reconcile Cash Boxes policies/settings
    const localBoxes = await db.cashBoxes.toArray();
    for (const bDoc of boxesSnap.docs) {
      const cb = bDoc.data() as any;
      const existing = localBoxes.find((lb) => lb.cloud_id === bDoc.id || lb.name === cb.name);
      if (existing?.id) {
        const localMs = toEpochMs(existing.updated_at);
        const cloudMs = toEpochMs(cb.updatedAt);
        if (cloudMs > localMs) {
          await db.cashBoxes.update(existing.id, {
            sales_ceiling: cb.sales_ceiling ?? existing.sales_ceiling,
            remittance_ceiling: cb.remittance_ceiling ?? existing.remittance_ceiling,
            require_approval_above: cb.require_approval_above ?? existing.require_approval_above,
            is_active: cb.is_active !== false,
            updated_at: cb.updatedAt
          });
          pulled++;
        }
      }
    }

    // 4. Reconcile Voucher approvals from Cloud
    if (db.vouchers) {
      const localVouchers = await db.vouchers.toArray();
      for (const vDoc of vouchersSnap.docs) {
        const cv = vDoc.data() as any;
        const existing = localVouchers.find(
          (lv) => lv.cloud_id === vDoc.id || lv.voucher_number === cv.voucher_number
        );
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

    // 5. Reconcile remote branch stock adjustments from sync_ledger (Owner only)
    if (ledgerSnap && !ledgerSnap.empty) {
      const appliedIds = loadAppliedLedgerIds();
      let idsChanged = false;
      const freshProducts = await db.products.toArray();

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
              (entry.product_id && String(p.id) === String(entry.product_id)) ||
              p.name === entry.product_name
          );
          if (targetProd?.id && typeof entry.stock_quantity === 'number') {
            const entryMs = toEpochMs(entry.updatedAt || entry.created_at);
            const localMs = toEpochMs(targetProd.updated_at);
            if (entryMs > localMs) {
              await db.products.update(targetProd.id, {
                stock_quantity: Math.max(0, Number(entry.stock_quantity)),
                updated_at: entry.updatedAt || entry.created_at
              });
              pulled++;
              conflicts++;
              await recordSyncAuditLog({
                entityType: 'product',
                entityId: String(targetProd.id),
                recordLabel: targetProd.name,
                action: 'conflict_resolved',
                winnerSource: 'cloud',
                localUpdatedAt: targetProd.updated_at,
                cloudUpdatedAt: entry.updatedAt || entry.created_at,
                summary: `مزامنة تعديل مخزون من جهاز فرعي (${entry.user_name || 'موظف'}) للصنف «${targetProd.name}»`,
                previousSnapshot: JSON.stringify({ stock_quantity: targetProd.stock_quantity }),
                winningSnapshot: JSON.stringify({ stock_quantity: entry.stock_quantity }),
                sourceDeviceId: entry.sourceDeviceId,
                userName: entry.user_name
              });
            }
          }
        }
        appliedIds.add(lDoc.id);
        idsChanged = true;
      }

      if (idsChanged) {
        saveAppliedLedgerIds(appliedIds);
      }
    }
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

    const remaining: PendingSyncOperation[] = [];
    let synced = 0;

    for (const op of queue) {
      try {
        await setDoc(doc(cloudDb, 'workspaces', op.workspaceId, op.collectionName, op.docId), op.payload, { merge: true });
        synced++;
      } catch {
        remaining.push(op);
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

/**
 * Deletes/wipes the cloud workspace from Firestore (workspaces/{workspaceId} and workspace_directory/{workspaceCode})
 */
export async function deleteCloudWorkspace(workspaceId: string, workspaceCode?: string): Promise<void> {
  if (!workspaceId) return;
  try {
    const auth = getCloudAuth();
    if (!auth?.currentUser) {
      console.warn('deleteCloudWorkspace skipped remote deletion: no active cloud user session.');
      return;
    }
    await deleteDoc(doc(cloudDb, 'workspaces', workspaceId));
    if (workspaceCode) {
      await deleteDoc(doc(cloudDb, 'workspace_directory', workspaceCode.trim().toUpperCase()));
    }
  } catch (err) {
    console.warn('deleteCloudWorkspace warning:', err);
  }
}

const DELETED_ENTITY_IDS_KEY = '__WS_DELETED_ENTITY_IDS__';

function loadDeletedEntityIds(): Set<string> {
  if (typeof localStorage === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(DELETED_ENTITY_IDS_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function deleteWorkspaceEntityCloud(params: {
  workspaceId: string;
  collectionName: 'products_snapshot' | 'customers_snapshot' | 'vouchers';
  docId: string;
  recordLabel?: string;
}): void {
  if (typeof localStorage !== 'undefined') {
    try {
      const set = loadDeletedEntityIds();
      set.add(String(params.docId));
      localStorage.setItem(DELETED_ENTITY_IDS_KEY, JSON.stringify(Array.from(set).slice(-500)));
    } catch {}
  }

  const deviceId = getPermanentDeviceID();
  const nowIso = new Date().toISOString();

  enqueueWorkspaceSyncOperation({
    workspaceId: params.workspaceId,
    collectionName: params.collectionName as any,
    docId: String(params.docId),
    payload: {
      __deleted: true,
      updatedAt: nowIso,
      sourceDeviceId: deviceId
    }
  });

  void deleteDoc(doc(cloudDb, 'workspaces', params.workspaceId, params.collectionName, String(params.docId))).catch(() => {});
}


