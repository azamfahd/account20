import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCashBoxState,
  computeEnterpriseCashBoxSummary,
  checkUserSalesCeilingStatus,
  checkUserRemittanceCeilingStatus,
  getUserProductStockLimit,
} from '../src/utils/cashBox';
import {
  hashPINString,
  hashSecretSalted,
  verifySaltedSecret,
  saveWorkspaceEntitlement,
  isWorkspaceEntitlementActive,
} from '../src/utils/licensing';
import type {
  AccountingVoucher,
  AppUser,
  CashBox,
  CashBoxTransfer,
  Debt,
  Product,
  StockAllocation,
  SupplierPayment,
} from '../src/db';

const mainBox: CashBox = {
  id: 1,
  name: 'الصندوق الرئيسي',
  box_type: 'main',
  is_default: true,
  is_active: true,
  opening_balance: 1000,
  created_at: '2026-12-01T08:00:00.000Z',
};

const branchBox: CashBox = {
  id: 2,
  name: 'صندوق المندوب أحمد',
  box_type: 'user',
  is_default: false,
  is_active: true,
  opening_balance: 200,
  sales_ceiling: 5000,
  remittance_ceiling: 2000,
  require_approval_above: 500,
  created_at: '2026-12-01T08:00:00.000Z',
};

test('1. Pending and rejected transfers & vouchers never mutate live CashBox balances', () => {
  const pendingTransfer: CashBoxTransfer = {
    id: 1,
    from_cash_box_id: 1,
    to_cash_box_id: 2,
    amount: 400,
    approval_status: 'pending',
    created_at: '2026-12-02T10:00:00.000Z',
  };
  const rejectedTransfer: CashBoxTransfer = {
    id: 2,
    from_cash_box_id: 1,
    to_cash_box_id: 2,
    amount: 300,
    approval_status: 'rejected',
    created_at: '2026-12-02T10:05:00.000Z',
  };
  const pendingVoucher: AccountingVoucher = {
    id: 1,
    voucher_number: 'PV-1001',
    voucher_type: 'payment',
    target_type: 'salary',
    party_name: 'راتب موظف',
    amount: 250,
    cash_box_id: 1,
    payment_method: 'cash',
    approval_status: 'pending',
    affects_cash_box_directly: true,
    created_at: '2026-12-02T10:10:00.000Z',
  };
  const rejectedVoucher: AccountingVoucher = {
    id: 2,
    voucher_number: 'RV-1002',
    voucher_type: 'receipt',
    target_type: 'other',
    party_name: 'إيراد متفرقات',
    amount: 500,
    cash_box_id: 2,
    payment_method: 'cash',
    approval_status: 'rejected',
    affects_cash_box_directly: true,
    created_at: '2026-12-02T10:15:00.000Z',
  };

  const summary = computeEnterpriseCashBoxSummary({
    sales: [],
    debts: [],
    supplierPayments: [],
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
    cashBoxes: [mainBox, branchBox],
    cashBoxTransfers: [pendingTransfer, rejectedTransfer],
    vouchers: [pendingVoucher, rejectedVoucher],
  });

  // Only opening balances remain
  assert.equal(summary.perBoxStates[1].expectedCashInDrawerNow, 1000);
  assert.equal(summary.perBoxStates[2].expectedCashInDrawerNow, 200);
  assert.equal(summary.perBoxStates[1].pendingTransfersCount, 1);
  assert.equal(summary.perBoxStates[1].pendingVouchersCount, 1);
  assert.equal(summary.perBoxStates[2].pendingTransfersCount, 1);
  assert.equal(summary.perBoxStates[2].pendingVouchersCount, 0);
});

