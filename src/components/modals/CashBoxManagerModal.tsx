import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Plus,
  ArrowLeftRight,
  Vault,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Power,
  Users,
} from 'lucide-react';
import { Button } from '../ui/Button';
import type { AppUser, CashBox, CashBoxTransfer } from '../../db';
import type { CashBoxState } from '../../utils/cashBox';
import { isUserActionAllowed } from '../../utils/permissions';

export interface CashBoxManagerModalProps {
  isOpen: boolean;
  initialTab?: 'boxes' | 'transfer';
  onClose: () => void;
  cashBoxes: CashBox[];
  cashBoxTransfers?: CashBoxTransfer[];
  perBoxStates: Record<number, CashBoxState>;
  appUsers: AppUser[];
  activeUser: AppUser | null;
  lockedCashBoxId: number | null;
  onCreateCashBox: (payload: {
    name: string;
    code?: string;
    opening_balance: number;
    sales_ceiling?: number | null;
    remittance_ceiling?: number | null;
    require_approval_above?: number | null;
    notes?: string;
  }) => Promise<boolean>;
  onUpdateCashBox: (
    id: number,
    updates: Partial<Pick<CashBox, 'name' | 'code' | 'opening_balance' | 'sales_ceiling' | 'remittance_ceiling' | 'require_approval_above' | 'is_active' | 'notes'>>
  ) => Promise<boolean>;
  onDeleteCashBox: (id: number) => Promise<boolean>;
  onTransferBetweenBoxes: (payload: {
    from_cash_box_id: number;
    to_cash_box_id: number;
    amount: number;
    notes?: string;
  }) => Promise<boolean>;
  formatPrice: (amount: number) => string;
  currency: string;
}

