import test from 'node:test';
import assert from 'node:assert/strict';
import {
  executeReverseSupplierPayment,
  filterAndSortSuppliers,
} from '../src/utils/supplierHelpers';
import { calculateSupplierAndCashBasisMetrics } from '../src/utils/accounting';
import { computeCashBoxState } from '../src/utils/cashBox';
import type { AccountingVoucher, Product, Sale, SaleItem, Supplier, SupplierPayment } from '../src/db';

test('1. filterAndSortSuppliers filters by name, phone, company, status and sorts accurately', () => {
  const suppliers: Supplier[] = [
    { id: 1, name: 'شركة النور', phone: '777111222', balance: 500, company: 'المراعي' },
    { id: 2, name: 'مؤسسة الفجر', phone: '733444555', balance: 0, company: 'الصباح' },
    { id: 3, name: 'تاجر التمور', phone: '711999888', balance: 1200 },
  ];

  const metrics = calculateSupplierAndCashBasisMetrics(suppliers, [], [], [], [], []);

  // Search by phone
  const phoneFiltered = filterAndSortSuppliers({
    suppliers,
    metricsById: metrics.bySupplierId,
    searchTerm: '733444',
    statusFilter: 'all',
    sortType: 'net_desc',
  });
  assert.equal(phoneFiltered.length, 1);
  assert.equal(phoneFiltered[0].id, 2);

  // Search by company
  const companyFiltered = filterAndSortSuppliers({
    suppliers,
    metricsById: metrics.bySupplierId,
    searchTerm: 'المراعي',
    statusFilter: 'all',
    sortType: 'net_desc',
  });
  assert.equal(companyFiltered.length, 1);
  assert.equal(companyFiltered[0].id, 1);

  // Status filter: due only
  const dueOnly = filterAndSortSuppliers({
    suppliers,
    metricsById: metrics.bySupplierId,
    searchTerm: '',
    statusFilter: 'due',
    sortType: 'balance_desc',
  });
  assert.deepEqual(dueOnly.map((s) => s.id), [3, 1]);

  // Status filter: settled only
  const settledOnly = filterAndSortSuppliers({
    suppliers,
    metricsById: metrics.bySupplierId,
    searchTerm: '',
    statusFilter: 'settled',
    sortType: 'name_asc',
  });
  assert.deepEqual(settledOnly.map((s) => s.id), [2]);
});

test('2. executeReverseSupplierPayment atomically restores supplier balance, CashBox cash, and removes linked voucher', async () => {
  const suppliersMap = new Map<number, Supplier>([
    [10, { id: 10, name: 'مورد الجملة', phone: '77000111', balance: 200 }], // Originally 500 - 300 paid
  ]);
  const paymentsMap = new Map<number, SupplierPayment>([
    [
      77,
      {
        id: 77,
        supplier_id: 10,
        amount: 300,
        payment_date: '2026-12-10T10:00:00.000Z',
        notes: 'دفعة أولى',
        cash_box_id: 1,
      },
    ],
  ]);
  const vouchersMap = new Map<number, AccountingVoucher>([
    [
      501,
      {
        id: 501,
        voucher_number: 'PAY-123456',
        voucher_type: 'payment',
        target_type: 'supplier',
        party_name: 'مورد الجملة',
        party_id: 10,
        amount: 300,
        cash_box_id: 1,
        approval_status: 'approved',
        affects_cash_box_directly: false,
        source_table: 'supplierPayments',
        source_id: 77,
        created_at: '2026-12-10T10:00:00.000Z',
      },
    ],
  ]);

  const cashSale: Sale = {
    id: 1,
    customer_id: null,
    total_amount: 1000,
    paid_amount: 1000,
    remaining_amount: 0,
    payment_status: 'paid',
    payment_type: 'cash',
    created_at: '2026-12-10T09:00:00.000Z',
    cash_box_id: 1,
  };
  const products: Product[] = [
    { id: 1, name: 'صنف 1', cost_price: 500, sale_price: 1000, stock_quantity: 2, category: 'عام', supplier_id: 10 },
  ];
  const saleItems: SaleItem[] = [{ id: 1, sale_id: 1, product_id: 1, quantity: 1, price_at_sale: 1000 }];

  // Before reversal
  const cashBefore = computeCashBoxState({
    sales: [cashSale],
    debts: [],
    supplierPayments: Array.from(paymentsMap.values()),
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [],
    vouchers: Array.from(vouchersMap.values()),
    customers: [],
    cashBoxId: 1,
  });
  assert.equal(cashBefore.expectedCashInDrawerNow, 700); // 1000 sale - 300 supplier payment

  // Reverse the payment delivery
  const result = await executeReverseSupplierPayment(77, {
    getPayment: async (id) => paymentsMap.get(id),
    deletePayment: async (id) => {
      paymentsMap.delete(id);
    },
    getSupplier: async (id) => suppliersMap.get(id),
    updateSupplierBalance: async (id, balance) => {
      const existing = suppliersMap.get(id);
      if (existing) suppliersMap.set(id, { ...existing, balance });
    },
    findLinkedVouchers: async (pid) =>
      Array.from(vouchersMap.values()).filter(
        (v) => v.source_table === 'supplierPayments' && v.source_id === pid
      ),
    deleteVoucher: async (id) => {
      vouchersMap.delete(id);
    },
  });

  assert.equal(result.reversed, true);
  assert.equal(result.amount, 300);
  assert.equal(result.newBalance, 500);
  assert.equal(result.deletedVouchers.length, 1);
  assert.equal(paymentsMap.size, 0);
  assert.equal(vouchersMap.size, 0);
  assert.equal(suppliersMap.get(10)?.balance, 500);

  // Verify CashBox & Accounting restore cleanly
  const cashAfter = computeCashBoxState({
    sales: [cashSale],
    debts: [],
    supplierPayments: Array.from(paymentsMap.values()),
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [],
    vouchers: Array.from(vouchersMap.values()),
    customers: [],
    cashBoxId: 1,
  });
  assert.equal(cashAfter.expectedCashInDrawerNow, 1000);

  const metricsAfter = calculateSupplierAndCashBasisMetrics(
    Array.from(suppliersMap.values()),
    products,
    [cashSale],
    saleItems,
    Array.from(paymentsMap.values()),
    []
  );
  assert.equal(metricsAfter.global.currentBalance, 500);
  assert.equal(metricsAfter.global.totalPaid, 0);
});

test('3. executeReverseSupplierPayment is idempotent when payment was already removed', async () => {
  const result = await executeReverseSupplierPayment(999, {
    getPayment: async () => undefined,
    deletePayment: async () => {},
    getSupplier: async () => undefined,
    updateSupplierBalance: async () => {},
    findLinkedVouchers: async () => [],
    deleteVoucher: async () => {},
  });
  assert.equal(result.reversed, false);
  assert.equal(result.deletedVouchers.length, 0);
});
