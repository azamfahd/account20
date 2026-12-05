import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSupplierAndCashBasisMetrics,
  calculateSupplierMetrics,
} from '../src/utils/accounting';
import type { Customer, Product, Sale, SaleItem, Supplier, SupplierPayment } from '../src/types';

test('1. Supplier netTotalWithInventory equals (sold + remaining inventory) minus delivered payments', () => {
  // Supplier supplied 100 units @ cost 100 = 10,000 total goods:
  // - 50 sold cash (5,000 cost)
  // - 20 sold on unpaid credit (2,000 cost)
  // - 30 remaining in inventory (3,000 cost)
  // - 4,000 already paid to supplier -> currentBalance = 5,000 - 4,000 = 1,000
  const suppliers: Supplier[] = [{ id: 1, name: 'شركة البركة', phone: '0500', balance: 1000 }];
  const products: Product[] = [
    { id: 10, name: 'صنف أ', cost_price: 100, sale_price: 140, stock_quantity: 30, category: 'عام', supplier_id: 1 },
  ];
  const customers: Customer[] = [{ id: 1, name: 'عميل 1', phone: '0511', balance: 2800 }];
  const sales: Sale[] = [
    {
      id: 1,
      customer_id: null,
      total_amount: 7000,
      paid_amount: 7000,
      payment_type: 'cash',
      created_at: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 2,
      customer_id: 1,
      total_amount: 2800,
      paid_amount: 0,
      collected_amount: 0,
      payment_type: 'debt',
      created_at: '2026-12-01T12:00:00.000Z',
    },
  ];
  const saleItems: SaleItem[] = [
    { id: 1, sale_id: 1, product_id: 10, quantity: 50, price_at_sale: 140 },
    { id: 2, sale_id: 2, product_id: 10, quantity: 20, price_at_sale: 140 },
  ];
  const supplierPayments: SupplierPayment[] = [
    { id: 1, supplier_id: 1, amount: 4000, payment_date: '2026-12-01T18:00:00.000Z' },
  ];

  const summary = calculateSupplierAndCashBasisMetrics(
    suppliers,
    products,
    sales,
    saleItems,
    supplierPayments,
    customers
  );
  const s = summary.bySupplierId.get(1)!;

  assert.equal(s.currentBalance, 1000);
  assert.equal(s.pendingDebtDues, 2000);
  assert.equal(s.totalAllDues, 3000);
  assert.equal(s.inventoryCostValue, 3000);
  assert.equal(s.totalPaid, 4000);
  assert.equal(s.totalGrossWithInventory, 10000);
  assert.equal(s.netTotalWithInventory, 6000);
  assert.equal(s.totalGrossWithInventory - s.totalPaid, s.netTotalWithInventory);
  assert.equal(summary.global.netTotalWithInventory, 6000);
  assert.equal(summary.global.totalGrossWithInventory, 10000);
});

test('2. Customer credit repayment moves dues from pending to current without changing netTotalWithInventory', () => {
  // Same scenario after customer repays half (1,400 of 2,800) -> 1,000 cost released into supplier.balance (1,000 -> 2,000)
  const suppliers: Supplier[] = [{ id: 1, name: 'شركة البركة', phone: '0500', balance: 2000 }];
  const products: Product[] = [
    { id: 10, name: 'صنف أ', cost_price: 100, sale_price: 140, stock_quantity: 30, category: 'عام', supplier_id: 1 },
  ];
  const customers: Customer[] = [{ id: 1, name: 'عميل 1', phone: '0511', balance: 1400 }];
  const sales: Sale[] = [
    {
      id: 1,
      customer_id: null,
      total_amount: 7000,
      paid_amount: 7000,
      payment_type: 'cash',
      created_at: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 2,
      customer_id: 1,
      total_amount: 2800,
      paid_amount: 0,
      collected_amount: 1400,
      payment_type: 'debt',
      created_at: '2026-12-01T12:00:00.000Z',
    },
  ];
  const saleItems: SaleItem[] = [
    { id: 1, sale_id: 1, product_id: 10, quantity: 50, price_at_sale: 140 },
    { id: 2, sale_id: 2, product_id: 10, quantity: 20, price_at_sale: 140 },
  ];
  const supplierPayments: SupplierPayment[] = [
    { id: 1, supplier_id: 1, amount: 4000, payment_date: '2026-12-01T18:00:00.000Z' },
  ];

  const metrics = calculateSupplierMetrics(1, suppliers, products, saleItems, supplierPayments, sales, customers);
  assert.equal(metrics.totalBalanceDue, 2000);
  assert.equal(metrics.pendingDebtDues, 1000);
  assert.equal(metrics.totalAllDues, 3000);
  assert.equal(metrics.netTotalWithInventory, 6000);
  assert.equal(metrics.totalGrossWithInventory, 10000);
});

