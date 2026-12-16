import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Printer,
  Clock,
  CheckCircle2,
  XCircle,
  Search
} from 'lucide-react';
import { Button } from '../ui/Button';
import type { AccountingVoucher, AppUser, CashBox, Customer, Supplier } from '../../db';
import type { VoucherData } from './VoucherModal';
import { isUserActionAllowed } from '../../utils/permissions';

export interface VoucherCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  vouchers: AccountingVoucher[];
  cashBoxes: CashBox[];
  customers: Customer[];
  suppliers: Supplier[];
  appUsers: AppUser[];
  activeUser: AppUser | null;
  lockedCashBoxId: number | null;
  defaultCashBoxId: number;
  currency: string;
  formatPrice: (val: number) => string;
  onCreateVoucher: (payload: {
    voucher_type: 'receipt' | 'payment';
    target_type: 'customer' | 'supplier' | 'cash_box' | 'salary' | 'expense' | 'other';
    party_name: string;
    party_id?: number | null;
    party_phone?: string;
    amount: number;
    cash_box_id: number;
    target_cash_box_id?: number | null;
    payment_method: 'cash' | 'transfer' | 'network';
    notes?: string;
  }) => Promise<boolean>;
  onPrintVoucher: (voucherData: VoucherData) => void;
}

const TARGET_TYPE_LABELS: Record<AccountingVoucher['target_type'], string> = {
  customer: 'تحصيل من عميل',
  supplier: 'دفعة لمورد',
  cash_box: 'تغذية / صرف لصندوق',
  salary: 'راتب / مستحقات موظف',
  expense: 'مصروف تشغيلي',
  other: 'سند متنوع'
};

