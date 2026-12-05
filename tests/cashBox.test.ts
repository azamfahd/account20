import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCashBoxState,
  computeEnterpriseCashBoxSummary,
  getDebtPaymentCashAmount,
  getSaleCheckoutCashPaid,
  getSaleCheckoutCreditRemaining,
  getSettlementNetSalesDelivered,
} from '../src/utils/cashBox';
import type {
  CashBox,
  CashBoxTransfer,
  Customer,
  Debt,
  Sale,
  SaleRefund,
  SalesSettlement,
} from '../src/db';

test('1. Cash sale cancelled in the same cycle reverts Cash Box cash to zero', () => {
  // Before cancellation
  const sale1: Sale = {
    id: 1,
    customer_id: null,
    total_amount: 150,
    paid_amount: 150,
    remaining_amount: 0,
    payment_status: 'paid',
    payment_type: 'cash',
    created_at: '2026-12-01T10:00:00.000Z',
  };

  const before = computeCashBoxState({
    sales: [sale1],
    debts: [],
    supplierPayments: [],
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
  });
  assert.equal(before.currentCycleCashTotal, 150);
  assert.equal(before.activeOutstandingCash, 150);
  assert.equal(before.expectedCashInDrawerNow, 150);

  // After cancellation (sale removed from db.sales, audit record saved in db.saleRefunds)
  const refund1: SaleRefund = {
    id: 1,
    sale_id: 1,
    customer_id: null,
    total_amount: 150,
    payment_type: 'cash',
    refunded_cash_amount: 150,
    checkout_cash_amount: 150,
    sale_linked_excess_cash: 0,
    extra_cash_reversed: 0,
    refunded_debt_amount: 0,
    sale_created_at: '2026-12-01T10:00:00.000Z',
    refunded_at: '2026-12-01T10:15:00.000Z',
  };

  const after = computeCashBoxState({
    sales: [],
    debts: [],
    supplierPayments: [],
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [refund1],
    customers: [],
  });
  assert.equal(after.currentCycleCashSales, 0);
  assert.equal(after.currentCycleCashTotal, 0);
  assert.equal(after.activeOutstandingCash, 0);
  assert.equal(after.expectedCashInDrawerNow, 0);
  assert.equal(after.currentCycleCancelledCashTotal, 150);
  assert.equal(after.currentCycleMovements[0].kind, 'sale_refund');
  assert.equal(after.currentCycleMovements[0].cashDelta, -150);
});

test('2. Post-settlement refund of prior-cycle cash sale deducts from new cycle Cash Box', () => {
  const settlement: SalesSettlement = {
    id: 1,
    total_sales: 500,
    delivered_amount: 500,
    difference: 0,
    created_at: '2026-12-01T20:00:00.000Z',
    opening_float: 0,
  };
  const newCycleSale: Sale = {
    id: 2,
    customer_id: null,
    total_amount: 600,
    paid_amount: 600,
    remaining_amount: 0,
    payment_status: 'paid',
    payment_type: 'cash',
    created_at: '2026-12-02T10:00:00.000Z',
  };
  // Prior-cycle sale (from 2026-12-01T12:00) was settled inside the 500, then deleted/refunded on 2026-12-02T11:00
  const priorRefund: SaleRefund = {
    id: 1,
    sale_id: 1,
    customer_id: null,
    total_amount: 200,
    payment_type: 'cash',
    refunded_cash_amount: 200,
    checkout_cash_amount: 200,
    sale_linked_excess_cash: 0,
    extra_cash_reversed: 0,
    refunded_debt_amount: 0,
    sale_created_at: '2026-12-01T12:00:00.000Z',
    refunded_at: '2026-12-02T11:00:00.000Z',
  };

  const state = computeCashBoxState({
    sales: [newCycleSale],
    debts: [],
    supplierPayments: [],
    salesSettlements: [settlement],
    cashWithdrawals: [],
    saleRefunds: [priorRefund],
    customers: [],
  });

  // Cycle 2 sold 600, refunded 200 from Cycle 1 -> Cycle 2 net cash = 400; 500 already delivered -> activeOutstanding = 600 - 500 = 100
  // Wait: Cycle 1 had 500 delivered (including 200 sale that was deleted from sales, leaving 300 active Cycle 1 sales + 600 Cycle 2 sales = 900 total active sales - 500 delivered = 400!).
  // Let's include the remaining 300 active Cycle 1 sale to verify full all-time reconciliation:
  const stateWithCycle1Remainder = computeCashBoxState({
    sales: [
      {
        id: 99,
        customer_id: null,
        total_amount: 300,
        paid_amount: 300,
        payment_status: 'paid',
        payment_type: 'cash',
        created_at: '2026-12-01T11:00:00.000Z',
      },
      newCycleSale,
    ],
    debts: [],
    supplierPayments: [],
    salesSettlements: [settlement],
    cashWithdrawals: [],
    saleRefunds: [priorRefund],
    customers: [],
  });

  assert.equal(stateWithCycle1Remainder.currentCyclePriorCycleCashRefunds, 200);
  assert.equal(stateWithCycle1Remainder.currentCycleCashTotal, 400);
  assert.equal(stateWithCycle1Remainder.activeOutstandingCash, 400);
  assert.equal(stateWithCycle1Remainder.carriedForwardDeficit, 0);
});

