import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAccountingReport,
  resolveDateRange,
  type RawAccountingData,
} from '../src/features/smart-import/reportsEngine';

function createFixtureData(): RawAccountingData {
  return {
    customers: [
      { id: 1, name: 'أحمد العلي', phone: '771112223', balance: 350, notes: 'حساب شهري' },
      { id: 2, name: 'سالم النهدي', phone: '774445556', balance: 0 },
    ],
    debts: [
      { id: 1, customer_id: 1, amount: 500, type: 'purchase', created_at: '2026-12-01T10:00:00', notes: 'فاتورة افتتاحية' },
      { id: 2, customer_id: 1, amount: 200, type: 'payment', created_at: '2026-12-10T11:00:00', notes: 'دفعة نقدية', cash_box_id: 1 },
      { id: 3, customer_id: 1, amount: 50, type: 'purchase', created_at: '2026-12-15T14:00:00', notes: 'إضافة دين' },
    ],
    sales: [
      { id: 101, customer_id: 2, customer_name: 'سالم النهدي', total_amount: 100, discount: 10, paid_amount: 100, remaining_amount: 0, payment_type: 'cash', created_at: '2026-12-15T09:00:00', cash_box_id: 1 },
      { id: 102, customer_id: 1, customer_name: 'أحمد العلي', total_amount: 200, discount: 0, paid_amount: 50, remaining_amount: 150, payment_type: 'debt', created_at: '2026-12-16T12:00:00', cash_box_id: 2 },
    ],
    saleItems: [
      { id: 1, sale_id: 101, product_id: 10, quantity: 2, price_at_sale: 50 },
      { id: 2, sale_id: 102, product_id: 10, quantity: 4, price_at_sale: 50 },
    ],
    saleRefunds: [
      {
        id: 1,
        sale_id: 101,
        total_amount: 20,
        payment_type: 'cash',
        refunded_cash_amount: 20,
        checkout_cash_amount: 20,
        refunded_debt_amount: 0,
        sale_created_at: '2026-12-15T09:00:00',
        refunded_at: '2026-12-16T15:00:00',
        cash_box_id: 1,
      },
    ],
    products: [
      { id: 10, name: 'زيت طبخ', cost_price: 30, sale_price: 50, stock_quantity: 3, category: 'زيوت', min_stock_alert: 5 },
      { id: 11, name: 'سكر', cost_price: 20, sale_price: 25, stock_quantity: 40, category: 'مواد غذائية', min_stock_alert: 10 },
    ],
    inventoryLogs: [
      { id: 1, product_id: 10, product_name: 'زيت طبخ', old_quantity: 10, new_quantity: 8, change_amount: -2, reason: 'بيع', created_at: '2026-12-15T09:05:00' },
      { id: 2, product_id: 10, product_name: 'زيت طبخ', old_quantity: 8, new_quantity: 3, change_amount: -5, reason: 'بيع وتعديل', created_at: '2026-12-16T12:05:00' },
    ],
    suppliers: [
      { id: 1, name: 'شركة البركة', phone: '011223344', balance: 1200, company: 'البركة' },
      { id: 2, name: 'مؤسسة الأمل', phone: '011556677', balance: 0 },
    ],
    supplierPayments: [
      { id: 1, supplier_id: 1, amount: 300, payment_date: '2026-12-10T10:00:00', notes: 'دفعة أولى', cash_box_id: 1 },
      { id: 2, supplier_id: 1, amount: 150, payment_date: '2026-12-16T10:00:00', notes: 'دفعة ثانية', cash_box_id: 1 },
    ],
    expenses: [
      { id: 1, title: 'إيجار المحل', category: 'rent', amount: 500, date: '2026-12-05', payment_method: 'drawer', cash_box_id: 1, created_at: '2026-12-05T08:00:00' },
      { id: 2, title: 'كهرباء', category: 'electricity', amount: 120, date: '2026-12-16', payment_method: 'bank', created_at: '2026-12-16T08:00:00' },
    ],
    cashBoxes: [
      { id: 1, name: 'الصندوق الرئيسي', box_type: 'main', is_active: true, created_at: '2026-01-01' },
      { id: 2, name: 'صندوق الفرع', box_type: 'sub', is_active: true, created_at: '2026-01-01' },
    ],
    salesSettlements: [
      { id: 1, total_sales: 1000, cash_withdrawals: 100, delivered_amount: 880, difference: -20, created_at: '2026-12-16T22:00:00', cash_box_id: 1 },
    ],
    cashWithdrawals: [
      { id: 1, amount: 75, by_whom: 'محمد', reason: 'سلفة', created_at: '2026-12-16T13:00:00', is_repaid: false, cash_box_id: 1 },
    ],
    cashBoxTransfers: [
      { id: 1, from_cash_box_id: 1, to_cash_box_id: 2, amount: 250, approval_status: 'approved', created_at: '2026-12-15T16:00:00' },
      { id: 2, from_cash_box_id: 1, to_cash_box_id: 2, amount: 100, approval_status: 'pending', created_at: '2026-12-16T16:00:00' },
    ],
    vouchers: [
      {
        id: 1,
        voucher_number: 'RV-001',
        voucher_type: 'receipt',
        target_type: 'customer',
        amount: 200,
        notes: 'قبض من عميل',
        party_name: 'أحمد العلي',
        cash_box_id: 1,
        approval_status: 'approved',
        created_at: '2026-12-10T11:00:00',
      },
    ],
  };
}

