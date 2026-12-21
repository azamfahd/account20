import React, { useState, useEffect, useMemo, useCallback, useRef, useDeferredValue } from 'react';
import {
  Users,
  ShoppingCart,
  Package,
  Truck,
  Wallet,
  FileDown,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Calendar,
  FileText,
  Filter,
} from 'lucide-react';
import { db } from '../../db';
import { Button } from '../../components/ui/Button';
import {
  buildAccountingReport,
  EXPENSE_CATEGORY_LABELS,
  type RawAccountingData,
  type ReportCategory,
  type DatePreset,
  type CustomersSubMode,
  type InventorySubMode,
  type SuppliersSubMode,
  type TreasurySubMode,
  type ReportKpi,
} from './reportsEngine';
import { exportReportToExcel, exportReportToPdf } from './reportExporters';

interface ReportsHubSectionProps {
  storeName: string;
  currency?: string;
  showNotification?: (msg: string, type?: 'success' | 'error') => void;
}

const REPORT_CATEGORIES: Array<{
  id: ReportCategory;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
  iconBgActive: string;
}> = [
  {
    id: 'customers',
    label: 'العملاء والديون',
    shortDesc: 'شامل أو عميل محدد',
    icon: Users,
    activeClass: 'border-indigo-400 bg-indigo-50/70 text-indigo-900 ring-1 ring-indigo-300/40',
    iconBgActive: 'bg-indigo-600 text-white',
  },
  {
    id: 'sales',
    label: 'المبيعات والأرباح',
    shortDesc: 'فواتير، مرتجعات وربح',
    icon: ShoppingCart,
    activeClass: 'border-emerald-400 bg-emerald-50/70 text-emerald-900 ring-1 ring-emerald-300/40',
    iconBgActive: 'bg-emerald-600 text-white',
  },
  {
    id: 'inventory',
    label: 'المخزون والحركة',
    shortDesc: 'جرد، نواقص وحركة',
    icon: Package,
    activeClass: 'border-blue-400 bg-blue-50/70 text-blue-900 ring-1 ring-blue-300/40',
    iconBgActive: 'bg-blue-600 text-white',
  },
  {
    id: 'suppliers',
    label: 'الموردين والذمم',
    shortDesc: 'أرصدة وكشف دفعات',
    icon: Truck,
    activeClass: 'border-amber-400 bg-amber-50/70 text-amber-900 ring-1 ring-amber-300/40',
    iconBgActive: 'bg-amber-600 text-white',
  },
  {
    id: 'treasury',
    label: 'المصروفات والصندوق',
    shortDesc: 'مصروف، وردية، سندات',
    icon: Wallet,
    activeClass: 'border-rose-400 bg-rose-50/70 text-rose-900 ring-1 ring-rose-300/40',
    iconBgActive: 'bg-rose-600 text-white',
  },
];

const DATE_PRESETS: Array<{ id: DatePreset; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'today', label: 'اليوم' },
  { id: '7d', label: 'آخر 7 أيام' },
  { id: 'month', label: 'هذا الشهر' },
  { id: 'custom', label: 'فترة مخصصة' },
];

const KPI_TONE_CLASSES: Record<NonNullable<ReportKpi['tone']>, string> = {
  emerald: 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900',
  slate: 'bg-slate-50 border-slate-200/80 text-slate-900',
  rose: 'bg-rose-50/70 border-rose-200/80 text-rose-900',
  amber: 'bg-amber-50/70 border-amber-200/80 text-amber-900',
  indigo: 'bg-indigo-50/70 border-indigo-200/80 text-indigo-900',
  blue: 'bg-blue-50/70 border-blue-200/80 text-blue-900',
};

const EMPTY_RAW_DATA: RawAccountingData = {
  customers: [],
  debts: [],
  sales: [],
  saleItems: [],
  saleRefunds: [],
  products: [],
  inventoryLogs: [],
  suppliers: [],
  supplierPayments: [],
  expenses: [],
  cashBoxes: [],
  salesSettlements: [],
  cashWithdrawals: [],
  cashBoxTransfers: [],
  vouchers: [],
};