test('3. Credit sale (full & partial) adds to credit total; customer repayment adds to cash AND decreases credit total', () => {
  const customer: Customer = { id: 10, name: 'محمد', phone: '0500000000', balance: 250 };
  const fullCreditSale: Sale = {
    id: 10,
    customer_id: 10,
    total_amount: 300,
    paid_amount: 0,
    remaining_amount: 300,
    payment_status: 'unpaid',
    payment_type: 'debt',
    created_at: '2026-12-02T09:00:00.000Z',
  };
  const partialCreditSale: Sale = {
    id: 11,
    customer_id: 10,
    total_amount: 200,
    paid_amount: 50,
    remaining_amount: 150,
    payment_status: 'partial',
    payment_type: 'debt',
    created_at: '2026-12-02T09:30:00.000Z',
  };
  // Customer repays 200 -> remaining customer balance becomes 450 - 200 = 250
  const repayment: Debt = {
    id: 1,
    customer_id: 10,
    amount: 200,
    type: 'payment',
    created_at: '2026-12-02T10:00:00.000Z',
    previous_balance: 450,
    new_balance: 250,
  };

  assert.equal(getSaleCheckoutCashPaid(fullCreditSale), 0);
  assert.equal(getSaleCheckoutCreditRemaining(fullCreditSale), 300);
  assert.equal(getSaleCheckoutCashPaid(partialCreditSale), 50);
  assert.equal(getSaleCheckoutCreditRemaining(partialCreditSale), 150);

  const state = computeCashBoxState({
    sales: [fullCreditSale, partialCreditSale],
    debts: [repayment],
    supplierPayments: [],
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [customer],
  });

  // Cash: 50 (partial sale) + 200 (debt repayment) = 250
  assert.equal(state.currentCycleCashSales, 50);
  assert.equal(state.currentCycleDebtPaymentsTotal, 200);
  assert.equal(state.currentCycleCashTotal, 250);
  assert.equal(state.activeOutstandingCash, 250);
  assert.equal(state.expectedCashInDrawerNow, 250);

  // Credit: gross added = 300 + 150 = 450; repaid = 200; net cycle credit = 250; live customer debt = 250
  assert.equal(state.currentCycleGrossDebtAdded, 450);
  assert.equal(state.currentCycleNetDebt, 250);
  assert.equal(state.totalAllCustomersDebt, 250);
});