test('2. Approved direct vouchers affect drawer, while linked audit vouchers cause ZERO double-counting', () => {
  const customerDebtPayment: Debt = {
    id: 10,
    customer_id: 5,
    amount: 300,
    type: 'payment',
    cash_box_id: 2,
    created_at: '2026-12-02T11:00:00.000Z',
  };
  // Mirror voucher created by handlePayment with affects_cash_box_directly: false
  const linkedReceiptVoucher: AccountingVoucher = {
    id: 11,
    voucher_number: 'RV-2001',
    voucher_type: 'receipt',
    target_type: 'customer',
    party_id: 5,
    party_name: 'العميل كريم',
    amount: 300,
    cash_box_id: 2,
    payment_method: 'cash',
    approval_status: 'approved',
    affects_cash_box_directly: false,
    source_table: 'debts',
    source_id: 10,
    created_at: '2026-12-02T11:00:01.000Z',
  };

  const supplierPay: SupplierPayment = {
    id: 20,
    supplier_id: 3,
    amount: 150,
    payment_method: 'cash',
    cash_box_id: 1,
    created_at: '2026-12-02T11:30:00.000Z',
  };
  // Mirror voucher created by handleSupplierPayment with affects_cash_box_directly: false
  const linkedSupplierVoucher: AccountingVoucher = {
    id: 12,
    voucher_number: 'PV-2002',
    voucher_type: 'payment',
    target_type: 'supplier',
    party_id: 3,
    party_name: 'مورد الجملة',
    amount: 150,
    cash_box_id: 1,
    payment_method: 'cash',
    approval_status: 'approved',
    affects_cash_box_directly: false,
    source_table: 'supplierPayments',
    source_id: 20,
    created_at: '2026-12-02T11:30:01.000Z',
  };

  // Approved transfer + mirror voucher (affects_cash_box_directly: false)
  const approvedTransfer: CashBoxTransfer = {
    id: 30,
    from_cash_box_id: 2,
    to_cash_box_id: 1,
    amount: 100,
    approval_status: 'approved',
    created_at: '2026-12-02T12:00:00.000Z',
  };
  const linkedTransferVoucher: AccountingVoucher = {
    id: 13,
    voucher_number: 'TR-2003',
    voucher_type: 'payment',
    target_type: 'cash_box',
    party_name: 'تحويل صندوق',
    amount: 100,
    cash_box_id: 2,
    target_cash_box_id: 1,
    payment_method: 'cash',
    approval_status: 'approved',
    affects_cash_box_directly: false,
    source_table: 'cashBoxTransfers',
    source_id: 30,
    created_at: '2026-12-02T12:00:01.000Z',
  };

  // Standalone direct salary payment voucher (affects_cash_box_directly: true)
  const directSalaryVoucher: AccountingVoucher = {
    id: 14,
    voucher_number: 'PV-2004',
    voucher_type: 'payment',
    target_type: 'salary',
    party_name: 'راتب المندوب',
    amount: 80,
    cash_box_id: 1,
    payment_method: 'cash',
    approval_status: 'approved',
    affects_cash_box_directly: true,
    created_at: '2026-12-02T12:30:00.000Z',
  };

  // Standalone direct other receipt voucher (affects_cash_box_directly: true)
  const directOtherReceipt: AccountingVoucher = {
    id: 15,
    voucher_number: 'RV-2005',
    voucher_type: 'receipt',
    target_type: 'other',
    party_name: 'عمولة خارجية',
    amount: 50,
    cash_box_id: 2,
    payment_method: 'cash',
    approval_status: 'approved',
    affects_cash_box_directly: true,
    created_at: '2026-12-02T12:45:00.000Z',
  };

  const summary = computeEnterpriseCashBoxSummary({
    sales: [],
    debts: [customerDebtPayment],
    supplierPayments: [supplierPay],
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
    cashBoxes: [mainBox, branchBox],
    cashBoxTransfers: [approvedTransfer],
    vouchers: [
      linkedReceiptVoucher,
      linkedSupplierVoucher,
      linkedTransferVoucher,
      directSalaryVoucher,
      directOtherReceipt,
    ],
  });

  // Main box (id=1): 1000 opening - 150 supplierPay + 100 transferIn - 80 directSalary = 870
  assert.equal(summary.perBoxStates[1].expectedCashInDrawerNow, 870);
  // Branch box (id=2): 200 opening + 300 debtPayment - 100 transferOut + 50 directOther = 450
  assert.equal(summary.perBoxStates[2].expectedCashInDrawerNow, 450);
  // Consolidated total = 870 + 450 = 1320
  assert.equal(summary.consolidatedState.expectedCashInDrawerNow, 1320);
});