export const ReportsHubSection: React.FC<ReportsHubSectionProps> = ({
  storeName,
  currency = '',
  showNotification,
}) => {
  const [rawData, setRawData] = useState<RawAccountingData>(EMPTY_RAW_DATA);
  const [dataLoadedAt, setDataLoadedAt] = useState<Date>(() => new Date());
  const [hasLoadedOnce, setHasLoadedOnce] = useState<boolean>(false);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isExportingExcel, setIsExportingExcel] = useState<boolean>(false);

  const isMountedRef = useRef<boolean>(true);
  const inFlightRef = useRef<boolean>(false);
  const showNotificationRef = useRef(showNotification);
  showNotificationRef.current = showNotification;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Core filters
  const [category, setCategory] = useState<ReportCategory>('customers');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  // Contextual sub-filters
  const [customersSubMode, setCustomersSubMode] = useState<CustomersSubMode>('summary');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | 'all'>('all');
  const [onlyDebtors, setOnlyDebtors] = useState<boolean>(false);

  const [salesPaymentType, setSalesPaymentType] = useState<'all' | 'cash' | 'debt'>('all');
  const [selectedCashBoxId, setSelectedCashBoxId] = useState<number | 'all'>('all');

  const [inventorySubMode, setInventorySubMode] = useState<InventorySubMode>('stock');
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState<'all' | 'low' | 'expiring'>('all');
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState<string>('all');

  const [suppliersSubMode, setSuppliersSubMode] = useState<SuppliersSubMode>('summary');
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | 'all'>('all');
  const [onlyPayableSuppliers, setOnlyPayableSuppliers] = useState<boolean>(false);

  const [treasurySubMode, setTreasurySubMode] = useState<TreasurySubMode>('expenses');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState<string>('all');
  const [withdrawalStatusFilter, setWithdrawalStatusFilter] = useState<'all' | 'unpaid' | 'paid'>('all');

  const loadAllAccountingData = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (isMountedRef.current) {
      setIsLoadingData(true);
    }
    try {
      const [
        customers,
        debts,
        sales,
        saleItems,
        saleRefunds,
        products,
        inventoryLogs,
        suppliers,
        supplierPayments,
        expenses,
        cashBoxes,
        salesSettlements,
        cashWithdrawals,
        cashBoxTransfers,
        vouchers,
      ] = await Promise.all([
        db.customers.toArray(),
        db.debts.toArray(),
        db.sales.toArray(),
        db.saleItems.toArray(),
        db.saleRefunds ? db.saleRefunds.toArray() : Promise.resolve([]),
        db.products.toArray(),
        db.inventoryLogs.toArray(),
        db.suppliers.toArray(),
        db.supplierPayments.toArray(),
        db.expenses ? db.expenses.toArray() : Promise.resolve([]),
        db.cashBoxes ? db.cashBoxes.toArray() : Promise.resolve([]),
        db.salesSettlements ? db.salesSettlements.toArray() : Promise.resolve([]),
        db.cashWithdrawals ? db.cashWithdrawals.toArray() : Promise.resolve([]),
        db.cashBoxTransfers ? db.cashBoxTransfers.toArray() : Promise.resolve([]),
        db.vouchers ? db.vouchers.toArray() : Promise.resolve([]),
      ]);
      if (!isMountedRef.current) return;
      setRawData({
        customers,
        debts,
        sales,
        saleItems,
        saleRefunds,
        products,
        inventoryLogs,
        suppliers,
        supplierPayments,
        expenses,
        cashBoxes,
        salesSettlements,
        cashWithdrawals,
        cashBoxTransfers,
        vouchers,
      });
      setDataLoadedAt(new Date());
      setHasLoadedOnce(true);
    } catch (err: any) {
      console.error('Failed to load reports data:', err);
      if (isMountedRef.current) {
        showNotificationRef.current?.('تعذر تحميل بيانات التقارير من قاعدة البيانات المحلية', 'error');
      }
    } finally {
      inFlightRef.current = false;
      if (isMountedRef.current) {
        setIsLoadingData(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadAllAccountingData();
  }, [loadAllAccountingData]);

  const productCategories = useMemo(() => {
    const set = new Set<string>();
    for (const p of rawData.products) {
      set.add(p.category || 'غير مصنف');
    }
    return Array.from(set).sort();
  }, [rawData.products]);

  const handleSelectCategory = (nextCat: ReportCategory) => {
    setCategory(nextCat);
    setSearchQuery('');
    if (nextCat === 'customers' && customersSubMode === 'statement' && selectedCustomerId === 'all' && rawData.customers[0]?.id != null) {
      setSelectedCustomerId(rawData.customers[0].id);
    }
    if (nextCat === 'suppliers' && suppliersSubMode === 'statement' && selectedSupplierId === 'all' && rawData.suppliers[0]?.id != null) {
      setSelectedSupplierId(rawData.suppliers[0].id);
    }
  };

  const isDateRangeInvalid = datePreset === 'custom' && Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const dataset = useMemo(
    () =>
      buildAccountingReport(
        category,
        rawData,
        {
          storeName,
          currency,
          datePreset,
          dateFrom,
          dateTo,
          searchQuery: deferredSearchQuery,
          selectedCustomerId,
          onlyDebtors,
          customersSubMode,
          salesPaymentType,
          selectedCashBoxId,
          inventorySubMode,
          inventoryStatusFilter,
          inventoryCategoryFilter,
          suppliersSubMode,
          selectedSupplierId,
          onlyPayableSuppliers,
          treasurySubMode,
          expenseCategoryFilter,
          withdrawalStatusFilter,
        },
        dataLoadedAt
      ),
    [
      category,
      rawData,
      storeName,
      currency,
      datePreset,
      dateFrom,
      dateTo,
      deferredSearchQuery,
      selectedCustomerId,
      onlyDebtors,
      customersSubMode,
      salesPaymentType,
      selectedCashBoxId,
      inventorySubMode,
      inventoryStatusFilter,
      inventoryCategoryFilter,
      suppliersSubMode,
      selectedSupplierId,
      onlyPayableSuppliers,
      treasurySubMode,
      expenseCategoryFilter,
      withdrawalStatusFilter,
      dataLoadedAt,
    ]
  );

  const handleExportPdf = async () => {
    if (isExportingPdf || isDateRangeInvalid) return;
    setIsExportingPdf(true);
    try {
      const fileName = await exportReportToPdf(dataset);
      if (isMountedRef.current) {
        showNotificationRef.current?.(`تم حفظ التقرير بصيغة PDF بنجاح: ${fileName}`, 'success');
      }
    } catch (err: any) {
      console.error('Report PDF export failed:', err);
      if (isMountedRef.current) {
        showNotificationRef.current?.('حدث خطأ أثناء تصدير ملف PDF', 'error');
      }
    } finally {
      if (isMountedRef.current) setIsExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    if (isExportingExcel || isDateRangeInvalid) return;
    setIsExportingExcel(true);
    try {
      const fileName = await exportReportToExcel(dataset);
      if (isMountedRef.current) {
        showNotificationRef.current?.(`تم تصدير التقرير بصيغة Excel بنجاح: ${fileName}`, 'success');
      }
    } catch (err: any) {
      console.error('Report Excel export failed:', err);
      if (isMountedRef.current) {
        showNotificationRef.current?.('حدث خطأ أثناء تصدير ملف Excel', 'error');
      }
    } finally {
      if (isMountedRef.current) setIsExportingExcel(false);
    }
  };

  const formatCell = (val: string | number | undefined, isNumeric?: boolean): string => {
    if (val === undefined || val === null || val === '') return '';
    if (typeof val === 'number' && isNumeric) {
      return Number.isInteger(val)
        ? val.toLocaleString('en-US')
        : val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return String(val);
  };

  const needsCustomerSelectionPrompt =
    category === 'customers' && customersSubMode === 'statement' && selectedCustomerId === 'all';
  const needsSupplierSelectionPrompt =
    category === 'suppliers' && suppliersSubMode === 'statement' && selectedSupplierId === 'all';

  return (
    <div className="space-y-4">
      {/* Step 1: Report Categories Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {REPORT_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = category === cat.id;
          return (
            <button
              key={`rep-cat-${cat.id}`}
              type="button"
              data-testid={`report_category_${cat.id}`}
              onClick={() => handleSelectCategory(cat.id)}
              className={`p-3 rounded-2xl border text-right transition-all cursor-pointer flex items-center gap-2.5 min-h-[56px] ${
                isActive
                  ? cat.activeClass
                  : 'bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <div
                className={`p-2 rounded-xl shrink-0 transition-colors ${
                  isActive ? cat.iconBgActive : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black truncate">{cat.label}</p>
                <p className="text-[10px] font-bold opacity-70 truncate">{cat.shortDesc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Step 2: Smart Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-black text-slate-800">خيارات تصفية التقرير وتحديد الفترة</h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_PRESETS.map((p) => (
              <button
                key={`preset-${p.id}`}
                type="button"
                onClick={() => setDatePreset(p.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer border ${
                  datePreset === p.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Pickers */}
        {datePreset === 'custom' && (
          <div className="space-y-2 bg-emerald-50/50 border border-emerald-200/70 rounded-xl p-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-[11px] font-black text-emerald-900 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> من تاريخ:
                </span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full bg-white border border-emerald-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/30"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[11px] font-black text-emerald-900 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> إلى تاريخ:
                </span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full bg-white border border-emerald-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/30"
                />
              </label>
            </div>
            {isDateRangeInvalid && (
              <p className="text-[11px] font-black text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                تنبيه: تاريخ البداية أحدث من تاريخ النهاية — يرجى تصحيح الفترة الزمنية.
              </p>
            )}
          </div>
        )}

        {/* Contextual Controls per Category */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث سريع بالاسم، رقم الفاتورة، البيان، الباركود..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:bg-white"
            />
          </div>

          {/* Customers Filters */}
          {category === 'customers' && (
            <div className="md:col-span-7 flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setCustomersSubMode('summary')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                    customersSubMode === 'summary' ? 'bg-white text-indigo-800 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  جميع العملاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomersSubMode('statement');
                    if (selectedCustomerId === 'all' && rawData.customers[0]?.id != null) {
                      setSelectedCustomerId(rawData.customers[0].id);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                    customersSubMode === 'statement' ? 'bg-white text-indigo-800 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  كشف عميل محدد
                </button>
              </div>

              {customersSubMode === 'summary' ? (
                <label className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyDebtors}
                    onChange={(e) => setOnlyDebtors(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 w-3.5 h-3.5"
                  />
                  <span>المدينون فقط</span>
                </label>
              ) : (
                <select
                  value={selectedCustomerId === 'all' ? '' : String(selectedCustomerId)}
                  onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : 'all')}
                  aria-label="اختيار عميل محدد"
                  className="flex-1 min-w-[180px] bg-white border border-indigo-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <option value="">-- اختر العميل لعرض كشفه --</option>
                  {rawData.customers.map((c) => (
                    <option key={`cust-opt-${c.id}`} value={String(c.id)}>
                      {c.name} {c.phone ? `(${c.phone})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Sales Filters */}
          {category === 'sales' && (
            <div className="md:col-span-7 flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'cash', label: 'نقدي' },
                  { id: 'debt', label: 'آجل / دين' },
                ].map((opt) => (
                  <button
                    key={`sale-type-${opt.id}`}
                    type="button"
                    onClick={() => setSalesPaymentType(opt.id as 'all' | 'cash' | 'debt')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                      salesPaymentType === opt.id ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {rawData.cashBoxes.length > 0 && (
                <select
                  value={selectedCashBoxId === 'all' ? 'all' : String(selectedCashBoxId)}
                  onChange={(e) => setSelectedCashBoxId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  aria-label="تصفية حسب الصندوق"
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <option value="all">كل الصناديق</option>
                  {rawData.cashBoxes.map((b) => (
                    <option key={`sb-opt-${b.id}`} value={String(b.id)}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Inventory Filters */}
          {category === 'inventory' && (
            <div className="md:col-span-7 flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setInventorySubMode('stock')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                    inventorySubMode === 'stock' ? 'bg-white text-blue-800 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  جرد الأصناف
                </button>
                <button
                  type="button"
                  onClick={() => setInventorySubMode('movements')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                    inventorySubMode === 'movements' ? 'bg-white text-blue-800 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  حركة الكميات
                </button>
              </div>
              {inventorySubMode === 'stock' && (
                <>
                  <select
                    value={inventoryStatusFilter}
                    onChange={(e) => setInventoryStatusFilter(e.target.value as 'all' | 'low' | 'expiring')}
                    aria-label="حالة المخزون"
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="all">كل الأصناف</option>
                    <option value="low">النواقص فقط</option>
                    <option value="expiring">قريب الانتهاء / منتهي</option>
                  </select>
                  <select
                    value={inventoryCategoryFilter}
                    onChange={(e) => setInventoryCategoryFilter(e.target.value)}
                    aria-label="التصنيف"
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="all">كل التصنيفات</option>
                    {productCategories.map((cat) => (
                      <option key={`pcat-${cat}`} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          )}

          {/* Suppliers Filters */}
          {category === 'suppliers' && (
            <div className="md:col-span-7 flex flex-wrap items-center gap-2">
              <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setSuppliersSubMode('summary')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                    suppliersSubMode === 'summary' ? 'bg-white text-amber-800 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  جميع الموردين
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSuppliersSubMode('statement');
                    if (selectedSupplierId === 'all' && rawData.suppliers[0]?.id != null) {
                      setSelectedSupplierId(rawData.suppliers[0].id);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                    suppliersSubMode === 'statement' ? 'bg-white text-amber-800 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  كشف دفعات مورد
                </button>
              </div>
              {suppliersSubMode === 'summary' ? (
                <label className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyPayableSuppliers}
                    onChange={(e) => setOnlyPayableSuppliers(e.target.checked)}
                    className="rounded border-slate-300 text-amber-600 w-3.5 h-3.5"
                  />
                  <span>ذمم مستحقة فقط</span>
                </label>
              ) : (
                <select
                  value={selectedSupplierId === 'all' ? '' : String(selectedSupplierId)}
                  onChange={(e) => setSelectedSupplierId(e.target.value ? Number(e.target.value) : 'all')}
                  aria-label="اختيار مورد محدد"
                  className="flex-1 min-w-[180px] bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <option value="">-- اختر المورد لعرض دفعاته --</option>
                  {rawData.suppliers.map((s) => (
                    <option key={`supp-opt-${s.id}`} value={String(s.id)}>
                      {s.name} {s.phone ? `(${s.phone})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Treasury Filters */}
          {category === 'treasury' && (
            <div className="md:col-span-7 flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap bg-slate-100 p-1 rounded-xl border border-slate-200/70 gap-0.5">
                {[
                  { id: 'expenses', label: 'المصروفات' },
                  { id: 'settlements', label: 'الورديات' },
                  { id: 'withdrawals', label: 'السحبيات' },
                  { id: 'transfers', label: 'التحويلات' },
                  { id: 'vouchers', label: 'السندات' },
                ].map((opt) => (
                  <button
                    key={`tr-mode-${opt.id}`}
                    type="button"
                    onClick={() => setTreasurySubMode(opt.id as TreasurySubMode)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-black cursor-pointer transition-all ${
                      treasurySubMode === opt.id ? 'bg-white text-rose-800 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {treasurySubMode === 'expenses' && (
                <select
                  value={expenseCategoryFilter}
                  onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                  aria-label="تصنيف المصروف"
                  className="bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <option value="all">كل التصنيفات</option>
                  {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, lbl]) => (
                    <option key={`expcat-${k}`} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              )}
              {treasurySubMode === 'withdrawals' && (
                <select
                  value={withdrawalStatusFilter}
                  onChange={(e) => setWithdrawalStatusFilter(e.target.value as 'all' | 'unpaid' | 'paid')}
                  aria-label="حالة السحبيات"
                  className="bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <option value="all">الكل</option>
                  <option value="unpaid">معلقة / غير مسددة</option>
                  <option value="paid">مسددة</option>
                </select>
              )}
              {rawData.cashBoxes.length > 0 && (
                <select
                  value={selectedCashBoxId === 'all' ? 'all' : String(selectedCashBoxId)}
                  onChange={(e) => setSelectedCashBoxId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  aria-label="اختيار الصندوق"
                  className="bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <option value="all">كل الصناديق</option>
                  {rawData.cashBoxes.map((b) => (
                    <option key={`tb-opt-${b.id}`} value={String(b.id)}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Step 3: Official Live Report Preview & Export Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Report Official Header & Export Actions */}
        <div className="p-4 sm:p-5 bg-gradient-to-l from-slate-900 to-emerald-950 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-black text-emerald-300">
              <span>{storeName}</span>
              <span>•</span>
              <span>{dataset.periodLabel}</span>
              <span>•</span>
              <span className="font-mono">{dataset.generatedAt}</span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{dataset.title}</span>
            </h2>
            <p className="text-[11px] text-slate-300 font-medium">{dataset.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf || isLoadingData || isDateRangeInvalid || needsCustomerSelectionPrompt || needsSupplierSelectionPrompt}
              className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-black px-4 py-2.5 flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <FileDown className="w-4 h-4" />
              <span>{isExportingPdf ? 'جاري التجهيز...' : 'تحميل PDF (A4)'}</span>
            </Button>
            <Button
              type="button"
              onClick={handleExportExcel}
              disabled={isExportingExcel || isLoadingData || isDateRangeInvalid || needsCustomerSelectionPrompt || needsSupplierSelectionPrompt}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black px-4 py-2.5 flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isExportingExcel ? 'جاري التصدير...' : 'تحميل Excel (.xlsx)'}</span>
            </Button>
            <button
              type="button"
              onClick={() => void loadAllAccountingData()}
              disabled={isLoadingData}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
              title="تحديث البيانات من القاعدة المحلية"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* KPI Cards Strip */}
        <div className="p-4 sm:p-5 bg-slate-50/50 border-b border-slate-100">
          <div className={`grid grid-cols-2 ${dataset.kpis.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-2.5`}>
            {dataset.kpis.map((kpi, idx) => (
              <div
                key={`kpi-${idx}`}
                className={`p-3 rounded-2xl border ${KPI_TONE_CLASSES[kpi.tone || 'slate']}`}
              >
                <p className="text-[10.5px] font-bold opacity-80">{kpi.label}</p>
                <p className="text-sm sm:text-base font-black font-mono tabular-nums mt-0.5 truncate" dir="ltr">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Preview Data Table */}
        <div className="p-4 sm:p-5">
          {isLoadingData && !hasLoadedOnce ? (
            <div className="py-12 text-center space-y-2 text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-emerald-600" />
              <p className="text-xs font-bold">جاري قراءة وتجهيز البيانات المحاسبية...</p>
            </div>
          ) : isDateRangeInvalid ? (
            <div className="py-12 text-center text-rose-600 text-xs font-bold">
              يرجى تعديل الفترة الزمنية بحيث يكون تاريخ البداية قبل أو مساوياً لتاريخ النهاية.
            </div>
          ) : needsCustomerSelectionPrompt ? (
            <div className="py-12 text-center text-slate-500 text-xs font-bold">
              يرجى اختيار عميل محدد من القائمة أعلاه لعرض كشف حسابه التفصيلي.
            </div>
          ) : needsSupplierSelectionPrompt ? (
            <div className="py-12 text-center text-slate-500 text-xs font-bold">
              يرجى اختيار مورد محدد من القائمة أعلاه لعرض سجل دفعاته.
            </div>
          ) : dataset.rows.length === 0 ? (
            <div className="py-12 text-center space-y-1.5 text-slate-400">
              <FileText className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs font-black text-slate-500">لا توجد سجلات مطابقة للفترة أو البحث المحدد</p>
              <p className="text-[11px] font-medium">جرّب تغيير الفترة الزمنية إلى «الكل» أو مسح نص البحث.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-right border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    {dataset.columns.map((col) => (
                      <th
                        key={`th-${col.key}`}
                        className={`px-3 py-2.5 text-[11px] font-black whitespace-nowrap border-l border-slate-700/60 last:border-l-0 ${
                          col.align === 'center'
                            ? 'text-center'
                            : col.align === 'left'
                            ? 'text-left'
                            : 'text-right'
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dataset.rows.map((row, rIdx) => (
                    <tr
                      key={`tr-${rIdx}`}
                      className="even:bg-slate-50/60 hover:bg-emerald-50/40 transition-colors"
                    >
                      {dataset.columns.map((col) => (
                        <td
                          key={`td-${rIdx}-${col.key}`}
                          dir={col.isNumeric ? 'ltr' : undefined}
                          className={`px-3 py-2 text-[11.5px] font-bold text-slate-700 whitespace-nowrap ${
                            col.isNumeric ? 'font-mono tabular-nums' : ''
                          } ${
                            col.align === 'center'
                              ? 'text-center'
                              : col.align === 'left'
                              ? 'text-left'
                              : 'text-right'
                          }`}
                        >
                          {formatCell(row[col.key], col.isNumeric)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                {dataset.footerTotals && (
                  <tfoot>
                    <tr className="bg-emerald-50 border-t-2 border-emerald-200 font-black text-emerald-950">
                      {dataset.columns.map((col) => (
                        <td
                          key={`tf-${col.key}`}
                          dir={col.isNumeric ? 'ltr' : undefined}
                          className={`px-3 py-2.5 text-[11.5px] font-black whitespace-nowrap ${
                            col.isNumeric ? 'font-mono tabular-nums' : ''
                          } ${
                            col.align === 'center'
                              ? 'text-center'
                              : col.align === 'left'
                              ? 'text-left'
                              : 'text-right'
                          }`}
                        >
                          {formatCell(dataset.footerTotals?.[col.key], col.isNumeric)}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
