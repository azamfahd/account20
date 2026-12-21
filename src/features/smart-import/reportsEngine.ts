import type {
  Product,
  Customer,
  Supplier,
  SupplierPayment,
  Sale,
  SaleItem,
  Debt,
  InventoryLog,
  SalesSettlement,
  SaleRefund,
  CashWithdrawal,
  Expense,
  CashBox,
  CashBoxTransfer,
  AccountingVoucher,
} from '../../db';
import { getLocalDateString } from '../../utils/sanitize';

export type ReportCategory = 'customers' | 'sales' | 'inventory' | 'suppliers' | 'treasury';
export type DatePreset = 'all' | 'today' | '7d' | 'month' | 'custom';
export type CustomersSubMode = 'summary' | 'statement';
export type InventorySubMode = 'stock' | 'movements';
export type SuppliersSubMode = 'summary' | 'statement';
export type TreasurySubMode = 'expenses' | 'settlements' | 'withdrawals' | 'transfers' | 'vouchers';

export interface ReportColumn {
  key: string;
  label: string;
  align?: 'right' | 'center' | 'left';
  isNumeric?: boolean;
}

export interface ReportKpi {
  label: string;
  value: string;
  tone?: 'emerald' | 'slate' | 'rose' | 'amber' | 'indigo' | 'blue';
}

export type ReportCellValue = string | number;

export interface ReportDataset {
  category: ReportCategory;
  title: string;
  subtitle: string;
  periodLabel: string;
  storeName: string;
  generatedAt: string;
  currency: string;
  kpis: ReportKpi[];
  columns: ReportColumn[];
  rows: Array<Record<string, ReportCellValue>>;
  footerTotals?: Record<string, ReportCellValue>;
  sheetName: string;
  filePrefix: string;
}

export interface DateRangeResolved {
  startMs: number | null;
  endMs: number | null;
  label: string;
}

export interface ReportFilterOptions {
  storeName: string;
  currency: string;
  datePreset: DatePreset;
  dateFrom?: string;
  dateTo?: string;
  searchQuery?: string;
  selectedCustomerId?: number | 'all';
  onlyDebtors?: boolean;
  customersSubMode?: CustomersSubMode;
  salesPaymentType?: 'all' | 'cash' | 'debt';
  selectedCashBoxId?: number | 'all';
  inventorySubMode?: InventorySubMode;
  inventoryStatusFilter?: 'all' | 'low' | 'expiring';
  inventoryCategoryFilter?: string;
  suppliersSubMode?: SuppliersSubMode;
  selectedSupplierId?: number | 'all';
  onlyPayableSuppliers?: boolean;
  treasurySubMode?: TreasurySubMode;
  expenseCategoryFilter?: string;
  withdrawalStatusFilter?: 'all' | 'unpaid' | 'paid';
}

export interface RawAccountingData {
  customers: Customer[];
  debts: Debt[];
  sales: Sale[];
  saleItems: SaleItem[];
  saleRefunds: SaleRefund[];
  products: Product[];
  inventoryLogs: InventoryLog[];
  suppliers: Supplier[];
  supplierPayments: SupplierPayment[];
  expenses: Expense[];
  cashBoxes: CashBox[];
  salesSettlements: SalesSettlement[];
  cashWithdrawals: CashWithdrawal[];
  cashBoxTransfers: CashBoxTransfer[];
  vouchers: AccountingVoucher[];
}

