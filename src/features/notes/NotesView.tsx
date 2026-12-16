import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Home, 
  BookOpen, 
  Plus, 
  Search, 
  X, 
  Calendar, 
  Check, 
  Edit2, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  Pin,
  Calculator,
  Wallet,
  ClipboardList,
  CheckSquare,
  Vault,
  ArrowLeftRight,
  Lock,
  Layers,
  FileText,
  ShieldCheck
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { stripFormattingForPreview } from '../../utils/noteFormatting';
import type { CashBox, AppUser } from '../../db';
import type { CashBoxMovement, CashBoxState } from '../../utils/cashBox';
import { isUserActionAllowed } from '../../utils/permissions';

interface NotesViewProps {
  setActiveTab: (tab: string) => void;
  setEditingNoteId: (id: number | null) => void;
  setShowAddNote: (show: boolean) => void;
  notes: any[];
  noteFilter: 'all' | 'pending' | 'completed' | 'high';
  setNoteFilter: (filter: 'all' | 'pending' | 'completed' | 'high') => void;
  setSelectedNote: (note: any) => void;
  handleToggleNoteCompletion: (note: any) => void;
  handleEditNoteAction: (note: any) => void;
  handleDeleteNote: (id: number) => void;
  formatDateWithDay: (date: any) => string;
  verifyAdminPermission: (action: string, onSuccess: () => void, label: string) => void;
  setShowWithdrawModal: (show: boolean) => void;
  currentCycleWithdrawalsTotal: number;
  currentCycleUnpaidWithdrawalsTotal: number;
  currentCycleWithdrawals: any[];
  formatPrice: (price: number) => string;
  formatDateTimeWithDay: (date: any) => string;
  handleRepayWithdrawal: (id: number) => void;
  handleDeleteWithdrawal: (id: number) => void;
  lastSettleDate: any;
  setShowSettleModal: (show: boolean) => void;
  activeOutstandingCash: number;
  expectedCashInDrawerNow: number;
  grossCashBoxBeforeCycleSuppliers: number;
  priorCyclesUnsettledBalance: number;
  priorCyclesUnpaidWithdrawalsTotal?: number;
  allTimeDeliveredTotal?: number;
  currentCycleCashExpensesTotal?: number;
  currentCycleCashTotal: number;
  currentCycleCashSales: number;
  currentCycleDebtPaymentsTotal: number;
  carriedForwardDeficit: number;
  currentCycleSupplierPaymentsTotal: number;
  currentCycleDebtTotal: number;
  currentCycleGrossDebtAdded: number;
  currentCycleDebtDelta: number;
  totalAllCustomersDebt: number;
  currentCycleCancelledCashTotal: number;
  currentCycleCancelledDebtTotal: number;
  currentCycleMovements: CashBoxMovement[];
  salesSettlements: any[];
  handleDeleteSettlement: (id: number) => void;
  cashBoxes?: CashBox[];
  perBoxStates?: Record<number, CashBoxState>;
  selectedCashBoxId?: number | null;
  setSelectedCashBoxId?: (id: number | null) => void;
  activeUser?: AppUser | null;
  appUsers?: AppUser[];
  lockedCashBoxId?: number | null;
  consolidatedExpectedCash?: number;
  onOpenCashBoxManager?: (initialTab: 'boxes' | 'transfer') => void;
  onOpenVoucherCenter?: () => void;
  onOpenApprovalInbox?: () => void;
  onOpenStockTransfers?: () => void;
  pendingApprovalsCount?: number;
  boxOpeningBalance?: number;
  currentCycleIncomingTransfersTotal?: number;
  currentCycleOutgoingTransfersTotal?: number;
  currentCycleDrawerExpensesTotal?: number;
}