test('4. Cancelled credit sale that was already repaid can refund cash from drawer cleanly', () => {
  const customerPaidBack: Customer = { id: 10, name: 'خالد', phone: '055', balance: 0 };
  const repayment: Debt = {
    id: 2,
    customer_id: 10,
    amount: 300,
    type: 'payment',
    created_at: '2026-12-02T10:00:00.000Z',
  };
  const refundWithDrawerCashReturn: SaleRefund = {
    id: 5,
    sale_id: 20,
    customer_id: 10,
    total_amount: 300,
    payment_type: 'debt',
    refunded_cash_amount: 300,
    checkout_cash_amount: 0,
    sale_linked_excess_cash: 0,
    extra_cash_reversed: 300,
    refunded_debt_amount: 0,
    sale_created_at: '2026-12-02T09:00:00.000Z',
    refunded_at: '2026-12-02T11:00:00.000Z',
  };
  const nonCashReversalNote: Debt = {
    id: 3,
    customer_id: 10,
    amount: 300,
    type: 'payment',
    is_non_cash: true,
    created_at: '2026-12-02T11:00:00.000Z',
  };

  assert.equal(getDebtPaymentCashAmount(nonCashReversalNote), 0);

  const state = computeCashBoxState({
    sales: [],
    debts: [repayment, nonCashReversalNote],
    supplierPayments: [],
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [refundWithDrawerCashReturn],
    customers: [customerPaidBack],
  });

  // 300 collected - 300 returned from drawer = 0 net cash in drawer!
  assert.equal(state.currentCycleDebtPaymentsTotal, 300);
  assert.equal(state.currentCycleExtraCashReversed, 300);
  assert.equal(state.currentCycleCashTotal, 0);
  assert.equal(state.activeOutstandingCash, 0);
  assert.equal(state.expectedCashInDrawerNow, 0);
});

test('5. Settlement opening_float does not swallow subsequent cash or debt repayments', () => {
  const settlement: SalesSettlement = {
    id: 1,
    total_sales: 500,
    delivered_amount: 600, // 500 sales + 100 opening float
    opening_float: 100,
    difference: 0,
    created_at: '2026-12-01T22:00:00.000Z',
  };
  assert.equal(getSettlementNetSalesDelivered(settlement), 500);

  const state = computeCashBoxState({
    sales: [
      {
        id: 1,
        customer_id: null,
        total_amount: 500,
        paid_amount: 500,
        payment_status: 'paid',
        payment_type: 'cash',
        created_at: '2026-12-01T15:00:00.000Z',
      },
    ],
    debts: [
      {
        id: 1,
        customer_id: 2,
        amount: 150,
        type: 'payment',
        created_at: '2026-12-02T09:00:00.000Z',
      },
    ],
    supplierPayments: [],
    salesSettlements: [settlement],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
  });

  assert.equal(state.currentCycleDebtPaymentsTotal, 150);
  assert.equal(state.currentCycleCashTotal, 150);
  assert.equal(state.activeOutstandingCash, 150);
  assert.equal(state.expectedCashInDrawerNow, 150);
});

test('6. Gross Cash Box before supplier deductions reconciles stored prior balance + current cycle + pending withdrawals', () => {
  // Cycle 1: 10,000 cash sales, 2,000 paid to suppliers, 3,500 delivered in settlement -> 4,500 stored/carried over
  // Cycle 2 (current): 9,000 cash sales + 1,000 debt repayment = 10,000 current cycle cash
  // Total gross before Cycle 2 suppliers = 4,500 + 10,000 = 14,500
  // Cycle 2 supplier payments = 6,000 -> activeOutstandingCash = 14,500 - 6,000 = 8,500
  // Cycle 2 unpaid withdrawal = 1,200 -> expectedCashInDrawerNow = 8,500 - 1,200 = 7,300
  const state = computeCashBoxState({
    sales: [
      {
        id: 1,
        customer_id: null,
        total_amount: 10000,
        paid_amount: 10000,
        payment_status: 'paid',
        payment_type: 'cash',
        created_at: '2026-12-01T12:00:00.000Z',
      },
      {
        id: 2,
        customer_id: null,
        total_amount: 9000,
        paid_amount: 9000,
        payment_status: 'paid',
        payment_type: 'cash',
        created_at: '2026-12-02T10:00:00.000Z',
      },
    ],
    debts: [
      {
        id: 1,
        customer_id: 5,
        amount: 1000,
        type: 'payment',
        created_at: '2026-12-02T11:00:00.000Z',
      },
    ],
    supplierPayments: [
      {
        id: 1,
        supplier_id: 1,
        amount: 2000,
        payment_date: '2026-12-01T14:00:00.000Z',
      },
      {
        id: 2,
        supplier_id: 1,
        amount: 6000,
        payment_date: '2026-12-02T12:00:00.000Z',
      },
    ],
    salesSettlements: [
      {
        id: 1,
        total_sales: 8000,
        delivered_amount: 3500,
        opening_float: 0,
        difference: -4500,
        created_at: '2026-12-01T22:00:00.000Z',
      },
    ],
    cashWithdrawals: [
      {
        id: 1,
        amount: 1200,
        by_whom: 'أمين الصندوق',
        reason: 'سلفة',
        created_at: '2026-12-02T13:00:00.000Z',
        is_repaid: false,
      },
    ],
    saleRefunds: [],
    customers: [],
  });

  assert.equal(state.currentCycleCashTotal, 10000);
  assert.equal(state.priorCyclesUnsettledBalance, 4500);
  assert.equal(state.carriedForwardDeficit, 4500);
  assert.equal(state.grossCashBoxBeforeCycleSuppliers, 14500);
  assert.equal(state.currentCycleSupplierPaymentsTotal, 6000);
  assert.equal(state.activeOutstandingCash, 8500);
  assert.equal(state.currentCycleUnpaidWithdrawalsTotal, 1200);
  assert.equal(state.expectedCashInDrawerNow, 7300);

  // Algebraic accounting identities
  assert.equal(
    state.priorCyclesUnsettledBalance + state.currentCycleCashTotal,
    state.grossCashBoxBeforeCycleSuppliers
  );
  assert.equal(
    state.grossCashBoxBeforeCycleSuppliers - state.currentCycleSupplierPaymentsTotal,
    state.activeOutstandingCash
  );
  assert.equal(
    state.activeOutstandingCash - state.currentCycleUnpaidWithdrawalsTotal,
    state.expectedCashInDrawerNow
  );
});