function roundMoney(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function fmtNum(n: number): string {
  const safe = roundMoney(n);
  return Number.isInteger(safe)
    ? safe.toLocaleString('en-US')
    : safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtMoney(n: number, currency: string): string {
  return `${fmtNum(n)} ${currency}`.trim();
}

function parseLocalDayBoundary(dateStr: string, endOfDay: boolean): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return null;
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const dt = endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
  const ms = dt.getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function parseRecordTimestamp(val?: string | null): number | null {
  if (!val) return null;
  const trimmed = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return parseLocalDayBoundary(trimmed, false);
  }
  const ms = new Date(trimmed).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function formatDisplayDate(val?: string | null): string {
  if (!val) return '—';
  const trimmed = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const d = new Date(trimmed);
  if (!Number.isFinite(d.getTime())) return trimmed;
  return getLocalDateString(d);
}

export function resolveDateRange(
  preset: DatePreset,
  dateFrom?: string,
  dateTo?: string,
  now: Date = new Date()
): DateRangeResolved {
  const todayStr = getLocalDateString(now);

  if (preset === 'all') {
    return { startMs: null, endMs: null, label: 'جميع الفترات' };
  }
  if (preset === 'today') {
    return {
      startMs: parseLocalDayBoundary(todayStr, false),
      endMs: parseLocalDayBoundary(todayStr, true),
      label: `اليوم (${todayStr})`,
    };
  }
  if (preset === '7d') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
    const startStr = getLocalDateString(start);
    return {
      startMs: start.getTime(),
      endMs: parseLocalDayBoundary(todayStr, true),
      label: `آخر 7 أيام (${startStr} إلى ${todayStr})`,
    };
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const startStr = getLocalDateString(start);
    return {
      startMs: start.getTime(),
      endMs: parseLocalDayBoundary(todayStr, true),
      label: `هذا الشهر (${startStr} إلى ${todayStr})`,
    };
  }
  // custom
  const startMs = dateFrom ? parseLocalDayBoundary(dateFrom, false) : null;
  const endMs = dateTo ? parseLocalDayBoundary(dateTo, true) : null;
  let label = 'فترة مخصصة';
  if (dateFrom && dateTo) label = `من ${dateFrom} إلى ${dateTo}`;
  else if (dateFrom) label = `من ${dateFrom}`;
  else if (dateTo) label = `حتى ${dateTo}`;
  return { startMs, endMs, label };
}

export function isInDateRange(val: string | null | undefined, range: DateRangeResolved): boolean {
  if (range.startMs === null && range.endMs === null) return true;
  const ms = parseRecordTimestamp(val);
  if (ms === null) return false;
  if (range.startMs !== null && ms < range.startMs) return false;
  if (range.endMs !== null && ms > range.endMs) return false;
  return true;
}

function makeGeneratedAtLabel(now: Date = new Date()): string {
  return `${getLocalDateString(now)} ${now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

function matchesSearch(q: string, values: Array<string | number | null | undefined>): boolean {
  if (!q) return true;
  return values.some((v) => v != null && String(v).toLowerCase().includes(q));
}

function sanitizeFileSegment(raw: string): string {
  const cleaned = String(raw || 'report')
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return cleaned || 'report';
}

function buildBoxNameMap(cashBoxes: CashBox[]): Map<number, string> {
  const m = new Map<number, string>();
  for (const b of cashBoxes) {
    if (b.id != null) m.set(b.id, b.name);
  }
  return m;
}

function buildProductMap(products: Product[]): Map<number, Product> {
  const m = new Map<number, Product>();
  for (const p of products) {
    if (p.id != null) m.set(p.id, p);
  }
  return m;
}

function buildCustomerMap(customers: Customer[]): Map<number, Customer> {
  const m = new Map<number, Customer>();
  for (const c of customers) {
    if (c.id != null) m.set(c.id, c);
  }
  return m;
}

function buildSupplierMap(suppliers: Supplier[]): Map<number, Supplier> {
  const m = new Map<number, Supplier>();
  for (const s of suppliers) {
    if (s.id != null) m.set(s.id, s);
  }
  return m;
}

const EXPENSE_CATEGORY_LABELS: Record<string, string> = {
  rent: 'إيجار',
  electricity: 'كهرباء ومرافق',
  salaries: 'رواتب وأجور',
  maintenance: 'صيانة',
  supplies: 'مستلزمات تشغيل',
  transport: 'نقل ومواصلات',
  other: 'أخرى',
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'نقداً',
  drawer: 'من الصندوق',
  bank: 'تحويل بنكي',
  other: 'أخرى',
};

const VOUCHER_TYPE_LABELS: Record<string, string> = {
  receipt: 'سند قبض',
  payment: 'سند صرف',
  expense: 'سند مصروف',
  transfer: 'سند تحويل',
  journal: 'قيد يومية',
};

const APPROVAL_STATUS_LABELS: Record<string, string> = {
  approved: 'معتمد',
  pending: 'قيد الاعتماد',
  rejected: 'مرفوض',
};

export function buildCustomersReport(
  data: RawAccountingData,
  opts: ReportFilterOptions,
  range: DateRangeResolved,
  generatedAt: string
): ReportDataset {
  const q = (opts.searchQuery || '').trim().toLowerCase();
  const mode = opts.customersSubMode || 'summary';
  const currency = opts.currency || '';

  // Statement for a single selected customer
  if (mode === 'statement' && opts.selectedCustomerId && opts.selectedCustomerId !== 'all') {
    const target = data.customers.find((c) => c.id === opts.selectedCustomerId);
    const customerName = target?.name || 'عميل غير محدد';
    const allCustomerDebts = data.debts
      .filter((d) => d.customer_id === opts.selectedCustomerId)
      .sort((a, b) => (parseRecordTimestamp(a.created_at) ?? 0) - (parseRecordTimestamp(b.created_at) ?? 0));

    // Calculate opening balance accurately relative to stored customer balance
    // If transactions exist, derive prior delta strictly from entries before range.startMs
    const currentCustomerBal = roundMoney(target?.balance ?? 0);
    let openingBalance = 0;
    const totalSignedAll = allCustomerDebts.reduce(
      (sum, d) => sum + (d.type === 'purchase' ? Number(d.amount) || 0 : -(Number(d.amount) || 0)),
      0
    );
    const baselineAdjustment = roundMoney(currentCustomerBal - totalSignedAll);

    if (range.startMs !== null) {
      const priorSigned = allCustomerDebts
        .filter((d) => {
          const ts = parseRecordTimestamp(d.created_at);
          return ts !== null && ts < range.startMs!;
        })
        .reduce(
          (sum, d) => sum + (d.type === 'purchase' ? Number(d.amount) || 0 : -(Number(d.amount) || 0)),
          0
        );
      openingBalance = roundMoney(baselineAdjustment + priorSigned);
    } else {
      openingBalance = baselineAdjustment;
    }

    const periodDebts = allCustomerDebts.filter((d) => isInDateRange(d.created_at, range));
    const boxMap = buildBoxNameMap(data.cashBoxes);

    let running = openingBalance;
    let totalDebit = 0;
    let totalCredit = 0;
    const rows: Array<Record<string, ReportCellValue>> = [];

    if (openingBalance !== 0 || periodDebts.length === 0) {
      rows.push({
        date: opts.dateFrom || '—',
        type: 'رصيد افتتاحي',
        notes: 'الرصيد السابق قبل بداية الفترة المحددة',
        cashBox: '—',
        debit: openingBalance > 0 ? openingBalance : 0,
        credit: openingBalance < 0 ? Math.abs(openingBalance) : 0,
        balance: openingBalance,
      });
    }

    for (const d of periodDebts) {
      const amt = roundMoney(Number(d.amount) || 0);
      const debit = d.type === 'purchase' ? amt : 0;
      const credit = d.type === 'payment' ? amt : 0;
      totalDebit = roundMoney(totalDebit + debit);
      totalCredit = roundMoney(totalCredit + credit);
      running = roundMoney(running + debit - credit);

      const typeLabel = d.type === 'purchase' ? 'شراء / دين (مدين)' : 'سداد / قبض (دائن)';
      const cashBox = d.cash_box_id ? boxMap.get(d.cash_box_id) || '—' : '—';
      if (!matchesSearch(q, [typeLabel, d.notes, cashBox, d.sale_id, amt])) continue;

      rows.push({
        date: formatDisplayDate(d.created_at),
        type: typeLabel,
        notes: d.notes || (d.sale_id ? `فاتورة رقم #${d.sale_id}` : '—'),
        cashBox,
        debit,
        credit,
        balance: running,
      });
    }

    return {
      category: 'customers',
      title: `كشف حساب عميل: ${customerName}`,
      subtitle: target?.phone ? `هاتف: ${target.phone}` : 'كشف حساب تفصيلي بالرصيد التراكمي',
      periodLabel: range.label,
      storeName: opts.storeName,
      generatedAt,
      currency,
      kpis: [
        { label: 'الرصيد الافتتاحي', value: fmtMoney(openingBalance, currency), tone: 'slate' },
        { label: 'إجمالي المشتريات / الدين', value: fmtMoney(totalDebit, currency), tone: 'rose' },
        { label: 'إجمالي السدادات', value: fmtMoney(totalCredit, currency), tone: 'emerald' },
        { label: 'الرصيد الختامي', value: fmtMoney(running, currency), tone: running > 0 ? 'amber' : 'emerald' },
      ],
      columns: [
        { key: 'date', label: 'التاريخ', align: 'center' },
        { key: 'type', label: 'نوع الحركة', align: 'right' },
        { key: 'notes', label: 'البيان / المرجع', align: 'right' },
        { key: 'cashBox', label: 'الصندوق', align: 'center' },
        { key: 'debit', label: 'مدين (عليه)', align: 'left', isNumeric: true },
        { key: 'credit', label: 'دائن (له/سداد)', align: 'left', isNumeric: true },
        { key: 'balance', label: 'الرصيد التراكمي', align: 'left', isNumeric: true },
      ],
      rows,
      footerTotals: {
        date: 'الإجمالي',
        type: `${periodDebts.length} حركة`,
        notes: '',
        cashBox: '',
        debit: totalDebit,
        credit: totalCredit,
        balance: running,
      },
      sheetName: 'كشف_حساب_عميل',
      filePrefix: `كشف_حساب_${sanitizeFileSegment(customerName)}`,
    };
  }

  // Summary for all customers
  const periodDebtsByCustomer = new Map<number, { purchased: number; paid: number; count: number }>();
  for (const d of data.debts) {
    if (!isInDateRange(d.created_at, range)) continue;
    const prev = periodDebtsByCustomer.get(d.customer_id) || { purchased: 0, paid: 0, count: 0 };
    if (d.type === 'purchase') prev.purchased = roundMoney(prev.purchased + (Number(d.amount) || 0));
    else prev.paid = roundMoney(prev.paid + (Number(d.amount) || 0));
    prev.count += 1;
    periodDebtsByCustomer.set(d.customer_id, prev);
  }

  let filteredCustomers = data.customers.filter((c) => {
    if (opts.onlyDebtors && (Number(c.balance) || 0) <= 0) return false;
    return matchesSearch(q, [c.name, c.phone, c.address, c.notes]);
  });

  filteredCustomers = [...filteredCustomers].sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0));

  let totalBalance = 0;
  let totalPurchased = 0;
  let totalPaid = 0;
  let debtorsCount = 0;

  const rows = filteredCustomers.map((c) => {
    const bal = roundMoney(Number(c.balance) || 0);
    const stat = (c.id != null ? periodDebtsByCustomer.get(c.id) : undefined) || { purchased: 0, paid: 0, count: 0 };
    totalBalance = roundMoney(totalBalance + bal);
    totalPurchased = roundMoney(totalPurchased + stat.purchased);
    totalPaid = roundMoney(totalPaid + stat.paid);
    if (bal > 0) debtorsCount += 1;

    return {
      name: c.name,
      phone: c.phone || '—',
      purchased: stat.purchased,
      paid: stat.paid,
      movementsCount: stat.count,
      balance: bal,
      notes: c.notes || '—',
    };
  });

  return {
    category: 'customers',
    title: opts.onlyDebtors ? 'تقرير العملاء المدينين فقط' : 'تقرير أرصدة وديون العملاء الشامل',
    subtitle: `إجمالي السجلات المعروضة: ${rows.length} عميل`,
    periodLabel: range.label,
    storeName: opts.storeName,
    generatedAt,
    currency,
    kpis: [
      { label: 'إجمالي الديون الحالية', value: fmtMoney(totalBalance, currency), tone: 'rose' },
      { label: 'العملاء المدينون', value: `${debtorsCount} / ${rows.length}`, tone: 'amber' },
      { label: 'مشتريات/ديون الفترة', value: fmtMoney(totalPurchased, currency), tone: 'indigo' },
      { label: 'سدادات الفترة', value: fmtMoney(totalPaid, currency), tone: 'emerald' },
    ],
    columns: [
      { key: 'name', label: 'اسم العميل', align: 'right' },
      { key: 'phone', label: 'رقم الهاتف', align: 'center' },
      { key: 'purchased', label: 'دين الفترة', align: 'left', isNumeric: true },
      { key: 'paid', label: 'سداد الفترة', align: 'left', isNumeric: true },
      { key: 'movementsCount', label: 'عدد الحركات', align: 'center', isNumeric: true },
      { key: 'balance', label: 'الرصيد الحالي', align: 'left', isNumeric: true },
      { key: 'notes', label: 'ملاحظات', align: 'right' },
    ],
    rows,
    footerTotals: {
      name: 'الإجمالي العام',
      phone: `${rows.length} عميل`,
      purchased: totalPurchased,
      paid: totalPaid,
      movementsCount: rows.reduce((s, r) => s + Number(r.movementsCount || 0), 0),
      balance: totalBalance,
      notes: '',
    },
    sheetName: 'العملاء_والديون',
    filePrefix: opts.onlyDebtors ? 'تقرير_العملاء_المدينين' : 'تقرير_العملاء_والديون',
  };
}

