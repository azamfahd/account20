import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Briefcase, AlertTriangle, Phone, X, Building2, FileText } from 'lucide-react';
import { Button } from '../ui/Button';

export interface EditSupplierModalProps {
  supplier: any | null;
  onClose: () => void;
  onUpdateSupplier: (
    id: number,
    updatedData: { name: string; phone: string; company?: string; notes?: string }
  ) => Promise<boolean> | boolean | void;
  suppliers?: any[];
}

export const EditSupplierModal: React.FC<EditSupplierModalProps> = ({
  supplier,
  onClose,
  onUpdateSupplier,
  suppliers = [],
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (supplier) {
      setName(supplier.name || '');
      setPhone(supplier.phone || '');
      setCompany(supplier.company || '');
      setNotes(supplier.notes || '');
      setErrorMessage(null);
      setIsSaving(false);
    }
  }, [supplier]);

  const trimmedName = name.trim();

  const duplicateSupplier = useMemo(() => {
    if (!trimmedName || !supplier || !suppliers) return null;
    return suppliers.find(
      (s) =>
        s.id !== supplier.id &&
        s.name &&
        s.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
  }, [trimmedName, supplier, suppliers]);

  if (!supplier) return null;

  const handleSave = async () => {
    if (isSaving) return;
    setErrorMessage(null);
    if (!trimmedName) {
      setErrorMessage('يرجى إدخال اسم المورد أو الشركة');
      return;
    }
    if (duplicateSupplier) {
      setErrorMessage(`يوجد مورد آخر مسجل باسم "${duplicateSupplier.name}" بالفعل! يرجى اختيار اسم مختلف أو تمييزه.`);
      return;
    }

    setIsSaving(true);
    try {
      const ok = await onUpdateSupplier(supplier.id, {
        name: trimmedName,
        phone: phone.trim(),
        company: company.trim(),
        notes: notes.trim(),
      });
      if (ok !== false) {
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[85] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs"
      dir="rtl"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl border border-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600">
              <Briefcase className="w-5 h-5" />
            </div>
            <div className="text-right">
              <h3 className="text-lg font-black text-slate-800">تعديل بيانات المورد</h3>
              <p className="text-xs text-slate-400 font-medium">تحديث الاسم، رقم الهاتف، الجهة والملاحظات</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-2xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-1.5 text-right">
          <label className="text-xs text-slate-600 font-bold block">اسم المورد :</label>
          <div className="relative">
            <input
              className={`w-full p-3 pr-10 text-sm font-bold bg-slate-50 border rounded-2xl transition-all outline-none ${
                duplicateSupplier
                  ? 'border-amber-400 bg-amber-50/30 text-amber-950 focus:ring-2 focus:ring-amber-400'
                  : 'border-slate-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20'
              }`}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="اسم المورد"
            />
            <Briefcase className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
          </div>
        </div>

        <AnimatePresence>
          {duplicateSupplier && (
            <motion.div
              key="edit-supplier-duplicate-warning"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs font-bold text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>تنبيه: يوجد مورد آخر بنفس الاسم (&quot;{duplicateSupplier.name}&quot;)! يرجى تمييز الاسم.</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 text-right">
            <label className="text-xs text-slate-600 font-bold block">رقم الهاتف :</label>
            <div className="relative">
              <input
                className="w-full p-3 pr-10 text-sm font-bold bg-slate-50 border border-slate-200 rounded-2xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all outline-none"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="رقم الهاتف"
                type="tel"
              />
              <Phone className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1.5 text-right">
            <label className="text-xs text-slate-600 font-bold block">الشركة / الجهة (اختياري) :</label>
            <div className="relative">
              <input
                className="w-full p-3 pr-10 text-sm font-bold bg-slate-50 border border-slate-200 rounded-2xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all outline-none"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="اسم الشركة أو الموزع"
              />
              <Building2 className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="space-y-1.5 text-right">
          <label className="text-xs text-slate-600 font-bold block">ملاحظات (اختياري) :</label>
          <div className="relative">
            <textarea
              className="w-full p-3 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all outline-none h-20 resize-none"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مواعيد التوريد، العنوان، رقم الحساب..."
            />
            <FileText className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
          </div>
        </div>

        <div className="flex gap-2.5 pt-2">
          <Button
            className="flex-1 py-3 text-sm font-black rounded-2xl shadow-lg bg-amber-600 hover:bg-amber-700 shadow-amber-500/20"
            onClick={handleSave}
            disabled={!!duplicateSupplier || isSaving}
          >
            {isSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
          </Button>
          <Button
            variant="secondary"
            className="py-3 px-5 text-sm font-bold rounded-2xl"
            onClick={onClose}
            disabled={isSaving}
          >
            إلغاء
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default EditSupplierModal;