test('7. Prior-cycle overpayment surplus reduces gross Cash Box before supplier deductions accurately', () => {
  // Cycle 1: 1,000 sales, 1,200 delivered -> -200 priorCyclesUnsettledBalance (surplus)
  // Cycle 2: 5,000 sales, 1,000 supplier payment -> gross = 5,000 - 200 = 4,800; active = 4,800 - 1,000 = 3,800
  const state = computeCashBoxState({
    sales: [
      {
        id: 1,
        customer_id: null,
        total_amount: 1000,
        paid_amount: 1000,
        payment_status: 'paid',
        payment_type: 'cash',
        created_at: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 2,
        customer_id: null,
        total_amount: 5000,
        paid_amount: 5000,
        payment_status: 'paid',
        payment_type: 'cash',
        created_at: '2026-12-02T10:00:00.000Z',
      },
    ],
    debts: [],
    supplierPayments: [
      {
        id: 1,
        supplier_id: 1,
        amount: 1000,
        payment_date: '2026-12-02T11:00:00.000Z',
      },
    ],
    salesSettlements: [
      {
        id: 1,
        total_sales: 1000,
        delivered_amount: 1200,
        opening_float: 0,
        difference: 200,
        created_at: '2026-12-01T20:00:00.000Z',
      },
    ],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
  });

  assert.equal(state.priorCyclesUnsettledBalance, -200);
  assert.equal(state.carriedForwardDeficit, 0);
  assert.equal(state.grossCashBoxBeforeCycleSuppliers, 4800);
  assert.equal(state.activeOutstandingCash, 3800);
});

test('8. Cash operating expenses in current cycle are tracked as informational alert without altering drawer reconciliation', () => {
  const state = computeCashBoxState({
    sales: [
      {
        id: 1,
        customer_id: null,
        total_amount: 5000,
        paid_amount: 5000,
        payment_status: 'paid',
        payment_type: 'cash',
        created_at: '2026-12-02T10:00:00.000Z',
      },
    ],
    debts: [],
    supplierPayments: [],
    salesSettlements: [
      {
        id: 1,
        total_sales: 0,
        delivered_amount: 0,
        opening_float: 0,
        difference: 0,
        created_at: '2026-12-01T20:00:00.000Z',
      },
    ],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
    expenses: [
      {
        id: 1,
        title: 'كهرباء قديمة',
        category: 'electricity',
        amount: 300,
        date: '2026-12-01',
        payment_method: 'cash',
        created_at: '2026-12-01T12:00:00.000Z',
      },
      {
        id: 2,
        title: 'أكياس ومستلزمات',
        category: 'supplies',
        amount: 450,
        date: '2026-12-02',
        payment_method: 'cash',
        created_at: '2026-12-02T12:00:00.000Z',
      },
      {
        id: 3,
        title: 'إيجار تحويل بنكي',
        category: 'rent',
        amount: 2000,
        date: '2026-12-02',
        payment_method: 'bank',
        created_at: '2026-12-02T13:00:00.000Z',
      },
    ],
  });

  assert.equal(state.currentCycleCashExpensesTotal, 450);
  assert.equal(state.activeOutstandingCash, 5000);
  assert.equal(state.expectedCashInDrawerNow, 5000);
});

