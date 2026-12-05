import React, { useState, useMemo, memo } from 'react';
import { motion } from 'motion/react';
import { 
  Home, 
  Plus, 
  Search, 
  Users 
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { calculateSupplierAndCashBasisMetrics } from '../../utils/accounting';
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
}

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
}) => {
  const [supplierSearchTerm, setSupplierSearchTerm] = useState('');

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

  const filteredSuppliers = useMemo(() => {
    const term = supplierSearchTerm.trim().toLowerCase();
    if (!term) return suppliers;
    return suppliers.filter(s => s.name && s.name.toLowerCase().includes(term));
  }, [suppliers, supplierSearchTerm]);

  const g = supplierMetrics.global;

  return (
    <motion.div 
      key="suppliers"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-4"
    >
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <button onClick={() => setActiveTab('dashboard')} className="text-slate-500 hover:text-emerald-600 hover:bg-slate-100 p-1.5 rounded-full transition-colors">
            <Home className="w-6 h-6" />
          </button>
          <h2 className="text-xl font-extrabold text-slate-800 tracking-tight text-right">إدارة الموردين والشركات</h2>
        </div>
        <Button variant="outline" className="flex items-center gap-2 rounded-2xl" onClick={() => setShowAddSupplier(true)}>
          <Plus className="w-4 h-4" /> إضافة مورد جديد
        </Button>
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

      <div className="bg-amber-100/30 border border-amber-100 p-3 rounded-2xl mb-4">
        <p className="text-[10px] text-amber-700 font-bold leading-relaxed">
          💡 يحتسب النظام مسارين بدقة: (1) <strong>المستحق حالياً للتسليم</strong> من البضاعة المباعة والمحصلة نقداً مستقطعاً منه المسلم، و(2) <strong>صافي الإجمالي الشامل للمخزون</strong> = (المباع + المتبقي في المخزون بالتكلفة) مستقطعاً منه إجمالي المسلم للمورد.
        </p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute right-3 top-3.5 text-slate-400 w-5 h-5" />
        <input 
          type="text" 
          placeholder="ابحث عن مورد بالاسم..." 
          className="w-full p-3.5 pr-11 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none shadow-sm transition-all text-right"
          value={supplierSearchTerm}
          onChange={(e) => setSupplierSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-3">
        {filteredSuppliers.map((s, idx) => {
          const m = s.id !== undefined ? supplierMetrics.bySupplierId.get(s.id) : undefined;
          const currentBalance = m ? m.currentBalance : Number(s.balance || 0);
          const pendingDebt = m ? m.pendingDebtDues : 0;
          const inventoryCost = m ? m.inventoryCostValue : 0;
          const totalPaid = m ? m.totalPaid : 0;
          const netWithInventory = m ? m.netTotalWithInventory : currentBalance;

          return (
            <Card 
              key={`supplier-card-list-${s.id ?? 'no-id'}-${idx}`} 
              className="hover:border-amber-200 transition-all cursor-pointer p-0 overflow-hidden bg-white border border-slate-100/60 shadow-xs" 
              onClick={() => fetchSupplierHistory(s)}
            >
              <div className="p-4 space-y-2.5">
                <div className="flex justify-between items-center gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-[1.15rem] flex items-center justify-center font-black text-lg shadow-xs border border-amber-100/50 shrink-0">
                      {s.name.charAt(0)}
                    </div>
                    <div className="text-right min-w-0">
                      <p className="font-extrabold text-slate-800 truncate">{s.name}</p>
                      <p className="text-[11px] text-slate-400 font-bold">{s.phone || 'لم يسجل رقم هاتف'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-left bg-purple-50/80 px-3 py-1.5 rounded-2xl border border-purple-100">
                      <p className="text-[8px] text-purple-700 font-extrabold mb-0.5">الإجمالي مع المخزون (بعد المسلم)</p>
                      <p className={`font-mono font-black text-sm ${netWithInventory > 0 ? 'text-purple-950' : 'text-emerald-700'}`}>
                        {formatPrice(netWithInventory)}
                      </p>
                    </div>
                    <div className="text-left bg-slate-50/70 px-3 py-1.5 rounded-2xl border border-slate-100/80">
                      <p className="text-[8px] text-slate-500 font-extrabold mb-0.5">المستحق من المباع</p>
                      <p className={`font-mono font-black text-sm ${currentBalance > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
                        {formatPrice(currentBalance)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-[10px] font-bold text-slate-500">
                  <span className="bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded-lg font-mono">
                    📦 المخزون: {formatPrice(inventoryCost)}
                  </span>
                  <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-lg font-mono">
                    💸 المسلم: {formatPrice(totalPaid)}
                  </span>
                  {pendingDebt > 0 && (
                    <span className="bg-rose-50 text-rose-700 px-2 py-0.5 rounded-lg font-mono">
                      ⏳ آجل معلق: {formatPrice(pendingDebt)}
                    </span>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
        
        {filteredSuppliers.length === 0 && (
          <div className="text-center py-20">
            <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-slate-400 font-bold">لم يتم العثور على موردين.</p>
            <Button variant="outline" className="mt-4" onClick={() => setShowAddSupplier(true)}>أضف موردك الأول الآن</Button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export const SuppliersView = memo(SuppliersViewComponent);
export default SuppliersView;

