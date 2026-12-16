import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enrichSalesWithCustomerNames,
  enrichSupplierPaymentsWithNames,
  filterSettlementsForCashBox,
  filterVisibleOwnerNotices,
  computeCustomerStats,
  buildCustomerLedgerEntries,
  deriveProductCategories,
  countProductsByCategory,
  computePosProducts,
} from '../src/utils/selectors';

test('enrichSalesWithCustomerNames labels cash sales and resolves known customers', () => {
  const out = enrichSalesWithCustomerNames(
    [{ id: 1, customer_id: 7 }, { id: 2, customer_id: null }],
    [{ id: 7, name: 'أحمد' }]
  );
  assert.equal(out[0].customer_name, 'أحمد');
  assert.equal(out[1].customer_name, 'زبون نقدي');
});

test('enrichSupplierPaymentsWithNames sorts newest first and falls back for unknown suppliers', () => {
  const out = enrichSupplierPaymentsWithNames(
    [
      { id: 1, supplier_id: 1, payment_date: '2026-01-01T00:00:00Z' },
      { id: 2, supplier_id: 9, payment_date: '2026-03-01T00:00:00Z' },
    ],
    [{ id: 1, name: 'البركة' }]
  );
  assert.deepEqual(out.map(p => p.id), [2, 1]);
  assert.equal(out[0].supplier_name, 'مورد مجهول');
  assert.equal(out[1].supplier_name, 'البركة');
});

test('enrichSupplierPaymentsWithNames does not mutate its input', () => {
  const input = [
    { id: 1, supplier_id: 1, payment_date: '2026-01-01T00:00:00Z' },
    { id: 2, supplier_id: 1, payment_date: '2026-03-01T00:00:00Z' },
  ];
  enrichSupplierPaymentsWithNames(input, []);
  assert.deepEqual(input.map(p => p.id), [1, 2]);
});

test('filterSettlementsForCashBox returns all when no box is viewed', () => {
  const s = [{ id: 1, cash_box_id: 2 }, { id: 2, cash_box_id: null }];
  assert.equal(filterSettlementsForCashBox(s, null, 1), s);
});

test('filterSettlementsForCashBox maps missing box to the default main box', () => {
  const s = [{ id: 1, cash_box_id: 2 }, { id: 2, cash_box_id: null }, { id: 3, cash_box_id: 1 }];
  assert.deepEqual(filterSettlementsForCashBox(s, 1, 1).map(x => x.id), [2, 3]);
  assert.deepEqual(filterSettlementsForCashBox(s, 2, 1).map(x => x.id), [1]);
});

test('filterVisibleOwnerNotices applies active, dismissed and device-target rules', () => {
  const notices = [
    { id: 'a', isActive: true, targetDeviceId: 'all' },
    { id: 'b', isActive: false },
    { id: 'c', isActive: true, targetDeviceId: 'gr-ab' },
    { id: 'd', isActive: true, targetDeviceId: 'OTHER' },
    { id: 'e', isActive: true },
    { id: 'f', isActive: true, targetDeviceId: 'all' },
  ];
  const visible = filterVisibleOwnerNotices(notices, ['f'], 'GR-AB').map(n => n.id);
  assert.deepEqual(visible, ['a', 'c', 'e']);
});

test('filterVisibleOwnerNotices hides device-targeted notices when no device id is known', () => {
  const notices = [{ id: 'x', isActive: true, targetDeviceId: 'GR-1' }];
  assert.deepEqual(filterVisibleOwnerNotices(notices, [], null), []);
});

test('computeCustomerStats returns zeros while details are closed', () => {
  const history = { sales: [{ total_amount: 100 }], debts: [] };
  assert.deepEqual(computeCustomerStats(history, null, () => 100), { totalPurchased: 0, totalPaid: 0 });
});

test('computeCustomerStats sums purchases and payments', () => {
  const history = {
    sales: [
      { total_amount: 100, paid_amount: 40 },
      { total_amount: 50, paid_amount: 50 },
    ],
    debts: [
      { sale_id: null, type: 'purchase', amount: 30 },
      { sale_id: null, type: 'payment', amount: 10 },
      { sale_id: 5, type: 'payment', amount: 20 },
      { sale_id: 5, type: 'purchase', amount: 999 },
    ],
  };
  const stats = computeCustomerStats(history, { id: 1 }, (s: any) => s.paid_amount);
  // purchases: 100 + 50 sales + 30 manual = 180
  assert.equal(stats.totalPurchased, 180);
  // payments: direct (10 + 20) + sales cash paid (40 + 50) = 120
  assert.equal(stats.totalPaid, 120);
});

test('buildCustomerLedgerEntries tags entries and sorts newest first, skipping sale-linked debts', () => {
  const entries = buildCustomerLedgerEntries({
    sales: [{ id: 1, created_at: '2026-01-02T00:00:00Z' }],
    debts: [
      { id: 2, sale_id: null, created_at: '2026-01-03T00:00:00Z' },
      { id: 3, sale_id: 1, created_at: '2026-01-04T00:00:00Z' },
    ],
  });
  assert.deepEqual(entries.map(e => [e.id, e.entryType]), [[2, 'debt_entry'], [1, 'sale']]);
});

test('deriveProductCategories puts the all-category first and removes duplicates', () => {
  const cats = deriveProductCategories([
    { category: 'زيوت' },
    { category: 'زيوت' },
    { category: 'الكل' },
    { category: '' },
    { category: null },
    { category: 'ألبان' },
  ]);
  assert.deepEqual(cats, ['الكل', 'زيوت', 'ألبان']);
});

test('countProductsByCategory counts uncategorised products as عام and totals under الكل', () => {
  const counts = countProductsByCategory([
    { category: 'زيوت' },
    { category: '' },
    { category: undefined },
    { category: 'زيوت' },
  ]);
  assert.deepEqual(counts, { زيوت: 2, عام: 2, الكل: 4 });
});

test('computePosProducts leaves products untouched for admins and unrestricted users', () => {
  const products = [{ id: 1, stock_quantity: 10 }];
  assert.equal(computePosProducts(products, null, []), products);
  assert.equal(computePosProducts(products, { role: 'admin', offline_stock_only: true }, []), products);
  assert.equal(computePosProducts(products, { role: 'cashier', offline_stock_only: false }, []), products);
});
