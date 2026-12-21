import React from 'react';
import { motion } from 'motion/react';
import { Button } from '../ui/Button';
import {
  Briefcase,
  X,
  Wallet,
  FileText,
  Package,
  RotateCcw,
  PackageMinus,
  RefreshCw,
  PackagePlus,
  Edit2,
  Building2,
  Phone,
} from 'lucide-react';
import { Supplier } from '../../types';

export interface SupplierDetailsModalProps {
  showSupplierDetails: Supplier | null;
  setShowSupplierDetails: (supplier: Supplier | null) => void;
  supplierDetailsTab: string;
  setSupplierDetailsTab: (tab: any) => void;
  supplierHistory: {
    stats: {
      totalSoldValue: number;
      totalPayments: number;
      currentInventoryValue: number;
      currentInventoryStock: number;
      totalReceivedQuantity: number;
      totalSoldQuantity: number;
      pendingDebtDues?: number;
      settledSoldValue?: number;
      totalAllDues?: number;
      netTotalWithInventory?: number;
      totalGrossWithInventory?: number;
    };
    payments: any[];
    products: any[];
    inventoryLogs: any[];
  };
  formatPrice: (amount: number) => string;
  getProductBadgeStyles: (productName: string) => { bg: string; dot: string };
  formatDateWithDay: (dateStr: string) => string;
  setSelectedSupplierPayment: (pay: any) => void;
  verifyAdminPermission: (action: string, callback: () => void, label?: string) => void;
  setShowSupplierPaymentModal: (supplier: Supplier | null) => void;
  onEditSupplier?: (supplier: Supplier) => void;
  onReversePayment?: (payment: any) => void;
}