test('1. Customer statement calculates opening balance and cumulative running balance accurately for date range', () => {
  const data = createFixtureData();
  const report = buildAccountingReport('customers', data, {
    storeName: 'متجر النجاح',
    currency: 'ر.ي',
    datePreset: 'custom',
    dateFrom: '2026-12-10',
    dateTo: '2026-12-15',
    customersSubMode: 'statement',
    selectedCustomerId: 1,
  });

  // Prior purchase on Dec 1 = 500 -> opening balance = 500
  assert.equal(report.rows[0].type, 'رصيد افتتاحي');
  assert.equal(report.rows[0].balance, 500);
  // Dec 10 payment 200 -> running = 300
  assert.equal(report.rows[1].balance, 300);
  // Dec 15 purchase 50 -> running = 350
  assert.equal(report.rows[2].balance, 350);
  assert.equal(report.footerTotals?.debit, 50);
  assert.equal(report.footerTotals?.credit, 200);
  assert.equal(report.footerTotals?.balance, 350);
});

test('2. Sales report calculates gross, COGS, profit, and separates refunds without double-counting', () => {
  const data = createFixtureData();
  const report = buildAccountingReport('sales', data, {
    storeName: 'متجر النجاح',
    currency: 'ر.ي',
    datePreset: 'all',
  });

  assert.equal(report.rows.length, 2);
  assert.equal(report.footerTotals?.total, 300);
  assert.equal(report.footerTotals?.cogs, 180); // (2 + 4) * 30
  assert.equal(report.footerTotals?.profit, 120); // 300 - 180
  assert.equal(report.footerTotals?.date, 'بعد المرتجع: 280');
});

test('3. Inventory report flags low stock and values stock at cost and sale prices', () => {
  const data = createFixtureData();
  const report = buildAccountingReport('inventory', data, {
    storeName: 'متجر النجاح',
    currency: 'ر.ي',
    datePreset: 'all',
    inventorySubMode: 'stock',
    inventoryStatusFilter: 'low',
  });

  assert.equal(report.rows.length, 1);
  assert.equal(report.rows[0].name, 'زيت طبخ');
  assert.equal(report.footerTotals?.costValue, 90);
  assert.equal(report.footerTotals?.saleValue, 150);
});