test('9. Multi-cashbox isolation and legacy undefined cash_box_id mapping to default main box', () => {
  const cashBoxes: CashBox[] = [
    {
      id: 1,
      name: 'الصندوق الرئيسي',
      box_type: 'main',
      opening_balance: 500,
      is_default: true,
      is_active: true,
      created_at: '2026-12-01T08:00:00.000Z',
    },
    {
      id: 2,
      name: 'صندوق الفرع الثاني',
      box_type: 'sub',
      opening_balance: 200,
      is_default: false,
      is_active: true,
      created_at: '2026-12-01T08:00:00.000Z',
    },
  ];

  const summary = computeEnterpriseCashBoxSummary({
    cashBoxes,
    sales: [
      // Legacy sale without cash_box_id -> maps to default main box (id: 1)
      {
        id: 1,
        customer_id: null,
        total_amount: 1000,
        paid_amount: 1000,
        payment_status: 'paid',
        payment_type: 'cash',
        created_at: '2026-12-02T09:00:00.000Z',
      },
      // Sub-box sale
      {
        id: 2,
        customer_id: null,
        total_amount: 750,
        paid_amount: 750,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 2,
        created_at: '2026-12-02T10:00:00.000Z',
      },
    ],
    debts: [
      // Legacy debt repayment without cash_box_id -> main box
      {
        id: 1,
        customer_id: 10,
        amount: 300,
        type: 'payment',
        created_at: '2026-12-02T11:00:00.000Z',
      },
    ],
    supplierPayments: [
      {
        id: 1,
        supplier_id: 1,
        amount: 250,
        payment_date: '2026-12-02T12:00:00.000Z',
        cash_box_id: 2,
      },
    ],
    salesSettlements: [],
    cashWithdrawals: [
      {
        id: 1,
        amount: 100,
        by_whom: 'كاشير 1',
        reason: 'عهدة',
        created_at: '2026-12-02T12:30:00.000Z',
        is_repaid: false,
        cash_box_id: 1,
      },
    ],
    saleRefunds: [],
    customers: [],
  });

  const mainBox = summary.perBoxStates[1];
  const subBox = summary.perBoxStates[2];

  // Main box: opening 500 + cash sale 1000 + debt payment 300 = 1800 outstanding; -100 withdrawal = 1700 drawer
  assert.equal(mainBox.boxOpeningBalance, 500);
  assert.equal(mainBox.currentCycleCashSales, 1000);
  assert.equal(mainBox.currentCycleDebtPaymentsTotal, 300);
  assert.equal(mainBox.activeOutstandingCash, 1800);
  assert.equal(mainBox.expectedCashInDrawerNow, 1700);

  // Sub box: opening 200 + cash sale 750 - supplier payment 250 = 700 outstanding & drawer
  assert.equal(subBox.boxOpeningBalance, 200);
  assert.equal(subBox.currentCycleCashSales, 750);
  assert.equal(subBox.currentCycleSupplierPaymentsTotal, 250);
  assert.equal(subBox.activeOutstandingCash, 700);
  assert.equal(subBox.expectedCashInDrawerNow, 700);

  // Consolidated
  assert.equal(summary.consolidatedState.activeOutstandingCash, 2500);
  assert.equal(summary.consolidatedState.expectedCashInDrawerNow, 2400);
});

