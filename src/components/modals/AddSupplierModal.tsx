import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Briefcase, Phone, Building2, AlertTriangle, X, FileText } from 'lucide-react';
import { Button } from '../ui/Button';

export interface AddSupplierModalProps {
  showAddSupplier: boolean;
  setShowAddSupplier: (show: boolean) => void;
  handleAddSupplier: (supplier: any, resetForm: () => void) => void;
  suppliers?: any[];
}

export const AddSupplierModal: React.FC<AddSupplierModalProps> = ({
  showAddSupplier,
  setShowAddSupplier,
  handleAddSupplier,
  suppliers = [],
}) => {
  const [newSupplier, setNewSupplier] = useState({
    name: '',
    phone: '',
    company: '',
    notes: '',
    initialBalance: '',
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const trimmedName = newSupplier.name.trim();

  const duplicateSupplier = useMemo(() => {
    if (!trimmedName || !suppliers.length) return null;
    return suppliers.find(
      (s) => s.name && s.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
  }, [trimmedName, suppliers]);

  const handleSave = () => {
    setErrorMessage(null);
    if (!trimmedName) {
      setErrorMessage('يرجى إدخال اسم المورد');
      return;
    }
    if (duplicateSupplier) {
      setErrorMessage(`يوجد مورد مسجل بنفس الاسم "${duplicateSupplier.name}" مسبقاً!`);
      return;
    }
    const initBal = Number(newSupplier.initialBalance || 0);
    if (newSupplier.initialBalance !== '' && (!Number.isFinite(initBal) || initBal < 0)) {
      setErrorMessage('الرصيد الافتتاحي يجب أن يكون صفراً أو رقماً موجباً');
      return;
    }

    handleAddSupplier(
      {
        ...newSupplier,
        name: trimmedName,
        phone: newSupplier.phone.trim(),
        company: newSupplier.company.trim(),
        notes: newSupplier.notes.trim(),
      },
      () => {
        setNewSupplier({ name: '', phone: '', company: '', notes: '', initialBalance: '' });
        setErrorMessage(null);
      }
    );
  };

  if (!showAddSupplier) return null;

  return (
    <div
      className="fixed inset-0 bg-black/55 z-[75] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs"
      dir="rtl"
      onClick={() => setShowAddSupplier(false)}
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
              <h3 className="text-lg font-black text-slate-800">إضافة مورد جديد</h3>
              <p className="text-xs text-slate-400 font-medium">تسجيل مورد أو شركة توريد في النظام</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAddSupplier(false)}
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
          <label className="text-xs text-slate-600 font-bold block pr-1">اسم المورد :</label>
          <div className="relative">
            <input
              placeholder="اسم المورد أو الشركة"
              className={`w-full p-3 pr-10 bg-slate-50 border rounded-2xl font-bold text-sm outline-none transition-all ${
                duplicateSupplier
                  ? 'border-amber-400 bg-amber-50/40 focus:ring-2 focus:ring-amber-400'
                  : 'border-slate-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20'
              }`}
              value={newSupplier.name}
              onChange={(e) => {
                setNewSupplier({ ...newSupplier, name: e.target.value });
                if (errorMessage) setErrorMessage(null);
              }}
            />
            <Briefcase className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
          </div>
        </div>

        <AnimatePresence>
          {duplicateSupplier && (
            <motion.div
              key="add-supplier-duplicate-warning"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs font-bold text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>المورد &quot;{duplicateSupplier.name}&quot; مسجل مسبقاً. يرجى اختيار اسم مختلف.</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 text-right">
            <label className="text-xs text-slate-600 font-bold block pr-1">رقم الهاتف :</label>
            <div className="relative">
              <input
                placeholder="رقم الهاتف للتواصل"
                type="tel"
                className="w-full p-3 pr-10 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                value={newSupplier.phone}
                onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
              />
              <Phone className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1.5 text-right">
            <label className="text-xs text-slate-600 font-bold block pr-1">الشركة / الجهة (اختياري) :</label>
            <div className="relative">
              <input
                placeholder="اسم الشركة أو الموزع"
                className="w-full p-3 pr-10 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                value={newSupplier.company}
                onChange={(e) => setNewSupplier({ ...newSupplier, company: e.target.value })}
              />
              <Building2 className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="space-y-1.5 text-right">
          <label className="text-xs text-slate-600 font-bold block pr-1">الرصيد المستحق الحالي للمورد :</label>
          <input
            placeholder="0.00"
            type="number"
            min="0"
            step="any"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-mono font-bold text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            value={newSupplier.initialBalance}
            onChange={(e) => setNewSupplier({ ...newSupplier, initialBalance: e.target.value })}
          />
          <p className="text-[10px] text-slate-400 block pr-1">المبلغ المستحق حالياً لهذا المورد قبل بدء التسجيل (إن وجد).</p>
        </div>

        <div className="space-y-1.5 text-right">
          <label className="text-xs text-slate-600 font-bold block pr-1">ملاحظات (اختياري) :</label>
          <div className="relative">
            <textarea
              placeholder="عنوان المورد، مواعيد التوريد، تفاصيل أخرى..."
              className="w-full p-3 pr-10 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 h-16 resize-none"
              value={newSupplier.notes}
              onChange={(e) => setNewSupplier({ ...newSupplier, notes: e.target.value })}
            />
            <FileText className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
          </div>
        </div>

        <div className="flex gap-2.5 pt-2">
          <Button
            className="flex-1 py-3 rounded-2xl font-black bg-amber-600 hover:bg-amber-700"
            onClick={handleSave}
            disabled={!!duplicateSupplier}
          >
            حفظ المورد
          </Button>
          <Button
            variant="secondary"
            className="py-3 px-5 rounded-2xl font-bold"
            onClick={() => setShowAddSupplier(false)}
          >
            إلغاء
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default AddSupplierModal;