export const SupplierDetailsModal: React.FC<SupplierDetailsModalProps> = ({
  showSupplierDetails,
  setShowSupplierDetails,
  supplierDetailsTab,
  setSupplierDetailsTab,
  supplierHistory,
  formatPrice,
  getProductBadgeStyles,
  formatDateWithDay,
  setSelectedSupplierPayment,
  verifyAdminPermission,
  setShowSupplierPaymentModal,
  onEditSupplier,
  onReversePayment,
}) => {
  if (!showSupplierDetails) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 whitespace-normal backdrop-blur-sm"
      dir="rtl"
      onClick={() => setShowSupplierDetails(null)}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        className="bg-slate-50 w-full rounded-t-3xl sm:rounded-3xl sm:max-w-2xl h-[94vh] sm:h-[88vh] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white p-4 sm:p-5 border-b border-slate-100 shadow-sm">
          <div className="flex justify-between items-start gap-2 mb-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center border border-amber-200/80 shrink-0">
                <Briefcase className="text-amber-600 w-6 h-6" />
              </div>
              <div className="text-right min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xl sm:text-2xl font-black text-slate-800 leading-tight truncate">
                    {showSupplierDetails.name}
                  </h3>
                  {onEditSupplier && (
                    <button
                      type="button"
                      onClick={() => onEditSupplier(showSupplierDetails)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer"
                      title="تعديل بيانات المورد"
                      aria-label="تعديل بيانات المورد"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 mt-0.5 font-medium">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {showSupplierDetails.phone || 'بدون هاتف'}
                  </span>
                  {showSupplierDetails.company && (
                    <span className="inline-flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      {showSupplierDetails.company}
                    </span>
                  )}
                </div>
                {showSupplierDetails.notes && (
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">📝 {showSupplierDetails.notes}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSupplierDetails(null)}
              aria-label="إغلاق"
              className="p-2 hover:bg-slate-100 rounded-full transition-colors cursor-pointer text-slate-400 hover:text-slate-700 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary Highlight Cards */}
          {(() => {
            const currentBal = Number(showSupplierDetails.balance || 0);
            const pendingDebt = Number(supplierHistory.stats.pendingDebtDues || 0);
            const invVal = Number(supplierHistory.stats.currentInventoryValue || 0);
            const paidVal = Number(supplierHistory.stats.totalPayments || 0);
            const netWithInventory = supplierHistory.stats.netTotalWithInventory ?? (currentBal + pendingDebt + invVal);
            const grossWithInventory = supplierHistory.stats.totalGrossWithInventory ?? (netWithInventory + paidVal);
            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                <div className="bg-gradient-to-br from-amber-50 to-amber-100/40 p-3.5 rounded-2xl border border-amber-200/80 flex justify-between items-center text-right gap-2">
                  <div>
                    <p className="text-[10px] text-amber-800 font-black mb-0.5">المستحق الحالي للتسليم (من المباع)</p>
                    <p className="text-xl font-black text-amber-950 font-mono">{formatPrice(currentBal)}</p>
                    {pendingDebt > 0 && (
                      <p className="text-[10px] text-rose-700 font-bold mt-0.5">+ آجل معلق: {formatPrice(pendingDebt)}</p>
                    )}
                  </div>
                  <span className="text-[9.5px] bg-amber-200/80 text-amber-900 px-2 py-1 rounded-lg font-bold shrink-0">
                    من المبيعات
                  </span>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 p-3.5 rounded-2xl border border-purple-200/90 flex justify-between items-center text-right gap-2">
                  <div>
                    <p className="text-[10px] text-purple-900 font-black mb-0.5">صافي الإجمالي (شامل المخزون - المسلم)</p>
                    <p className="text-xl font-black text-purple-950 font-mono">{formatPrice(netWithInventory)}</p>
                    <p className="text-[9.5px] text-purple-700 font-bold mt-0.5 font-mono">
                      {formatPrice(grossWithInventory)} − {formatPrice(paidVal)} مسلّم
                    </p>
                  </div>
                  <span className="text-[9.5px] bg-purple-200/80 text-purple-900 px-2 py-1 rounded-lg font-bold shrink-0">
                    حالي+معلق+مخزن
                  </span>
                </div>
              </div>
            );
          })()}

          <div className="text-right">
            <p className="text-[10px] text-slate-400 font-bold leading-normal">
              اضغط على أي بطاقة أدناه لعرض سجل التسليمات، المبيعات، أو تفاصيل الأصناف والمخزون.
            </p>
          </div>
        </div>

        {/* Ledger Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 text-right">
          {/* Clickable Metric Cards - Interactive Tabs */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Card 1: Sales / COGS */}
            <button
              type="button"
              onClick={() => setSupplierDetailsTab('sales')}
              className={`p-3 rounded-2xl border text-right transition-all duration-200 active:scale-[0.98] cursor-pointer flex flex-col justify-between h-[96px] ${
                supplierDetailsTab === 'sales'
                  ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-500/15 shadow-xs font-semibold'
                  : 'bg-white border-slate-200/70 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="flex justify-between items-center w-full">
                <span className={`text-[10px] font-black ${supplierDetailsTab === 'sales' ? 'text-amber-800' : 'text-slate-500'}`}>
                  إجمالي المبيعات للعملاء
                </span>
                <span className={`w-2 h-2 rounded-full ${supplierDetailsTab === 'sales' ? 'bg-amber-500 animate-pulse' : 'bg-transparent'}`} />
              </div>
              <p className={`text-base font-black font-mono leading-tight ${supplierDetailsTab === 'sales' ? 'text-amber-950' : 'text-slate-800'}`}>
                {formatPrice(supplierHistory.stats.totalSoldValue)}
              </p>
              <p className="text-[9px] text-slate-400 font-medium truncate">تكلفة البضائع التي تم بيعها وصرفها</p>
            </button>

            {/* Card 2: Payments Ledger */}
            <button
              type="button"
              onClick={() => setSupplierDetailsTab('payments')}
              className={`p-3 rounded-2xl border text-right transition-all duration-200 active:scale-[0.98] cursor-pointer flex flex-col justify-between h-[96px] ${
                supplierDetailsTab === 'payments'
                  ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-500/15 shadow-xs font-semibold'
                  : 'bg-white border-slate-200/70 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="flex justify-between items-center w-full">
                <span className={`text-[10px] font-black ${supplierDetailsTab === 'payments' ? 'text-emerald-800' : 'text-slate-500'}`}>
                  سجل التسليمات ({supplierHistory.payments?.length || 0})
                </span>
                <span className={`w-2 h-2 rounded-full ${supplierDetailsTab === 'payments' ? 'bg-emerald-500 animate-pulse' : 'bg-transparent'}`} />
              </div>
              <p className={`text-base font-black font-mono leading-tight ${supplierDetailsTab === 'payments' ? 'text-emerald-950' : 'text-emerald-800'}`}>
                {formatPrice(supplierHistory.stats.totalPayments)}
              </p>
              <p className="text-[9px] text-slate-400 font-medium truncate">عرض أو إرجاع الدفعات المسلمة للمورد</p>
            </button>

            {/* Card 3: Stock Value */}
            <button
              type="button"
              onClick={() => setSupplierDetailsTab('products')}
              className={`p-3 rounded-2xl border text-right transition-all duration-200 active:scale-[0.98] cursor-pointer flex flex-col justify-between h-[96px] ${
                supplierDetailsTab === 'products'
                  ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-500/15 shadow-xs font-semibold'
                  : 'bg-white border-slate-200/70 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="flex justify-between items-center w-full">
                <span className={`text-[10px] font-black ${supplierDetailsTab === 'products' ? 'text-indigo-800' : 'text-slate-500'}`}>
                  البضاعة الحالية بالمخزن ({supplierHistory.products?.length || 0})
                </span>
                <span className={`w-2 h-2 rounded-full ${supplierDetailsTab === 'products' ? 'bg-indigo-500 animate-pulse' : 'bg-transparent'}`} />
              </div>
              <p className={`text-base font-black font-mono leading-tight ${supplierDetailsTab === 'products' ? 'text-indigo-950' : 'text-slate-800'}`}>
                {formatPrice(supplierHistory.stats.currentInventoryValue)}
              </p>
              <p className="text-[9px] text-slate-400 font-medium truncate">قيمة المخزون المتبقي بسعر الجملة</p>
            </button>

            {/* Card 4: Stock Qty */}
            <button
              type="button"
              onClick={() => setSupplierDetailsTab('stock_qty')}
              className={`p-3 rounded-2xl border text-right transition-all duration-200 active:scale-[0.98] cursor-pointer flex flex-col justify-between h-[96px] ${
                supplierDetailsTab === 'stock_qty'
                  ? 'bg-blue-50 border-blue-300 ring-2 ring-blue-500/15 shadow-xs font-semibold'
                  : 'bg-white border-slate-200/70 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="flex justify-between items-center w-full">
                <span className={`text-[10px] font-black ${supplierDetailsTab === 'stock_qty' ? 'text-blue-800' : 'text-slate-500'}`}>
                  الكميات وحركة المخزون
                </span>
                <span className={`w-2 h-2 rounded-full ${supplierDetailsTab === 'stock_qty' ? 'bg-blue-500 animate-pulse' : 'bg-transparent'}`} />
              </div>
              <p className={`text-base font-black font-mono leading-tight ${supplierDetailsTab === 'stock_qty' ? 'text-blue-950' : 'text-blue-800'}`}>
                {supplierHistory.stats.currentInventoryStock} قطعة
              </p>
              <p className="text-[9px] text-slate-400 font-medium truncate">إجمالي كمية القطع المتوفرة للبيع</p>
            </button>
          </div>

          {/* Section Heading */}
          <div className="pt-1 flex justify-between items-center">
            {supplierDetailsTab === 'sales' && (
              <h4 className="text-xs font-black text-amber-800 flex items-center gap-1">
                <span>📈</span>
                <span>تفاصيل مبيعات البضائع وتصريفها للعملاء</span>
              </h4>
            )}
            {supplierDetailsTab === 'payments' && (
              <h4 className="text-xs font-black text-emerald-800 flex items-center gap-1">
                <span>💸</span>
                <span>سجل حوالات السداد والدفعات المسلمة للمورد</span>
              </h4>
            )}
            {supplierDetailsTab === 'products' && (
              <h4 className="text-xs font-black text-indigo-800 flex items-center gap-1">
                <span>📦</span>
                <span>قائمة الأصناف وقيمة المخزون الحالي بسعر الجملة</span>
              </h4>
            )}
            {supplierDetailsTab === 'stock_qty' && (
              <h4 className="text-xs font-black text-blue-800 flex items-center gap-1">
                <span>📥</span>
                <span>حركة التوريدات اليدوية ومخزون البداية للأصناف</span>
              </h4>
            )}
          </div>

          {/* --- SUB-VIEW: SALES LOGS DETAILED --- */}
          {supplierDetailsTab === 'sales' && (() => {
            const allLogs = supplierHistory.inventoryLogs || [];
            const salesLogs = allLogs.filter(log => log.change_amount < 0);

            return (
              <div className="space-y-3.5">
                {supplierHistory.stats.totalSoldValue > 0 && (
                  <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-3">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-400">نسبة سداد قيمة المبيعات</span>
                      <span className="text-emerald-600">
                        {Math.min(100, Math.round((supplierHistory.stats.totalPayments / supplierHistory.stats.totalSoldValue) * 100))}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, Math.round((supplierHistory.stats.totalPayments / supplierHistory.stats.totalSoldValue) * 100))}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium leading-normal">
                      تم تسليم <strong className="text-emerald-600 font-mono">{formatPrice(supplierHistory.stats.totalPayments)}</strong> من إجمالي قيمة مبيعاته والبالغة <strong className="text-slate-700 font-mono">{formatPrice(supplierHistory.stats.totalSoldValue)}</strong>.
                    </p>
                  </div>
                )}

                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-2.5">
                  <span className="text-[10px] text-slate-400 font-black block">تحليل حركة القطع</span>
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="bg-slate-50/70 p-2 rounded-xl">
                      <p className="text-[9px] text-slate-400 font-bold">إجمالي المستلم</p>
                      <p className="text-xs font-black text-slate-700 font-mono">{supplierHistory.stats.totalReceivedQuantity} قطعة</p>
                    </div>
                    <div className="bg-indigo-50/70 p-2 rounded-xl">
                      <p className="text-[9px] text-indigo-500 font-bold">إجمالي المباع</p>
                      <p className="text-xs font-black text-indigo-700 font-mono">{supplierHistory.stats.totalSoldQuantity} قطعة</p>
                    </div>
                  </div>
                  {supplierHistory.stats.totalReceivedQuantity > 0 && (
                    <div className="space-y-1 pt-1.5">
                      <div className="flex justify-between text-[9px] font-bold text-slate-400">
                        <span>معدل تصريف الكميات</span>
                        <span>{Math.round((supplierHistory.stats.totalSoldQuantity / supplierHistory.stats.totalReceivedQuantity) * 100)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full"
                          style={{ width: `${Math.min(100, Math.round((supplierHistory.stats.totalSoldQuantity / supplierHistory.stats.totalReceivedQuantity) * 100))}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                  {salesLogs.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-slate-400 text-xs font-bold">لا توجد مبيعات مسجلة لهذا المورد حتى الآن</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-right border-collapse whitespace-nowrap">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-[10px] font-black">
                            <th className="py-2 px-3">المنتج / الصنف</th>
                            <th className="py-2 px-3 text-center">الكمية المباعة</th>
                            <th className="py-2 px-3 text-center">تكلفة الحبة</th>
                            <th className="py-2 px-3 text-center">الإجمالي</th>
                            <th className="py-2 px-3 text-left">التاريخ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {salesLogs.map((log, idx) => {
                            const costPrice = log.cost_price || 0;
                            const totalCost = Math.abs(log.change_amount) * costPrice;
                            const badgeStyle = getProductBadgeStyles(log.product_name || '');
                            return (
                              <tr key={`supp-sale-log-${log.id ?? 'log'}-${idx}`} className="hover:bg-slate-50/50">
                                <td className="py-2.5 px-3">
                                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${badgeStyle.bg}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${badgeStyle.dot}`} />
                                    {log.product_name}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center font-black text-rose-600 font-mono">
                                  {log.change_amount} قطعة
                                </td>
                                <td className="py-2.5 px-3 text-center text-slate-500 font-mono">
                                  {formatPrice(costPrice)}
                                </td>
                                <td className="py-2.5 px-3 text-center font-extrabold text-slate-700 font-mono">
                                  {formatPrice(totalCost)}
                                </td>
                                <td className="py-2.5 px-3 text-left text-[9px] text-slate-400 font-mono">
                                  {formatDateWithDay(log.created_at)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* --- SUB-VIEW: PAYMENTS LEDGER --- */}
          {supplierDetailsTab === 'payments' && (
            <div className="space-y-3">
              {(!supplierHistory.payments || supplierHistory.payments.length === 0) ? (
                <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-200">
                  <div className="bg-slate-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Wallet className="text-slate-300 w-6 h-6" />
                  </div>
                  <p className="text-slate-400 text-xs font-bold">لا توجد دفعات تسليم مسجلة لهذا المورد</p>
                </div>
              ) : (
                supplierHistory.payments.map((pay, idx) => (
                  <div
                    key={`supp-payment-${pay.id ?? 'pay'}-${idx}`}
                    onClick={() => setSelectedSupplierPayment({ ...pay, supplier_name: showSupplierDetails.name })}
                    className={`bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/70 border-r-4 ${
                      pay.amount < 0 ? 'border-r-amber-500' : 'border-r-emerald-500'
                    } shadow-2xs flex flex-col gap-2.5 cursor-pointer hover:bg-slate-50/90 transition-all`}
                  >
                    <div className="flex justify-between items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-500 font-mono">
                          {pay.payment_date ? formatDateWithDay(pay.payment_date) : 'بدون تاريخ'}
                        </span>
                        {pay.user_name && (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold">
                            بواسطة: {pay.user_name}
                          </span>
                        )}
                      </div>

                      <span className={`font-black ${pay.amount < 0 ? 'text-amber-700' : 'text-emerald-700'} font-mono text-base whitespace-nowrap`}>
                        {formatPrice(pay.amount)}
                      </span>
                    </div>

                    {pay.notes ? (
                      <p className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 leading-relaxed flex items-start gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="break-words">{pay.notes}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic">بدون ملاحظات مسجلة</p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[10px] text-slate-400 font-bold">اضغط لعرض التفاصيل وطباعة السند</span>
                      {onReversePayment && pay.id != null && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReversePayment({ ...pay, supplier_name: showSupplierDetails.name });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 transition-colors cursor-pointer"
                          title="إرجاع وإلغاء عملية التسليم واستعادة الرصيد"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>إرجاع التسليم</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* --- SUB-VIEW: PRODUCTS LIST (STOCK VALUE) --- */}
          {supplierDetailsTab === 'products' && (
            <div className="space-y-3">
              {(!supplierHistory.products || supplierHistory.products.length === 0) ? (
                <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-200">
                  <div className="bg-slate-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Package className="text-slate-300 w-6 h-6" />
                  </div>
                  <p className="text-slate-400 text-xs font-bold">لا توجد منتجات مسجلة تتبع هذا المورد</p>
                </div>
              ) : (
                supplierHistory.products.map((prod, idx) => {
                  const prodLogs = supplierHistory.inventoryLogs.filter(l => l.product_id === prod.id);
                  const soldQty =
                    prodLogs.filter(l => l.reason === 'sale').reduce((sum, l) => sum + Math.abs(l.change_amount), 0) -
                    prodLogs.filter(l => l.reason === 'sale_cancel').reduce((sum, l) => sum + l.change_amount, 0);
                  const suppliedQty = prodLogs
                    .filter(l => l.change_amount > 0 && l.reason !== 'sale_cancel')
                    .reduce((sum, l) => sum + l.change_amount, 0);

                  let stockBadgeClass = '';
                  let stockText = '';
                  if (prod.stock_quantity === 0) {
                    stockBadgeClass = 'bg-rose-50 text-rose-700 border-rose-100';
                    stockText = 'نفذت الكمية';
                  } else if (prod.stock_quantity < 5) {
                    stockBadgeClass = 'bg-amber-50 text-amber-700 border-amber-100';
                    stockText = `مخزون منخفض: ${prod.stock_quantity}`;
                  } else {
                    stockBadgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-100';
                    stockText = `متوفر: ${prod.stock_quantity}`;
                  }

                  return (
                    <div key={`supp-prod-${prod.id ?? 'prod'}-${idx}`} className="bg-white p-4 rounded-2xl shadow-xs border border-slate-100 hover:shadow-sm transition-all flex flex-col gap-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="space-y-1 min-w-0">
                          <p className="font-extrabold text-slate-800 text-sm truncate">{prod.name}</p>
                          <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                            <span>تكلفة الجملة: <strong className="text-slate-600 font-mono">{formatPrice(prod.cost_price)}</strong></span>
                            <span>•</span>
                            <span>سعر البيع: <strong className="text-emerald-600 font-mono">{formatPrice(prod.sale_price)}</strong></span>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold border px-2.5 py-1 rounded-lg shrink-0 ${stockBadgeClass}`}>
                          {stockText}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl text-center text-[10px]">
                        <div className="border-l border-slate-200/60">
                          <p className="text-slate-400 font-bold">إجمالي المستلم تاريخياً</p>
                          <p className="text-xs font-black font-mono text-slate-700 mt-0.5">{suppliedQty} قطعة</p>
                        </div>
                        <div className="border-l border-slate-200/60">
                          <p className="text-slate-400 font-bold">إجمالي القطع المباعة</p>
                          <p className="text-xs font-black font-mono text-indigo-700 mt-0.5">{soldQty} قطعة</p>
                        </div>
                        <div>
                          <p className="text-slate-400 font-bold">إجمالي قيمة المخزن</p>
                          <p className="text-xs font-black font-mono text-emerald-700 mt-0.5">{formatPrice(prod.stock_quantity * prod.cost_price)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* --- SUB-VIEW: STOCK QUANTITY & ADDITIONS --- */}
          {supplierDetailsTab === 'stock_qty' && (() => {
            const allLogs = supplierHistory.inventoryLogs || [];
            const relevantLogs = allLogs.filter(
              log =>
                ['initial', 'manual_update', 'manual_withdraw', 'refund', 'new_product', 'edit_product'].includes(log.reason) ||
                (log.change_amount !== undefined && log.reason !== 'sale')
            );

            return (
              <div className="space-y-3.5">
                <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-xs flex justify-between items-center text-right gap-2">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-black block">إجمالي حركة المخزون</span>
                    <p className="text-[9.5px] text-slate-400 max-w-[240px]">يشمل مخزون التأسيس، التوريد الإضافي، التحديثات، والسحوبات والمرتجعات.</p>
                  </div>
                  <div className="bg-blue-50/70 p-2.5 rounded-xl shrink-0 text-left">
                    <span className="text-[9px] text-blue-600 font-bold block">صافي الحركة</span>
                    <strong className="text-xs font-black text-blue-950 font-mono">
                      {relevantLogs.reduce((sum, l) => sum + l.change_amount, 0)} قطعة
                    </strong>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
                  {relevantLogs.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-slate-400 text-xs font-bold">لا توجد عمليات مخزنية مسجلة لهذا المورد</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-right border-collapse whitespace-nowrap">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-[10px] font-black">
                            <th className="py-2 px-3">اسم المنتج / الصنف</th>
                            <th className="py-2 px-3 text-center">الكمية</th>
                            <th className="py-2 px-3 text-center">النوع / السبب</th>
                            <th className="py-2 px-3 text-left">التاريخ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {relevantLogs.map((log, idx) => {
                            const isReturn = log.reason === 'refund';
                            const isWithdrawal =
                              log.reason === 'manual_withdraw' ||
                              (log.reason === 'manual_update' && log.change_amount < 0) ||
                              (log.change_amount < 0 && log.reason !== 'sale');
                            const isUpdate = log.reason === 'manual_update' && log.change_amount > 0;
                            const badgeStyle = getProductBadgeStyles(log.product_name || '');
                            return (
                              <tr key={`supp-stock-log-${log.id ?? 'log'}-${idx}`} className="hover:bg-slate-50/50">
                                <td className="py-2.5 px-3">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${badgeStyle.bg} shadow-sm`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${badgeStyle.dot}`} />
                                    {isReturn ? (
                                      <RotateCcw size={10} />
                                    ) : isWithdrawal ? (
                                      <PackageMinus size={10} />
                                    ) : isUpdate ? (
                                      <RefreshCw size={10} />
                                    ) : (
                                      <PackagePlus size={10} />
                                    )}
                                    {log.product_name}
                                  </span>
                                  {log.notes && <span className="text-[9px] text-slate-400 block mt-1 pr-2">📝 {log.notes}</span>}
                                </td>
                                <td className={`py-2.5 px-3 text-center font-black font-mono ${log.change_amount > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                  {log.change_amount > 0 ? '+' : ''}
                                  {log.change_amount} قطعة
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[9px] font-bold ${
                                      isReturn
                                        ? 'bg-rose-50 text-rose-700'
                                        : isWithdrawal
                                        ? 'bg-amber-50 text-amber-700'
                                        : isUpdate
                                        ? 'bg-sky-50 text-sky-700'
                                        : 'bg-emerald-50 text-emerald-700'
                                    }`}
                                  >
                                    {isReturn ? 'مرتجع' : isWithdrawal ? 'سحب' : isUpdate ? 'تحديث مخزون' : 'توريد/أساسي'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-left text-[9px] text-slate-400 font-mono">
                                  {formatDateWithDay(log.created_at)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t border-slate-100 flex gap-2.5">
          <Button
            className="flex-1 py-3.5 rounded-2xl shadow-lg shadow-amber-100 cursor-pointer text-center font-black"
            onClick={() => {
              verifyAdminPermission(
                'supplier_payment',
                () => {
                  setShowSupplierPaymentModal(showSupplierDetails);
                },
                '💸 تسديد دفعة مالية للمورد'
              );
            }}
          >
            تسليم دفعة مالية للمورد
          </Button>
          {onEditSupplier && (
            <Button
              variant="outline"
              className="px-4 py-3.5 rounded-2xl font-bold border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
              onClick={() => onEditSupplier(showSupplierDetails)}
            >
              <Edit2 className="w-4 h-4" />
              <span>تعديل</span>
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