test('10. Inter-box cash transfers adjust source & destination drawers while remaining net-zero in consolidated total', () => {
  const cashBoxes: CashBox[] = [
    {
      id: 1,
      name: 'الصندوق الرئيسي',
      box_type: 'main',
      opening_balance: 0,
      is_default: true,
      is_active: true,
      created_at: '2026-12-01T08:00:00.000Z',
    },
    {
      id: 2,
      name: 'صندوق التوصيل',
      box_type: 'sub',
      opening_balance: 0,
      is_default: false,
      is_active: true,
      created_at: '2026-12-01T08:00:00.000Z',
    },
  ];
  const transfers: CashBoxTransfer[] = [
    {
      id: 1,
      from_cash_box_id: 1,
      to_cash_box_id: 2,
      amount: 400,
      notes: 'تغذية فكة',
      created_at: '2026-12-02T10:30:00.000Z',
    },
  ];

  const summary = computeEnterpriseCashBoxSummary({
    cashBoxes,
    cashBoxTransfers: transfers,
    sales: [
      {
        id: 1,
        customer_id: null,
        total_amount: 1000,
        paid_amount: 1000,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 1,
        created_at: '2026-12-02T09:00:00.000Z',
      },
      {
        id: 2,
        customer_id: null,
        total_amount: 300,
        paid_amount: 300,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 2,
        created_at: '2026-12-02T10:00:00.000Z',
      },
    ],
    debts: [],
    supplierPayments: [],
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
  });

  assert.equal(summary.perBoxStates[1].currentCycleOutgoingTransfersTotal, 400);
  assert.equal(summary.perBoxStates[1].activeOutstandingCash, 600);
  assert.equal(summary.perBoxStates[1].expectedCashInDrawerNow, 600);

  assert.equal(summary.perBoxStates[2].currentCycleIncomingTransfersTotal, 400);
  assert.equal(summary.perBoxStates[2].activeOutstandingCash, 700);
  assert.equal(summary.perBoxStates[2].expectedCashInDrawerNow, 700);

  // Total across business remains 1000 + 300 = 1300
  assert.equal(summary.consolidatedState.activeOutstandingCash, 1300);
  assert.equal(summary.consolidatedState.expectedCashInDrawerNow, 1300);
  assert.equal(
    summary.perBoxStates[1].currentCycleMovements.some(m => m.kind === 'transfer_out' && m.cashDelta === -400),
    true
  );
  assert.equal(
    summary.perBoxStates[2].currentCycleMovements.some(m => m.kind === 'transfer_in' && m.cashDelta === 400),
    true
  );
});

test('11. Direct drawer expenses deduct only from the targeted cash box drawer while external cash/bank expenses do not', () => {
  const cashBoxes: CashBox[] = [
    {
      id: 1,
      name: 'الرئيسي',
      box_type: 'main',
      opening_balance: 0,
      is_default: true,
      is_active: true,
      created_at: '2026-12-01T08:00:00.000Z',
    },
    {
      id: 2,
      name: 'فرعي',
      box_type: 'sub',
      opening_balance: 0,
      is_default: false,
      is_active: true,
      created_at: '2026-12-01T08:00:00.000Z',
    },
  ];

  const summary = computeEnterpriseCashBoxSummary({
    cashBoxes,
    sales: [
      {
        id: 1,
        customer_id: null,
        total_amount: 2000,
        paid_amount: 2000,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 1,
        created_at: '2026-12-02T09:00:00.000Z',
      },
      {
        id: 2,
        customer_id: null,
        total_amount: 1000,
        paid_amount: 1000,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 2,
        created_at: '2026-12-02T09:00:00.000Z',
      },
    ],
    expenses: [
      {
        id: 1,
        title: 'نثريات من درج الرئيسي',
        category: 'supplies',
        amount: 150,
        date: '2026-12-02',
        payment_method: 'drawer',
        cash_box_id: 1,
        created_at: '2026-12-02T11:00:00.000Z',
      },
      {
        id: 2,
        title: 'مصروف خارجي',
        category: 'other',
        amount: 500,
        date: '2026-12-02',
        payment_method: 'cash',
        cash_box_id: 2,
        created_at: '2026-12-02T11:30:00.000Z',
      },
      {
        id: 3,
        title: 'تحويل بنكي',
        category: 'rent',
        amount: 800,
        date: '2026-12-02',
        payment_method: 'bank',
        cash_box_id: 1,
        created_at: '2026-12-02T12:00:00.000Z',
      },
    ],
    debts: [],
    supplierPayments: [],
    salesSettlements: [],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
  });

  // Main box: 2000 - 150 drawer expense = 1850
  assert.equal(summary.perBoxStates[1].currentCycleDrawerExpensesTotal, 150);
  assert.equal(summary.perBoxStates[1].activeOutstandingCash, 1850);
  assert.equal(summary.perBoxStates[1].expectedCashInDrawerNow, 1850);

  // Sub box: 'cash' (external safe) is informational only -> still 1000 in drawer
  assert.equal(summary.perBoxStates[2].currentCycleDrawerExpensesTotal, 0);
  assert.equal(summary.perBoxStates[2].currentCycleCashExpensesTotal, 500);
  assert.equal(summary.perBoxStates[2].activeOutstandingCash, 1000);
  assert.equal(summary.perBoxStates[2].expectedCashInDrawerNow, 1000);

  // Consolidated: 1850 + 1000 = 2850
  assert.equal(summary.consolidatedState.currentCycleDrawerExpensesTotal, 150);
  assert.equal(summary.consolidatedState.activeOutstandingCash, 2850);
  assert.equal(summary.consolidatedState.expectedCashInDrawerNow, 2850);
});