export function buildSalesReport(
  data: RawAccountingData,
  opts: ReportFilterOptions,
  range: DateRangeResolved,
  generatedAt: string
): ReportDataset {
  const q = (opts.searchQuery || '').trim().toLowerCase();
  const currency = opts.currency || '';
  const boxMap = buildBoxNameMap(data.cashBoxes);
  const prodMap = buildProductMap(data.products);
  const custMap = buildCustomerMap(data.customers);

  // Build COGS map per sale_id from saleItems + product cost_price
  const cogsBySaleId = new Map<number, number>();
  for (const item of data.saleItems) {
    const prod = prodMap.get(item.product_id);
    const cost = Number(prod?.cost_price) || 0;
    const itemCost = cost * (Number(item.quantity) || 0);
    cogsBySaleId.set(item.sale_id, roundMoney((cogsBySaleId.get(item.sale_id) || 0) + itemCost));
  }

  // Track refunds separately in the same date range (no double-counting)
  const periodRefunds = data.saleRefunds.filter((r) => {
    if (opts.selectedCashBoxId && opts.selectedCashBoxId !== 'all' && r.cash_box_id !== opts.selectedCashBoxId) {
      return false;
    }
    return isInDateRange(r.refunded_at, range);
  });
  const totalRefundedAmount = roundMoney(
    periodRefunds.reduce((s, r) => s + (Number(r.total_amount) || 0), 0)
  );

  const filteredSales = data.sales
    .filter((s) => {
      if (!isInDateRange(s.created_at, range)) return false;
      if (opts.salesPaymentType && opts.salesPaymentType !== 'all' && s.payment_type !== opts.salesPaymentType) {
        return false;
      }
      if (opts.selectedCashBoxId && opts.selectedCashBoxId !== 'all' && s.cash_box_id !== opts.selectedCashBoxId) {
        return false;
      }
      const customerName = s.customer_name || (s.customer_id != null ? custMap.get(s.customer_id)?.name : '') || 'عميل نقدي';
      const boxName = s.cash_box_id != null ? boxMap.get(s.cash_box_id) || '' : '';
      return matchesSearch(q, [s.id, customerName, boxName, s.notes, s.user_name]);
    })
    .sort((a, b) => (parseRecordTimestamp(b.created_at) ?? 0) - (parseRecordTimestamp(a.created_at) ?? 0));

  let totalGross = 0;
  let totalDiscount = 0;
  let totalPaid = 0;
  let totalRemaining = 0;
  let totalCogs = 0;
  let totalProfit = 0;

  const rows = filteredSales.map((s) => {
    const netAmount = roundMoney(Number(s.total_amount) || 0);
    const discount = roundMoney(Number(s.discount) || 0);
    const paid = roundMoney(
      s.paid_amount != null
        ? Number(s.paid_amount)
        : s.payment_type === 'cash'
        ? netAmount
        : 0
    );
    const remaining = roundMoney(
      s.remaining_amount != null ? Number(s.remaining_amount) : Math.max(0, netAmount - paid)
    );
    const cogs = s.id != null ? roundMoney(cogsBySaleId.get(s.id) || 0) : 0;
    const profit = roundMoney(netAmount - cogs);
    const customerName = s.customer_name || (s.customer_id != null ? custMap.get(s.customer_id)?.name : '') || 'عميل نقدي';
    const boxName = s.cash_box_id != null ? boxMap.get(s.cash_box_id) || 'الرئيسي' : 'الرئيسي';

    totalGross = roundMoney(totalGross + netAmount);
    totalDiscount = roundMoney(totalDiscount + discount);
    totalPaid = roundMoney(totalPaid + paid);
    totalRemaining = roundMoney(totalRemaining + remaining);
    totalCogs = roundMoney(totalCogs + cogs);
    totalProfit = roundMoney(totalProfit + profit);

    return {
      invoiceId: `#${s.id ?? '—'}`,
      date: formatDisplayDate(s.created_at),
      customer: customerName,
      type: s.payment_type === 'cash' ? 'نقدي' : 'آجل / دين',
      cashBox: boxName,
      total: netAmount,
      discount,
      paid,
      remaining,
      cogs,
      profit,
    };
  });

  const netSalesAfterRefunds = roundMoney(totalGross - totalRefundedAmount);

  return {
    category: 'sales',
    title: 'تقرير المبيعات والفواتير والأرباح',
    subtitle: `${rows.length} فاتورة | مرتجعات الفترة: ${periodRefunds.length} (${fmtMoney(totalRefundedAmount, currency)})`,
    periodLabel: range.label,
    storeName: opts.storeName,
    generatedAt,
    currency,
    kpis: [
      { label: 'إجمالي المبيعات الصافية', value: fmtMoney(totalGross, currency), tone: 'emerald' },
      { label: 'المرتجعات (منفصلة)', value: fmtMoney(totalRefundedAmount, currency), tone: 'rose' },
      { label: 'المقبوض الفعلي / الآجل', value: `${fmtNum(totalPaid)} / ${fmtNum(totalRemaining)}`, tone: 'indigo' },
      { label: 'صافي الربح التقديري', value: fmtMoney(totalProfit, currency), tone: totalProfit >= 0 ? 'emerald' : 'rose' },
    ],
    columns: [
      { key: 'invoiceId', label: 'رقم الفاتورة', align: 'center' },
      { key: 'date', label: 'التاريخ', align: 'center' },
      { key: 'customer', label: 'العميل', align: 'right' },
      { key: 'type', label: 'طريقة البيع', align: 'center' },
      { key: 'cashBox', label: 'الصندوق', align: 'center' },
      { key: 'total', label: 'الصافي', align: 'left', isNumeric: true },
      { key: 'discount', label: 'الخصم', align: 'left', isNumeric: true },
      { key: 'paid', label: 'المدفوع', align: 'left', isNumeric: true },
      { key: 'remaining', label: 'المتبقي', align: 'left', isNumeric: true },
      { key: 'cogs', label: 'التكلفة', align: 'left', isNumeric: true },
      { key: 'profit', label: 'الربح التقديري', align: 'left', isNumeric: true },
    ],
    rows,
    footerTotals: {
      invoiceId: 'الإجمالي',
      date: `بعد المرتجع: ${fmtNum(netSalesAfterRefunds)}`,
      customer: `${rows.length} فاتورة`,
      type: '',
      cashBox: '',
      total: totalGross,
      discount: totalDiscount,
      paid: totalPaid,
      remaining: totalRemaining,
      cogs: totalCogs,
      profit: totalProfit,
    },
    sheetName: 'المبيعات_والأرباح',
    filePrefix: 'تقرير_المبيعات_والأرباح',
  };
}

