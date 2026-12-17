import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { X, Package, ArrowLeftRight, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '../ui/Button';
import type { AppUser, Product, StockAllocation, StockTransfer } from '../../db';

export interface StockTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  appUsers: AppUser[];
  stockAllocations: StockAllocation[];
  stockTransfers: StockTransfer[];
  activeUser: AppUser | null;
  onCreateStockTransfer: (payload: {
    direction: 'to_user' | 'return_to_main';
    product_id: number;
    user_id: number;
    quantity: number;
    notes?: string;
  }) => Promise<boolean>;
}

export const StockTransferModal: React.FC<StockTransferModalProps> = ({
  isOpen,
  onClose,
  products,
  appUsers,
  stockAllocations,
  stockTransfers,
  activeUser,
  onCreateStockTransfer
}) => {
  const [direction, setDirection] = useState<'to_user' | 'return_to_main'>('to_user');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const eligibleUsers = useMemo(() => {
    if (activeUser && activeUser.role !== 'admin' && activeUser.id != null) {
      return appUsers.filter((u) => u.id === activeUser.id);
    }
    return appUsers.filter((u) => u.is_active);
  }, [appUsers, activeUser]);

  const userAllocations = useMemo(() => {
    const uid = Number(selectedUserId || eligibleUsers[0]?.id || 0);
    if (!uid) return [];
    return stockAllocations.filter((a) => a.user_id === uid && a.allocated_quantity > 0);
  }, [stockAllocations, selectedUserId, eligibleUsers]);

  if (!isOpen) return null;

  const resolvedUserId = Number(selectedUserId || eligibleUsers[0]?.id || 0);
  const resolvedProductId = Number(selectedProductId || products[0]?.id || 0);
  const selectedProd = products.find((p) => p.id === resolvedProductId);
  const currentUserQuota =
    stockAllocations.find((a) => a.user_id === resolvedUserId && a.product_id === resolvedProductId)?.allocated_quantity ?? 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!resolvedUserId) {
      setFormError('يرجى إضافة أو اختيار موظف/موزع أولاً من إعدادات الفريق والصلاحيات');
      return;
    }
    if (!resolvedProductId) {
      setFormError('يرجى اختيار الصنف');
      return;
    }
    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) {
      setFormError('يرجى إدخال كمية صحيحة أكبر من صفر');
      return;
    }
    if (direction === 'to_user' && selectedProd && qty > selectedProd.stock_quantity) {
      setFormError(`الكمية المطلوبة (${qty}) تتجاوز المتوفر في المستودع الرئيسي (${selectedProd.stock_quantity})`);
      return;
    }
    if (direction === 'return_to_main' && qty > currentUserQuota) {
      setFormError(`لا يمكن إرجاع أكثر من العهدة الحالية لدى الموزع (${currentUserQuota})`);
      return;
    }

    setIsSubmitting(true);
    try {
      const ok = await onCreateStockTransfer({
        direction,
        product_id: resolvedProductId,
        user_id: resolvedUserId,
        quantity: qty,
        notes: notes.trim() || undefined
      });
      if (ok) {
        setQuantity('');
        setNotes('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md" dir="rtl">
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 14 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 14 }}
        className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] text-right"
      >
        <div className="bg-gradient-to-l from-emerald-700 to-teal-700 p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-2xl border border-white/20">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">التحويل المخزني وحصص الموزعين (عهدة البضاعة)</h3>
              <p className="text-[11px] text-emerald-100 font-medium">
                صرف حصص أصناف للموزعين للعمل أوفلاين أو استرجاع المرتجع إلى المستودع الرئيسي
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5 custom-scrollbar">
          <form onSubmit={handleSubmit} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDirection('to_user')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black cursor-pointer ${
                  direction === 'to_user' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                تسليم عهدة من الرئيسي للموزع ➔
              </button>
              <button
                type="button"
                onClick={() => setDirection('return_to_main')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black cursor-pointer ${
                  direction === 'return_to_main' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                إرجاع بضاعة من الموزع للرئيسي ↩
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-600 block">الموزع / المستخدم المستهدف</label>
                <select
                  value={resolvedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                >
                  {eligibleUsers.length === 0 && <option value="">لا يوجد مستخدمون</option>}
                  {eligibleUsers.map((u) => (
                    <option key={`st-u-${u.id}`} value={u.id}>
                      {u.name} {u.offline_stock_only ? '(مقيد بحصته)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-600 block">الصنف</label>
                <select
                  value={resolvedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                >
                  {products.map((p) => (
                    <option key={`st-p-${p.id}`} value={p.id}>
                      {p.name} (الرئيسي: {p.stock_quantity})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] font-bold text-slate-600 bg-white px-3 py-2 rounded-xl border border-slate-200">
              <span>متوفر بالمستودع الرئيسي: <strong className="text-emerald-700 font-mono">{selectedProd?.stock_quantity ?? 0}</strong></span>
              <span>•</span>
              <span>العهدة الحالية لدى الموزع: <strong className="text-indigo-700 font-mono">{currentUserQuota}</strong></span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-600 block">الكمية المحوّلة *</label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="الكمية..."
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-black"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-600 block">ملاحظات</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: جولة توزيع خط الشمال"
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold">
                {formError}
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>{isSubmitting ? 'جاري التنفيذ...' : 'تأكيد التحويل المخزني'}</span>
            </Button>
          </form>

          {/* Current Quotas for Selected User */}
          <div className="space-y-2">
            <h4 className="text-xs font-black text-slate-700">العهدة المتبقية الحالية لدى الموزع المحدد ({userAllocations.length} أصناف)</h4>
            {userAllocations.length === 0 ? (
              <p className="text-xs text-slate-400 font-bold bg-slate-50 p-3 rounded-xl border border-slate-200">
                لا توجد حصص بضاعة محوّلة لهذا المستخدم حالياً.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {userAllocations.map((a) => (
                  <div key={`alloc-${a.id || a.product_id}`} className="p-2.5 bg-indigo-50/60 border border-indigo-200 rounded-xl flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-800">{a.product_name}</span>
                    <span className="font-mono font-black text-indigo-700">{a.allocated_quantity} وحدة</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Transfers */}
          {stockTransfers.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-black text-slate-700">آخر التحويلات المخزنية</h4>
              <div className="space-y-1.5">
                {stockTransfers.slice(0, 10).map((st) => (
                  <div key={`st-hist-${st.id}`} className="p-2.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <span className="font-black text-slate-800">{st.product_name}</span>
                      <span className="text-[10px] text-slate-500 block">
                        {st.transfer_number} • {st.to_user_name} • {st.from_location === 'main_warehouse' ? 'استلام للموزع' : 'إرجاع للرئيسي'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-slate-800">{st.quantity}</span>
                      {st.approval_status === 'approved' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Clock className="w-4 h-4 text-amber-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default StockTransferModal;
