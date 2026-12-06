import {
  collection,
  doc,
  getDoc,
  getDocs,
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
  type StockTransfer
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
}

export function getPendingSyncQueueCount(): number {
  return loadPendingSyncQueue().length;
}

export function enqueueWorkspaceSyncOperation(op: Omit<PendingSyncOperation, 'id' | 'createdAt'>): void {
  const queue = loadPendingSyncQueue();
  queue.push({
    ...op,
    id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString()
  });
  savePendingSyncQueue(queue);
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

  // 5. Sync Product Catalog snapshot (so secondary devices work offline)
  for (const prod of (params.products || []).slice(0, 300)) {
    if (!prod.id) continue;
    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'products_snapshot', String(prod.id)), {
      id: prod.id,
      name: prod.name,
      category: prod.category,
      barcode: prod.barcode || '',
      sale_price: Number(prod.sale_price || 0),
      cost_price: Number(prod.cost_price || 0),
      stock_quantity: Number(prod.stock_quantity || 0),
      unit: prod.unit || 'حبة',
      updatedAt: now
    }, { merge: true });
  }

  // 6. Sync Customers snapshot (for debt receipt vouchers)
  for (const cust of (params.customers || []).slice(0, 300)) {
    if (!cust.id) continue;
    await setDoc(doc(cloudDb, 'workspaces', workspaceId, 'customers_snapshot', String(cust.id)), {
      id: cust.id,
      name: cust.name,
      phone: cust.phone || '',
      balance: Number(cust.balance || 0),
      updatedAt: now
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
 * Secondary-Device Sub-User Cloud Join ("الارتباط السحابي بمساحة عمل"):
 * Authenticates via workspaceCode + username + password against Firestore WITHOUT needing a new license key,
 * verifies parent workspace subscription is active & unexpired, downloads assigned cash box & stock quotas,
 * saves local Dexie state + WorkspaceEntitlement so device works 100% offline.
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

  // 2. Fetch workspace sub_users and verify credentials using salted SHA-256
  const subUsersSnap = await getDocs(collection(cloudDb, 'workspaces', dirData.workspaceId, 'sub_users'));
  let matchedSubUser: CloudWorkspaceSubUser | null = null;

  for (const d of subUsersSnap.docs) {
    const candidate = d.data() as CloudWorkspaceSubUser;
    if ((candidate.username || '').trim().toLowerCase() === cleanUsername) {
      matchedSubUser = candidate;
      break;
    }
  }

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
      created_at: new Date().toISOString()
    };

    let resolvedUserId: number;
    if (existingLocalUser?.id) {
      resolvedUserId = existingLocalUser.id;
      await db.appUsers.update(existingLocalUser.id, userPayload);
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

  const deviceID = getPermanentDeviceID();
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

  return {
    entitlement,
    localUser: savedUser!
  };
}

/**
 * Flushes queued offline operations back to Firestore workspace when connected
 */
export async function syncPendingWorkspaceQueue(): Promise<{ synced: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const current = loadPendingSyncQueue();
    return { synced: 0, remaining: current.length };
  }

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
  return { synced, remaining: remaining.length };
}