export function buildInventoryReport(
  data: RawAccountingData,
  opts: ReportFilterOptions,
  range: DateRangeResolved,
  generatedAt: string,
  now: Date = new Date()
): ReportDataset {
  const q = (opts.searchQuery || '').trim().toLowerCase();
  const mode = opts.inventorySubMode || 'stock';
  const currency = opts.currency || '';

  if (mode === 'movements') {
    const prodMap = buildProductMap(data.products);
    const logs = data.inventoryLogs
      .filter((l) => {
        if (!isInDateRange(l.created_at, range)) return false;
        const prodName = l.product_name || prodMap.get(l.product_id)?.name || `صنف #${l.product_id}`;
        return matchesSearch(q, [prodName, l.reason, l.notes, l.type]);
      })
      .sort((a, b) => (parseRecordTimestamp(b.created_at) ?? 0) - (parseRecordTimestamp(a.created_at) ?? 0));

    let totalIn = 0;
    let totalOut = 0;
    const rows = logs.map((l) => {
      const ch = Number(l.change_amount) || 0;
      if (ch > 0) totalIn += ch;
      else totalOut += Math.abs(ch);
      return {
        date: formatDisplayDate(l.created_at),
        product: l.product_name || prodMap.get(l.product_id)?.name || `صنف #${l.product_id}`,
        oldQty: l.old_quantity != null ? l.old_quantity : '—',
        change: ch,
        newQty: l.new_quantity != null ? l.new_quantity : '—',
        reason: l.reason || '—',
        notes: l.notes || '—',
      };
    });

    return {
      category: 'inventory',
      title: 'تقرير سجل حركة المخزون والكميات',
      subtitle: `إجمالي الحركات خلال الفترة: ${rows.length} حركة`,
      periodLabel: range.label,
      storeName: opts.storeName,
      generatedAt,
      currency,
      kpis: [
        { label: 'عدد الحركات', value: String(rows.length), tone: 'slate' },
        { label: 'إجمالي الوارد (+)', value: fmtNum(totalIn), tone: 'emerald' },
        { label: 'إجمالي الصادر (-)', value: fmtNum(totalOut), tone: 'rose' },
        { label: 'صافي التغير', value: fmtNum(totalIn - totalOut), tone: 'indigo' },
      ],
      columns: [
        { key: 'date', label: 'التاريخ', align: 'center' },
        { key: 'product', label: 'اسم الصنف', align: 'right' },
        { key: 'oldQty', label: 'قبل', align: 'center', isNumeric: true },
        { key: 'change', label: 'التغير (+/-)', align: 'center', isNumeric: true },
        { key: 'newQty', label: 'بعد', align: 'center', isNumeric: true },
        { key: 'reason', label: 'السبب / العملية', align: 'right' },
        { key: 'notes', label: 'ملاحظات', align: 'right' },
      ],
      rows,
      footerTotals: {
        date: 'الإجمالي',
        product: `${rows.length} حركة`,
        oldQty: '',
        change: roundMoney(totalIn - totalOut),
        newQty: '',
        reason: `وارد: ${fmtNum(totalIn)} | صادر: ${fmtNum(totalOut)}`,
        notes: '',
      },
      sheetName: 'حركة_المخزون',
      filePrefix: 'تقرير_حركة_المخزون',
    };
  }

  // Stock Valuation Report
  const nowMs = now.getTime();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const statusFilter = opts.inventoryStatusFilter || 'all';
  const catFilter = (opts.inventoryCategoryFilter || 'all').trim();

  let lowStockCount = 0;
  let totalQty = 0;
  let totalCostVal = 0;
  let totalSaleVal = 0;

  const filteredProducts = data.products.filter((p) => {
    if (catFilter !== 'all' && (p.category || 'غير مصنف') !== catFilter) return false;
    const minAlert = Number(p.min_stock_alert ?? p.min_stock ?? 5);
    const isLow = (Number(p.stock_quantity) || 0) <= minAlert;
    if (statusFilter === 'low' && !isLow) return false;
    if (statusFilter === 'expiring') {
      const expMs = parseRecordTimestamp(p.expiration_date);
      if (expMs === null || expMs > nowMs + thirtyDaysMs) return false;
    }
    return matchesSearch(q, [p.name, p.category, p.barcode, p.unit]);
  });

  const rows = filteredProducts.map((p) => {
    const qty = Number(p.stock_quantity) || 0;
    const cost = roundMoney(Number(p.cost_price) || 0);
    const sale = roundMoney(Number(p.sale_price) || 0);
    const costVal = roundMoney(qty * cost);
    const saleVal = roundMoney(qty * sale);
    const minAlert = Number(p.min_stock_alert ?? p.min_stock ?? 5);
    if (qty <= minAlert) lowStockCount += 1;
    totalQty += qty;
    totalCostVal = roundMoney(totalCostVal + costVal);
    totalSaleVal = roundMoney(totalSaleVal + saleVal);

    return {
      name: p.name,
      category: p.category || 'غير مصنف',
      barcode: p.barcode || '—',
      qty,
      cost,
      sale,
      costValue: costVal,
      saleValue: saleVal,
      expiration: p.expiration_date ? formatDisplayDate(p.expiration_date) : '—',
    };
  });

  const statusSuffix =
    statusFilter === 'low' ? ' (النواقص فقط)' : statusFilter === 'expiring' ? ' (قريب الانتهاء / منتهي)' : '';

  return {
    category: 'inventory',
    title: `تقرير جرد وتقييم المخزون${statusSuffix}`,
    subtitle: `عدد الأصناف المعروضة: ${rows.length} صنف`,
    periodLabel: `جرد حالي بتاريخ ${getLocalDateString(now)}`,
    storeName: opts.storeName,
    generatedAt,
    currency,
    kpis: [
      { label: 'عدد الأصناف / الكميات', value: `${rows.length} / ${fmtNum(totalQty)}`, tone: 'slate' },
      { label: 'قيمة المخزون بالتكلفة', value: fmtMoney(totalCostVal, currency), tone: 'blue' },
      { label: 'قيمة المخزون بسعر البيع', value: fmtMoney(totalSaleVal, currency), tone: 'emerald' },
      { label: 'أصناف وصلت لحد النقص', value: String(lowStockCount), tone: lowStockCount > 0 ? 'amber' : 'emerald' },
    ],
    columns: [
      { key: 'name', label: 'اسم الصنف', align: 'right' },
      { key: 'category', label: 'التصنيف', align: 'center' },
      { key: 'barcode', label: 'الباركود', align: 'center' },
      { key: 'qty', label: 'الكمية', align: 'center', isNumeric: true },
      { key: 'cost', label: 'التكلفة', align: 'left', isNumeric: true },
      { key: 'sale', label: 'سعر البيع', align: 'left', isNumeric: true },
      { key: 'costValue', label: 'إجمالي التكلفة', align: 'left', isNumeric: true },
      { key: 'saleValue', label: 'إجمالي البيع', align: 'left', isNumeric: true },
      { key: 'expiration', label: 'الصلاحية', align: 'center' },
    ],
    rows,
    footerTotals: {
      name: 'الإجمالي العام',
      category: `${rows.length} صنف`,
      barcode: '',
      qty: roundMoney(totalQty),
      cost: '',
      sale: '',
      costValue: totalCostVal,
      saleValue: totalSaleVal,
      expiration: '',
    },
    sheetName: 'جرد_المخزون',
    filePrefix: 'تقرير_جرد_المخزون',
  };
}