test('12. computeEnterpriseCashBoxSummary reconciles accurately when boxes settle on different timestamps', () => {
  const cashBoxes: CashBox[] = [
    {
      id: 1,
      name: 'الصندوق الرئيسي',
      box_type: 'main',
      opening_balance: 0,
      is_default: true,
      is_active: true,
      created_at: '2026-12-01T08:00:00.000Z',
    },
    {
      id: 2,
      name: 'صندوق 2',
      box_type: 'sub',
      opening_balance: 0,
      is_default: false,
      is_active: true,
      created_at: '2026-12-01T08:00:00.000Z',
    },
  ];

  const summary = computeEnterpriseCashBoxSummary({
    cashBoxes,
    sales: [
      // Main box: 1000 before settlement, 400 after settlement
      {
        id: 1,
        customer_id: null,
        total_amount: 1000,
        paid_amount: 1000,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 1,
        created_at: '2026-12-01T12:00:00.000Z',
      },
      {
        id: 2,
        customer_id: null,
        total_amount: 400,
        paid_amount: 400,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 1,
        created_at: '2026-12-02T10:00:00.000Z',
      },
      // Sub box: unsettled 600 at 2026-12-01T15:00 (before main box settlement!) + 250 at 2026-12-02T11:00
      {
        id: 3,
        customer_id: null,
        total_amount: 600,
        paid_amount: 600,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 2,
        created_at: '2026-12-01T15:00:00.000Z',
      },
      {
        id: 4,
        customer_id: null,
        total_amount: 250,
        paid_amount: 250,
        payment_status: 'paid',
        payment_type: 'cash',
        cash_box_id: 2,
        created_at: '2026-12-02T11:00:00.000Z',
      },
    ],
    salesSettlements: [
      // Only main box settled at 2026-12-01T20:00 (delivered 900 -> 100 deficit carried)
      {
        id: 1,
        total_sales: 1000,
        delivered_amount: 900,
        opening_float: 0,
        difference: -100,
        cash_box_id: 1,
        created_at: '2026-12-01T20:00:00.000Z',
      },
    ],
    debts: [],
    supplierPayments: [],
    cashWithdrawals: [],
    saleRefunds: [],
    customers: [],
  });

  // Main box: prior deficit 100 + current cycle 400 = 500
  assert.equal(summary.perBoxStates[1].currentCycleCashTotal, 400);
  assert.equal(summary.perBoxStates[1].priorCyclesUnsettledBalance, 100);
  assert.equal(summary.perBoxStates[1].activeOutstandingCash, 500);

  // Sub box (never settled): all 600 + 250 = 850 in its active current cycle!
  assert.equal(summary.perBoxStates[2].lastSettleDate, null);
  assert.equal(summary.perBoxStates[2].currentCycleCashTotal, 850);
  assert.equal(summary.perBoxStates[2].activeOutstandingCash, 850);

  // Consolidated sums per-box independent cycles cleanly: 500 + 850 = 1350
  assert.equal(summary.consolidatedState.currentCycleCashTotal, 400 + 850);
  assert.equal(summary.consolidatedState.priorCyclesUnsettledBalance, 100);
  assert.equal(summary.consolidatedState.activeOutstandingCash, 1350);
  assert.equal(summary.consolidatedState.expectedCashInDrawerNow, 1350);
});