export const NotesView: React.FC<NotesViewProps> = ({
  setActiveTab,
  setEditingNoteId,
  setShowAddNote,
  notes,
  noteFilter,
  setNoteFilter,
  setSelectedNote,
  handleToggleNoteCompletion,
  handleEditNoteAction,
  handleDeleteNote,
  formatDateWithDay,
  verifyAdminPermission,
  setShowWithdrawModal,
  currentCycleWithdrawalsTotal,
  currentCycleUnpaidWithdrawalsTotal,
  currentCycleWithdrawals,
  formatPrice,
  formatDateTimeWithDay,
  handleRepayWithdrawal,
  handleDeleteWithdrawal,
  lastSettleDate,
  setShowSettleModal,
  activeOutstandingCash,
  expectedCashInDrawerNow,
  grossCashBoxBeforeCycleSuppliers,
  priorCyclesUnsettledBalance,
  priorCyclesUnpaidWithdrawalsTotal = 0,
  allTimeDeliveredTotal = 0,
  currentCycleCashExpensesTotal = 0,
  currentCycleCashTotal,
  currentCycleCashSales,
  currentCycleDebtPaymentsTotal,
  carriedForwardDeficit,
  currentCycleSupplierPaymentsTotal,
  currentCycleDebtTotal,
  currentCycleGrossDebtAdded,
  currentCycleDebtDelta,
  totalAllCustomersDebt,
  currentCycleCancelledCashTotal,
  currentCycleCancelledDebtTotal,
  currentCycleMovements,
  salesSettlements,
  handleDeleteSettlement,
  cashBoxes = [],
  perBoxStates = {},
  selectedCashBoxId = null,
  setSelectedCashBoxId,
  activeUser = null,
  appUsers = [],
  lockedCashBoxId = null,
  consolidatedExpectedCash = expectedCashInDrawerNow,
  onOpenCashBoxManager,
  onOpenVoucherCenter,
  onOpenApprovalInbox,
  onOpenStockTransfers,
  pendingApprovalsCount = 0,
  boxOpeningBalance = 0,
  currentCycleIncomingTransfersTotal = 0,
  currentCycleOutgoingTransfersTotal = 0,
  currentCycleDrawerExpensesTotal = 0,
}) => {
  const effectiveBoxId = lockedCashBoxId ?? selectedCashBoxId;
  const activeBoxes = cashBoxes.filter((b) => b.is_active || b.id === effectiveBoxId);
  const selectedBox = effectiveBoxId != null ? cashBoxes.find((b) => b.id === effectiveBoxId) || null : null;
  const defaultBox = cashBoxes.find((b) => b.is_default || b.box_type === 'main') || cashBoxes[0] || null;
  const canManageBoxes = !activeUser || activeUser.role === 'admin';
  const canTransfer =
    activeBoxes.length >= 2 &&
    isUserActionAllowed({ actionType: 'transfer_between_boxes', activeUser });
  const [noteSearchQuery, setNoteSearchQuery] = useState('');
  const [viewSection, setViewSection] = useState<'all' | 'notes' | 'withdrawals' | 'settlement'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'cashier' | 'external_account' | 'living_expenses' | 'personal_diary' | 'todo'>('all');
  const [movementFilter, setMovementFilter] = useState<'all' | 'cash' | 'credit' | 'refund' | 'outflow'>('all');
  const [showExtraCashDetails, setShowExtraCashDetails] = useState(false);

  const totalCalculatedNotesSum = notes.reduce((sum, n) => sum + (Number(n.calculated_total) || 0), 0);
  const pendingNotesCount = notes.filter(n => !n.is_completed).length;
  const completedNotesCount = notes.filter(n => n.is_completed).length;

  return (
    <motion.div key="notes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* عنوان الصفحة مع زر الرجوع للواجهة الرئيسية */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-150/60">
        <div className="flex items-center gap-2">
          <button onClick={() => setActiveTab('dashboard')} className="text-slate-500 hover:text-emerald-600 hover:bg-slate-100 p-2 rounded-full transition-colors flex items-center justify-center cursor-pointer" title="الرجوع للواجهة الرئيسية">
            <Home className="w-6 h-6" />
          </button>
          <div>
            <h3 className="text-xl font-extrabold text-slate-800">الملاحظات، المسحوبات وتصفية الصندوق</h3>
            <p className="text-[10px] text-slate-400 font-bold">إدارة منظمة ومفصولة للملاحظات اليومية ومسحوبات وسُلفيات الدرج المؤقتة</p>
          </div>
        </div>

        {/* أزرار التنقل السريع بين الأقسام */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200/60 self-start sm:self-auto">
          <button
            onClick={() => setViewSection('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              viewSection === 'all' ? 'bg-white text-emerald-800 shadow-2xs font-extrabold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            عرض الكل
          </button>
          <button
            onClick={() => setViewSection('notes')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              viewSection === 'notes' ? 'bg-white text-emerald-800 shadow-2xs font-extrabold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            الملاحظات ({notes.filter(n => !n.is_completed).length})
          </button>
          <button
            onClick={() => setViewSection('withdrawals')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              viewSection === 'withdrawals' ? 'bg-white text-indigo-800 shadow-2xs font-extrabold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            مسحوبات الدرج ({currentCycleWithdrawals.length})
          </button>
          <button
            onClick={() => setViewSection('settlement')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              viewSection === 'settlement' ? 'bg-white text-violet-800 shadow-2xs font-extrabold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            تسوية الصندوق
          </button>
        </div>
      </div>

      {/* قسم الملاحظات والمهام اليومية */}
      {(viewSection === 'all' || viewSection === 'notes') && (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/80 p-4 rounded-3xl border border-slate-150/60">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-lg font-black text-slate-800">سجل المهام والملاحظات واليوميات بالصندوق</h2>
              <p className="text-[10px] text-slate-400 font-bold">تسجيل وتدوين التنبيهات، المعاملات، النواقص، والتسليم اليومي لوردية الصندوق</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            className="flex items-center justify-center gap-2 w-full sm:w-auto text-emerald-600 border-emerald-200 hover:bg-emerald-50 bg-white font-extrabold text-xs py-2.5 rounded-2xl cursor-pointer" 
            onClick={() => { setEditingNoteId(null); setShowAddNote(true); }}
          >
            <Plus className="w-4 h-4" /> إضافة مهمة / ملاحظة جديدة
          </Button>
        </div>

        {/* بطاقات الإحصائيات السريعة لليوميات */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-right">
          <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 block">إجمالي التدوينات</span>
            <span className="text-base font-black text-slate-800 font-mono">{notes.length} ملاحظة</span>
          </div>

          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/60 border border-emerald-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-800 block flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-emerald-600" />
              <span>المبالغ المقيدة باليوميات</span>
            </span>
            <span className="text-base font-black text-emerald-900 font-mono">
              {totalCalculatedNotesSum.toLocaleString('ar-SA')} <span className="text-[10px]">ريال</span>
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-amber-800 block">مهام معلقة</span>
            <span className="text-base font-black text-amber-900 font-mono">{pendingNotesCount} قيد التنفيذ</span>
          </div>

          <div className="p-3 rounded-2xl bg-indigo-50/80 border border-indigo-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-indigo-800 block">مهام مكتملة</span>
            <span className="text-base font-black text-indigo-900 font-mono">{completedNotesCount} منجز ✓</span>
          </div>
        </div>

        {/* أزرار الفلترة وشريط البحث */}
        <div className="space-y-2.5">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between pb-1 text-right">
            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-150/50 w-fit">
              {[
                { key: 'all', label: 'الكل', count: notes.length },
                { key: 'pending', label: 'المعلقة 📝', count: pendingNotesCount },
                { key: 'completed', label: 'المكتملة ✓', count: completedNotesCount },
                { key: 'high', label: 'عاجلة وهامة 🚨', count: notes.filter(n => (n.priority || 'normal') === 'high').length }
              ].map((pill, idx) => (
                <button
                  key={`note-filter-pill-${pill.key}-${idx}`}
                  onClick={() => setNoteFilter(pill.key as any)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    noteFilter === pill.key
                      ? 'bg-white text-emerald-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                    noteFilter === pill.key ? 'bg-emerald-550/15 text-emerald-700' : 'bg-slate-200/80 text-slate-600'
                  }`}>
                    {pill.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="البحث في العنوان أو محتوى الملاحظات والحسابات..."
                value={noteSearchQuery}
                onChange={(e) => setNoteSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/10 text-slate-700 font-extrabold transition-all placeholder:text-slate-400 text-right"
              />
              {noteSearchQuery && (
                <button 
                  onClick={() => setNoteSearchQuery('')}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-350 hover:text-slate-600 font-bold text-sm cursor-pointer p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* تصنيفات الملاحظات السريعة (وردية، حسابات، معيشة، مذكرات، مهام) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            <span className="text-[11px] font-black text-slate-400 shrink-0 ml-1">التصنيف:</span>
            {[
              { id: 'all', label: 'جميع التصنيفات' },
              { id: 'cashier', label: '🏦 يوميات الصندوق والوردية' },
              { id: 'external_account', label: '💼 حسابات والتزامات خارجية' },
              { id: 'living_expenses', label: '🏠 مصاريف معيشية وشخصية' },
              { id: 'personal_diary', label: '📖 مذكرات وخواطر وتعبير' },
              { id: 'todo', label: '📋 قائمة مهام وشطب' }
            ].map(cat => (
              <button
                key={`cat-pill-${cat.id}`}
                type="button"
                onClick={() => setCategoryFilter(cat.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                  categoryFilter === cat.id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* عرض الملاحظات */}
        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-3xl border border-slate-100 shadow-sm">
            <div className="w-16 h-16 bg-slate-50 flex items-center justify-center rounded-full mb-3">
              <BookOpen className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-base font-bold text-slate-800 mb-1">لا يوجد ملاحظات أو مهام</h3>
            <p className="text-slate-400 text-xs">قم بإضافة ملاحظاتك ومهامك اليومية هنا لتذكرها لاحقاً</p>
          </div>
        ) : (
          (() => {
            const filteredNotes = notes.filter(note => {
              if (noteFilter === 'pending') {
                if (note.is_completed) return false;
              } else if (noteFilter === 'completed') {
                if (!note.is_completed) return false;
              } else if (noteFilter === 'high') {
                if ((note.priority || 'normal') !== 'high') return false;
              }

              if (categoryFilter !== 'all') {
                if ((note.category || 'cashier') !== categoryFilter) return false;
              }
              
              if (noteSearchQuery.trim()) {
                const q = noteSearchQuery.toLowerCase();
                const cleanContent = stripFormattingForPreview(note.content || '').toLowerCase();
                return (note.title || '').toLowerCase().includes(q) || cleanContent.includes(q);
              }
              return true;
            });

            // Sort: pinned first, then newest
            filteredNotes.sort((a, b) => {
              const aPinned = a.is_pinned ? 1 : 0;
              const bPinned = b.is_pinned ? 1 : 0;
              if (bPinned !== aPinned) return bPinned - aPinned;
              return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
            });

            if (filteredNotes.length === 0) {
              return (
                <div className="flex flex-col items-center justify-center p-10 text-center bg-white rounded-3xl border border-slate-100/80 shadow-xs">
                  <Search className="w-8 h-8 text-slate-300 mb-2" />
                  <h4 className="text-sm font-bold text-slate-700">لا توجد ملاحظات تطابق بحثك أو تصنيفك</h4>
                  <p className="text-slate-400 text-[10px] mt-0.5">يرجى تعديل الفلتر أو محرك البحث لرؤية النتائج الأخرى</p>
                </div>
              );
            }

            const categoryLabels: Record<string, { label: string; badge: string }> = {
              cashier: { label: '🏦 يوميات الصندوق والوردية', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
              external_account: { label: '💼 حسابات والتزامات خارجية', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
              living_expenses: { label: '🏠 مصاريف معيشية وشخصية', badge: 'bg-purple-50 text-purple-800 border-purple-200' },
              personal_diary: { label: '📖 مذكرات وخواطر وتعبير', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
              todo: { label: '📋 قائمة مهام وشطب', badge: 'bg-rose-50 text-rose-800 border-rose-200' }
            };

            const borderColors: Record<string, string> = {
              emerald: 'border-r-4 border-r-emerald-500',
              sky: 'border-r-4 border-r-sky-500',
              indigo: 'border-r-4 border-r-indigo-500',
              teal: 'border-r-4 border-r-teal-500',
              purple: 'border-r-4 border-r-purple-500',
              amber: 'border-r-4 border-r-amber-500',
              rose: 'border-r-4 border-r-rose-500',
              slate: 'border-r-4 border-r-slate-500',
            };

            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {filteredNotes.map((note, idx) => {
                  const cat = categoryLabels[note.category || 'cashier'] || categoryLabels.cashier;
                  const borderClass = borderColors[note.color_tag || 'emerald'] || 'border-r-4 border-r-slate-400';
                  const checklistTotal = Array.isArray(note.checklist) ? note.checklist.length : 0;
                  const checklistDone = Array.isArray(note.checklist) ? note.checklist.filter((c: any) => c.done).length : 0;

                  return (
                    <Card 
                      key={`note-card-${note.id ?? 'noid'}-${idx}`} 
                      onClick={() => setSelectedNote(note)}
                      className={`relative overflow-hidden group hover:shadow-md transition-all border border-slate-200/90 bg-white p-4 rounded-3xl flex flex-col justify-between cursor-pointer ${borderClass} hover:border-slate-300 ${note.is_completed ? 'opacity-70 bg-slate-50/50' : ''}`}
                    >
                      <div className="space-y-3">
                        {/* رأس الكارد */}
                        <div className="flex justify-between items-center gap-1.5 flex-wrap">
                          <div className="flex items-center gap-1">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border ${cat.badge}`}>
                              {cat.label}
                            </span>
                            {note.is_pinned && (
                              <span className="p-1 rounded-full bg-amber-100 text-amber-700" title="مثبتة في الأعلى">
                                <Pin className="w-3 h-3 fill-amber-500" />
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                            <button 
                              onClick={() => handleToggleNoteCompletion(note)}
                              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${note.is_completed ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' : 'bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600'}`}
                              title={note.is_completed ? "تأشير كغير مكتملة" : "تأشير كمكتملة وسليمة"}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button 
                              onClick={() => handleEditNoteAction(note)} 
                              className="text-slate-400 hover:text-emerald-600 transition-colors p-1.5 hover:bg-slate-150 rounded-xl cursor-pointer"
                              title="تعديل"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button 
                              onClick={() => handleDeleteNote(note.id!)} 
                              className="text-slate-400 hover:text-red-600 transition-colors p-1.5 hover:bg-slate-150 rounded-xl cursor-pointer"
                              title="حذف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* العنوان والتفاصيل */}
                        <div className="space-y-1.5 text-right">
                          <h3 className={`font-black text-sm tracking-tight text-slate-800 leading-snug line-clamp-1 ${note.is_completed ? 'line-through text-slate-400' : ''}`}>
                            {note.title}
                          </h3>
                          <p className="text-slate-500 text-[11px] font-semibold whitespace-pre-wrap break-words leading-relaxed line-clamp-3 text-right">
                            {stripFormattingForPreview(note.content)}
                          </p>
                        </div>

                        {/* Badges for Total or Checklist */}
                        {(note.calculated_total > 0 || checklistTotal > 0) && (
                          <div className="flex items-center gap-1.5 flex-wrap pt-1">
                            {note.calculated_total > 0 && (
                              <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[10px] font-black font-mono flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-emerald-600" />
                                <span>{note.calculated_total.toLocaleString('ar-SA')} ريال</span>
                              </span>
                            )}
                            {checklistTotal > 0 && (
                              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border flex items-center gap-1 ${
                                checklistDone === checklistTotal ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}>
                                <CheckSquare className="w-3 h-3" />
                                <span>{checklistDone}/{checklistTotal} بنود</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* التواريخ في ذيل الكارد */}
                      <div className="mt-4 pt-2.5 border-t border-slate-100 flex flex-wrap gap-2 justify-between items-center text-[9px] font-black text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDateWithDay(note.created_at)}
                        </span>
                        {note.reminder_date ? (
                          <span className={`px-1.5 py-0.5 rounded-md font-bold ${note.is_completed ? 'bg-slate-100 text-slate-400' : 'bg-emerald-50 text-emerald-600'}`}>
                            تنبيه: {formatDateWithDay(note.reminder_date)}
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-indigo-600 opacity-80 group-hover:opacity-100">عرض التفاصيل ←</span>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            );
          })()
        )}
      </div>
      )}

      {/* قسم مسحوبات الصندوق والسلف النقدية المؤقتة */}
      {(viewSection === 'all' || viewSection === 'withdrawals') && (
      <div className="bg-white rounded-2xl p-4 border border-slate-150/65 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                💸 مسحوبات وسُلفيات الصندوق الكاش (الدورة الحالية)
              </h3>
              <span className="text-[9px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                سلفيات مؤقتة تسدد للدرج
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              مبالغ يسحبها ماسك الصندوق/الموظف للتسديد لاحقاً أو كأتعاب قبل إغلاق الفترة (تختلف عن المصروفات التشغيلية للمحل)
            </p>
          </div>
          <Button 
            onClick={() => {
              verifyAdminPermission('cash_withdrawal', () => {
                setShowWithdrawModal(true);
              }, '💸 تسجيل مسحوبات كاش');
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] sm:text-xs py-2 px-3 rounded-xl flex items-center gap-1 cursor-pointer shadow-xs w-full sm:w-auto"
          >
            <Plus className="w-3.5 h-3.5" /> تسجيل سحب/سلفة جديدة
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-right">
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex justify-between items-center">
            <div>
              <span className="text-[9px] text-slate-400 block font-bold">إجمالي المسحوبات (الدورة الحالية)</span>
              <span className="text-xs font-black font-mono text-slate-700">{formatPrice(currentCycleWithdrawalsTotal)}</span>
            </div>
            <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-black">المسحوبات الكلية</span>
          </div>
          <div className={`p-2.5 rounded-xl border flex justify-between items-center ${currentCycleUnpaidWithdrawalsTotal > 0 ? 'bg-amber-50/50 border-amber-100' : 'bg-slate-50 border-slate-100'}`}>
            <div>
              <span className={`text-[9px] block font-bold ${currentCycleUnpaidWithdrawalsTotal > 0 ? 'text-amber-600' : 'text-slate-400'}`}>المسحوبات غير المسددة (مستحقة للدرج)</span>
              <span className={`text-xs font-black font-mono ${currentCycleUnpaidWithdrawalsTotal > 0 ? 'text-amber-800' : 'text-slate-500'}`}>{formatPrice(currentCycleUnpaidWithdrawalsTotal)}</span>
            </div>
            <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${currentCycleUnpaidWithdrawalsTotal > 0 ? 'bg-amber-100 text-amber-750 font-black animate-pulse' : 'bg-slate-200 text-slate-500'}`}>
              {currentCycleUnpaidWithdrawalsTotal > 0 ? 'مستحق السداد للدرج ⚠️' : 'خالٍ من العجز والذمم ✅'}
            </span>
          </div>
        </div>

        {currentCycleWithdrawals.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-slate-100 rounded-2xl text-[11px] text-slate-400 font-medium bg-slate-50/10">
            لا توجد أي مسحوبات شخصية أو سلفيات نقدية مسجلة في الدورة الصندوقية الحالية حتى الآن.
          </div>
        ) : (
          <div className="border border-slate-150/50 rounded-2xl overflow-hidden shadow-xs bg-white">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-right border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-extrabold text-[11px] uppercase tracking-wider">
                    <th className="p-3.5 text-center">تاريخ وساعة السحب</th>
                    <th className="p-3.5">المستلم / المسؤول</th>
                    <th className="p-3.5">السبب والبيان التوضيحي</th>
                    <th className="p-3.5">المبلغ المسحوب</th>
                    <th className="p-3.5 text-center">حالة السداد للدرج</th>
                    <th className="p-3.5 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150/60">
                  {currentCycleWithdrawals.map((w, idx) => {
                    return (
                      <tr 
                        key={`cycle-withdrawal-${w.id ?? 'noid'}-${idx}`} 
                        className={`transition-all ${
                          w.is_repaid 
                            ? 'bg-slate-50/40 text-slate-500 hover:bg-slate-50' 
                            : 'bg-white hover:bg-rose-50/[0.04]'
                        }`}
                      >
                        <td className="p-3.5 text-center font-bold text-[10px] text-slate-500 whitespace-nowrap">
                          {formatDateTimeWithDay(w.created_at)}
                        </td>
                        <td className="p-3.5 font-bold text-slate-800 whitespace-nowrap">
                          {w.by_whom}
                        </td>
                        <td className="p-3.5 text-slate-650 max-w-[200px] break-words">
                          <div>
                            <p className="font-semibold text-slate-700">{w.reason}</p>
                            {w.is_repaid && w.repay_date && (
                              <p className="text-[10px] text-emerald-600 font-bold mt-1">
                                ✓ تم الإرجاع: {formatDateTimeWithDay(w.repay_date)}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5 font-black text-indigo-600 font-mono text-[13px] whitespace-nowrap">
                          {formatPrice(w.amount)}
                        </td>
                        <td className="p-3.5 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black ${
                            w.is_repaid 
                              ? 'bg-emerald-50 text-emerald-700' 
                              : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${w.is_repaid ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`}></span>
                            {w.is_repaid ? 'تم السداد والصحة' : 'مطلوب للتسديد فوراً'}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                            <button
                              onClick={() => handleRepayWithdrawal(w.id!)}
                              className={`p-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                                w.is_repaid 
                                  ? 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200 hover:text-slate-700' 
                                  : 'bg-emerald-50 border-emerald-250 text-emerald-700 hover:bg-emerald-100'
                              }`}
                              title={w.is_repaid ? "تأشير كغير مسدد" : "تأكيد سداد وإرجاع الكاش للصندوق"}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{w.is_repaid ? "تراجع" : "تأكيد إرجاع"}</span>
                            </button>
                            <button
                              onClick={() => handleDeleteWithdrawal(w.id!)}
                              className="p-1.5 bg-rose-50 border border-rose-200 text-rose-500 hover:bg-rose-100 rounded-lg transition-all cursor-pointer"
                              title="حذف المسحوبة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      )}

      {/* تصفية مبيعات المتجر ومطابقة الصندوق */}
      {(viewSection === 'all' || viewSection === 'settlement') && (
      <>
      {/* شريط التبديل والإدارة للصناديق المتعددة */}
      {cashBoxes.length > 0 && (
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 shrink-0">
                <Vault className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2 flex-wrap">
                  <span>الصناديق والفروع المالية ({activeBoxes.length})</span>
                  {lockedCashBoxId != null && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                      <Lock className="w-3 h-3" />
                      مقيّد بصندوقك المخصص
                    </span>
                  )}
                </h3>
                <p className="text-[10px] text-slate-400 font-bold">
                  اختر صندوقاً لاستعراض جرده وتصفيته بشكل مستقل، أو اعرض الإجمالي الموحد لجميع الصناديق
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {onOpenVoucherCenter && (
                <button
                  type="button"
                  onClick={onOpenVoucherCenter}
                  className="px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  سندات القبض والصرف
                </button>
              )}
              {onOpenApprovalInbox && (
                <button
                  type="button"
                  onClick={onOpenApprovalInbox}
                  className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  الاعتمادات
                  {pendingApprovalsCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[9px] font-black">
                      {pendingApprovalsCount}
                    </span>
                  )}
                </button>
              )}
              {onOpenStockTransfers && (
                <button
                  type="button"
                  onClick={onOpenStockTransfers}
                  className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Layers className="w-3.5 h-3.5" />
                  حصص المخزون
                </button>
              )}
              {canTransfer && onOpenCashBoxManager && (
                <button
                  type="button"
                  onClick={() => onOpenCashBoxManager('transfer')}
                  className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  تحويل نقدي بين الصناديق
                </button>
              )}
              {canManageBoxes && onOpenCashBoxManager && (
                <button
                  type="button"
                  onClick={() => onOpenCashBoxManager('boxes')}
                  className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Layers className="w-3.5 h-3.5" />
                  إدارة الصناديق الفرعية
                </button>
              )}
            </div>
          </div>

          <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {lockedCashBoxId == null && activeBoxes.length > 1 && setSelectedCashBoxId && (
              <button
                type="button"
                onClick={() => setSelectedCashBoxId(null)}
                className={`min-w-[165px] text-right p-3 rounded-2xl border transition-all cursor-pointer shrink-0 flex flex-col justify-between gap-1.5 ${
                  effectiveBoxId == null
                    ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-indigo-600 shadow-md'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-black">🌐 الإجمالي الموحد</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                    effectiveBoxId == null ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    كل الصناديق
                  </span>
                </div>
                <p className={`text-sm font-black font-mono ${effectiveBoxId == null ? 'text-yellow-200' : 'text-slate-900'}`}>
                  {formatPrice(consolidatedExpectedCash)}
                </p>
              </button>
            )}

            {activeBoxes.map((box) => {
              const boxId = box.id!;
              const isSelected = effectiveBoxId === boxId;
              const isLockedElsewhere = lockedCashBoxId != null && lockedCashBoxId !== boxId;
              const boxState = perBoxStates[boxId];
              const boxCash = boxState?.expectedCashInDrawerNow ?? 0;
              const assignedUsers = appUsers.filter((u) => u.is_active && u.assigned_cash_box_id === boxId);

              return (
                <button
                  key={`cashbox-pill-${boxId}`}
                  type="button"
                  disabled={isLockedElsewhere || !setSelectedCashBoxId}
                  onClick={() => setSelectedCashBoxId?.(boxId)}
                  className={`min-w-[185px] text-right p-3 rounded-2xl border transition-all shrink-0 flex flex-col justify-between gap-1.5 ${
                    isLockedElsewhere
                      ? 'opacity-45 cursor-not-allowed bg-slate-50 border-slate-200 text-slate-400'
                      : isSelected
                      ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white border-violet-600 shadow-md cursor-pointer'
                      : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-black truncate max-w-[120px]">{box.name}</span>
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : box.box_type === 'main'
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {box.box_type === 'main' ? 'رئيسي' : 'فرعي'}
                    </span>
                  </div>

                  <p className={`text-sm font-black font-mono ${isSelected ? 'text-yellow-200' : 'text-emerald-700'}`}>
                    {formatPrice(boxCash)}
                  </p>

                  <div className="flex items-center justify-between gap-1 text-[9px] font-bold">
                    <span className={isSelected ? 'text-white/80' : 'text-slate-400'}>
                      {lockedCashBoxId === boxId
                        ? '🔒 صندوقي المخصص'
                        : assignedUsers.length > 0
                        ? `👤 ${assignedUsers.map((u) => u.name).join('، ')}`
                        : 'بدون مستخدم مخصص'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-gradient-to-br from-indigo-700 via-violet-700 to-indigo-800 text-white rounded-3xl p-5 sm:p-6 shadow-lg space-y-4">
        {/* رأس بطاقة الصندوق */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4 text-yellow-200" />
              </div>
              <h3 className="text-lg font-black tracking-tight">خزينة ومطابقة الصندوق</h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-white/15 border border-white/20 text-yellow-200">
                {selectedBox ? `🏦 ${selectedBox.name}` : '🌐 كل الصناديق'}
              </span>
            </div>
            <p className="text-indigo-100/90 text-xs font-medium">
              {selectedBox
                ? lastSettleDate
                  ? `الدورة الحالية منذ آخر تصفية: ${formatDateTimeWithDay(lastSettleDate)}`
                  : `الدورة الحالية لصندوق (${selectedBox.name})`
                : lastSettleDate
                ? `آخر تصفية مسجلة: ${formatDateTimeWithDay(lastSettleDate)}`
                : 'ملخص الأرصدة والسيولة النقدية الحالية'}
            </p>
          </div>
          <Button
            className="bg-white text-indigo-800 hover:bg-indigo-50 hover:scale-[1.02] active:scale-95 transition-all text-xs font-black py-2.5 px-4 shadow-sm w-full sm:w-auto cursor-pointer rounded-2xl"
            onClick={() => {
              verifyAdminPermission('settlement', () => {
                setShowSettleModal(true);
              }, '⚖️ مطابقة وجرد الصندوق وتسوية الوردية');
            }}
          >
            {selectedBox
              ? `⚖️ تصفية ${selectedBox.name}`
              : defaultBox && activeBoxes.length > 1
              ? `⚖️ تصفية ${defaultBox.name}`
              : '⚖️ تصفية وجرد الصندوق'}
          </Button>
        </div>

        {/* أهم مؤشرين في الصندوق بشكل بارز وواضح */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-4 border border-white/20 shadow-sm flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-emerald-200">💵 النقد المتوقع بالدرج الآن</span>
              {currentCycleUnpaidWithdrawalsTotal > 0 && (
                <span className="text-[10px] font-bold bg-amber-400/20 text-amber-100 border border-amber-300/30 px-2 py-0.5 rounded-full">
                  سلف معلقة: -{formatPrice(currentCycleUnpaidWithdrawalsTotal)}
                </span>
              )}
            </div>
            <p className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight">
              {formatPrice(expectedCashInDrawerNow)}
            </p>
            <p className="text-[11px] text-indigo-100/80 font-medium">
              المبلغ الفعلي المفترض وجوده داخل الدرج حالياً
            </p>
          </div>

          <div className="bg-indigo-950/35 backdrop-blur-xs rounded-2xl p-4 border border-yellow-200/25 shadow-sm flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-yellow-200">🎯 صافي المستحق للتسوية</span>
              {priorCyclesUnsettledBalance !== 0 && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  priorCyclesUnsettledBalance < 0
                    ? 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30'
                    : 'bg-rose-400/20 text-rose-100 border-rose-300/30'
                }`}>
                  {priorCyclesUnsettledBalance < 0 ? 'فائض سابق: ' : 'مرحّل سابق: '}
                  {formatPrice(Math.abs(priorCyclesUnsettledBalance))}
                </span>
              )}
            </div>
            <p className="text-2xl sm:text-3xl font-black font-mono text-yellow-200 tracking-tight">
              {formatPrice(activeOutstandingCash)}
            </p>
            <p className="text-[11px] text-indigo-100/80 font-medium">
              الإجمالي المطلوب تسليمه عند إغلاق الدورة
            </p>
          </div>
        </div>

        {/* الحركات الأساسية الأربعة بشكل مبسط بدون معادلات */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="bg-white/10 rounded-2xl p-3 border border-white/10 space-y-1">
            <span className="text-[10px] font-bold text-emerald-200 block">💵 المبيعات النقدية</span>
            <p className="text-sm sm:text-base font-black font-mono text-white">
              {formatPrice(currentCycleCashSales)}
            </p>
            {currentCycleCancelledCashTotal > 0 ? (
              <span className="text-[10px] text-rose-200 font-bold block">
                مرتجع نقدي: -{formatPrice(currentCycleCancelledCashTotal)}
              </span>
            ) : (
              <span className="text-[10px] text-white/65 block">كاش فوري بالدورة</span>
            )}
          </div>

          <div className="bg-white/10 rounded-2xl p-3 border border-white/10 space-y-1">
            <span className="text-[10px] font-bold text-sky-200 block">📥 تحصيل الديون</span>
            <p className="text-sm sm:text-base font-black font-mono text-white">
              {formatPrice(currentCycleDebtPaymentsTotal)}
            </p>
            <span className="text-[10px] text-white/65 block">سداد العملاء (دخل للصندوق)</span>
          </div>

          <div className="bg-white/10 rounded-2xl p-3 border border-white/10 space-y-1">
            <span className="text-[10px] font-bold text-rose-200 block">🏢 المسلّم للموردين</span>
            <p className="text-sm sm:text-base font-black font-mono text-white">
              {formatPrice(currentCycleSupplierPaymentsTotal)}
            </p>
            <span className="text-[10px] text-white/65 block">دفعات مخصومة من الصندوق</span>
          </div>

          <div className="bg-amber-950/25 rounded-2xl p-3 border border-amber-200/20 space-y-1">
            <span className="text-[10px] font-bold text-amber-200 block">📌 المبيعات الآجلة</span>
            <p className="text-sm sm:text-base font-black font-mono text-amber-100">
              {formatPrice(currentCycleGrossDebtAdded)}
            </p>
            <span className="text-[10px] text-amber-100/75 block">
              ذمم العملاء: <strong className="font-mono">{formatPrice(totalAllCustomersDebt)}</strong>
            </span>
          </div>
        </div>

        {/* مؤشرات إضافية تظهر فقط عند وجود قيم فعلية لها */}
        {(boxOpeningBalance > 0 ||
          currentCycleIncomingTransfersTotal > 0 ||
          currentCycleOutgoingTransfersTotal > 0 ||
          currentCycleDrawerExpensesTotal > 0 ||
          currentCycleUnpaidWithdrawalsTotal > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {boxOpeningBalance > 0 && (
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-sky-500/20 border border-sky-300/25 text-sky-100">
                🏦 رصيد افتتاحي: <span className="font-mono font-black">+{formatPrice(boxOpeningBalance)}</span>
              </span>
            )}
            {currentCycleIncomingTransfersTotal > 0 && (
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-500/20 border border-emerald-300/25 text-emerald-100">
                📥 تحويلات واردة: <span className="font-mono font-black">+{formatPrice(currentCycleIncomingTransfersTotal)}</span>
              </span>
            )}
            {currentCycleOutgoingTransfersTotal > 0 && (
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-500/20 border border-amber-300/25 text-amber-100">
                📤 تحويلات صادرة: <span className="font-mono font-black">-{formatPrice(currentCycleOutgoingTransfersTotal)}</span>
              </span>
            )}
            {currentCycleDrawerExpensesTotal > 0 && (
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-rose-500/20 border border-rose-300/25 text-rose-100">
                🧾 مصروفات من الدرج: <span className="font-mono font-black">-{formatPrice(currentCycleDrawerExpensesTotal)}</span>
              </span>
            )}
            {currentCycleUnpaidWithdrawalsTotal > 0 && (
              <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-rose-500/25 border border-rose-300/30 text-rose-100">
                💸 سلف غير مسددة: <span className="font-mono font-black">-{formatPrice(currentCycleUnpaidWithdrawalsTotal)}</span>
              </span>
            )}
          </div>
        )}

        {/* زر اختياري لعرض التفاصيل المحاسبية الإضافية عند الحاجة فقط */}
        <div className="pt-1 border-t border-white/10 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setShowExtraCashDetails(prev => !prev)}
            className="self-start text-[11px] font-bold text-indigo-100/85 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>{showExtraCashDetails ? '▲ إخفاء التفاصيل الإضافية' : '▼ عرض تفاصيل محاسبية إضافية'}</span>
          </button>

          {showExtraCashDetails && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-black/20 border border-white/10 rounded-2xl p-3 text-[11px]">
              <div className="flex justify-between items-center gap-2">
                <span className="text-white/75">إجمالي المقبوضات النقدية للدورة:</span>
                <span className="font-mono font-black text-white">{formatPrice(currentCycleCashTotal)}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-white/75">المتاح قبل خصم الموردين:</span>
                <span className="font-mono font-black text-emerald-200">{formatPrice(grossCashBoxBeforeCycleSuppliers)}</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-white/75">صافي تغيّر الآجل بالدورة:</span>
                <span className="font-mono font-black text-amber-200">
                  {currentCycleDebtDelta < 0
                    ? `تحصيل صافي ${formatPrice(Math.abs(currentCycleDebtDelta))}`
                    : formatPrice(currentCycleDebtTotal)}
                </span>
              </div>
              {carriedForwardDeficit > 0 && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-white/75">رصيد غير مصفّى مرحّل من سابق:</span>
                  <span className="font-mono font-black text-rose-200">{formatPrice(carriedForwardDeficit)}</span>
                </div>
              )}
              {priorCyclesUnpaidWithdrawalsTotal > 0 && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-white/75">سلف سابقة معلقة:</span>
                  <span className="font-mono font-black text-amber-200">{formatPrice(priorCyclesUnpaidWithdrawalsTotal)}</span>
                </div>
              )}
              {allTimeDeliveredTotal > 0 && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-white/75">إجمالي المسلّم بالتسويات السابقة:</span>
                  <span className="font-mono font-black text-white/90">{formatPrice(allTimeDeliveredTotal)}</span>
                </div>
              )}
              {currentCycleCashExpensesTotal > 0 && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-white/75">مصروفات خارجية مسجلة كاش:</span>
                  <span className="font-mono font-black text-amber-200">{formatPrice(currentCycleCashExpensesTotal)}</span>
                </div>
              )}
              {currentCycleCancelledDebtTotal > 0 && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-white/75">ملغى آجل بالدورة:</span>
                  <span className="font-mono font-black text-rose-200">-{formatPrice(currentCycleCancelledDebtTotal)}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* سجل حركات الصندوق والمبيعات والمرتجعات للدورة الحالية */}
      <div className="bg-white rounded-2xl p-4 border border-slate-150/65 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
              <ClipboardList className="w-4 h-4 text-violet-600" />
              سجل حركات الصندوق المباشرة (الدورة الحالية — {currentCycleMovements.length})
            </h3>
            <p className="text-[10px] text-slate-400 font-bold mt-0.5">
              يعرض كل عملية بيع نقدي أو آجل، سداد عميل، إلغاء ومرتجع، دفعة مورد، أو سحب من الدرج وتأثيرها اللحظي على الكاش والآجل
            </p>
          </div>
          <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/60">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'cash', label: 'نقدي وسداد' },
              { id: 'credit', label: 'آجل' },
              { id: 'refund', label: 'مرتجع وإلغاء' },
              { id: 'outflow', label: 'مسحوبات وموردين' },
            ].map((tab) => (
              <button
                key={`cashbox-mov-filter-${tab.id}`}
                type="button"
                onClick={() => setMovementFilter(tab.id as any)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                  movementFilter === tab.id
                    ? 'bg-white text-violet-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {(() => {
          const filteredMovements = currentCycleMovements.filter((m) => {
            if (movementFilter === 'all') return true;
            if (movementFilter === 'cash') return m.kind === 'cash_sale' || m.kind === 'partial_sale' || m.kind === 'debt_payment' || m.kind === 'transfer_in';
            if (movementFilter === 'credit') return m.kind === 'credit_sale' || m.kind === 'partial_sale' || m.kind === 'debt_payment';
            if (movementFilter === 'refund') return m.kind === 'sale_refund';
            if (movementFilter === 'outflow') return m.kind === 'withdrawal' || m.kind === 'supplier_payment' || m.kind === 'transfer_out' || m.kind === 'drawer_expense';
            return true;
          });

          if (filteredMovements.length === 0) {
            return (
              <div className="text-center py-6 border border-dashed border-slate-100 rounded-2xl text-[11px] text-slate-400 font-medium bg-slate-50/20">
                لا توجد حركات مسجلة ضمن هذا التصنيف في الدورة الصندوقية الحالية.
              </div>
            );
          }

          return (
            <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar pl-1">
              {filteredMovements.map((mov) => {
                const badgeStyle =
                  mov.kind === 'cash_sale'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : mov.kind === 'partial_sale'
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : mov.kind === 'credit_sale'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : mov.kind === 'debt_payment'
                    ? 'bg-teal-50 text-teal-800 border-teal-200'
                    : mov.kind === 'sale_refund'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : mov.kind === 'transfer_in'
                    ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                    : mov.kind === 'transfer_out'
                    ? 'bg-orange-50 text-orange-800 border-orange-200'
                    : mov.kind === 'drawer_expense'
                    ? 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200';
                const movBoxName =
                  effectiveBoxId == null && mov.cashBoxId != null
                    ? cashBoxes.find((b) => b.id === mov.cashBoxId)?.name
                    : null;

                return (
                  <div
                    key={mov.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl border border-slate-150/70 bg-slate-50/50 hover:bg-white transition-colors"
                  >
                    <div className="space-y-0.5 text-right">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${badgeStyle}`}>
                          {mov.title}
                        </span>
                        {movBoxName && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-slate-100 text-slate-600 border border-slate-200">
                            🏦 {movBoxName}
                          </span>
                        )}
                        {mov.subtitle && (
                          <span className="text-xs font-extrabold text-slate-700">{mov.subtitle}</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold">
                        {formatDateTimeWithDay(mov.timestamp)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      {mov.cashDelta !== 0 && (
                        <span
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-black font-mono border ${
                            mov.cashDelta > 0
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          كاش: {mov.cashDelta > 0 ? `+${formatPrice(mov.cashDelta)}` : `-${formatPrice(Math.abs(mov.cashDelta))}`}
                        </span>
                      )}
                      {mov.creditDelta !== 0 && (
                        <span
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-black font-mono border ${
                            mov.creditDelta > 0
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-teal-50 text-teal-700 border-teal-200'
                          }`}
                        >
                          آجل: {mov.creditDelta > 0 ? `+${formatPrice(mov.creditDelta)}` : `-${formatPrice(Math.abs(mov.creditDelta))}`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* سجل مطابقات الصندوق والتسويات السابقة */}
      {salesSettlements.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-1.5 px-1">
            💼 سجل التسويات ومطابقات الصندوق السابقة ({salesSettlements.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {salesSettlements.map((settlement, idx) => {
              const isDeficit = settlement.difference < 0;
              const isExcess = settlement.difference > 0;
              const settlementBoxName =
                cashBoxes.find((b) => b.id === settlement.cash_box_id)?.name ||
                (defaultBox ? defaultBox.name : null);
              return (
                <Card key={`settlement-card-${settlement.id ?? 'noid'}-${idx}`} className="border border-slate-100 hover:border-violet-100 transition-all p-4 relative flex flex-col justify-between bg-white shadow-xs rounded-2xl">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                            #{settlement.id} تسوية مبيعات
                          </span>
                          {settlementBoxName && (
                            <span className="text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                              🏦 {settlementBoxName}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 font-semibold">
                          {formatDateTimeWithDay(settlement.created_at)}
                        </p>
                      </div>
                      <button 
                        onClick={() => handleDeleteSettlement(settlement.id!)}
                        className="text-slate-300 hover:text-red-500 transition-colors p-1 rounded-lg hover:bg-slate-50 cursor-pointer"
                        title="حذف سجل التصفية"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-slate-50/60 p-2 rounded-xl text-center border border-slate-100/50">
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold">المستهدف (كاش)</p>
                        <p className="text-xs font-bold font-mono text-slate-700">{formatPrice(settlement.total_sales)}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold">المسلم فعلياً</p>
                        <p className="text-xs font-bold font-mono text-slate-800">{formatPrice(settlement.delivered_amount)}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold">حالة الصندوق</p>
                        <p className={`text-xs font-bold font-mono ${isDeficit ? 'text-red-650 font-semibold' : isExcess ? 'text-amber-600 font-semibold' : 'text-emerald-600 font-semibold'}`}>
                          {settlement.difference === 0 ? 'مطابق ✅' : formatPrice(settlement.difference)}
                        </p>
                      </div>
                    </div>

                    {settlement.cash_withdrawals !== undefined && settlement.cash_withdrawals > 0 && (
                      <div className="bg-amber-50/70 border border-amber-200/50 text-amber-900 p-2.5 rounded-xl text-[10px] sm:text-xs font-bold flex justify-between items-center shrink-0">
                        <span className="opacity-90 font-black">💸 مسحوبات الصندوق (سلفيات مقيدة للتسديد):</span>
                        <span className="font-mono text-xs font-black">{formatPrice(settlement.cash_withdrawals)}</span>
                      </div>
                    )}

                    {settlement.notes && (
                      <div className="text-xs bg-slate-100/50 text-slate-600 p-2 rounded-xl border border-slate-200/20 italic">
                        📝 {settlement.notes}
                      </div>
                    )}

                    {isDeficit && (
                      <div className="bg-red-50/70 text-red-800 p-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border border-red-105/40">
                        <AlertCircle className="w-3.5 h-3.5 text-red-550" />
                        <span>عجز مالي متبقي بقيمة: {formatPrice(Math.abs(settlement.difference))}</span>
                      </div>
                    )}
                    {isExcess && (
                      <div className="bg-emerald-50 text-emerald-800 p-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border border-emerald-100/60">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>زيادة في الصندوق بقيمة: {formatPrice(settlement.difference)}</span>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
      </>
      )}
    </motion.div>
  );
};

export default NotesView;