export function buildSuppliersReport(
  data: RawAccountingData,
  opts: ReportFilterOptions,
  range: DateRangeResolved,
  generatedAt: string
): ReportDataset {
  const q = (opts.searchQuery || '').trim().toLowerCase();
  const mode = opts.suppliersSubMode || 'summary';
  const currency = opts.currency || '';
  const boxMap = buildBoxNameMap(data.cashBoxes);
  const suppMap = buildSupplierMap(data.suppliers);

  if (mode === 'statement' && opts.selectedSupplierId && opts.selectedSupplierId !== 'all') {
    const target = suppMap.get(opts.selectedSupplierId);
    const suppName = target?.name || 'مورد غير محدد';
    const payments = data.supplierPayments
      .filter((p) => p.supplier_id === opts.selectedSupplierId && isInDateRange(p.payment_date, range))
      .sort((a, b) => (parseRecordTimestamp(a.payment_date) ?? 0) - (parseRecordTimestamp(b.payment_date) ?? 0));

    let totalPaid = 0;
    const rows = payments
      .filter((p) => matchesSearch(q, [p.notes, p.user_name, p.amount, boxMap.get(p.cash_box_id || -1)]))
      .map((p) => {
        const amt = roundMoney(Number(p.amount) || 0);
        totalPaid = roundMoney(totalPaid + amt);
        return {
          date: formatDisplayDate(p.payment_date),
          amount: amt,
          cashBox: p.cash_box_id != null ? boxMap.get(p.cash_box_id) || 'الرئيسي' : 'الرئيسي',
          user: p.user_name || '—',
          notes: p.notes || 'دفعة للمورد',
        };
      });

    return {
      category: 'suppliers',
      title: `كشف دفعات مورد: ${suppName}`,
      subtitle: target?.phone ? `هاتف: ${target.phone}` : 'سجل الدفعات المسددة للمورد',
      periodLabel: range.label,
      storeName: opts.storeName,
      generatedAt,
      currency,
      kpis: [
        { label: 'الرصيد المستحق حالياً', value: fmtMoney(target?.balance || 0, currency), tone: 'amber' },
        { label: 'عدد الدفعات بالفترة', value: String(rows.length), tone: 'slate' },
        { label: 'إجمالي المدفوع بالفترة', value: fmtMoney(totalPaid, currency), tone: 'emerald' },
      ],
      columns: [
        { key: 'date', label: 'تاريخ الدفعة', align: 'center' },
        { key: 'amount', label: 'المبلغ المدفوع', align: 'left', isNumeric: true },
        { key: 'cashBox', label: 'الصندوق', align: 'center' },
        { key: 'user', label: 'المستخدم', align: 'center' },
        { key: 'notes', label: 'البيان / الملاحظات', align: 'right' },
      ],
      rows,
      footerTotals: {
        date: 'الإجمالي',
        amount: totalPaid,
        cashBox: '',
        user: `${rows.length} دفعة`,
        notes: '',
      },
      sheetName: 'كشف_دفعات_مورد',
      filePrefix: `كشف_مورد_${sanitizeFileSegment(suppName)}`,
    };
  }

  // Summary for all suppliers
  const paidBySupplier = new Map<number, { total: number; count: number }>();
  for (const p of data.supplierPayments) {
    if (!isInDateRange(p.payment_date, range)) continue;
    const prev = paidBySupplier.get(p.supplier_id) || { total: 0, count: 0 };
    prev.total = roundMoney(prev.total + (Number(p.amount) || 0));
    prev.count += 1;
    paidBySupplier.set(p.supplier_id, prev);
  }

  let list = data.suppliers.filter((s) => {
    if (opts.onlyPayableSuppliers && (Number(s.balance) || 0) <= 0) return false;
    return matchesSearch(q, [s.name, s.phone, s.company, s.notes]);
  });
  list = [...list].sort((a, b) => (Number(b.balance) || 0) - (Number(a.balance) || 0));

  let totalBalance = 0;
  let totalPaidPeriod = 0;
  let payableCount = 0;

  const rows = list.map((s) => {
    const bal = roundMoney(Number(s.balance) || 0);
    const stat = (s.id != null ? paidBySupplier.get(s.id) : undefined) || { total: 0, count: 0 };
    totalBalance = roundMoney(totalBalance + bal);
    totalPaidPeriod = roundMoney(totalPaidPeriod + stat.total);
    if (bal > 0) payableCount += 1;
    return {
      name: s.name,
      phone: s.phone || '—',
      company: s.company || '—',
      paidPeriod: stat.total,
      paymentsCount: stat.count,
      balance: bal,
      notes: s.notes || '—',
    };
  });

  return {
    category: 'suppliers',
    title: 'تقرير الموردين والذمم والدفعات',
    subtitle: `إجمالي الموردين المعروضين: ${rows.length} مورد`,
    periodLabel: range.label,
    storeName: opts.storeName,
    generatedAt,
    currency,
    kpis: [
      { label: 'إجمالي الذمم المستحقة', value: fmtMoney(totalBalance, currency), tone: 'amber' },
      { label: 'موردون لهم رصيد', value: `${payableCount} / ${rows.length}`, tone: 'slate' },
      { label: 'إجمالي الدفعات بالفترة', value: fmtMoney(totalPaidPeriod, currency), tone: 'emerald' },
    ],
    columns: [
      { key: 'name', label: 'اسم المورد', align: 'right' },
      { key: 'phone', label: 'الهاتف', align: 'center' },
      { key: 'company', label: 'الشركة', align: 'right' },
      { key: 'paidPeriod', label: 'مدفوعات الفترة', align: 'left', isNumeric: true },
      { key: 'paymentsCount', label: 'عدد الدفعات', align: 'center', isNumeric: true },
      { key: 'balance', label: 'الرصيد المستحق', align: 'left', isNumeric: true },
      { key: 'notes', label: 'ملاحظات', align: 'right' },
    ],
    rows,
    footerTotals: {
      name: 'الإجمالي العام',
      phone: `${rows.length} مورد`,
      company: '',
      paidPeriod: totalPaidPeriod,
      paymentsCount: rows.reduce((s, r) => s + Number(r.paymentsCount || 0), 0),
      balance: totalBalance,
      notes: '',
    },
    sheetName: 'الموردين_والذمم',
    filePrefix: 'تقرير_الموردين_والذمم',
  };
}

