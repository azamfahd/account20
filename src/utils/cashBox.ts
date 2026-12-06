import type {
  AccountingVoucher,
  AppUser,
  CashBox,
  CashBoxTransfer,
  CashWithdrawal,
  Customer,
  Debt,
  Expense,
  Product,
  Sale,
  SaleRefund,
  SalesSettlement,
  StockAllocation,
  Supplier,
  SupplierPayment,
} from '../db';

export function parseTimestampMs(dateStr?: string | null): number {
  if (!dateStr) return 0;
  const ms = new Date(dateStr).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

export function roundMoney(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Number(val.toFixed(2));
}

/**
 * Exact cash collected at checkout for an invoice (capped at invoice total;
 * any excess overpayment > total_amount is recorded separately in db.debts as type === 'payment').
 */
export function getSaleCheckoutCashPaid(sale: Pick<Sale, 'total_amount' | 'paid_amount' | 'payment_type'>): number {
  const total = Math.max(0, Number(sale.total_amount || 0));
  if (sale.paid_amount !== undefined && sale.paid_amount !== null && !Number.isNaN(Number(sale.paid_amount))) {
    return roundMoney(Math.min(total, Math.max(0, Number(sale.paid_amount))));
  }
  return sale.payment_type === 'cash' ? roundMoney(total) : 0;
}

/**
 * Exact unpaid credit portion created at checkout for an invoice.
 */
export function getSaleCheckoutCreditRemaining(sale: Pick<Sale, 'total_amount' | 'paid_amount' | 'payment_type'>): number {
  const total = Math.max(0, Number(sale.total_amount || 0));
  const paid = getSaleCheckoutCashPaid(sale);
  return roundMoney(Math.max(0, total - paid));
}

/**
 * Cash inflow impact of a customer debt ledger entry.
 */
export function getDebtPaymentCashAmount(debt: Pick<Debt, 'amount' | 'type' | 'is_non_cash'>): number {
  if (debt.type !== 'payment') return 0;
  if (debt.is_non_cash) return 0;
  return roundMoney(Math.max(0, Number(debt.amount || 0)));
}

/**
 * Net sales cash delivered in a settlement (excluding any opening float left/included for shift drawer count).
 */
export function getSettlementNetSalesDelivered(settlement: Pick<SalesSettlement, 'delivered_amount' | 'opening_float'>): number {
  const delivered = Math.max(0, Number(settlement.delivered_amount || 0));
  const openingFloat = Math.max(0, Number(settlement.opening_float || 0));
  return roundMoney(delivered - openingFloat);
}

export type CashBoxMovementKind =
  | 'cash_sale'
  | 'partial_sale'
  | 'credit_sale'
  | 'debt_payment'
  | 'sale_refund'
  | 'supplier_payment'
  | 'withdrawal'
  | 'transfer_in'
  | 'transfer_out'
  | 'drawer_expense'
  | 'voucher_receipt'
  | 'voucher_payment';

export interface CashBoxMovement {
  id: string;
  kind: CashBoxMovementKind;
  timestamp: string;
  title: string;
  subtitle?: string;
  cashDelta: number;      // + adds cash to drawer, - removes cash from drawer, 0 if pure credit
  creditDelta: number;    // + adds credit debt, - reduces credit debt, 0 if pure cash
  totalAmount: number;
  refId?: number;
  cashBoxId?: number;
}

export interface CashBoxStateInput {
  sales: Sale[];
  debts: Debt[];
  supplierPayments: SupplierPayment[];
  salesSettlements: SalesSettlement[];
  cashWithdrawals: CashWithdrawal[];
  saleRefunds: SaleRefund[];
  customers: Customer[];
  suppliers?: Supplier[];
  expenses?: Expense[];
  cashBoxes?: CashBox[];
  cashBoxTransfers?: CashBoxTransfer[];
  vouchers?: AccountingVoucher[];
  cashBoxId?: number | null; // null/undefined = consolidated all boxes
}

export interface CashBoxState {
  cashBoxId: number | null;
  lastSettleDate: string | null;
  lastSettleMs: number;

  // Box opening & inter-box transfers
  boxOpeningBalance: number;
  currentCycleIncomingTransfersTotal: number;
  currentCycleOutgoingTransfersTotal: number;
  currentCycleNetTransfers: number;
  allTimeIncomingTransfersTotal: number;
  allTimeOutgoingTransfersTotal: number;

  // Standalone Accounting Vouchers & Pending Approvals
  currentCycleVoucherReceiptsTotal: number;
  currentCycleVoucherPaymentsTotal: number;
  allTimeVoucherReceiptsTotal: number;
  allTimeVoucherPaymentsTotal: number;
  pendingTransfersCount: number;
  pendingVouchersCount: number;

  // Current cycle sales
  currentCycleSales: Sale[];
  currentCycleCashSales: number;
  currentCycleGrandTotal: number;

  // Current cycle credit & repayments
  currentCycleGrossDebtAdded: number;
  currentCycleDebtPayments: Debt[];
  currentCycleDebtPaymentsTotal: number;
  currentCycleNetDebt: number;       // Math.max(0, grossDebtAdded - debtPayments)
  currentCycleDebtDelta: number;     // Signed: grossDebtAdded - debtPayments
  totalAllCustomersDebt: number;     // Live total positive debt owed by all customers

  // Current cycle refunds / cancellations
  currentCycleRefunds: SaleRefund[];
  currentCycleCancelledCashTotal: number;        // Total cash of sales cancelled during current cycle (for visibility)
  currentCycleCancelledDebtTotal: number;        // Total credit reversed by cancellations during current cycle
  currentCyclePriorCycleCashRefunds: number;     // Cash refunded in current cycle for sales from BEFORE lastSettleDate
  currentCycleExtraCashReversed: number;         // Cash returned from drawer on repaid credit invoices

  // Current cycle supplier payments, withdrawals & drawer expenses
  currentCycleSupplierPayments: SupplierPayment[];
  currentCycleSupplierPaymentsTotal: number;
  currentCycleWithdrawals: CashWithdrawal[];
  currentCycleWithdrawalsTotal: number;
  currentCycleUnpaidWithdrawalsTotal: number;
  allUnpaidWithdrawalsTotal: number;
  currentCycleDrawerExpensesTotal: number; // Operating expenses paid directly from drawer (payment_method === 'drawer')
  allTimeDrawerExpensesTotal: number;
  currentCycleCashExpensesTotal: number;   // Informational: operating expenses marked 'cash' (external safe) in current cycle

  // Totals
  allTimeCashSalesTotal: number;
  allTimeDebtPaymentsTotal: number;
  allTimeExtraCashReversedTotal: number;
  allTimeReceivedCash: number;
  allTimeDeliveredTotal: number;
  allTimeSupplierPaymentsTotal: number;

  // Net cycle cash & outstanding drawer balances
  currentCycleCashInflow: number;        // Gross cash in this cycle (cash sales + debt payments + incoming transfers + direct voucher receipts)
  currentCycleCashTotal: number;         // Net cash added in cycle (- prior refunds - extra reversed - outgoing transfers - drawer expenses - direct voucher payments)
  currentCycleNetCashContribution: number; // currentCycleCashTotal - currentCycleSupplierPaymentsTotal
  priorCyclesUnsettledBalance: number;   // Signed prior-cycle stored/carried balance (incl. opening balance) before current-cycle supplier payments
  grossCashBoxBeforeCycleSuppliers: number; // currentCycleCashTotal + priorCyclesUnsettledBalance === activeOutstandingCash + currentCycleSupplierPaymentsTotal
  priorCyclesUnpaidWithdrawalsTotal: number; // Unpaid withdrawals originating before lastSettleDate
  activeOutstandingCash: number;         // Target cash to settle (net of all settlements & supplier payments)
  expectedCashInDrawerNow: number;       // activeOutstandingCash - currentCycleUnpaidWithdrawalsTotal (actual physical cash expected in drawer)
  carriedForwardDeficit: number;         // Deficit carried forward from prior cycles (Math.max(0, priorCyclesUnsettledBalance))

  // Chronological audit trail for the current cycle
  currentCycleMovements: CashBoxMovement[];
}

export function computeCashBoxState(input: CashBoxStateInput): CashBoxState {
  const {
    sales = [],
    debts = [],
    supplierPayments = [],
    salesSettlements = [],
    cashWithdrawals = [],
    saleRefunds = [],
    customers = [],
    suppliers = [],
    expenses = [],
    cashBoxes = [],
    cashBoxTransfers = [],
    vouchers = [],
    cashBoxId = null,
  } = input;

  const defaultBoxId =
    cashBoxes.find(b => b.is_default && b.id !== undefined)?.id ??
    cashBoxes.find(b => b.box_type === 'main' && b.id !== undefined)?.id ??
    cashBoxes[0]?.id ??
    1;

  const belongsToBox = (recBoxId?: number | null) => {
    if (cashBoxId === null || cashBoxId === undefined) return true;
    return (recBoxId ?? defaultBoxId) === cashBoxId;
  };

  const scopedSales = sales.filter(s => belongsToBox(s.cash_box_id));
  const scopedDebts = debts.filter(d => belongsToBox(d.cash_box_id));
  const scopedSupplierPayments = supplierPayments.filter(p => belongsToBox(p.cash_box_id));
  const scopedSettlements = salesSettlements.filter(s => belongsToBox(s.cash_box_id));
  const scopedWithdrawals = cashWithdrawals.filter(w => belongsToBox(w.cash_box_id));
  const scopedRefunds = saleRefunds.filter(r => belongsToBox(r.cash_box_id));
  const scopedExpenses = expenses.filter(e => belongsToBox(e.cash_box_id));

  // Pending or rejected transfers MUST NOT alter live drawer balances until approved by Owner/Manager
  const approvedTransfers = cashBoxTransfers.filter(
    t => t.approval_status !== 'pending' && t.approval_status !== 'rejected'
  );
  const pendingTransfersCount = cashBoxTransfers.filter(
    t =>
      t.approval_status === 'pending' &&
      (cashBoxId == null || t.from_cash_box_id === cashBoxId || t.to_cash_box_id === cashBoxId)
  ).length;

  const pendingVouchersCount = vouchers.filter(
    v =>
      v.approval_status === 'pending' &&
      (cashBoxId == null || v.cash_box_id === cashBoxId || v.target_cash_box_id === cashBoxId)
  ).length;

  // Standalone direct-cash vouchers (excluding customer/supplier/transfer-linked rows to guarantee ZERO double-counting)
  const directApprovedVouchers = vouchers.filter(
    v => v.affects_cash_box_directly === true && v.approval_status === 'approved'
  );

  const incomingTransfers = cashBoxId == null
    ? approvedTransfers
    : approvedTransfers.filter(t => t.to_cash_box_id === cashBoxId);
  const outgoingTransfers = cashBoxId == null
    ? approvedTransfers
    : approvedTransfers.filter(t => t.from_cash_box_id === cashBoxId);

  const boxOpeningBalance = roundMoney(
    cashBoxes.length > 0
      ? cashBoxes
          .filter(b => cashBoxId == null ? true : b.id === cashBoxId)
          .reduce((sum, b) => sum + Math.max(0, Number(b.opening_balance || 0)), 0)
      : 0
  );

  const sortedSettlements = [...scopedSettlements].sort(
    (a, b) => parseTimestampMs(b.created_at) - parseTimestampMs(a.created_at)
  );
  const lastSettleDate = sortedSettlements[0]?.created_at || null;
  const lastSettleMs = lastSettleDate ? parseTimestampMs(lastSettleDate) : 0;

  const isInCurrentCycle = (dateStr?: string | null) => {
    if (!lastSettleDate) return true;
    return parseTimestampMs(dateStr) > lastSettleMs;
  };

  // Current cycle collections
  const currentCycleSales = scopedSales.filter(s => isInCurrentCycle(s.created_at));
  const currentCycleDebtPayments = scopedDebts.filter(
    d => d.type === 'payment' && !d.is_non_cash && Number(d.amount || 0) > 0 && isInCurrentCycle(d.created_at)
  );
  const currentCycleSupplierPayments = scopedSupplierPayments.filter(
    p => !p.payment_date || isInCurrentCycle(p.payment_date)
  );
  const currentCycleWithdrawals = scopedWithdrawals.filter(w => isInCurrentCycle(w.created_at));
  const currentCycleRefunds = scopedRefunds.filter(r => isInCurrentCycle(r.refunded_at));
  const currentCycleIncomingTransfers = incomingTransfers.filter(t => isInCurrentCycle(t.created_at));
  const currentCycleOutgoingTransfers = outgoingTransfers.filter(t => isInCurrentCycle(t.created_at));
  const currentCycleDrawerExpenses = scopedExpenses.filter(
    e => e.payment_method === 'drawer' && isInCurrentCycle(e.created_at || (e.date ? `${e.date}T12:00:00` : null))
  );

  // Cash & credit from active sales
  const currentCycleCashSales = roundMoney(
    currentCycleSales.reduce((sum, s) => sum + getSaleCheckoutCashPaid(s), 0)
  );
  const currentCycleGrandTotal = roundMoney(
    currentCycleSales.reduce((sum, s) => sum + Math.max(0, Number(s.total_amount || 0)), 0)
  );
  const currentCycleGrossDebtAdded = roundMoney(
    currentCycleSales.reduce((sum, s) => sum + getSaleCheckoutCreditRemaining(s), 0)
  );

  // Debt repayments
  const currentCycleDebtPaymentsTotal = roundMoney(
    currentCycleDebtPayments.reduce((sum, d) => sum + getDebtPaymentCashAmount(d), 0)
  );

  const currentCycleDebtDelta = roundMoney(currentCycleGrossDebtAdded - currentCycleDebtPaymentsTotal);
  const currentCycleNetDebt = roundMoney(Math.max(0, currentCycleDebtDelta));

  const totalAllCustomersDebt = roundMoney(
    customers.reduce((sum, c) => sum + Math.max(0, Number(c.balance || 0)), 0)
  );

  // Refunds in current cycle
  const currentCycleCancelledCashTotal = roundMoney(
    currentCycleRefunds.reduce((sum, r) => sum + Math.max(0, Number(r.refunded_cash_amount || 0)), 0)
  );
  const currentCycleCancelledDebtTotal = roundMoney(
    currentCycleRefunds.reduce((sum, r) => sum + Math.max(0, Number(r.refunded_debt_amount || 0)), 0)
  );
  const currentCyclePriorCycleCashRefunds = roundMoney(
    currentCycleRefunds
      .filter(r => lastSettleDate !== null && parseTimestampMs(r.sale_created_at) <= lastSettleMs)
      .reduce((sum, r) => {
        const deletedRecordCash = Math.max(
          0,
          Number(r.checkout_cash_amount || 0) + Number(r.sale_linked_excess_cash || 0)
        );
        return sum + deletedRecordCash;
      }, 0)
  );
  const currentCycleExtraCashReversed = roundMoney(
    currentCycleRefunds.reduce((sum, r) => sum + Math.max(0, Number(r.extra_cash_reversed || 0)), 0)
  );

  // Transfers & direct drawer expenses
  const currentCycleIncomingTransfersTotal = roundMoney(
    currentCycleIncomingTransfers.reduce((sum, t) => sum + Math.max(0, Number(t.amount || 0)), 0)
  );
  const currentCycleOutgoingTransfersTotal = roundMoney(
    currentCycleOutgoingTransfers.reduce((sum, t) => sum + Math.max(0, Number(t.amount || 0)), 0)
  );
  const currentCycleNetTransfers = roundMoney(
    currentCycleIncomingTransfersTotal - currentCycleOutgoingTransfersTotal
  );

  const allTimeIncomingTransfersTotal = roundMoney(
    incomingTransfers.reduce((sum, t) => sum + Math.max(0, Number(t.amount || 0)), 0)
  );
  const allTimeOutgoingTransfersTotal = roundMoney(
    outgoingTransfers.reduce((sum, t) => sum + Math.max(0, Number(t.amount || 0)), 0)
  );

  const currentCycleDrawerExpensesTotal = roundMoney(
    currentCycleDrawerExpenses.reduce((sum, e) => sum + Math.max(0, Number(e.amount || 0)), 0)
  );
  const allTimeDrawerExpensesTotal = roundMoney(
    scopedExpenses
      .filter(e => e.payment_method === 'drawer')
      .reduce((sum, e) => sum + Math.max(0, Number(e.amount || 0)), 0)
  );

  // Supplier, withdrawal & informational external cash expense totals
  const currentCycleSupplierPaymentsTotal = roundMoney(
    currentCycleSupplierPayments.reduce((sum, p) => sum + Math.max(0, Number(p.amount || 0)), 0)
  );
  const currentCycleWithdrawalsTotal = roundMoney(
    currentCycleWithdrawals.reduce((sum, w) => sum + Math.max(0, Number(w.amount || 0)), 0)
  );
  const currentCycleUnpaidWithdrawalsTotal = roundMoney(
    currentCycleWithdrawals.filter(w => !w.is_repaid).reduce((sum, w) => sum + Math.max(0, Number(w.amount || 0)), 0)
  );
  const allUnpaidWithdrawalsTotal = roundMoney(
    scopedWithdrawals.filter(w => !w.is_repaid).reduce((sum, w) => sum + Math.max(0, Number(w.amount || 0)), 0)
  );
  const currentCycleCashExpensesTotal = roundMoney(
    scopedExpenses
      .filter(e => e.payment_method === 'cash' && isInCurrentCycle(e.created_at || (e.date ? `${e.date}T12:00:00` : null)))
      .reduce((sum, e) => sum + Math.max(0, Number(e.amount || 0)), 0)
  );

  // Direct standalone voucher cash effects (strictly approved & affects_cash_box_directly === true)
  const voucherInflowMatches = (v: AccountingVoucher) => {
    if (v.voucher_type === 'receipt') return belongsToBox(v.cash_box_id);
    if (v.voucher_type === 'payment' && v.target_type === 'cash_box' && v.target_cash_box_id != null) {
      return cashBoxId != null && v.target_cash_box_id === cashBoxId;
    }
    return false;
  };
  const voucherOutflowMatches = (v: AccountingVoucher) => {
    if (v.voucher_type !== 'payment') return false;
    if (v.target_type === 'cash_box' && v.target_cash_box_id != null) {
      return cashBoxId != null && belongsToBox(v.cash_box_id);
    }
    return belongsToBox(v.cash_box_id);
  };

  const allTimeVoucherReceipts = directApprovedVouchers.filter(voucherInflowMatches);
  const allTimeVoucherPayments = directApprovedVouchers.filter(voucherOutflowMatches);
  const currentCycleVoucherReceipts = allTimeVoucherReceipts.filter(v => isInCurrentCycle(v.created_at));
  const currentCycleVoucherPayments = allTimeVoucherPayments.filter(v => isInCurrentCycle(v.created_at));

  const currentCycleVoucherReceiptsTotal = roundMoney(
    currentCycleVoucherReceipts.reduce((sum, v) => sum + Math.max(0, Number(v.amount || 0)), 0)
  );
  const currentCycleVoucherPaymentsTotal = roundMoney(
    currentCycleVoucherPayments.reduce((sum, v) => sum + Math.max(0, Number(v.amount || 0)), 0)
  );
  const allTimeVoucherReceiptsTotal = roundMoney(
    allTimeVoucherReceipts.reduce((sum, v) => sum + Math.max(0, Number(v.amount || 0)), 0)
  );
  const allTimeVoucherPaymentsTotal = roundMoney(
    allTimeVoucherPayments.reduce((sum, v) => sum + Math.max(0, Number(v.amount || 0)), 0)
  );

  // All-time cash reconciliation
  const allTimeCashSalesTotal = roundMoney(
    scopedSales.reduce((sum, s) => sum + getSaleCheckoutCashPaid(s), 0)
  );
  const allTimeDebtPaymentsTotal = roundMoney(
    scopedDebts.reduce((sum, d) => sum + getDebtPaymentCashAmount(d), 0)
  );
  const allTimeExtraCashReversedTotal = roundMoney(
    scopedRefunds.reduce((sum, r) => sum + Math.max(0, Number(r.extra_cash_reversed || 0)), 0)
  );
  const allTimeReceivedCash = roundMoney(
    boxOpeningBalance +
      allTimeCashSalesTotal +
      allTimeDebtPaymentsTotal +
      allTimeIncomingTransfersTotal +
      allTimeVoucherReceiptsTotal -
      allTimeExtraCashReversedTotal -
      allTimeOutgoingTransfersTotal -
      allTimeDrawerExpensesTotal -
      allTimeVoucherPaymentsTotal
  );

  const allTimeDeliveredTotal = roundMoney(
    scopedSettlements.reduce((sum, s) => sum + getSettlementNetSalesDelivered(s), 0)
  );
  const allTimeSupplierPaymentsTotal = roundMoney(
    scopedSupplierPayments.reduce((sum, p) => sum + Math.max(0, Number(p.amount || 0)), 0)
  );

  const currentCycleCashInflow = roundMoney(
    currentCycleCashSales +
      currentCycleDebtPaymentsTotal +
      currentCycleIncomingTransfersTotal +
      currentCycleVoucherReceiptsTotal
  );
  const currentCycleCashTotal = roundMoney(
    currentCycleCashInflow -
      currentCyclePriorCycleCashRefunds -
      currentCycleExtraCashReversed -
      currentCycleOutgoingTransfersTotal -
      currentCycleDrawerExpensesTotal -
      currentCycleVoucherPaymentsTotal
  );
  const currentCycleNetCashContribution = roundMoney(
    currentCycleCashTotal - currentCycleSupplierPaymentsTotal
  );

  const activeOutstandingCash = roundMoney(
    allTimeReceivedCash - allTimeDeliveredTotal - allTimeSupplierPaymentsTotal
  );

  const priorCyclesUnsettledBalance = roundMoney(
    activeOutstandingCash + currentCycleSupplierPaymentsTotal - currentCycleCashTotal
  );

  const grossCashBoxBeforeCycleSuppliers = roundMoney(
    currentCycleCashTotal + priorCyclesUnsettledBalance
  );

  const priorCyclesUnpaidWithdrawalsTotal = roundMoney(
    Math.max(0, allUnpaidWithdrawalsTotal - currentCycleUnpaidWithdrawalsTotal)
  );

  const carriedForwardDeficit = roundMoney(
    Math.max(0, priorCyclesUnsettledBalance)
  );

  const expectedCashInDrawerNow = roundMoney(
    activeOutstandingCash - currentCycleUnpaidWithdrawalsTotal
  );

  // Build current cycle movements log
  const customerNameMap = new Map<number, string>();
  customers.forEach(c => {
    if (c.id !== undefined) customerNameMap.set(c.id, c.name);
  });
  const supplierNameMap = new Map<number, string>();
  suppliers.forEach(s => {
    if (s.id !== undefined) supplierNameMap.set(s.id, s.name);
  });
  const boxNameMap = new Map<number, string>();
  cashBoxes.forEach(b => {
    if (b.id !== undefined) boxNameMap.set(b.id, b.name);
  });

  const movements: CashBoxMovement[] = [];

  for (const s of currentCycleSales) {
    const cashPaid = getSaleCheckoutCashPaid(s);
    const creditLeft = getSaleCheckoutCreditRemaining(s);
    const custName = s.customer_id ? (customerNameMap.get(s.customer_id) || s.customer_name || `عميل #${s.customer_id}`) : 'زبون نقدي عام';

    let kind: CashBoxMovementKind = 'cash_sale';
    let title = `بيع نقدي #${s.id ?? ''}`.trim();
    if (cashPaid > 0 && creditLeft > 0) {
      kind = 'partial_sale';
      title = `بيع دفع جزئي #${s.id ?? ''}`.trim();
    } else if (cashPaid <= 0 && creditLeft > 0) {
      kind = 'credit_sale';
      title = `بيع آجل (دَيْن) #${s.id ?? ''}`.trim();
    }

    movements.push({
      id: `sale-${s.id ?? s.created_at}`,
      kind,
      timestamp: s.created_at,
      title,
      subtitle: `${custName}${s.user_name ? ` • ${s.user_name}` : ''}`,
      cashDelta: cashPaid,
      creditDelta: creditLeft,
      totalAmount: Number(s.total_amount || 0),
      refId: s.id,
      cashBoxId: s.cash_box_id ?? defaultBoxId,
    });
  }

  for (const d of currentCycleDebtPayments) {
    const amt = getDebtPaymentCashAmount(d);
    const custName = customerNameMap.get(d.customer_id) || `عميل #${d.customer_id}`;
    movements.push({
      id: `debt-pay-${d.id ?? d.created_at}`,
      kind: 'debt_payment',
      timestamp: d.created_at,
      title: d.sale_id ? `فائض دفع فاتورة #${d.sale_id}` : 'سداد دَيْن عميل',
      subtitle: custName,
      cashDelta: amt,
      creditDelta: -amt,
      totalAmount: amt,
      refId: d.id,
      cashBoxId: d.cash_box_id ?? defaultBoxId,
    });
  }

  for (const r of currentCycleRefunds) {
    const custName = r.customer_name || (r.customer_id ? customerNameMap.get(r.customer_id) : undefined) || 'زبون نقدي عام';
    movements.push({
      id: `refund-${r.id ?? r.refunded_at}`,
      kind: 'sale_refund',
      timestamp: r.refunded_at,
      title: `إلغاء ومرتجع فاتورة #${r.sale_id}`,
      subtitle: custName,
      cashDelta: -Math.max(0, Number(r.refunded_cash_amount || 0)),
      creditDelta: -Math.max(0, Number(r.refunded_debt_amount || 0)),
      totalAmount: Number(r.total_amount || 0),
      refId: r.sale_id,
      cashBoxId: r.cash_box_id ?? defaultBoxId,
    });
  }

  for (const p of currentCycleSupplierPayments) {
    const amt = Math.max(0, Number(p.amount || 0));
    const suppName = supplierNameMap.get(p.supplier_id) || `مورد #${p.supplier_id}`;
    movements.push({
      id: `supp-pay-${p.id ?? p.payment_date}`,
      kind: 'supplier_payment',
      timestamp: p.payment_date || new Date().toISOString(),
      title: 'دفعة نقدية لمورد',
      subtitle: suppName,
      cashDelta: -amt,
      creditDelta: 0,
      totalAmount: amt,
      refId: p.id,
      cashBoxId: p.cash_box_id ?? defaultBoxId,
    });
  }

  for (const w of currentCycleWithdrawals) {
    const amt = Math.max(0, Number(w.amount || 0));
    movements.push({
      id: `withdraw-${w.id ?? w.created_at}`,
      kind: 'withdrawal',
      timestamp: w.created_at,
      title: w.is_repaid ? 'سحب من الدرج (تم إرجاعه)' : 'سحب / سلفة من الدرج',
      subtitle: `${w.by_whom || 'أمين الصندوق'}${w.reason ? ` — ${w.reason}` : ''}`,
      cashDelta: w.is_repaid ? 0 : -amt,
      creditDelta: 0,
      totalAmount: amt,
      refId: w.id,
      cashBoxId: w.cash_box_id ?? defaultBoxId,
    });
  }

  for (const e of currentCycleDrawerExpenses) {
    const amt = Math.max(0, Number(e.amount || 0));
    movements.push({
      id: `drawer-exp-${e.id ?? e.created_at}`,
      kind: 'drawer_expense',
      timestamp: e.created_at || (e.date ? `${e.date}T12:00:00` : new Date().toISOString()),
      title: `مصروف من الدرج: ${e.title}`,
      subtitle: e.notes || 'صرف مباشر من درج الصندوق',
      cashDelta: -amt,
      creditDelta: 0,
      totalAmount: amt,
      refId: e.id,
      cashBoxId: e.cash_box_id ?? defaultBoxId,
    });
  }

  if (cashBoxId == null) {
    for (const t of currentCycleIncomingTransfers) {
      const amt = Math.max(0, Number(t.amount || 0));
      const fromName = boxNameMap.get(t.from_cash_box_id) || `صندوق #${t.from_cash_box_id}`;
      const toName = boxNameMap.get(t.to_cash_box_id) || `صندوق #${t.to_cash_box_id}`;
      movements.push({
        id: `xfer-${t.id ?? t.created_at}`,
        kind: 'transfer_in',
        timestamp: t.created_at,
        title: `تحويل داخلي: ${fromName} ← ${toName}`,
        subtitle: t.notes || (t.created_by ? `بواسطة: ${t.created_by}` : 'تحويل بين الصناديق'),
        cashDelta: 0,
        creditDelta: 0,
        totalAmount: amt,
        refId: t.id,
        cashBoxId: t.to_cash_box_id,
      });
    }
  } else {
    for (const t of currentCycleIncomingTransfers) {
      const amt = Math.max(0, Number(t.amount || 0));
      const fromName = boxNameMap.get(t.from_cash_box_id) || `صندوق #${t.from_cash_box_id}`;
      movements.push({
        id: `xfer-in-${t.id ?? t.created_at}`,
        kind: 'transfer_in',
        timestamp: t.created_at,
        title: `تحويل وارد من: ${fromName}`,
        subtitle: t.notes || (t.created_by ? `بواسطة: ${t.created_by}` : undefined),
        cashDelta: amt,
        creditDelta: 0,
        totalAmount: amt,
        refId: t.id,
        cashBoxId: t.to_cash_box_id,
      });
    }
    for (const t of currentCycleOutgoingTransfers) {
      const amt = Math.max(0, Number(t.amount || 0));
      const toName = boxNameMap.get(t.to_cash_box_id) || `صندوق #${t.to_cash_box_id}`;
      movements.push({
        id: `xfer-out-${t.id ?? t.created_at}`,
        kind: 'transfer_out',
        timestamp: t.created_at,
        title: `تحويل صادر إلى: ${toName}`,
        subtitle: t.notes || (t.created_by ? `بواسطة: ${t.created_by}` : undefined),
        cashDelta: -amt,
        creditDelta: 0,
        totalAmount: amt,
        refId: t.id,
        cashBoxId: t.from_cash_box_id,
      });
    }
  }

  for (const v of currentCycleVoucherReceipts) {
    const amt = Math.max(0, Number(v.amount || 0));
    movements.push({
      id: `vch-in-${v.id ?? v.voucher_number}`,
      kind: 'voucher_receipt',
      timestamp: v.created_at,
      title: `سند قبض #${v.voucher_number}`,
      subtitle: `${v.party_name}${v.notes ? ` — ${v.notes}` : ''}`,
      cashDelta: amt,
      creditDelta: 0,
      totalAmount: amt,
      refId: v.id,
      cashBoxId: v.target_cash_box_id ?? v.cash_box_id,
    });
  }

  for (const v of currentCycleVoucherPayments) {
    const amt = Math.max(0, Number(v.amount || 0));
    const targetDesc =
      v.target_type === 'salary'
        ? 'صرف راتب'
        : v.target_type === 'cash_box'
        ? 'تمويل/توريد صندوق'
        : v.target_type === 'expense'
        ? 'سند صرف مصروف'
        : 'سند صرف نقدي';
    movements.push({
      id: `vch-out-${v.id ?? v.voucher_number}`,
      kind: 'voucher_payment',
      timestamp: v.created_at,
      title: `${targetDesc} #${v.voucher_number}`,
      subtitle: `${v.party_name}${v.notes ? ` — ${v.notes}` : ''}`,
      cashDelta: -amt,
      creditDelta: 0,
      totalAmount: amt,
      refId: v.id,
      cashBoxId: v.cash_box_id,
    });
  }

  movements.sort((a, b) => parseTimestampMs(b.timestamp) - parseTimestampMs(a.timestamp));

  return {
    cashBoxId,
    lastSettleDate,
    lastSettleMs,
    boxOpeningBalance,
    currentCycleIncomingTransfersTotal,
    currentCycleOutgoingTransfersTotal,
    currentCycleNetTransfers,
    allTimeIncomingTransfersTotal,
    allTimeOutgoingTransfersTotal,
    currentCycleVoucherReceiptsTotal,
    currentCycleVoucherPaymentsTotal,
    allTimeVoucherReceiptsTotal,
    allTimeVoucherPaymentsTotal,
    pendingTransfersCount,
    pendingVouchersCount,
    currentCycleSales,
    currentCycleCashSales,
    currentCycleGrandTotal,
    currentCycleGrossDebtAdded,
    currentCycleDebtPayments,
    currentCycleDebtPaymentsTotal,
    currentCycleNetDebt,
    currentCycleDebtDelta,
    totalAllCustomersDebt,
    currentCycleRefunds,
    currentCycleCancelledCashTotal,
    currentCycleCancelledDebtTotal,
    currentCyclePriorCycleCashRefunds,
    currentCycleExtraCashReversed,
    currentCycleSupplierPayments,
    currentCycleSupplierPaymentsTotal,
    currentCycleWithdrawals,
    currentCycleWithdrawalsTotal,
    currentCycleUnpaidWithdrawalsTotal,
    allUnpaidWithdrawalsTotal,
    currentCycleDrawerExpensesTotal,
    allTimeDrawerExpensesTotal,
    currentCycleCashExpensesTotal,
    allTimeCashSalesTotal,
    allTimeDebtPaymentsTotal,
    allTimeExtraCashReversedTotal,
    allTimeReceivedCash,
    allTimeDeliveredTotal,
    allTimeSupplierPaymentsTotal,
    currentCycleCashInflow,
    currentCycleCashTotal,
    currentCycleNetCashContribution,
    priorCyclesUnsettledBalance,
    grossCashBoxBeforeCycleSuppliers,
    priorCyclesUnpaidWithdrawalsTotal,
    activeOutstandingCash,
    expectedCashInDrawerNow,
    carriedForwardDeficit,
    currentCycleMovements: movements,
  };
}

export interface EnterpriseCashBoxSummary {
  perBoxStates: Record<number, CashBoxState>;
  consolidatedState: CashBoxState;
}

export function computeEnterpriseCashBoxSummary(
  input: Omit<CashBoxStateInput, 'cashBoxId'>
): EnterpriseCashBoxSummary {
  const boxes = input.cashBoxes || [];
  const perBoxStates: Record<number, CashBoxState> = {};

  if (boxes.length === 0) {
    const single = computeCashBoxState({ ...input, cashBoxId: null });
    return { perBoxStates: { 1: single }, consolidatedState: single };
  }

  for (const box of boxes) {
    if (box.id === undefined) continue;
    perBoxStates[box.id] = computeCashBoxState({ ...input, cashBoxId: box.id });
  }

  const baseConsolidated = computeCashBoxState({ ...input, cashBoxId: null });
  const boxList = Object.values(perBoxStates);

  if (boxList.length <= 1) {
    return { perBoxStates, consolidatedState: baseConsolidated };
  }

  // Exact sum of independent per-box cycles so mixed settlement schedules reconcile cleanly
  const sumField = (picker: (s: CashBoxState) => number) =>
    roundMoney(boxList.reduce((acc, s) => acc + picker(s), 0));

  const currentCycleCashSales = sumField(s => s.currentCycleCashSales);
  const currentCycleGrandTotal = sumField(s => s.currentCycleGrandTotal);
  const currentCycleGrossDebtAdded = sumField(s => s.currentCycleGrossDebtAdded);
  const currentCycleDebtPaymentsTotal = sumField(s => s.currentCycleDebtPaymentsTotal);
  const currentCycleDebtDelta = roundMoney(currentCycleGrossDebtAdded - currentCycleDebtPaymentsTotal);
  const currentCycleNetDebt = roundMoney(Math.max(0, currentCycleDebtDelta));
  const currentCycleSupplierPaymentsTotal = sumField(s => s.currentCycleSupplierPaymentsTotal);
  const currentCycleWithdrawalsTotal = sumField(s => s.currentCycleWithdrawalsTotal);
  const currentCycleUnpaidWithdrawalsTotal = sumField(s => s.currentCycleUnpaidWithdrawalsTotal);
  const currentCycleDrawerExpensesTotal = sumField(s => s.currentCycleDrawerExpensesTotal);
  const currentCycleCashExpensesTotal = sumField(s => s.currentCycleCashExpensesTotal);
  const currentCycleVoucherReceiptsTotal = sumField(s => s.currentCycleVoucherReceiptsTotal);
  const currentCycleVoucherPaymentsTotal = sumField(s => s.currentCycleVoucherPaymentsTotal);
  const currentCycleCashTotal = sumField(s => s.currentCycleCashTotal);
  const activeOutstandingCash = sumField(s => s.activeOutstandingCash);
  const priorCyclesUnsettledBalance = sumField(s => s.priorCyclesUnsettledBalance);
  const grossCashBoxBeforeCycleSuppliers = sumField(s => s.grossCashBoxBeforeCycleSuppliers);
  const expectedCashInDrawerNow = sumField(s => s.expectedCashInDrawerNow);
  const carriedForwardDeficit = roundMoney(Math.max(0, priorCyclesUnsettledBalance));

  const consolidatedState: CashBoxState = {
    ...baseConsolidated,
    currentCycleCashSales,
    currentCycleGrandTotal,
    currentCycleGrossDebtAdded,
    currentCycleDebtPaymentsTotal,
    currentCycleDebtDelta,
    currentCycleNetDebt,
    currentCycleSupplierPaymentsTotal,
    currentCycleWithdrawalsTotal,
    currentCycleUnpaidWithdrawalsTotal,
    currentCycleDrawerExpensesTotal,
    currentCycleCashExpensesTotal,
    currentCycleVoucherReceiptsTotal,
    currentCycleVoucherPaymentsTotal,
    currentCycleCashTotal,
    currentCycleNetCashContribution: roundMoney(currentCycleCashTotal - currentCycleSupplierPaymentsTotal),
    priorCyclesUnsettledBalance,
    grossCashBoxBeforeCycleSuppliers,
    activeOutstandingCash,
    expectedCashInDrawerNow,
    carriedForwardDeficit,
  };

  return { perBoxStates, consolidatedState };
}

export interface CeilingCheckResult {
  allowed: boolean;
  ceiling: number | null;
  used: number;
  projected: number;
  remaining: number | null;
  exceededBy: number;
}

export function checkUserSalesCeilingStatus(params: {
  user?: AppUser | null;
  userCurrentCycleSalesTotal: number;
  newSaleAmount: number;
  cashBoxes?: CashBox[];
}): CeilingCheckResult {
  const { user, userCurrentCycleSalesTotal, newSaleAmount, cashBoxes = [] } = params;
  if (!user || user.role === 'admin') {
    return { allowed: true, ceiling: null, used: userCurrentCycleSalesTotal, projected: userCurrentCycleSalesTotal + newSaleAmount, remaining: null, exceededBy: 0 };
  }
  const assignedBox = user.assigned_cash_box_id != null
    ? cashBoxes.find(b => b.id === user.assigned_cash_box_id)
    : undefined;
  const rawCeiling = user.assigned_sales_ceiling ?? assignedBox?.sales_ceiling ?? null;
  if (rawCeiling == null || rawCeiling <= 0) {
    return { allowed: true, ceiling: null, used: userCurrentCycleSalesTotal, projected: userCurrentCycleSalesTotal + newSaleAmount, remaining: null, exceededBy: 0 };
  }
  const ceiling = roundMoney(rawCeiling);
  const used = roundMoney(Math.max(0, userCurrentCycleSalesTotal));
  const projected = roundMoney(used + Math.max(0, newSaleAmount));
  const remaining = roundMoney(Math.max(0, ceiling - used));
  const exceededBy = roundMoney(Math.max(0, projected - ceiling));
  return {
    allowed: projected <= ceiling + 0.001,
    ceiling,
    used,
    projected,
    remaining,
    exceededBy,
  };
}

export function checkUserRemittanceCeilingStatus(params: {
  user?: AppUser | null;
  currentBoxBalance: number;
  newAmount?: number;
  cashBoxes?: CashBox[];
}): CeilingCheckResult {
  const { user, currentBoxBalance, newAmount = 0, cashBoxes = [] } = params;
  if (!user || user.role === 'admin') {
    return { allowed: true, ceiling: null, used: currentBoxBalance, projected: currentBoxBalance + newAmount, remaining: null, exceededBy: 0 };
  }
  const assignedBox = user.assigned_cash_box_id != null
    ? cashBoxes.find(b => b.id === user.assigned_cash_box_id)
    : undefined;
  const rawCeiling = user.assigned_remittance_ceiling ?? assignedBox?.remittance_ceiling ?? null;
  if (rawCeiling == null || rawCeiling <= 0) {
    return { allowed: true, ceiling: null, used: currentBoxBalance, projected: currentBoxBalance + newAmount, remaining: null, exceededBy: 0 };
  }
  const ceiling = roundMoney(rawCeiling);
  const used = roundMoney(Math.max(0, currentBoxBalance));
  const projected = roundMoney(used + Math.max(0, newAmount));
  const remaining = roundMoney(Math.max(0, ceiling - used));
  const exceededBy = roundMoney(Math.max(0, projected - ceiling));
  return {
    allowed: projected <= ceiling + 0.001,
    ceiling,
    used,
    projected,
    remaining,
    exceededBy,
  };
}

export function getUserProductStockLimit(params: {
  user?: AppUser | null;
  product: Pick<Product, 'id' | 'stock_quantity'>;
  allocations?: StockAllocation[];
}): number {
  const { user, product, allocations = [] } = params;
  const mainStock = Math.max(0, Number(product.stock_quantity || 0));
  if (!user || user.role === 'admin' || !user.offline_stock_only || user.id == null || product.id == null) {
    return mainStock;
  }
  const alloc = allocations.find(a => a.user_id === user.id && a.product_id === product.id);
  return Math.max(0, Number(alloc?.allocated_quantity || 0));
}