test('3. Advance payment exceeding sold cost (negative supplier.balance) deducts cleanly from remaining inventory', () => {
  // Inventory remaining: 5,000; Cash sold: 2,000; Paid in advance: 3,500 -> balance = -1,500
  const suppliers: Supplier[] = [{ id: 1, name: 'مورد سداد مسبق', phone: '0501', balance: -1500 }];
  const products: Product[] = [
    { id: 10, name: 'صنف ب', cost_price: 100, sale_price: 130, stock_quantity: 50, category: 'عام', supplier_id: 1 },
  ];
  const sales: Sale[] = [
    {
      id: 1,
      customer_id: null,
      total_amount: 2600,
      paid_amount: 2600,
      payment_type: 'cash',
      created_at: '2026-12-01T10:00:00.000Z',
    },
  ];
  const saleItems: SaleItem[] = [
    { id: 1, sale_id: 1, product_id: 10, quantity: 20, price_at_sale: 130 },
  ];
  const supplierPayments: SupplierPayment[] = [
    { id: 1, supplier_id: 1, amount: 3500, payment_date: '2026-12-01T18:00:00.000Z' },
  ];

  const metrics = calculateSupplierMetrics('all', suppliers, products, saleItems, supplierPayments, sales, []);
  // (5,000 inventory + 2,000 sold) - 3,500 paid = 3,500 net remaining with inventory!
  assert.equal(metrics.totalBalanceDue, -1500);
  assert.equal(metrics.totalInventoryCostValue, 5000);
  assert.equal(metrics.totalGrossWithInventory, 7000);
  assert.equal(metrics.netTotalWithInventory, 3500);
});

test('4. Supplier with manual opening balance preserves opening debt in netTotalWithInventory and totalGrossWithInventory', () => {
  // Opening balance 1,000 + sold 2,000 + inventory 3,000 = 6,000 gross; paid 1,500 -> balance 1,500, netWithInventory = 4,500
  const suppliers: Supplier[] = [{ id: 1, name: 'مورد رصيد افتتاحي', phone: '0502', balance: 1500 }];
  const products: Product[] = [
    { id: 10, name: 'صنف ج', cost_price: 100, sale_price: 120, stock_quantity: 30, category: 'عام', supplier_id: 1 },
  ];
  const sales: Sale[] = [
    {
      id: 1,
      customer_id: null,
      total_amount: 2400,
      paid_amount: 2400,
      payment_type: 'cash',
      created_at: '2026-12-01T10:00:00.000Z',
    },
  ];
  const saleItems: SaleItem[] = [
    { id: 1, sale_id: 1, product_id: 10, quantity: 20, price_at_sale: 120 },
  ];
  const supplierPayments: SupplierPayment[] = [
    { id: 1, supplier_id: 1, amount: 1500, payment_date: '2026-12-01T18:00:00.000Z' },
  ];

  const metrics = calculateSupplierMetrics(1, suppliers, products, saleItems, supplierPayments, sales, []);
  assert.equal(metrics.totalGrossWithInventory, 6000);
  assert.equal(metrics.netTotalWithInventory, 4500);
  assert.equal(metrics.totalGrossWithInventory - metrics.totalPaid, metrics.netTotalWithInventory);
});