export const CashBoxManagerModal: React.FC<CashBoxManagerModalProps> = ({
  isOpen,
  initialTab = 'boxes',
  onClose,
  cashBoxes,
  cashBoxTransfers = [],
  perBoxStates,
  appUsers,
  activeUser,
  lockedCashBoxId,
  onCreateCashBox,
  onUpdateCashBox,
  onDeleteCashBox,
  onTransferBetweenBoxes,
  formatPrice,
  currency,
}) => {
  const [activeTab, setActiveTab] = useState<'boxes' | 'transfer'>(initialTab);

  // Create / Edit Box Form
  const [editingBoxId, setEditingBoxId] = useState<number | null>(null);
  const [boxName, setBoxName] = useState('');
  const [boxCode, setBoxCode] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [salesCeiling, setSalesCeiling] = useState('');
  const [remittanceCeiling, setRemittanceCeiling] = useState('');
  const [approvalThreshold, setApprovalThreshold] = useState('');
  const [boxNotes, setBoxNotes] = useState('');
  const [boxError, setBoxError] = useState('');

  // Transfer Form
  const [fromBoxId, setFromBoxId] = useState<number>(0);
  const [toBoxId, setToBoxId] = useState<number>(0);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferError, setTransferError] = useState('');

  const activeBoxes = cashBoxes.filter(b => b.is_active !== false);
  const isRestrictedUser = Boolean(
    activeUser &&
    !isUserActionAllowed({ actionType: 'switch_cash_box', activeUser })
  );
  const canManageBoxes = !activeUser || activeUser.role === 'admin';

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(canManageBoxes ? initialTab : 'transfer');
    setBoxError('');
    setTransferError('');

    const defaultFrom = lockedCashBoxId ?? activeBoxes[0]?.id ?? 1;
    const defaultTo = activeBoxes.find(b => b.id !== defaultFrom)?.id ?? defaultFrom;
    setFromBoxId(defaultFrom);
    setToBoxId(defaultTo);
  }, [isOpen, initialTab, lockedCashBoxId, canManageBoxes]);

  if (!isOpen) return null;

  const resetBoxForm = () => {
    setEditingBoxId(null);
    setBoxName('');
    setBoxCode('');
    setOpeningBalance('0');
    setSalesCeiling('');
    setRemittanceCeiling('');
    setApprovalThreshold('');
    setBoxNotes('');
    setBoxError('');
  };

  const handleBoxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBoxError('');
    const trimmed = boxName.trim();
    if (!trimmed) {
      setBoxError('يرجى إدخال اسم الصندوق');
      return;
    }
    const duplicate = cashBoxes.find(
      b => b.id !== editingBoxId && b.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setBoxError('يوجد صندوق آخر بنفس الاسم بالفعل');
      return;
    }
    const openVal = Math.max(0, Number(openingBalance) || 0);
    const sCeil = salesCeiling.trim() ? Number(salesCeiling) : null;
    const rCeil = remittanceCeiling.trim() ? Number(remittanceCeiling) : null;
    const aThresh = approvalThreshold.trim() ? Number(approvalThreshold) : null;

    if (editingBoxId !== null) {
      const ok = await onUpdateCashBox(editingBoxId, {
        name: trimmed,
        code: boxCode.trim() || undefined,
        opening_balance: openVal,
        sales_ceiling: sCeil,
        remittance_ceiling: rCeil,
        require_approval_above: aThresh,
        notes: boxNotes.trim() || undefined,
      });
      if (ok) resetBoxForm();
    } else {
      const ok = await onCreateCashBox({
        name: trimmed,
        code: boxCode.trim() || undefined,
        opening_balance: openVal,
        sales_ceiling: sCeil,
        remittance_ceiling: rCeil,
        require_approval_above: aThresh,
        notes: boxNotes.trim() || undefined,
      });
      if (ok) resetBoxForm();
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError('');
    const amt = Number(transferAmount);
    if (!fromBoxId || !toBoxId) {
      setTransferError('يرجى اختيار صندوق المصدر والصندوق المستلم');
      return;
    }
    if (fromBoxId === toBoxId) {
      setTransferError('لا يمكن التحويل من الصندوق إلى نفسه');
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      setTransferError('يرجى إدخال مبلغ تحويل صحيح أكبر من صفر');
      return;
    }

    const ok = await onTransferBetweenBoxes({
      from_cash_box_id: fromBoxId,
      to_cash_box_id: toBoxId,
      amount: amt,
      notes: transferNotes.trim() || undefined,
    });
    if (ok) {
      setTransferAmount('');
      setTransferNotes('');
      setTransferError('');
    }
  };

  const fromBoxBalance = perBoxStates[fromBoxId]?.expectedCashInDrawerNow ?? 0;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[85] flex items-center justify-center p-3 sm:p-4 backdrop-blur-md"
      dir="rtl"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 16 }}
        className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] text-right"
      >
        {/* Header */}
        <div className="bg-gradient-to-l from-indigo-700 to-violet-700 p-5 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-2xl border border-white/20">
              <Vault className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">إدارة الصناديق الفرعية والتحويلات</h3>
              <p className="text-[11px] text-indigo-100 font-medium">
                إنشاء صناديق متعددة للكاشيرات والفروع وتحويل السيولة بينها بمحاسبة دقيقة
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

        {/* Tabs */}
        <div className="px-5 pt-4 pb-2 border-b border-slate-100 flex gap-2 bg-slate-50/70 shrink-0">
          {canManageBoxes && (
            <button
              type="button"
              onClick={() => setActiveTab('boxes')}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'boxes'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Vault className="w-3.5 h-3.5" />
              <span>الصناديق ({cashBoxes.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('transfer')}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'transfer'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>تحويل نقدي بين الصناديق</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto custom-scrollbar space-y-5 flex-1">
          {activeTab === 'boxes' && canManageBoxes && (
            <>
              {/* Existing Cash Boxes List */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-black text-slate-700">قائمة الصناديق المسجلة</h4>
                <div className="grid grid-cols-1 gap-2.5">
                  {cashBoxes.map((box) => {
                    const boxState = box.id ? perBoxStates[box.id] : undefined;
                    const assignedUsers = appUsers.filter(
                      u => u.is_active && u.assigned_cash_box_id === box.id
                    );
                    const isMain = box.is_default || box.box_type === 'main';

                    return (
                      <div
                        key={`mgr-box-${box.id}`}
                        className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          box.is_active === false
                            ? 'bg-slate-50 border-slate-200 opacity-70'
                            : isMain
                            ? 'bg-indigo-50/50 border-indigo-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-black text-sm text-slate-800">{box.name}</span>
                            <span
                              className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${
                                isMain
                                  ? 'bg-indigo-100 text-indigo-700 border-indigo-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {isMain ? 'رئيسي' : 'فرعي'}
                            </span>
                            {box.code && (
                              <span className="text-[9px] font-mono font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                                {box.code}
                              </span>
                            )}
                            {box.is_active === false && (
                              <span className="text-[9px] font-black bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full border border-rose-200">
                                موقوف
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500 font-bold">
                            <span>
                              بالدرج الآن:{' '}
                              <span className="font-mono font-black text-indigo-700">
                                {formatPrice(boxState?.expectedCashInDrawerNow ?? 0)}
                              </span>
                            </span>
                            {(box.opening_balance || 0) > 0 && (
                              <span>
                                رصيد افتتاحي:{' '}
                                <span className="font-mono text-slate-700">
                                  {formatPrice(box.opening_balance || 0)}
                                </span>
                              </span>
                            )}
                            {assignedUsers.length > 0 && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                                <Users className="w-3 h-3" />
                                {assignedUsers.map(u => u.name).join('، ')}
                              </span>
                            )}
                            {box.sales_ceiling != null && (
                              <span className="text-[9px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                سقف بيع: {formatPrice(box.sales_ceiling)}
                              </span>
                            )}
                            {box.remittance_ceiling != null && (
                              <span className="text-[9px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                                سقف عهدة: {formatPrice(box.remittance_ceiling)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBoxId(box.id ?? null);
                              setBoxName(box.name);
                              setBoxCode(box.code || '');
                              setOpeningBalance(String(box.opening_balance || 0));
                              setSalesCeiling(box.sales_ceiling != null ? String(box.sales_ceiling) : '');
                              setRemittanceCeiling(box.remittance_ceiling != null ? String(box.remittance_ceiling) : '');
                              setApprovalThreshold(box.require_approval_above != null ? String(box.require_approval_above) : '');
                              setBoxNotes(box.notes || '');
                              setBoxError('');
                            }}
                            className="p-2 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                            title="تعديل الصندوق"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {!isMain && box.id !== undefined && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateCashBox(box.id!, { is_active: box.is_active === false })
                                }
                                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                                  box.is_active === false
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                                }`}
                                title={box.is_active === false ? 'تفعيل الصندوق' : 'إيقاف مؤقت'}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteCashBox(box.id!)}
                                className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl border border-rose-200 transition-colors cursor-pointer"
                                title="حذف الصندوق"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Add / Edit Box Form */}
              <form
                onSubmit={handleBoxSubmit}
                className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3"
              >
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-indigo-600" />
                    {editingBoxId ? 'تعديل بيانات الصندوق' : 'إضافة صندوق فرعي جديد'}
                  </h4>
                  {editingBoxId && (
                    <button
                      type="button"
                      onClick={resetBoxForm}
                      className="text-[10px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      إلغاء التعديل
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">اسم الصندوق *</label>
                    <input
                      type="text"
                      value={boxName}
                      onChange={(e) => setBoxName(e.target.value)}
                      placeholder="مثال: صندوق كاشير 2 / الوردية المسائية"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">رمز مختصر (اختياري)</label>
                    <input
                      type="text"
                      value={boxCode}
                      onChange={(e) => setBoxCode(e.target.value)}
                      placeholder="POS-2"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">
                      الرصيد الافتتاحي عند الإنشاء ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={openingBalance}
                      onChange={(e) => setOpeningBalance(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-black focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">ملاحظات (اختياري)</label>
                    <input
                      type="text"
                      value={boxNotes}
                      onChange={(e) => setBoxNotes(e.target.value)}
                      placeholder="وصف أو موقع الصندوق..."
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">سقف البيع ({currency})</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={salesCeiling}
                      onChange={(e) => setSalesCeiling(e.target.value)}
                      placeholder="بلا حد"
                      className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">سقف العهدة/التوريد</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={remittanceCeiling}
                      onChange={(e) => setRemittanceCeiling(e.target.value)}
                      placeholder="بلا حد"
                      className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">طلب اعتماد فوق مبلغ</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={approvalThreshold}
                      onChange={(e) => setApprovalThreshold(e.target.value)}
                      placeholder="تلقائي للفرعي"
                      className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">سقف البيع ({currency})</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={salesCeiling}
                      onChange={(e) => setSalesCeiling(e.target.value)}
                      placeholder="بلا حد"
                      className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">سقف العهدة/التوريد</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={remittanceCeiling}
                      onChange={(e) => setRemittanceCeiling(e.target.value)}
                      placeholder="بلا حد"
                      className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">طلب اعتماد فوق مبلغ</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={approvalThreshold}
                      onChange={(e) => setApprovalThreshold(e.target.value)}
                      placeholder="تلقائي للفرعي"
                      className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                {boxError && (
                  <div className="flex items-center gap-1.5 text-rose-600 bg-rose-50 p-2 rounded-xl border border-rose-200 text-[11px] font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{boxError}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs py-2.5 rounded-xl cursor-pointer"
                >
                  {editingBoxId ? 'حفظ تعديلات الصندوق ✓' : 'إضافة الصندوق الفرعي +'}
                </Button>
              </form>
            </>
          )}

          {activeTab === 'transfer' && (
            <form onSubmit={handleTransferSubmit} className="space-y-4">
              {activeBoxes.length < 2 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 font-bold text-center">
                  يجب وجود صندوقين نشطين على الأقل لإجراء تحويل نقدي بين الصناديق. أضف صندوقاً فرعياً أولاً.
                </div>
              ) : (
                <>
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 text-xs text-emerald-900 font-bold leading-relaxed">
                    💡 يُستخدم التحويل النقدي لنقل السيولة بين الصناديق (مثل ترحيل مبيعات صندوق الكاشير الفرعي إلى الصندوق الرئيسي، أو تغذية صندوق فرعي بعهدة فكة) دون احتسابها مبيعات جديدة.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-600 block">من الصندوق (المُرسِل)</label>
                      <select
                        value={fromBoxId}
                        disabled={isRestrictedUser}
                        onChange={(e) => setFromBoxId(Number(e.target.value))}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-70"
                      >
                        {activeBoxes.map((b) => (
                          <option key={`from-box-${b.id}`} value={b.id}>
                            {b.name} ({formatPrice(perBoxStates[b.id!]?.expectedCashInDrawerNow ?? 0)})
                          </option>
                        ))}
                      </select>
                      <span className="text-[10px] text-slate-500 font-bold block">
                        المتوفر بالدرج حالياً:{' '}
                        <span className="font-mono text-emerald-700 font-black">{formatPrice(fromBoxBalance)}</span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-600 block">إلى الصندوق (المستلِم)</label>
                      <select
                        value={toBoxId}
                        onChange={(e) => setToBoxId(Number(e.target.value))}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        {activeBoxes.map((b) => (
                          <option key={`to-box-${b.id}`} value={b.id}>
                            {b.name} ({formatPrice(perBoxStates[b.id!]?.expectedCashInDrawerNow ?? 0)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-600 block">مبلغ التحويل ({currency})</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={transferAmount}
                        onChange={(e) => setTransferAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-black focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-black text-slate-600 block">البيان / سبب التحويل</label>
                      <input
                        type="text"
                        value={transferNotes}
                        onChange={(e) => setTransferNotes(e.target.value)}
                        placeholder="مثال: توريد نهاية الوردية للرئيسي"
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {transferError && (
                    <div className="flex items-center gap-1.5 text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200 text-xs font-bold">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{transferError}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تأكيد وتنفيذ التحويل النقدي بين الصناديق</span>
                  </Button>
                </>
              )}

              {cashBoxTransfers.length > 0 && (
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <h4 className="text-xs font-black text-slate-700">سجل التحويلات النقدية وحالة الاعتماد</h4>
                  <div className="space-y-1.5">
                    {cashBoxTransfers.slice(0, 8).map((t) => {
                      const fName = cashBoxes.find((b) => b.id === t.from_cash_box_id)?.name || `#${t.from_cash_box_id}`;
                      const tName = cashBoxes.find((b) => b.id === t.to_cash_box_id)?.name || `#${t.to_cash_box_id}`;
                      return (
                        <div key={`cbt-${t.id}`} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-slate-800">{fName} ➔ {tName}</span>
                            <span className="text-[10px] text-slate-500 block">
                              {t.voucher_number ? `${t.voucher_number} • ` : ''}{t.created_by || 'المسؤول'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-slate-800">{formatPrice(t.amount)}</span>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                              t.approval_status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : t.approval_status === 'rejected'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {t.approval_status === 'pending' ? 'قيد الاعتماد ⏳' : t.approval_status === 'rejected' ? 'مرفوض ❌' : 'معتمد ✅'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