test('3. User sales ceiling, remittance ceiling, and offline stock allocation quota enforcement', () => {
  const cashierQuotaUser: AppUser = {
    id: 2,
    name: 'أحمد المندوب',
    username: 'ahmed',
    role: 'cashier',
    pin_hash: 'salt:hash',
    assigned_cash_box_id: 2,
    can_switch_cash_box: false,
    can_transfer_between_boxes: true,
    can_settle_cash_box: false,
    assigned_sales_ceiling: 1500,
    assigned_remittance_ceiling: 1000,
    offline_stock_only: true,
    is_active: true,
    created_at: '2026-12-01T08:00:00.000Z',
  };

  const adminUser: AppUser = {
    ...cashierQuotaUser,
    id: 1,
    role: 'admin',
    offline_stock_only: false,
  };

  // Sales ceiling checks
  const okSale = checkUserSalesCeilingStatus({
    user: cashierQuotaUser,
    userCurrentCycleSalesTotal: 1100,
    newSaleAmount: 400,
    cashBoxes: [mainBox, branchBox],
  });
  assert.equal(okSale.allowed, true);
  assert.equal(okSale.remaining, 400);

  const blockedSale = checkUserSalesCeilingStatus({
    user: cashierQuotaUser,
    userCurrentCycleSalesTotal: 1100,
    newSaleAmount: 450,
    cashBoxes: [mainBox, branchBox],
  });
  assert.equal(blockedSale.allowed, false);
  assert.equal(blockedSale.exceededBy, 50);

  // Admin ignores ceiling
  const adminSale = checkUserSalesCeilingStatus({
    user: adminUser,
    userCurrentCycleSalesTotal: 99999,
    newSaleAmount: 5000,
    cashBoxes: [mainBox, branchBox],
  });
  assert.equal(adminSale.allowed, true);
  assert.equal(adminSale.ceiling, null);

  // Remittance ceiling checks (cash collected in drawer)
  const blockedRemit = checkUserRemittanceCeilingStatus({
    user: cashierQuotaUser,
    currentBoxBalance: 850,
    newAmount: 200,
    cashBoxes: [mainBox, branchBox],
  });
  assert.equal(blockedRemit.allowed, false);
  assert.equal(blockedRemit.remaining, 150);
  assert.equal(blockedRemit.exceededBy, 50);

  // Fallback to box ceiling when user has null ceiling
  const inheritedBoxUser: AppUser = {
    ...cashierQuotaUser,
    assigned_sales_ceiling: null,
    assigned_remittance_ceiling: null,
  };
  const inheritedRemit = checkUserRemittanceCeilingStatus({
    user: inheritedBoxUser,
    currentBoxBalance: 1900,
    newAmount: 200,
    cashBoxes: [mainBox, branchBox], // branchBox remittance_ceiling = 2000
  });
  assert.equal(inheritedRemit.allowed, false);
  assert.equal(inheritedRemit.ceiling, 2000);

  // Offline stock quota checks
  const product: Pick<Product, 'id' | 'stock_quantity'> = { id: 101, stock_quantity: 500 };
  const allocations: StockAllocation[] = [
    {
      id: 1,
      user_id: 2,
      product_id: 101,
      allocated_quantity: 12,
      updated_at: '2026-12-01T09:00:00.000Z',
    },
  ];
  assert.equal(
    getUserProductStockLimit({ user: cashierQuotaUser, product, allocations }),
    12
  );
  // Missing allocation for product 102 means 0 stock available offline
  assert.equal(
    getUserProductStockLimit({ user: cashierQuotaUser, product: { id: 102, stock_quantity: 80 }, allocations }),
    0
  );
  // Admin sees full warehouse stock
  assert.equal(
    getUserProductStockLimit({ user: adminUser, product, allocations }),
    500
  );
});

test('4. Salted secret hashing & WorkspaceEntitlement signature and expiry checks', async () => {
  const salted1 = await hashSecretSalted('StrongPass#2026');
  const salted2 = await hashSecretSalted('StrongPass#2026');
  assert.notEqual(salted1, salted2); // random unique salts
  assert.equal(await verifySaltedSecret('StrongPass#2026', salted1), true);
  assert.equal(await verifySaltedSecret('StrongPass#2026', salted2), true);
  assert.equal(await verifySaltedSecret('WrongPass', salted1), false);

  // Legacy unsalted SHA-256 compatibility check
  const legacyHash = await hashPINString('1234');
  assert.equal(await verifySaltedSecret('1234', legacyHash), true);
  assert.equal(await verifySaltedSecret('9999', legacyHash), false);

  // Workspace entitlement tamper signature & expiry checks
  const futureIso = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();
  const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const saved = saveWorkspaceEntitlement({
    workspaceId: 'ws_demo_001',
    workspaceCode: 'POS-998877',
    storeName: 'متجر الأفق',
    subUserId: 'sub_ahmed',
    username: 'ahmed',
    displayName: 'أحمد المندوب',
    role: 'cashier',
    assignedCashBoxId: 'box_2',
    assignedCashBoxName: 'صندوق المندوب',
    assignedSalesCeiling: 5000,
    assignedRemittanceCeiling: 2000,
    offlineStockOnly: true,
    requireApprovalForVouchers: true,
    requireApprovalForTransfers: true,
    subscriptionExpiresAt: futureIso,
    activatedAt: '2026-12-01T00:00:00.000Z',
    lastSyncedAt: '2026-12-06T00:00:00.000Z',
    deviceID: 'GR-ABCD-EFGH-IJKL',
  });

  const validRes = isWorkspaceEntitlementActive(saved, 'GR-ABCD-EFGH-IJKL');
  assert.equal(validRes.isActive, true);
  assert.ok((validRes.daysLeft ?? 0) >= 14);

  const wrongDevice = isWorkspaceEntitlementActive(saved, 'GR-XXXX-YYYY-ZZZZ');
  assert.equal(wrongDevice.isActive, false);
  assert.equal(wrongDevice.reason, 'device_mismatch');

  const tampered = { ...saved, subscriptionExpiresAt: 'lifetime' };
  const tamperedRes = isWorkspaceEntitlementActive(tampered, 'GR-ABCD-EFGH-IJKL');
  assert.equal(tamperedRes.isActive, false);
  assert.equal(tamperedRes.reason, 'tampered');

  const expired = saveWorkspaceEntitlement({
    ...saved,
    subscriptionExpiresAt: pastIso,
  });
  const expiredRes = isWorkspaceEntitlementActive(expired, 'GR-ABCD-EFGH-IJKL');
  assert.equal(expiredRes.isActive, false);
  assert.equal(expiredRes.reason, 'expired');
});
