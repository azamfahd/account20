import React, { useState, useMemo, useEffect, memo } from 'react';
import { motion } from 'motion/react';
import {
  Home,
  Plus,
  Search,
  Users,
  Phone,
  Building2,
  Edit2,
  Trash2,
  Wallet,
  SlidersHorizontal,
  BarChart3,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { calculateSupplierAndCashBasisMetrics } from '../../utils/accounting';
import {
  filterAndSortSuppliers,
  type SupplierSortType,
  type SupplierStatusFilter,
} from '../../utils/supplierHelpers';
import type { Customer, Product, Sale, SaleItem, SupplierPayment } from '../../types';

interface SuppliersViewProps {
  setActiveTab: (tab: string) => void;
  setShowAddSupplier: (show: boolean) => void;
  suppliers: any[];
  products?: Product[];
  sales?: Sale[];
  saleItems?: SaleItem[];
  supplierPayments?: SupplierPayment[];
  customers?: Customer[];
  fetchSupplierHistory: (supplier: any) => void;
  formatPrice: (price: number) => string;
  setShowSupplierPaymentModal?: (supplier: any) => void;
  setEditingSupplier?: (supplier: any) => void;
  handleDeleteSupplier?: (id: number) => void;
  setShowSupplierSummaryModal?: (show: boolean) => void;
  verifyAdminPermission?: (action: string, callback: () => void, label?: string) => void;
}

const VALID_SORTS: SupplierSortType[] = [
  'net_desc',
  'balance_desc',
  'paid_desc',
  'newest',
  'oldest',
  'name_asc',
];

const SuppliersViewComponent: React.FC<SuppliersViewProps> = ({
  setActiveTab,
  setShowAddSupplier,
  suppliers,
  products = [],
  sales = [],
  saleItems = [],
  supplierPayments = [],
  customers = [],
  fetchSupplierHistory,
  formatPrice,
  setShowSupplierPaymentModal,
  setEditingSupplier,
  handleDeleteSupplier,
  setShowSupplierSummaryModal,
  verifyAdminPermission,
}) => {
  const [supplierSearchTerm, setSupplierSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<SupplierStatusFilter>('all');
  const [sortType, setSortType] = useState<SupplierSortType>(() => {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('supplier_view_sort_type') as SupplierSortType | null;
      if (saved && VALID_SORTS.includes(saved)) {
        return saved;
      }
    }
    return 'net_desc';
  });

  useEffect(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('supplier_view_sort_type', sortType);
    }
  }, [sortType]);

  const supplierMetrics = useMemo(() => {
    return calculateSupplierAndCashBasisMetrics(
      suppliers,
      products,
      sales,
      saleItems,
      supplierPayments,
      customers
    );
  }, [suppliers, products, sales, saleItems, supplierPayments, customers]);

  const statusCounts = useMemo(() => {
    let due = 0;
    let pendingDebt = 0;
    let settled = 0;
    for (const s of suppliers) {
      const m = s.id !== undefined ? supplierMetrics.bySupplierId.get(s.id) : undefined;
      const cur = m ? m.currentBalance : Number(s.balance || 0);
      const pend = m ? m.pendingDebtDues : 0;
      const net = m ? m.netTotalWithInventory : cur;
      if (cur > 0.001) due += 1;
      if (pend > 0.001) pendingDebt += 1;
      if (cur <= 0.001 && net <= 0.001) settled += 1;
    }
    return { all: suppliers.length, due, pendingDebt, settled };
  }, [suppliers, supplierMetrics]);

  const filteredSuppliers = useMemo(() => {
    return filterAndSortSuppliers({
      suppliers,
      metricsById: supplierMetrics.bySupplierId,
      searchTerm: supplierSearchTerm,
      statusFilter,
      sortType,
    });
  }, [suppliers, supplierMetrics.bySupplierId, supplierSearchTerm, statusFilter, sortType]);

  const g = supplierMetrics.global;

  const triggerSupplierPayment = (supplier: any) => {
    if (!setShowSupplierPaymentModal) return;
    if (verifyAdminPermission) {
      verifyAdminPermission(
        'supplier_payment',
        () => setShowSupplierPaymentModal(supplier),
        '💸 تسديد / تسليم دفعة مالية للمورد'
      );
    } else {
      setShowSupplierPaymentModal(supplier);
    }
  };

  return (
    <motion.div
      key="suppliers"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-4"
      dir="rtl"
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            aria-label="العودة للوحة الرئيسية"
            className="text-slate-500 hover:text-emerald-600 hover:bg-slate-100 p-2 rounded-full transition-colors cursor-pointer shrink-0"
          >
            <Home className="w-5 h-5" />
          </button>
          <div className="text-right">
            <h2 className="text-xl font-black text-slate-800 tracking-tight">إدارة الموردين والشركات</h2>
            <p className="text-xs text-slate-500 font-medium">متابعة المستحقات، المخزون المرتبط، وعمليات التسليم</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {setShowSupplierSummaryModal && (
            <Button
              variant="outline"
              className="flex items-center gap-1.5 rounded-2xl bg-amber-50/70 border-amber-200 text-amber-900 hover:bg-amber-100 text-xs font-black px-3.5 py-2.5"
              onClick={() => setShowSupplierSummaryModal(true)}
            >
              <BarChart3 className="w-4 h-4 text-amber-600" />
              <span>ملخص رأس المال</span>
            </Button>
          )}
          <Button
            variant="outline"
            className="flex items-center gap-1.5 rounded-2xl bg-white shadow-2xs hover:bg-slate-50 border-slate-200 text-slate-800 text-xs font-black px-3.5 py-2.5"
            onClick={() => setShowAddSupplier(true)}
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            <span>إضافة مورد جديد</span>
          </Button>
        </div>
      </div>

      {/* Global Suppliers Accounting Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-white border border-amber-200/80 rounded-2xl p-3 text-right shadow-2xs">
          <p className="text-[10px] font-black text-amber-700">المستحق حالياً (من المباع)</p>
          <p className="text-base font-black font-mono text-amber-950 mt-0.5">{formatPrice(g.currentBalance)}</p>
          {g.pendingDebtDues > 0 ? (
            <p className="text-[9.5px] font-bold text-rose-700 mt-0.5">+ معلق بالآجل: {formatPrice(g.pendingDebtDues)}</p>
          ) : (
            <p className="text-[9.5px] font-medium text-slate-400 mt-0.5">مستحق المبيعات المحصلة</p>
          )}
        </div>

        <div className="bg-white border border-emerald-200/80 rounded-2xl p-3 text-right shadow-2xs">
          <p className="text-[10px] font-black text-emerald-700">إجمالي المسلم للموردين</p>
          <p className="text-base font-black font-mono text-emerald-800 mt-0.5">{formatPrice(g.totalPaid)}</p>
          <p className="text-[9.5px] font-medium text-slate-400 mt-0.5">{g.paymentsCount} دفعة مسددة</p>
        </div>

        <div className="bg-white border border-indigo-200/80 rounded-2xl p-3 text-right shadow-2xs">
          <p className="text-[10px] font-black text-indigo-700">المتبقي في المخزون (بالتكلفة)</p>
          <p className="text-base font-black font-mono text-indigo-900 mt-0.5">{formatPrice(g.inventoryCostValue)}</p>
          <p className="text-[9.5px] font-medium text-slate-400 mt-0.5">{g.productsCount} صنف مرتبط</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100/60 border border-purple-200 rounded-2xl p-3 text-right shadow-2xs">
          <p className="text-[10px] font-black text-purple-900">صافي الإجمالي (شامل المخزون)</p>
          <p className="text-base font-black font-mono text-purple-950 mt-0.5">{formatPrice(g.netTotalWithInventory)}</p>
          <p className="text-[9px] font-bold text-purple-700 mt-0.5 truncate">
            {formatPrice(g.totalGrossWithInventory)} − {formatPrice(g.totalPaid)} مسلّم
          </p>
        </div>
      </div>

      <div className="bg-amber-50/80 border border-amber-200/70 p-3 rounded-2xl">
        <p className="text-[10.5px] text-amber-800 font-bold leading-relaxed">
          💡 يحتسب النظام مسارين بدقة: (1) <strong>المستحق حالياً للتسليم</strong> من البضاعة المباعة والمحصلة نقداً مستقطعاً منه المسلم، و(2) <strong>صافي الإجمالي الشامل للمخزون</strong> = (المباع + المتبقي في المخزون بالتكلفة) مستقطعاً منه إجمالي المسلم للمورد.
        </p>
      </div>

      {/* Search, Sort & Filter Controls */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
            <input
              type="text"
              placeholder="ابحث عن مورد بالاسم، رقم الهاتف، أو الشركة..."
              className="w-full py-2.5 px-3 pr-9 pl-8 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none shadow-2xs transition-all text-right font-bold text-xs sm:text-sm text-slate-800 placeholder-slate-400"
              value={supplierSearchTerm}
              onChange={(e) => setSupplierSearchTerm(e.target.value)}
            />
            {supplierSearchTerm && (
              <button
                type="button"
                aria-label="مسح البحث"
                onClick={() => setSupplierSearchTerm('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 rounded-full cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="shrink-0 flex items-center bg-amber-50/90 border border-amber-200 rounded-xl shadow-2xs px-2.5 py-0.5 overflow-hidden transition-all hover:bg-amber-100/70 focus-within:ring-2 focus-within:ring-amber-500/20">
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600 ml-1.5 shrink-0" />
            <span className="text-xs font-extrabold text-amber-900 whitespace-nowrap">ترتيب:</span>
            <select
              value={sortType}
              onChange={(e) => setSortType(e.target.value as SupplierSortType)}
              aria-label="ترتيب الموردين"
              className="py-1.5 px-1 bg-transparent border-none outline-none text-xs font-black text-amber-950 cursor-pointer appearance-none pr-5 relative z-10"
              style={{
                backgroundImage:
                  'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'left 0.25rem center',
                backgroundSize: '0.85em',
              }}
            >
              <option value="net_desc">💎 الأعلى إجمالياً (شامل المخزون)</option>
              <option value="balance_desc">💰 الأعلى مستحقاً حالياً</option>
              <option value="paid_desc">💸 الأعلى مبالغاً مسلّمة</option>
              <option value="newest">✨ الأحدث إضافة</option>
              <option value="oldest">📅 الأقدم إضافة</option>
              <option value="name_asc">🔤 أبجدياً (أ - ي)</option>
            </select>
          </div>
        </div>

        {/* Status Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {[
            { id: 'all', label: `الكل (${statusCounts.all})` },
            { id: 'due', label: `عليهم مستحق حالي (${statusCounts.due})` },
            { id: 'pending_debt', label: `آجل معلق (${statusCounts.pendingDebt})` },
            { id: 'settled', label: `خالصين (${statusCounts.settled})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as SupplierStatusFilter)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition-all shrink-0 cursor-pointer border ${
                statusFilter === tab.id
                  ? 'bg-slate-800 text-white border-slate-800 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Suppliers List */}
      <div className="grid grid-cols-1 gap-3">
        {filteredSuppliers.map((s, idx) => {
          const m = s.id !== undefined ? supplierMetrics.bySupplierId.get(s.id) : undefined;
          const currentBalance = m ? m.currentBalance : Number(s.balance || 0);
          const pendingDebt = m ? m.pendingDebtDues : 0;
          const inventoryCost = m ? m.inventoryCostValue : 0;
          const totalPaid = m ? m.totalPaid : 0;
          const netWithInventory = m ? m.netTotalWithInventory : currentBalance;
          const productsCount = m ? m.productsCount : 0;

          return (
            <Card
              key={`supplier-card-list-${s.id ?? 'no-id'}-${idx}`}
              className="hover:border-amber-300 transition-all cursor-pointer p-0 overflow-hidden bg-white border border-slate-200/80 shadow-2xs hover:shadow-sm rounded-2xl"
              onClick={() => fetchSupplierHistory(s)}
            >
              <div className="p-3.5 sm:p-4 space-y-3">
                {/* Header Row: Avatar + Name/Phone/Company + Quick Actions */}
                <div className="flex flex-wrap justify-between items-start gap-2.5">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-11 h-11 bg-gradient-to-br from-amber-50 to-amber-100 text-amber-700 rounded-2xl flex items-center justify-center font-black text-lg shadow-2xs border border-amber-200/70 shrink-0">
                      {(s.name || 'م').charAt(0)}
                    </div>
                    <div className="text-right min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-black text-slate-800 text-sm sm:text-base truncate">{s.name}</p>
                        {s.company && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg border border-slate-200/70">
                            <Building2 className="w-2.5 h-2.5 text-slate-400" />
                            {s.company}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 font-bold flex items-center gap-1 mt-0.5 font-mono">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{s.phone || 'لم يسجل رقم هاتف'}</span>
                      </p>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {setShowSupplierPaymentModal && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerSupplierPayment(s);
                        }}
                        className={`inline-flex items-center gap-1 font-black text-[11px] px-2.5 py-1.5 rounded-xl cursor-pointer transition-colors shadow-2xs ${
                          currentBalance > 0
                            ? 'bg-amber-100 text-amber-950 hover:bg-amber-200 border border-amber-200/80'
                            : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/80'
                        }`}
                        title="تسليم دفعة مالية للمورد"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>تسليم دفعة</span>
                      </button>
                    )}

                    {setEditingSupplier && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSupplier(s);
                        }}
                        className="text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 p-2 rounded-xl cursor-pointer transition-colors"
                        title="تعديل بيانات المورد"
                        aria-label="تعديل بيانات المورد"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}

                    {handleDeleteSupplier && s.id != null && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSupplier(s.id);
                        }}
                        className="text-rose-400 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-xl cursor-pointer transition-colors"
                        title="حذف المورد"
                        aria-label="حذف المورد"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Responsive Two-Column Financial Boxes */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-50/90 px-3 py-2 rounded-xl border border-slate-200/70 text-right">
                    <p className="text-[9.5px] text-slate-500 font-extrabold mb-0.5">المستحق حالياً (من المباع)</p>
                    <p className={`font-mono font-black text-sm sm:text-base ${currentBalance > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
                      {formatPrice(currentBalance)}
                    </p>
                  </div>
                  <div className="bg-purple-50/80 px-3 py-2 rounded-xl border border-purple-200/70 text-right">
                    <p className="text-[9.5px] text-purple-800 font-extrabold mb-0.5">الإجمالي مع المخزون (بعد المسلم)</p>
                    <p className={`font-mono font-black text-sm sm:text-base ${netWithInventory > 0 ? 'text-purple-950' : 'text-emerald-700'}`}>
                      {formatPrice(netWithInventory)}
                    </p>
                  </div>
                </div>

                {/* Footer Breakdown Badges */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[10px] font-bold text-slate-500">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-lg font-mono border border-indigo-100">
                      📦 المخزون ({productsCount}): {formatPrice(inventoryCost)}
                    </span>
                    <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-lg font-mono border border-emerald-100">
                      💸 المسلم: {formatPrice(totalPaid)}
                    </span>
                    {pendingDebt > 0 && (
                      <span className="bg-rose-50 text-rose-700 px-2 py-0.5 rounded-lg font-mono border border-rose-100">
                        ⏳ آجل معلق: {formatPrice(pendingDebt)}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-700">
                    <span>كشف الحساب</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>

                {s.notes && (
                  <p className="text-[10px] text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100 truncate">
                    📝 {s.notes}
                  </p>
                )}
              </div>
            </Card>
          );
        })}

        {filteredSuppliers.length === 0 && (
          <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200">
            <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-slate-500 font-bold text-sm">
              {suppliers.length === 0 ? 'لا يوجد موردين مسجلين حتى الآن.' : 'لا يوجد موردين مطابقين لخيارات البحث أو التصفية.'}
            </p>
            {suppliers.length === 0 ? (
              <Button variant="outline" className="mt-4 rounded-2xl" onClick={() => setShowAddSupplier(true)}>
                أضف موردك الأول الآن
              </Button>
            ) : (
              <Button
                variant="outline"
                className="mt-4 rounded-2xl"
                onClick={() => {
                  setSupplierSearchTerm('');
                  setStatusFilter('all');
                }}
              >
                إعادة ضبط البحث والتصفية
              </Button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export const SuppliersView = memo(SuppliersViewComponent);
export default SuppliersView;