export function buildTreasuryReport(
  data: RawAccountingData,
  opts: ReportFilterOptions,
  range: DateRangeResolved,
  generatedAt: string
): ReportDataset {
  const q = (opts.searchQuery || '').trim().toLowerCase();
  const mode = opts.treasurySubMode || 'expenses';
  const currency = opts.currency || '';
  const boxMap = buildBoxNameMap(data.cashBoxes);

  if (mode === 'settlements') {
    const list = data.salesSettlements
      .filter((s) => {
        if (!isInDateRange(s.created_at, range)) return false;
        if (opts.selectedCashBoxId && opts.selectedCashBoxId !== 'all' && s.cash_box_id !== opts.selectedCashBoxId) return false;
        return matchesSearch(q, [s.notes, s.user_name, boxMap.get(s.cash_box_id || -1)]);
      })
      .sort((a, b) => (parseRecordTimestamp(b.created_at) ?? 0) - (parseRecordTimestamp(a.created_at) ?? 0));

    let totalSales = 0;
    let totalDelivered = 0;
    let totalDiff = 0;
    const rows = list.map((s) => {
      const salesAmt = roundMoney(Number(s.total_sales) || 0);
      const deliv = roundMoney(Number(s.delivered_amount) || 0);
      const diff = roundMoney(Number(s.difference) || 0);
      totalSales = roundMoney(totalSales + salesAmt);
      totalDelivered = roundMoney(totalDelivered + deliv);
      totalDiff = roundMoney(totalDiff + diff);
      return {
        date: formatDisplayDate(s.created_at),
        cashBox: s.cash_box_id != null ? boxMap.get(s.cash_box_id) || 'الرئيسي' : 'الرئيسي',
        totalSales: salesAmt,
        withdrawals: roundMoney(Number(s.cash_withdrawals) || 0),
        delivered: deliv,
        difference: diff,
        notes: s.notes || '—',
      };
    });

    return {
      category: 'treasury',
      title: 'تقرير تسويات وإغلاقات الورديات',
      subtitle: `إجمالي التسويات المعروضة: ${rows.length}`,
      periodLabel: range.label,
      storeName: opts.storeName,
      generatedAt,
      currency,
      kpis: [
        { label: 'إجمالي مبيعات الورديات', value: fmtMoney(totalSales, currency), tone: 'slate' },
        { label: 'إجمالي المسلّم فعلياً', value: fmtMoney(totalDelivered, currency), tone: 'emerald' },
        { label: 'صافي الفروقات (عجز/زيادة)', value: fmtMoney(totalDiff, currency), tone: totalDiff < 0 ? 'rose' : 'indigo' },
      ],
      columns: [
        { key: 'date', label: 'التاريخ', align: 'center' },
        { key: 'cashBox', label: 'الصندوق', align: 'center' },
        { key: 'totalSales', label: 'مبيعات الوردية', align: 'left', isNumeric: true },
        { key: 'withdrawals', label: 'المسحوبات', align: 'left', isNumeric: true },
        { key: 'delivered', label: 'المسلّم فعلياً', align: 'left', isNumeric: true },
        { key: 'difference', label: 'الفارق', align: 'left', isNumeric: true },
        { key: 'notes', label: 'ملاحظات', align: 'right' },
      ],
      rows,
      footerTotals: {
        date: 'الإجمالي',
        cashBox: `${rows.length} تسوية`,
        totalSales,
        withdrawals: roundMoney(rows.reduce((sum, r) => sum + Number(r.withdrawals || 0), 0)),
        delivered: totalDelivered,
        difference: totalDiff,
        notes: '',
      },
      sheetName: 'تسويات_الورديات',
      filePrefix: 'تقرير_تسويات_الورديات',
    };
  }

  if (mode === 'withdrawals') {
    const statusFilter = opts.withdrawalStatusFilter || 'all';
    const list = data.cashWithdrawals
      .filter((w) => {
        if (!isInDateRange(w.created_at, range)) return false;
        if (opts.selectedCashBoxId && opts.selectedCashBoxId !== 'all' && w.cash_box_id !== opts.selectedCashBoxId) return false;
        if (statusFilter === 'unpaid' && w.is_repaid) return false;
        if (statusFilter === 'paid' && !w.is_repaid) return false;
        return matchesSearch(q, [w.by_whom, w.reason, w.user_name, boxMap.get(w.cash_box_id || -1)]);
      })
      .sort((a, b) => (parseRecordTimestamp(b.created_at) ?? 0) - (parseRecordTimestamp(a.created_at) ?? 0));

    let totalAmt = 0;
    let totalUnpaid = 0;
    const rows = list.map((w) => {
      const amt = roundMoney(Number(w.amount) || 0);
      totalAmt = roundMoney(totalAmt + amt);
      if (!w.is_repaid) totalUnpaid = roundMoney(totalUnpaid + amt);
      return {
        date: formatDisplayDate(w.created_at),
        cashBox: w.cash_box_id != null ? boxMap.get(w.cash_box_id) || 'الرئيسي' : 'الرئيسي',
        byWhom: w.by_whom,
        reason: w.reason || '—',
        status: w.is_repaid ? 'تم السداد' : 'معلق / غير مسدد',
        amount: amt,
      };
    });

    return {
      category: 'treasury',
      title: 'تقرير السحبيات النقدية والسلف والعُهد',
      subtitle: `إجمالي السجلات: ${rows.length}`,
      periodLabel: range.label,
      storeName: opts.storeName,
      generatedAt,
      currency,
      kpis: [
        { label: 'إجمالي السحبيات', value: fmtMoney(totalAmt, currency), tone: 'indigo' },
        { label: 'غير المسدد (معلق)', value: fmtMoney(totalUnpaid, currency), tone: totalUnpaid > 0 ? 'rose' : 'emerald' },
        { label: 'المسدد', value: fmtMoney(totalAmt - totalUnpaid, currency), tone: 'emerald' },
      ],
      columns: [
        { key: 'date', label: 'التاريخ', align: 'center' },
        { key: 'cashBox', label: 'الصندوق', align: 'center' },
        { key: 'byWhom', label: 'المستلم / الساحب', align: 'right' },
        { key: 'reason', label: 'السبب / البيان', align: 'right' },
        { key: 'status', label: 'الحالة', align: 'center' },
        { key: 'amount', label: 'المبلغ', align: 'left', isNumeric: true },
      ],
      rows,
      footerTotals: {
        date: 'الإجمالي',
        cashBox: `${rows.length} حركة`,
        byWhom: '',
        reason: '',
        status: '',
        amount: totalAmt,
      },
      sheetName: 'السحبيات_والسلف',
      filePrefix: 'تقرير_السحبيات_والسلف',
    };
  }

  if (mode === 'transfers') {
    const list = data.cashBoxTransfers
      .filter((t) => {
        if (!isInDateRange(t.created_at, range)) return false;
        if (
          opts.selectedCashBoxId &&
          opts.selectedCashBoxId !== 'all' &&
          t.from_cash_box_id !== opts.selectedCashBoxId &&
          t.to_cash_box_id !== opts.selectedCashBoxId
        ) {
          return false;
        }
        return matchesSearch(q, [
          t.voucher_number,
          t.notes,
          t.created_by,
          boxMap.get(t.from_cash_box_id),
          boxMap.get(t.to_cash_box_id),
        ]);
      })
      .sort((a, b) => (parseRecordTimestamp(b.created_at) ?? 0) - (parseRecordTimestamp(a.created_at) ?? 0));

    let totalApproved = 0;
    const rows = list.map((t) => {
      const amt = roundMoney(Number(t.amount) || 0);
      if (!t.approval_status || t.approval_status === 'approved') {
        totalApproved = roundMoney(totalApproved + amt);
      }
      return {
        date: formatDisplayDate(t.created_at),
        voucher: t.voucher_number || `#${t.id ?? '—'}`,
        fromBox: boxMap.get(t.from_cash_box_id) || `صندوق #${t.from_cash_box_id}`,
        toBox: boxMap.get(t.to_cash_box_id) || `صندوق #${t.to_cash_box_id}`,
        status: APPROVAL_STATUS_LABELS[t.approval_status || 'approved'] || 'معتمد',
        amount: amt,
        notes: t.notes || '—',
      };
    });

    return {
      category: 'treasury',
      title: 'تقرير التحويلات النقدية بين الصناديق',
      subtitle: `إجمالي التحويلات: ${rows.length}`,
      periodLabel: range.label,
      storeName: opts.storeName,
      generatedAt,
      currency,
      kpis: [
        { label: 'عدد التحويلات', value: String(rows.length), tone: 'slate' },
        { label: 'إجمالي التحويلات المعتمدة', value: fmtMoney(totalApproved, currency), tone: 'emerald' },
      ],
      columns: [
        { key: 'date', label: 'التاريخ', align: 'center' },
        { key: 'voucher', label: 'رقم السند', align: 'center' },
        { key: 'fromBox', label: 'من صندوق', align: 'center' },
        { key: 'toBox', label: 'إلى صندوق', align: 'center' },
        { key: 'status', label: 'الحالة', align: 'center' },
        { key: 'amount', label: 'المبلغ', align: 'left', isNumeric: true },
        { key: 'notes', label: 'ملاحظات', align: 'right' },
      ],
      rows,
      footerTotals: {
        date: 'الإجمالي',
        voucher: `${rows.length} تحويل`,
        fromBox: '',
        toBox: '',
        status: 'المعتمد فقط',
        amount: totalApproved,
        notes: '',
      },
      sheetName: 'التحويلات_بين_الصناديق',
      filePrefix: 'تقرير_تحويلات_الصناديق',
    };
  }

  if (mode === 'vouchers') {
    const list = data.vouchers
      .filter((v) => {
        if (!isInDateRange(v.created_at, range)) return false;
        if (
          opts.selectedCashBoxId &&
          opts.selectedCashBoxId !== 'all' &&
          v.cash_box_id !== opts.selectedCashBoxId &&
          v.target_cash_box_id !== opts.selectedCashBoxId
        ) {
          return false;
        }
        return matchesSearch(q, [v.voucher_number, v.party_name, v.notes, v.user_name, v.voucher_type]);
      })
      .sort((a, b) => (parseRecordTimestamp(b.created_at) ?? 0) - (parseRecordTimestamp(a.created_at) ?? 0));

    let totalAmt = 0;
    const rows = list.map((v) => {
      const amt = roundMoney(Number(v.amount) || 0);
      if (v.approval_status === 'approved') {
        totalAmt = roundMoney(totalAmt + amt);
      }
      return {
        date: formatDisplayDate(v.created_at),
        number: v.voucher_number,
        type: VOUCHER_TYPE_LABELS[v.voucher_type] || v.voucher_type,
        party: v.party_name || '—',
        cashBox: v.cash_box_id != null ? boxMap.get(v.cash_box_id) || 'الرئيسي' : '—',
        status: APPROVAL_STATUS_LABELS[v.approval_status] || v.approval_status,
        amount: amt,
        description: v.notes || '—',
      };
    });

    return {
      category: 'treasury',
      title: 'تقرير السندات المحاسبية (قبض / صرف / قيد)',
      subtitle: `إجمالي السندات: ${rows.length}`,
      periodLabel: range.label,
      storeName: opts.storeName,
      generatedAt,
      currency,
      kpis: [
        { label: 'عدد السندات', value: String(rows.length), tone: 'slate' },
        { label: 'إجمالي السندات المعتمدة', value: fmtMoney(totalAmt, currency), tone: 'indigo' },
      ],
      columns: [
        { key: 'date', label: 'التاريخ', align: 'center' },
        { key: 'number', label: 'رقم السند', align: 'center' },
        { key: 'type', label: 'النوع', align: 'center' },
        { key: 'party', label: 'الجهة / الطرف', align: 'right' },
        { key: 'cashBox', label: 'الصندوق', align: 'center' },
        { key: 'status', label: 'الحالة', align: 'center' },
        { key: 'amount', label: 'المبلغ', align: 'left', isNumeric: true },
        { key: 'description', label: 'البيان', align: 'right' },
      ],
      rows,
      footerTotals: {
        date: 'الإجمالي',
        number: `${rows.length} سند`,
        type: '',
        party: '',
        cashBox: '',
        status: 'المعتمد فقط',
        amount: totalAmt,
        description: '',
      },
      sheetName: 'السندات_المحاسبية',
      filePrefix: 'تقرير_السندات_المحاسبية',
    };
  }

  // Default: Operating Expenses
  const expCatFilter = opts.expenseCategoryFilter || 'all';
  const filtered = data.expenses
    .filter((e) => {
      if (!isInDateRange(e.date || e.created_at, range)) return false;
      if (opts.selectedCashBoxId && opts.selectedCashBoxId !== 'all' && e.cash_box_id !== opts.selectedCashBoxId) return false;
      if (expCatFilter !== 'all' && e.category !== expCatFilter) return false;
      return matchesSearch(q, [e.title, e.category, EXPENSE_CATEGORY_LABELS[e.category], e.notes, e.user_name]);
    })
    .sort((a, b) => (parseRecordTimestamp(b.date || b.created_at) ?? 0) - (parseRecordTimestamp(a.date || a.created_at) ?? 0));

  let totalExpenses = 0;
  let drawerExpenses = 0;
  const rows = filtered.map((e) => {
    const amt = roundMoney(Number(e.amount) || 0);
    totalExpenses = roundMoney(totalExpenses + amt);
    if (e.payment_method === 'drawer') drawerExpenses = roundMoney(drawerExpenses + amt);
    return {
      date: formatDisplayDate(e.date || e.created_at),
      title: e.title,
      category: EXPENSE_CATEGORY_LABELS[e.category] || e.category || 'أخرى',
      paymentMethod: PAYMENT_METHOD_LABELS[e.payment_method || 'cash'] || 'نقداً',
      cashBox: e.cash_box_id != null ? boxMap.get(e.cash_box_id) || 'الرئيسي' : '—',
      amount: amt,
      notes: e.notes || '—',
    };
  });

  return {
    category: 'treasury',
    title: 'تقرير المصروفات التشغيلية',
    subtitle: `عدد بنود المصروفات: ${rows.length}`,
    periodLabel: range.label,
    storeName: opts.storeName,
    generatedAt,
    currency,
    kpis: [
      { label: 'إجمالي المصروفات', value: fmtMoney(totalExpenses, currency), tone: 'rose' },
      { label: 'مصروفات من الصندوق مباشرة', value: fmtMoney(drawerExpenses, currency), tone: 'amber' },
      { label: 'خارج الصندوق (بنك/نقد خارجي)', value: fmtMoney(totalExpenses - drawerExpenses, currency), tone: 'slate' },
    ],
    columns: [
      { key: 'date', label: 'التاريخ', align: 'center' },
      { key: 'title', label: 'بيان المصروف', align: 'right' },
      { key: 'category', label: 'التصنيف', align: 'center' },
      { key: 'paymentMethod', label: 'طريقة الدفع', align: 'center' },
      { key: 'cashBox', label: 'الصندوق', align: 'center' },
      { key: 'amount', label: 'المبلغ', align: 'left', isNumeric: true },
      { key: 'notes', label: 'ملاحظات', align: 'right' },
    ],
    rows,
    footerTotals: {
      date: 'الإجمالي',
      title: `${rows.length} مصروف`,
      category: '',
      paymentMethod: '',
      cashBox: '',
      amount: totalExpenses,
      notes: '',
    },
    sheetName: 'المصروفات_التشغيلية',
    filePrefix: 'تقرير_المصروفات_التشغيلية',
  };
}

export function buildAccountingReport(
  category: ReportCategory,
  data: RawAccountingData,
  opts: ReportFilterOptions,
  now: Date = new Date()
): ReportDataset {
  const range = resolveDateRange(opts.datePreset, opts.dateFrom, opts.dateTo, now);
  const generatedAt = makeGeneratedAtLabel(now);

  switch (category) {
    case 'customers':
      return buildCustomersReport(data, opts, range, generatedAt);
    case 'sales':
      return buildSalesReport(data, opts, range, generatedAt);
    case 'inventory':
      return buildInventoryReport(data, opts, range, generatedAt, now);
    case 'suppliers':
      return buildSuppliersReport(data, opts, range, generatedAt);
    case 'treasury':
      return buildTreasuryReport(data, opts, range, generatedAt);
  }
}

export { EXPENSE_CATEGORY_LABELS };