test('4. Suppliers and Treasury reports filter and total approved entries accurately', () => {
  const data = createFixtureData();

  const suppReport = buildAccountingReport('suppliers', data, {
    storeName: 'متجر النجاح',
    currency: 'ر.ي',
    datePreset: 'all',
    suppliersSubMode: 'statement',
    selectedSupplierId: 1,
  });
  assert.equal(suppReport.rows.length, 2);
  assert.equal(suppReport.footerTotals?.amount, 450);

  const transfersReport = buildAccountingReport('treasury', data, {
    storeName: 'متجر النجاح',
    currency: 'ر.ي',
    datePreset: 'all',
    treasurySubMode: 'transfers',
  });
  // Only approved transfer (250) counted in totals, pending (100) excluded from approved total
  assert.equal(transfersReport.rows.length, 2);
  assert.equal(transfersReport.footerTotals?.amount, 250);

  const expensesReport = buildAccountingReport('treasury', data, {
    storeName: 'متجر النجاح',
    currency: 'ر.ي',
    datePreset: 'custom',
    dateFrom: '2026-12-16',
    dateTo: '2026-12-16',
    treasurySubMode: 'expenses',
  });
  assert.equal(expensesReport.rows.length, 1);
  assert.equal(expensesReport.footerTotals?.amount, 120);
});

test('5. resolveDateRange uses local calendar boundaries cleanly', () => {
  const ref = new Date(2026, 11, 18, 15, 30, 0);
  const today = resolveDateRange('today', undefined, undefined, ref);
  assert.equal(today.label, 'اليوم (2026-12-18)');
  assert.ok(today.startMs !== null && today.endMs !== null && today.endMs > today.startMs);
});

test('6. Templates card and redundant popup link are completely removed from Smart Import hub', () => {
  const root = process.cwd();
  const excelHubSrc = fs.readFileSync(path.join(root, 'src/features/smart-import/ExcelHubSection.tsx'), 'utf8');
  assert.ok(!excelHubSrc.includes('تحميل قوالب Excel النموذجية الجاهزة'), 'Templates card must be removed');
  assert.ok(!excelHubSrc.includes('All In One'), 'All In One template button must be removed');
  assert.ok(!excelHubSrc.includes('فتح نافذة مركز المزامنة المنبثقة'), 'Duplicate modal button must be removed');

  const smartImportSrc = fs.readFileSync(path.join(root, 'src/components/SmartImport.tsx'), 'utf8');
  assert.ok(smartImportSrc.includes('ReportsHubSection'), 'ReportsHubSection must be mounted');
  assert.ok(!smartImportSrc.includes('parseMethod'), 'Dead parseMethod state must be removed');
  assert.ok(!smartImportSrc.includes('base64File'), 'Dead base64File state must be removed');
});

test('7. ReportsHubSection does not depend on showNotification in its load effect (prevents flicker/loop)', () => {
  const root = process.cwd();
  const reportsSrc = fs.readFileSync(path.join(root, 'src/features/smart-import/ReportsHubSection.tsx'), 'utf8');
  assert.ok(reportsSrc.includes('showNotificationRef'), 'Must stabilize showNotification via ref');
  assert.ok(reportsSrc.includes('inFlightRef'), 'Must guard against overlapping loads');
  assert.ok(reportsSrc.includes('hasLoadedOnce'), 'Must keep rendered table visible during manual refresh');
  assert.ok(!/loadAllAccountingData[\s\S]*?\},\s*\[showNotification\]/.test(reportsSrc), 'loadAllAccountingData must not depend on showNotification');

  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes('const showNotification = useCallback('), 'showNotification in App.tsx must be memoized');
});

test('8. Report exporter filenames sanitize forbidden path characters and SmartImport protects destructive replace mode', () => {
  const data = createFixtureData();
  data.customers[0].name = 'أحمد/علي:*?<>';
  const report = buildAccountingReport('customers', data, {
    storeName: 'متجر النجاح',
    currency: 'ر.ي',
    datePreset: 'all',
    customersSubMode: 'statement',
    selectedCustomerId: 1,
  });
  assert.ok(!/[\\/:*?"<>|]/.test(report.filePrefix), `filePrefix must be sanitized, got: ${report.filePrefix}`);

  const root = process.cwd();
  const smartImportSrc = fs.readFileSync(path.join(root, 'src/components/SmartImport.tsx'), 'utf8');
  assert.ok(smartImportSrc.includes("window.confirm("), 'Replace import mode must confirm before clearing tables');
  assert.ok(!smartImportSrc.includes('المحاصرة'), 'Typo المحاصرة must be fixed');
  assert.ok(!smartImportSrc.includes('text-rose-750'), 'Invalid Tailwind class text-rose-750 must be fixed');
});

