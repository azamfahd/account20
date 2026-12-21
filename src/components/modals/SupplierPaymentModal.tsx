import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Wallet, X, Receipt, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button';

export interface SupplierPaymentModalProps {
  showSupplierPaymentModal: any;
  setShowSupplierPaymentModal: (val: any) => void;
  handleSupplierPayment: (data: any, resetForm: () => void) => void;
  formatPrice: (amount: number) => string;
}

export const SupplierPaymentModal: React.FC<SupplierPaymentModalProps> = ({
  showSupplierPaymentModal,
  setShowSupplierPaymentModal,
  handleSupplierPayment,
  formatPrice,
}) => {
  const [supplierPaymentAmount, setSupplierPaymentAmount] = useState('');
  const [supplierPaymentNotes, setSupplierPaymentNotes] = useState('');
  const [showVoucher, setShowVoucher] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (showSupplierPaymentModal) {
      setSupplierPaymentAmount('');
      setSupplierPaymentNotes('');
      setShowVoucher(false);
      setErrorMsg(null);
    }
  }, [showSupplierPaymentModal?.id]);

  if (!showSupplierPaymentModal) return null;

  const currentBalance = Number(showSupplierPaymentModal.balance || 0);

  const handleSave = () => {
    setErrorMsg(null);
    const parsed = Number(supplierPaymentAmount);
    if (!supplierPaymentAmount || !Number.isFinite(parsed) || parsed <= 0) {
      setErrorMsg('يرجى إدخال مبلغ تسليم صحيح أكبر من الصفر');
      return;
    }

    handleSupplierPayment(
      { supplierPaymentAmount, supplierPaymentNotes, showVoucher },
      () => {
        setSupplierPaymentAmount('');
        setSupplierPaymentNotes('');
        setShowVoucher(false);
        setErrorMsg(null);
      }
    );
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center p-4 backdrop-blur-sm"
      dir="rtl"
      onClick={() => setShowSupplierPaymentModal(null)}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white w-full max-w-sm rounded-[2rem] p-6 space-y-4 shadow-2xl relative text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-1">
          <div className="bg-amber-100 p-3 rounded-2xl">
            <Wallet className="w-6 h-6 text-amber-600" />
          </div>
          <button
            type="button"
            aria-label="إغلاق"
            onClick={() => setShowSupplierPaymentModal(null)}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div>
          <h3 className="text-xl font-black text-slate-800">تسليم دفعة للمورد</h3>
          <p className="text-xs text-slate-500 font-bold mt-0.5">
            تسجيل دفعة نقدية لتصفية حساب {showSupplierPaymentModal.name}
          </p>
        </div>

        <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200/80 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] text-amber-700 font-bold mb-0.5">المستحق الحالي للمورد</p>
            <p className="text-xl font-black font-mono text-amber-950">{formatPrice(currentBalance)}</p>
          </div>
          {currentBalance > 0 && (
            <div className="flex flex-col gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSupplierPaymentAmount(String(currentBalance));
                  setErrorMsg(null);
                }}
                className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer shadow-2xs"
              >
                تسليم الكل
              </button>
              <button
                type="button"
                onClick={() => {
                  setSupplierPaymentAmount(String(Number((currentBalance / 2).toFixed(2))));
                  setErrorMsg(null);
                }}
                className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors cursor-pointer"
              >
                نصف المبلغ
              </button>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 block pr-1">المبلغ المراد تسليمه :</label>
            <input
              type="number"
              min="0"
              step="any"
              placeholder="0.00"
              value={supplierPaymentAmount}
              onChange={(e) => {
                setSupplierPaymentAmount(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="w-full p-3.5 bg-slate-50 border-2 border-slate-200 rounded-2xl text-center text-2xl font-black font-mono text-emerald-700 focus:border-emerald-500 outline-none transition-all"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 block pr-1">ملاحظات (اختياري) :</label>
            <textarea
              placeholder="اكتب تفاصيل التسليم أو رقم السند..."
              value={supplierPaymentNotes}
              onChange={(e) => setSupplierPaymentNotes(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl h-20 text-sm outline-none focus:border-emerald-500 resize-none transition-all"
            />
          </div>

          {/* Optional Voucher Option */}
          <label className="flex items-center gap-2.5 p-3 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-slate-200 transition-all cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showVoucher}
              onChange={(e) => setShowVoucher(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded-md border-slate-300 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
            />
            <div className="flex-1 text-right">
              <span className="text-xs font-bold text-slate-800 block">عرض / طباعة سند الصرف (اختياري)</span>
              <span className="text-[10px] text-slate-500 block">معاينة وطباعة سند التسليم مباشرة بعد الحفظ</span>
            </div>
            <Receipt className={`w-4 h-4 ${showVoucher ? 'text-emerald-600' : 'text-slate-400'}`} />
          </label>

          <Button
            className="w-full py-3.5 rounded-2xl text-base font-black shadow-lg shadow-emerald-500/20"
            onClick={handleSave}
          >
            تأكيد التسليم وحفظ
          </Button>
        </div>
      </motion.div>
    </div>
  );
};