export const VoucherCenterModal: React.FC<VoucherCenterModalProps> = ({
  isOpen,
  onClose,
  vouchers,
  cashBoxes,
  customers,
  suppliers,
  appUsers,
  activeUser,
  lockedCashBoxId,
  defaultCashBoxId,
  currency,
  formatPrice,
  onCreateVoucher,
  onPrintVoucher
}) => {
  const [activeView, setActiveView] = useState<'list' | 'new'>('list');
  const [filterMode, setFilterMode] = useState<'all' | 'receipt' | 'payment' | 'pending' | 'approved'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [voucherType, setVoucherType] = useState<'receipt' | 'payment'>('receipt');
  const [targetType, setTargetType] = useState<AccountingVoucher['target_type']>('customer');
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [customPartyName, setCustomPartyName] = useState('');
  const [cashBoxId, setCashBoxId] = useState<number>(lockedCashBoxId ?? defaultCashBoxId);
  const [targetCashBoxId, setTargetCashBoxId] = useState<number>(defaultCashBoxId);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'network'>('cash');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeBoxes = useMemo(() => cashBoxes.filter((b) => b.is_active !== false), [cashBoxes]);

  const filteredVouchers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (filterMode === 'receipt' && v.voucher_type !== 'receipt') return false;
      if (filterMode === 'payment' && v.voucher_type !== 'payment') return false;
      if (filterMode === 'pending' && v.approval_status !== 'pending') return false;
      if (filterMode === 'approved' && v.approval_status !== 'approved') return false;
      if (!q) return true;
      return (
        v.voucher_number.toLowerCase().includes(q) ||
        v.party_name.toLowerCase().includes(q) ||
        (v.notes || '').toLowerCase().includes(q)
      );
    });
  }, [vouchers, filterMode, searchQuery]);

  if (!isOpen) return null;

  const resetForm = () => {
    setAmount('');
    setNotes('');
    setCustomPartyName('');
    setSelectedPartyId('');
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const numAmt = Number(amount);
    if (isNaN(numAmt) || numAmt <= 0) {
      setFormError('يرجى إدخال مبلغ صحيح أكبر من صفر');
      return;
    }

    let resolvedPartyName = customPartyName.trim();
    let resolvedPartyId: number | null = null;
    let resolvedPhone = '';

    if (targetType === 'customer') {
      const cust = customers.find((c) => String(c.id) === selectedPartyId);
      if (cust) {
        resolvedPartyId = cust.id ?? null;
        resolvedPartyName = cust.name;
        resolvedPhone = cust.phone;
      }
    } else if (targetType === 'supplier') {
      const sup = suppliers.find((s) => String(s.id) === selectedPartyId);
      if (sup) {
        resolvedPartyId = sup.id ?? null;
        resolvedPartyName = sup.name;
        resolvedPhone = sup.phone;
      }
    } else if (targetType === 'cash_box') {
      const tBox = activeBoxes.find((b) => b.id === targetCashBoxId);
      if (!tBox) {
        setFormError('يرجى اختيار الصندوق المستهدف');
        return;
      }
      if (targetCashBoxId === cashBoxId) {
        setFormError('لا يمكن التحويل من الصندوق إلى نفسه');
        return;
      }
      resolvedPartyName = tBox.name;
    } else if (targetType === 'salary' && selectedPartyId) {
      const usr = appUsers.find((u) => String(u.id) === selectedPartyId);
      if (usr) {
        resolvedPartyId = usr.id ?? null;
        resolvedPartyName = usr.name;
      }
    }

    if (!resolvedPartyName) {
      setFormError('يرجى تحديد اسم المستلم / الجهة');
      return;
    }

    setIsSubmitting(true);
    try {
      const ok = await onCreateVoucher({
        voucher_type: voucherType,
        target_type: targetType,
        party_name: resolvedPartyName,
        party_id: resolvedPartyId,
        party_phone: resolvedPhone,
        amount: numAmt,
        cash_box_id: lockedCashBoxId ?? cashBoxId,
        target_cash_box_id: targetType === 'cash_box' ? targetCashBoxId : null,
        payment_method: paymentMethod,
        notes: notes.trim() || undefined
      });
      if (ok) {
        resetForm();
        setActiveView('list');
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
        {/* Header */}
        <div className="bg-gradient-to-l from-slate-900 to-indigo-900 p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-2xl border border-white/20">
              <Receipt className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">مركز سندات القبض والصرف المعتمدة</h3>
              <p className="text-[11px] text-slate-300 font-medium">
                إصدار وطباعة سندات العملاء، الموردين، الرواتب، وتغذية الصناديق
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

        {/* Navigation Tabs */}
        <div className="px-5 pt-3.5 pb-2 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveView('list')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeView === 'list' ? 'bg-slate-900 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              سجل السندات ({vouchers.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setVoucherType('receipt');
                setTargetType('customer');
                setActiveView('new');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer ${
                activeView === 'new' && voucherType === 'receipt'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white text-emerald-700 border border-emerald-200'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>سند قبض جديد +</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setVoucherType('payment');
                setTargetType('salary');
                setActiveView('new');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1 transition-all cursor-pointer ${
                activeView === 'new' && voucherType === 'payment'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white text-amber-700 border border-amber-200'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>سند صرف جديد +</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 custom-scrollbar">
          {activeView === 'new' ? (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {activeUser && !isUserActionAllowed({ actionType: 'direct_vouchers', activeUser }) && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                  ⏳ ملاحظة: السندات الصادرة من حسابك تُرسل تلقائياً لمركز اعتمادات المدير قبل الترحيل المالي النهائي.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">نوع السند</label>
                  <select
                    value={voucherType}
                    onChange={(e) => {
                      const next = e.target.value as 'receipt' | 'payment';
                      setVoucherType(next);
                      setTargetType(next === 'receipt' ? 'customer' : 'salary');
                      setSelectedPartyId('');
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="receipt">سند قبض (استلام نقدية / عهدة)</option>
                    <option value="payment">سند صرف (رواتب / مصاريف / تغذية صندوق)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">بند / جهة العملية</label>
                  <select
                    value={targetType}
                    onChange={(e) => {
                      setTargetType(e.target.value as AccountingVoucher['target_type']);
                      setSelectedPartyId('');
                      setCustomPartyName('');
                    }}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    {voucherType === 'receipt' ? (
                      <>
                        <option value="customer">تحصيل دين / دفعة من عميل</option>
                        <option value="cash_box">إيداع / توريد عهدة للصندوق</option>
                        <option value="other">إيراد / قبض خارجي متنوع</option>
                      </>
                    ) : (
                      <>
                        <option value="salary">سند صرف راتب / حافز موظف</option>
                        <option value="cash_box">سند صرف لتغذية صندوق آخر</option>
                        <option value="supplier">دفعة نقدية لمورد</option>
                        <option value="expense">مصروف تشغيلي / نثريات</option>
                        <option value="other">سند صرف متنوع</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Party Picker */}
              {targetType === 'customer' && (
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">اختر العميل</label>
                  <select
                    value={selectedPartyId}
                    onChange={(e) => setSelectedPartyId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="">-- اختر العميل أو اكتب اسماً بالأسفل --</option>
                    {customers.map((c) => (
                      <option key={`vc-cust-${c.id}`} value={c.id}>
                        {c.name} (الدين: {formatPrice(c.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === 'supplier' && (
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">اختر المورد</label>
                  <select
                    value={selectedPartyId}
                    onChange={(e) => setSelectedPartyId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="">-- اختر المورد أو اكتب اسماً بالأسفل --</option>
                    {suppliers.map((s) => (
                      <option key={`vc-sup-${s.id}`} value={s.id}>
                        {s.name} (المتبقي له: {formatPrice(s.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === 'salary' && appUsers.length > 0 && (
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">الموظف المستلم</label>
                  <select
                    value={selectedPartyId}
                    onChange={(e) => setSelectedPartyId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="">-- اختر موظفاً أو اكتب الاسم يدوياً --</option>
                    {appUsers.map((u) => (
                      <option key={`vc-usr-${u.id}`} value={u.id}>
                        {u.name} ({u.role === 'admin' ? 'مدير' : 'موظف/موزع'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === 'cash_box' && voucherType === 'payment' ? (
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">الصندوق المستفيد (المُستلِم)</label>
                  <select
                    value={targetCashBoxId}
                    onChange={(e) => setTargetCashBoxId(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    {activeBoxes.map((b) => (
                      <option key={`vc-tbox-${b.id}`} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                !selectedPartyId && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-black text-slate-600 block">اسم الطرف / الجهة *</label>
                    <input
                      type="text"
                      value={customPartyName}
                      onChange={(e) => setCustomPartyName(e.target.value)}
                      placeholder="اكتب اسم العميل / الموظف / الجهة..."
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                    />
                  </div>
                )
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">المبلغ ({currency}) *</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-black"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">الصندوق المؤثر</label>
                  <select
                    value={lockedCashBoxId ?? cashBoxId}
                    disabled={lockedCashBoxId != null}
                    onChange={(e) => setCashBoxId(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold disabled:opacity-70"
                  >
                    {activeBoxes.map((b) => (
                      <option key={`vc-sbox-${b.id}`} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-600 block">طريقة الدفع</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'transfer' | 'network')}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    <option value="cash">نقداً (كاش)</option>
                    <option value="transfer">حوالة بنكية</option>
                    <option value="network">شبكة / بطاقة</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-600 block">البيان / سبب السند</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="تفاصيل واضحة للسند المالي..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                />
              </div>

              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold">
                  {formError}
                </div>
              )}

              <Button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3 rounded-xl text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer ${
                  voucherType === 'receipt' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>{isSubmitting ? 'جاري حفظ السند...' : 'حفظ وإصدار السند المالي ✓'}</span>
              </Button>
            </form>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row gap-2 justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث برقم السند أو الاسم..."
                    className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      ['all', 'الكل'],
                      ['receipt', 'قبض'],
                      ['payment', 'صرف'],
                      ['pending', 'بانتظار الاعتماد'],
                      ['approved', 'معتمد']
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setFilterMode(k)}
                      className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black cursor-pointer border ${
                        filterMode === k
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {filteredVouchers.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  لا توجد سندات مطابقة حالياً.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredVouchers.map((v) => {
                    const boxName = cashBoxes.find((b) => b.id === v.cash_box_id)?.name || 'الرئيسي';
                    const tBoxName = v.target_cash_box_id != null ? cashBoxes.find((b) => b.id === v.target_cash_box_id)?.name : undefined;
                    return (
                      <div
                        key={`voucher-row-${v.id || v.voucher_number}`}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              v.voucher_type === 'receipt' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {v.voucher_type === 'receipt' ? 'سند قبض' : 'سند صرف'}
                            </span>
                            <span className="font-mono text-[10px] font-bold text-slate-500">{v.voucher_number}</span>
                            <span className="text-xs font-black text-slate-800">{v.party_name}</span>
                            {v.approval_status === 'approved' && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                <CheckCircle2 className="w-2.5 h-2.5" /> معتمد
                              </span>
                            )}
                            {v.approval_status === 'pending' && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-black bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                                <Clock className="w-2.5 h-2.5" /> بانتظار الاعتماد
                              </span>
                            )}
                            {v.approval_status === 'rejected' && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-black bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full">
                                <XCircle className="w-2.5 h-2.5" /> مرفوض
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2 text-[10px] text-slate-500 font-bold">
                            <span>{TARGET_TYPE_LABELS[v.target_type]}</span>
                            <span>•</span>
                            <span>الصندوق: {boxName}{tBoxName ? ` ➔ ${tBoxName}` : ''}</span>
                            {v.user_name && (
                              <>
                                <span>•</span>
                                <span>بواسطة: {v.user_name}</span>
                              </>
                            )}
                          </div>
                          {v.notes && <p className="text-[10px] text-slate-500">{v.notes}</p>}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`font-mono font-black text-sm ${
                            v.voucher_type === 'receipt' ? 'text-emerald-700' : 'text-amber-700'
                          }`}>
                            {formatPrice(v.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onPrintVoucher({
                                type: v.voucher_type,
                                voucherNumber: v.voucher_number,
                                date: v.created_at,
                                partyName: v.party_name,
                                partyPhone: v.party_phone,
                                amount: v.amount,
                                previousBalance: 0,
                                newBalance: 0,
                                notes: v.notes,
                                paymentMethod: v.payment_method,
                                categoryLabel: TARGET_TYPE_LABELS[v.target_type],
                                cashBoxName: boxName,
                                targetCashBoxName: tBoxName,
                                createdBy: v.user_name,
                                approvalStatus: v.approval_status,
                                approvedBy: v.approved_by
                              })
                            }
                            className="p-2 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 rounded-xl border border-slate-200 cursor-pointer"
                            title="طباعة / مشاركة السند"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};
