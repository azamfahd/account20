import React, { memo, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingCart, 
  Scan, 
  Package, 
  Users, 
  BookOpen, 
  FileText, 
  BarChart3, 
  Briefcase, 
  Download, 
  Sparkles, 
  TrendingUp, 
  TrendingDown,
  FileSpreadsheet,
  PieChart, 
  Database, 
  AlertCircle, 
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Settings,
  Lock,
  Unlock,
  Activity,
  Calendar,
  Receipt,
  ShieldCheck,
  X
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  Cell,
  LabelList,
  ReferenceLine
} from 'recharts';
import { getProductMinStockAlert } from '../../utils/accounting';
import { Card } from '../../components/ui/Card';
import type { AppUser } from '../../db';
import { isUserActionAllowed } from '../../utils/permissions';

interface TrendDatum {
  date: string;
  total: number;
  count?: number;
}

const parseLocalCalendarDate = (dateStr: string): Date | null => {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && parts.every(n => !Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  if (parts.length === 2 && parts.every(n => !Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, 1);
  }
  const fallback = new Date(dateStr);
  return isNaN(fallback.getTime()) ? null : fallback;
};

const ARABIC_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const ARABIC_SHORT_MONTHS: Record<number, string> = {
  1: 'يناير', 2: 'فبراير', 3: 'مارس', 4: 'أبريل',
  5: 'مايو', 6: 'يونيو', 7: 'يوليو', 8: 'أغسطس',
  9: 'سبتمبر', 10: 'أكتوبر', 11: 'نوفمبر', 12: 'ديسمبر'
};

const formatTrendShortLabel = (val: string, mode: 'daily' | 'monthly' | 'yearly'): string => {
  if (!val) return '';
  if (mode === 'daily') {
    const d = parseLocalCalendarDate(val);
    if (!d) return val;
    return ARABIC_WEEKDAYS[d.getDay()] || val;
  }
  if (mode === 'monthly') {
    const [y, m] = val.split('-');
    if (y && m) {
      const monthNum = parseInt(m, 10);
      return ARABIC_SHORT_MONTHS[monthNum] || `${m}/${y.slice(2)}`;
    }
    return val;
  }
  return val;
};

const formatTrendFullLabel = (val: string, mode: 'daily' | 'monthly' | 'yearly'): string => {
  if (!val) return '';
  if (mode === 'daily') {
    const d = parseLocalCalendarDate(val);
    return d ? d.toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' }) : val;
  }
  if (mode === 'monthly') {
    const d = parseLocalCalendarDate(val);
    const [y, m] = val.split('-');
    const monthName = d ? d.toLocaleDateString('ar-SA', { month: 'long', year: 'numeric' }) : val;
    return `${monthName} (${m}/${y})`;
  }
  return `السنة المالية ${val}`;
};

const formatFullMetric = (value: number): string => {
  const num = Number(value || 0);
  if (!Number.isFinite(num) || num === 0) return '0';
  const rounded = Math.round(num * 100) / 100;
  return rounded.toLocaleString('en-US');
};

interface DashboardViewProps {
  summary: {
    todaySales: number;
    monthlySales: number;
    totalSales: number;
    totalProfit: number;
    totalInventoryCost: number;
    totalCostOfSales: number;
    totalDebts: number;
    lowStock: number;
    expiringStock: number;
    pendingSupplierDues?: number;
    totalAllSupplierDues?: number;
    supplierSettledSoldCost?: number;
    totalSupplierSoldCost?: number;
    pendingProfit?: number;
    grossProfitAllSales?: number;
    totalExpenses?: number;
    netProfit?: number;
  };
  formatPrice: (price: number) => string;
  setActiveTab: (tab: string) => void;
  setScannerMode: (mode: any) => void;
  setIsScannerOpen: (open: boolean) => void;
  exportData: () => void;
  onOpenBackupOptions?: () => void;
  isBackupOverdue?: boolean;
  verifyAdminPermission: (action: string, callback: () => void, title: string) => void;
  activeUser?: AppUser | null;
  permissionsEnabled?: boolean;
  protectedActions?: Record<string, boolean>;
  setSalesDetailsTab: (tab: 'days' | 'weeks' | 'months') => void;
  setShowMonthlySalesDetailsModal: (show: boolean) => void;
  setShowSalesSummaryModal: (show: boolean) => void;
  setShowProfitSummaryModal: (show: boolean) => void;
  setShowInventoryDetailsModal: (show: boolean) => void;
  setShowSupplierSummaryModal: (show: boolean) => void;
  setShowExpensesModal?: (show: boolean) => void;
  setShowExcelSyncModal?: (show: boolean) => void;
  onOpenVoucherCenter?: () => void;
  onOpenApprovalInbox?: () => void;
  onOpenStockTransfers?: () => void;
  pendingApprovalsCount?: number;
  trendMode: 'daily' | 'monthly' | 'yearly';
  setTrendMode: (mode: 'daily' | 'monthly' | 'yearly') => void;
  dailySales: TrendDatum[];
  monthlySalesTrend: TrendDatum[];
  yearlySalesTrend: TrendDatum[];
  topProducts: any[];
}

const DashboardViewComponent: React.FC<DashboardViewProps> = ({
  summary,
  formatPrice,
  setActiveTab,
  setScannerMode,
  setIsScannerOpen,
  exportData,
  onOpenBackupOptions,
  isBackupOverdue,
  verifyAdminPermission,
  activeUser,
  permissionsEnabled,
  protectedActions,
  setSalesDetailsTab,
  setShowMonthlySalesDetailsModal,
  setShowSalesSummaryModal,
  setShowProfitSummaryModal,
  setShowInventoryDetailsModal,
  setShowSupplierSummaryModal,
  setShowExpensesModal,
  setShowExcelSyncModal,
  onOpenVoucherCenter,
  onOpenApprovalInbox,
  onOpenStockTransfers,
  pendingApprovalsCount = 0,
  trendMode,
  setTrendMode,
  dailySales,
  monthlySalesTrend,
  yearlySalesTrend,
  topProducts,
}) => {
  const [unlockedSections, setUnlockedSections] = useState<Record<string, boolean>>({});
  const [chartStyle, setChartStyle] = useState<'bar' | 'area'>('bar');
  const [selectedPeriodDate, setSelectedPeriodDate] = useState<string | null>(null);
  const [isPeriodStatsOpen, setIsPeriodStatsOpen] = useState<boolean>(false);

  useEffect(() => {
    setUnlockedSections({});
  }, [activeUser?.id]);

  const canViewStats = isUserActionAllowed({
    actionType: 'hide_dashboard_stats',
    activeUser,
    legacyProtectedActions: protectedActions,
    legacyPermissionsEnabled: permissionsEnabled,
  });
  const canViewCharts = isUserActionAllowed({
    actionType: 'hide_dashboard_charts',
    activeUser,
    legacyProtectedActions: protectedActions,
    legacyPermissionsEnabled: permissionsEnabled,
  });
  const canViewAlerts = isUserActionAllowed({
    actionType: 'hide_dashboard_alerts',
    activeUser,
    legacyProtectedActions: protectedActions,
    legacyPermissionsEnabled: permissionsEnabled,
  });
  const canViewTopProducts = isUserActionAllowed({
    actionType: 'hide_dashboard_top_products',
    activeUser,
    legacyProtectedActions: protectedActions,
    legacyPermissionsEnabled: permissionsEnabled,
  });

  const isStatsHidden = !canViewStats && !unlockedSections['stats'];
  const isChartsHidden = !canViewCharts && !unlockedSections['charts'];
  const isAlertsHidden = !canViewAlerts && !unlockedSections['alerts'];
  const isTopProductsHidden = !canViewTopProducts && !unlockedSections['top_products'];

  const isAnalyticsLocked = !isUserActionAllowed({
    actionType: 'analytics',
    activeUser,
    legacyProtectedActions: protectedActions,
    legacyPermissionsEnabled: permissionsEnabled,
  });
  const isSmartImportLocked = !isUserActionAllowed({
    actionType: 'smart_import',
    activeUser,
    legacyProtectedActions: protectedActions,
    legacyPermissionsEnabled: permissionsEnabled,
  });
  const isSettingsLocked = !isUserActionAllowed({
    actionType: 'settings',
    activeUser,
    legacyProtectedActions: protectedActions,
    legacyPermissionsEnabled: permissionsEnabled,
  });

  const handleUnlockSection = (sectionKey: string, actionType: string, title: string, onDone?: () => void) => {
    verifyAdminPermission(actionType, () => {
      setUnlockedSections(prev => ({ ...prev, [sectionKey]: true }));
      if (onDone) onDone();
    }, title);
  };

  const renderStatValue = (val: number) => {
    if (isStatsHidden) return '🔒 *****';
    return formatPrice(val);
  };
  return (
    <motion.div 
      key="dashboard"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="space-y-4 sm:space-y-5"
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
            <span>الوصول السريع</span>
            <span className="text-[10px] sm:text-xs font-black text-slate-600 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-full">
              اختصارات سريعة
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-1.5 sm:gap-2 w-full">
          {/* 1. المبيعات */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setActiveTab('pos')} 
            className="p-1.5 sm:p-2 rounded-xl bg-emerald-50/90 hover:bg-emerald-100 border border-emerald-200 border-b-[2.5px] border-b-emerald-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-emerald-300 active:translate-y-0.5 transition-all group cursor-pointer"
            title="نقطة البيع وتسجيل فاتورة جديدة"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-emerald-500/15 rounded-lg flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-emerald-950 group-hover:text-emerald-950 transition-colors">المبيعات</span>
          </motion.button>

          {/* 2. الماسح الضوئي */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setActiveTab('pos');
              setScannerMode('pos');
              setIsScannerOpen(true);
            }} 
            className="p-1.5 sm:p-2 rounded-xl bg-purple-50/90 hover:bg-purple-100 border border-purple-200 border-b-[2.5px] border-b-purple-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-purple-300 active:translate-y-0.5 transition-all group cursor-pointer"
            title="ماسح الباركود بالكاميرا"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-purple-500/15 rounded-lg flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <Scan className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-purple-950 group-hover:text-purple-950 transition-colors">الماسح الضوئي</span>
          </motion.button>
          
          {/* 3. المخزون */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setActiveTab('products')} 
            className="p-1.5 sm:p-2 rounded-xl bg-blue-50/90 hover:bg-blue-100 border border-blue-200 border-b-[2.5px] border-b-blue-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-blue-300 active:translate-y-0.5 transition-all group cursor-pointer"
            title="إدارة المنتجات والأصناف والمخزون"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-blue-500/15 rounded-lg flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-blue-950 group-hover:text-blue-950 transition-colors">المخزون</span>
          </motion.button>

          {/* 4. العملاء */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setActiveTab('customers')} 
            className="p-1.5 sm:p-2 rounded-xl bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200 border-b-[2.5px] border-b-indigo-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-indigo-300 active:translate-y-0.5 transition-all group cursor-pointer"
            title="العملاء وحسابات الديون والآجل"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-indigo-500/15 rounded-lg flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-indigo-950 group-hover:text-indigo-950 transition-colors text-center">العملاء</span>
          </motion.button>

          {/* 5. الموردين */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setActiveTab('suppliers')} 
            className="p-1.5 sm:p-2 rounded-xl bg-amber-50/90 hover:bg-amber-100 border border-amber-200 border-b-[2.5px] border-b-amber-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-amber-300 active:translate-y-0.5 transition-all group cursor-pointer"
            title="الموردين وفواتير الشراء والدفعات"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-amber-500/15 rounded-lg flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Briefcase className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-amber-950 group-hover:text-amber-950 transition-colors text-center">الموردين</span>
          </motion.button>

          {/* 6. المصروفات */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setShowExpensesModal && setShowExpensesModal(true)} 
            className="p-1.5 sm:p-2 rounded-xl bg-rose-50/90 hover:bg-rose-100 border border-rose-200 border-b-[2.5px] border-b-rose-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-rose-300 active:translate-y-0.5 transition-all group cursor-pointer"
            title="المصروفات التشغيلية للمحل"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-rose-500/15 rounded-lg flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-rose-950 group-hover:text-rose-950 transition-colors text-center">المصروفات</span>
          </motion.button>

          {/* 7. الصندوق */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setActiveTab('notes')} 
            className="p-1.5 sm:p-2 rounded-xl bg-pink-50/90 hover:bg-pink-100 border border-pink-200 border-b-[2.5px] border-b-pink-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-pink-300 active:translate-y-0.5 transition-all group cursor-pointer"
            title="الملاحظات، مسحوبات الدرج وتصفية الصندوق"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-pink-500/15 rounded-lg flex items-center justify-center group-hover:bg-pink-600 group-hover:text-white transition-colors">
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-pink-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-pink-950 group-hover:text-pink-950 transition-colors text-center">الصندوق</span>
          </motion.button>

          {/* 8. سجل المبيعات */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setActiveTab('history')} 
            className="p-1.5 sm:p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 border-b-[2.5px] border-b-slate-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-slate-300 active:translate-y-0.5 transition-all group cursor-pointer"
            title="سجل المبيعات والفواتير السابقة"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-slate-500/15 rounded-lg flex items-center justify-center group-hover:bg-slate-800 group-hover:text-white transition-colors">
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-slate-950 group-hover:text-slate-950 transition-colors">سجل المبيعات</span>
          </motion.button>

          {/* 9. التحليلات */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              verifyAdminPermission('analytics', () => {
                setActiveTab('analytics');
              }, '📊 صلاحية التقارير والتحليلات');
            }} 
            className="p-1.5 sm:p-2 rounded-xl bg-cyan-50/90 hover:bg-cyan-100 border border-cyan-200 border-b-[2.5px] border-b-cyan-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-cyan-300 active:translate-y-0.5 transition-all group cursor-pointer relative"
            title="تحليلات الأرباح والمبيعات والمؤشرات"
          >
            {isAnalyticsLocked && (
              <span className="absolute top-1 left-1 bg-amber-100 text-amber-800 rounded p-0.5 border border-amber-300/80 shadow-2xs">
                <Lock className="w-2.5 h-2.5" />
              </span>
            )}
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-cyan-500/15 rounded-lg flex items-center justify-center group-hover:bg-cyan-600 group-hover:text-white transition-colors">
              <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-cyan-950 group-hover:text-cyan-950 transition-colors text-center">التحليلات</span>
          </motion.button>

          {/* 10. استيراد ذكي */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              verifyAdminPermission('smart_import', () => {
                setActiveTab('smart-import');
              }, '✨ صلاحية الاستيراد الذكي (AI)');
            }} 
            className="p-1.5 sm:p-2 rounded-xl bg-violet-50/90 hover:bg-violet-100 border border-violet-200 border-b-[2.5px] border-b-violet-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-violet-300 active:translate-y-0.5 transition-all group cursor-pointer relative"
            title="الاستيراد الذكي، ملفات Excel، وإدارة قاعدة البيانات"
          >
            {isSmartImportLocked && (
              <span className="absolute top-1 left-1 bg-amber-100 text-amber-800 rounded p-0.5 border border-amber-300/80 shadow-2xs">
                <Lock className="w-2.5 h-2.5" />
              </span>
            )}
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-violet-500/15 rounded-lg flex items-center justify-center group-hover:bg-violet-600 group-hover:text-white transition-colors">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-violet-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-violet-950 group-hover:text-violet-950 transition-colors text-center">استيراد ذكي</span>
          </motion.button>

          {/* 11. النسخ الاحتياطي */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              if (onOpenBackupOptions) {
                onOpenBackupOptions();
              } else {
                exportData();
              }
            }} 
            className={`p-1.5 sm:p-2 rounded-xl border-b-[2.5px] shadow-2xs flex flex-col items-center justify-center gap-1 active:translate-y-0.5 transition-all group cursor-pointer ${
              isBackupOverdue 
                ? 'bg-rose-100 hover:bg-rose-200 border border-rose-300 border-b-rose-500 text-rose-950 animate-pulse' 
                : 'bg-amber-50/90 hover:bg-amber-100 border border-amber-200 border-b-amber-400 text-amber-950'
            }`}
            title="تصدير وحفظ نسخة احتياطية (JSON أو Excel)"
          >
            <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center group-hover:text-white transition-colors ${
              isBackupOverdue ? 'bg-rose-500/25 text-rose-800 group-hover:bg-rose-600' : 'bg-amber-500/15 text-amber-700 group-hover:bg-amber-600'
            }`}>
              <Download className={`w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:text-white ${isBackupOverdue ? 'animate-bounce' : ''}`} />
            </div>
            <span className={`font-black text-[9px] sm:text-[10px] ${isBackupOverdue ? 'text-rose-950' : 'text-amber-950 group-hover:text-amber-950'} tracking-tight text-center`}>
              {isBackupOverdue ? 'احتياطية ⚠️' : 'احتياطية'}
            </span>
          </motion.button>

          {/* 12. الإعدادات */}
          <motion.button 
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              verifyAdminPermission('settings', () => {
                setActiveTab('settings');
              }, '⚙️ صلاحية إعدادات النظام');
            }} 
            className="p-1.5 sm:p-2 rounded-xl bg-slate-100/90 hover:bg-slate-200 border border-slate-300 border-b-[2.5px] border-b-slate-400 shadow-2xs flex flex-col items-center justify-center gap-1 active:border-b-slate-300 active:translate-y-0.5 transition-all group cursor-pointer relative"
            title="إعدادات النظام، التفعيل، وطباعة الفواتير والعملة"
          >
            {isSettingsLocked && (
              <span className="absolute top-1 left-1 bg-amber-100 text-amber-800 rounded p-0.5 border border-amber-300/80 shadow-2xs">
                <Lock className="w-2.5 h-2.5" />
              </span>
            )}
            <div className="w-6 h-6 sm:w-7 sm:h-7 bg-slate-500/15 rounded-lg flex items-center justify-center group-hover:bg-slate-700 group-hover:text-white transition-colors">
              <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700 group-hover:text-white transition-colors" />
            </div>
            <span className="font-black text-[9px] sm:text-[10px] text-slate-950 group-hover:text-slate-950 transition-colors text-center">الإعدادات</span>
          </motion.button>
        </div>

        {(onOpenVoucherCenter || onOpenApprovalInbox || onOpenStockTransfers) && (
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-1">
            {onOpenVoucherCenter && (
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onOpenVoucherCenter}
                className="px-2.5 py-2 rounded-xl bg-teal-50/90 hover:bg-teal-100 border border-teal-200 border-b-[2.5px] border-b-teal-400 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Receipt className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span className="font-black text-[10px] sm:text-[11px] text-teal-950 truncate">سندات القبض والصرف</span>
              </motion.button>
            )}
            {onOpenApprovalInbox && (
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onOpenApprovalInbox}
                className="px-2.5 py-2 rounded-xl bg-amber-50/90 hover:bg-amber-100 border border-amber-200 border-b-[2.5px] border-b-amber-400 flex items-center justify-center gap-1.5 cursor-pointer transition-all relative"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span className="font-black text-[10px] sm:text-[11px] text-amber-950 truncate">مركز الاعتمادات</span>
                {pendingApprovalsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[9px] font-black animate-pulse">
                    {pendingApprovalsCount}
                  </span>
                )}
              </motion.button>
            )}
            {onOpenStockTransfers && (
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onOpenStockTransfers}
                className="px-2.5 py-2 rounded-xl bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200 border-b-[2.5px] border-b-indigo-400 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Package className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                <span className="font-black text-[10px] sm:text-[11px] text-indigo-950 truncate">التحويل المخزني والحصص</span>
              </motion.button>
            )}
          </div>
        )}
      </div>

      {isStatsHidden && (
        <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-2xl border border-slate-800 shadow-md flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-800 rounded-xl text-emerald-400 border border-slate-700">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="font-black text-xs sm:text-sm text-slate-100 block">الإحصائيات والأرقام المالية محجوبة 🔒</span>
              <span className="text-[10px] sm:text-xs text-slate-400 font-bold block">تم حجب الأرقام المالية بالصفحة الرئيسية لحماية خصوصية المحل</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية')}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-xl text-xs transition-all cursor-pointer shadow-md flex items-center gap-1.5 shrink-0"
          >
            <Unlock className="w-4 h-4" />
            <span>عرض الإحصائيات برمز المدير 🔓</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3">
        <motion.div 
          whileHover={{ scale: 1.015 }} 
          className="p-2.5 sm:p-3 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-xs shadow-emerald-200/50 border border-emerald-500 col-span-2 md:col-span-1 cursor-pointer hover:shadow-md transition-all duration-200"
          onClick={() => {
            if (isStatsHidden) {
              handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية', () => setActiveTab('history'));
            } else {
              setActiveTab('history');
            }
          }}
        >
          <div className="flex justify-between items-start mb-0.5">
            <ShoppingCart className="w-4 h-4 opacity-90" />
            <span className="text-[9px] sm:text-[10px] font-black bg-white/25 px-1.5 py-0.5 rounded-md text-white shadow-2xs">اليوم</span>
          </div>
          <p className="text-[10px] sm:text-xs font-black text-emerald-100 mt-0.5">المبيعات اليومية</p>
          <p className="text-lg sm:text-xl font-black text-white tracking-tight mt-0.5">{renderStatValue(summary.todaySales)}</p>
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.015 }} 
          className="p-2.5 sm:p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs cursor-pointer hover:border-indigo-400 hover:shadow-xs transition-all duration-200"
          onClick={() => {
            if (isStatsHidden) {
              handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية', () => {
                setSalesDetailsTab('months');
                setShowMonthlySalesDetailsModal(true);
              });
            } else {
              setSalesDetailsTab('months');
              setShowMonthlySalesDetailsModal(true);
            }
          }}
        >
          <div className="flex justify-between items-start mb-0.5">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            <span className="text-[9px] sm:text-[10px] font-black bg-indigo-100 text-indigo-800 border border-indigo-200 px-1.5 py-0.5 rounded-md">الشهر 🛈</span>
          </div>
          <p className="text-[10px] sm:text-xs font-black text-slate-600 mt-0.5">مبيعات الشهر بسعر البيع</p>
          <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">{renderStatValue(summary.monthlySales)}</p>
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.015 }} 
          className="p-2.5 sm:p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs cursor-pointer hover:border-blue-400 hover:shadow-xs transition-all"
          onClick={() => {
            if (isStatsHidden) {
              handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية', () => setShowSalesSummaryModal(true));
            } else {
              setShowSalesSummaryModal(true);
            }
          }}
        >
          <div className="flex justify-between items-start mb-0.5">
            <ShoppingCart className="w-4 h-4 text-blue-600" />
            <span className="text-[9px] sm:text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-200 px-1.5 py-0.5 rounded-md">الكلي 🛈</span>
          </div>
          <p className="text-[10px] sm:text-xs font-black text-slate-600 mt-0.5">إجمالي المبيعات بسعر البيع</p>
          <p className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">{renderStatValue(summary.totalSales)}</p>
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.015 }} 
          className="p-2.5 sm:p-3 rounded-2xl bg-slate-900 text-white shadow-xs cursor-pointer hover:bg-slate-800 hover:border-emerald-500/80 border border-slate-800 hover:shadow-md transition-all duration-200"
          onClick={() => {
            if (isStatsHidden) {
              handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية', () => setShowProfitSummaryModal(true));
            } else {
              setShowProfitSummaryModal(true);
            }
          }}
        >
          <div className="flex justify-between items-start mb-0.5">
            <PieChart className="w-4 h-4 text-emerald-400" />
            <span className="text-[9px] sm:text-[10px] font-black bg-emerald-500/20 px-1.5 py-0.5 rounded-md text-emerald-300 border border-emerald-500/30">تفاصيل 🛈</span>
          </div>
          <p className="text-[10px] sm:text-xs font-black text-slate-300 mt-0.5">صافي الأرباح المحققة</p>
          <p className="text-lg sm:text-xl font-black text-white tracking-tight mt-0.5">{renderStatValue(summary.totalProfit)}</p>
          {(summary.pendingProfit ?? 0) > 0 && (
            <p className="text-[9px] font-bold text-amber-300/90 mt-0.5 truncate">
              أرباح معلقة بالآجل: {renderStatValue(summary.pendingProfit ?? 0)}
            </p>
          )}
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.015 }} 
          className="p-2.5 sm:p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs cursor-pointer hover:border-emerald-400 hover:shadow-xs transition-all"
          onClick={() => {
            if (isStatsHidden) {
              handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية', () => setShowInventoryDetailsModal(true));
            } else {
              setShowInventoryDetailsModal(true);
            }
          }}
        >
          <div className="flex justify-between items-start mb-0.5">
            <Database className="w-4 h-4 text-emerald-600" />
            <span className="text-[9px] sm:text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 rounded-md">تفاصيل كاملة 🛈</span>
          </div>
          <p className="text-[10px] sm:text-xs font-black text-slate-600 mt-0.5">تكلفة المخزون</p>
          <p className="text-lg sm:text-xl font-black font-mono tabular-nums text-slate-900 tracking-tight mt-0.5">{renderStatValue(summary.totalInventoryCost)}</p>
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.015 }} 
          className="p-2.5 sm:p-3 rounded-2xl bg-gradient-to-br from-amber-50/90 to-amber-100/60 border border-amber-200/90 shadow-2xs cursor-pointer hover:bg-amber-100/80 hover:border-amber-400 transition-all flex flex-col justify-between"
          onClick={() => {
            if (isStatsHidden) {
              handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية', () => setShowSupplierSummaryModal(true));
            } else {
              setShowSupplierSummaryModal(true);
            }
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-1 mb-0.5">
              <span className="text-[9px] sm:text-[10px] bg-amber-200/70 text-amber-950 px-1.5 py-0.5 rounded-md font-black inline-flex items-center gap-1">
                <Briefcase className="w-3 h-3 text-amber-800 shrink-0" />
                <span>المطلوب حالياً</span>
              </span>
              <span className="text-[9px] sm:text-[10px] text-amber-800 font-black">المتبقي 🛈</span>
            </div>
            <p className="text-[10px] sm:text-xs font-black text-amber-900/85 mt-0.5">إجمالي كل المستحقات</p>
            <p className="text-lg sm:text-xl font-black text-amber-950 tracking-tight mt-0.5">
              {renderStatValue(summary.totalAllSupplierDues ?? summary.totalCostOfSales)}
            </p>
          </div>
          <div className="pt-1 mt-1 border-t border-amber-200/80 space-y-0.5">
            <div className="flex items-center justify-between gap-1 text-[10px] font-black">
              <span className="text-emerald-900 shrink-0">الحالي:</span>
              <span className="text-emerald-950 font-mono tabular-nums">{renderStatValue(summary.totalCostOfSales)}</span>
            </div>
            <div className="flex items-center justify-between gap-1 text-[10px] font-black">
              <span className="text-rose-800 shrink-0">المعلقة:</span>
              <span className="text-rose-900 font-mono tabular-nums">{renderStatValue(summary.pendingSupplierDues ?? 0)}</span>
            </div>
          </div>
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.015 }} 
          className="p-2.5 sm:p-3 rounded-2xl bg-red-50/90 border border-red-200 shadow-2xs cursor-pointer hover:bg-red-100 hover:border-red-400 transition-colors" 
          onClick={() => {
            if (isStatsHidden) {
              handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية', () => setActiveTab('customers'));
            } else {
              setActiveTab('customers');
            }
          }}
        >
          <div className="flex justify-between items-start mb-0.5">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <span className="text-[9px] sm:text-[10px] font-black bg-red-200/80 text-red-900 border border-red-300 px-1.5 py-0.5 rounded-md">تراكمي</span>
          </div>
          <p className="text-[10px] sm:text-xs font-black text-red-800 mt-0.5">إجمالي الديون</p>
          <p className="text-lg sm:text-xl font-black text-red-950 tracking-tight mt-0.5">{renderStatValue(summary.totalDebts)}</p>
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.015 }} 
          className="p-2.5 sm:p-3 rounded-2xl bg-rose-50/90 border border-rose-200 shadow-2xs cursor-pointer hover:bg-rose-100 hover:border-rose-400 transition-all" 
          onClick={() => {
            if (isStatsHidden) {
              handleUnlockSection('stats', 'hide_dashboard_stats', '🔑 إظهار الإحصائيات والأرقام المالية', () => {
                if (setShowExpensesModal) setShowExpensesModal(true);
              });
            } else {
              if (setShowExpensesModal) setShowExpensesModal(true);
            }
          }}
        >
          <div className="flex justify-between items-start mb-0.5">
            <TrendingDown className="w-4 h-4 text-rose-700" />
            <span className="text-[9px] sm:text-[10px] font-black bg-rose-200/80 text-rose-900 border border-rose-300 px-1.5 py-0.5 rounded-md">المصاريف 🛈</span>
          </div>
          <p className="text-[10px] sm:text-xs font-black text-rose-800 mt-0.5">المصروفات التشغيلية</p>
          <p className="text-lg sm:text-xl font-black text-rose-950 tracking-tight mt-0.5">{renderStatValue(summary.totalExpenses || 0)}</p>
        </motion.div>
      </div>

      {!isAlertsHidden && summary.lowStock > 0 && (
        <motion.div 
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="bg-red-50/90 p-4 rounded-3xl border border-red-200 flex items-center justify-between gap-4 cursor-pointer hover:bg-red-100 transition-colors shadow-2xs"
          onClick={() => setActiveTab('products')}
        >
          <div className="flex items-center gap-4">
            <div className="bg-red-100 p-3 rounded-2xl border border-red-200">
              <AlertCircle className="text-red-700 w-6 h-6" />
            </div>
            <div>
              <p className="font-black text-base text-red-950">نواقص المخزون</p>
              <p className="text-xs font-bold text-red-800">لديك {summary.lowStock} منتجات قاربت على النفاد، اضغط هنا للمراجعة.</p>
            </div>
          </div>
          <ChevronLeft className="w-5 h-5 text-red-600" />
        </motion.div>
      )}

      {!isAlertsHidden && summary.expiringStock > 0 && (
        <motion.div 
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="bg-amber-50/90 p-4 rounded-3xl border border-amber-200 flex items-center justify-between gap-4 cursor-pointer hover:bg-amber-100 transition-colors shadow-2xs"
          onClick={() => setActiveTab('products')}
        >
          <div className="flex items-center gap-4">
            <div className="bg-amber-100 p-3 rounded-2xl border border-amber-200">
              <AlertCircle className="text-amber-700 w-6 h-6" />
            </div>
            <div>
              <p className="font-black text-base text-amber-950">تنبيه الصلاحية</p>
              <p className="text-xs font-bold text-amber-800">لديك {summary.expiringStock} منتجات قاربت صلاحيتها على الانتهاء، اضغط هنا للمراجعة.</p>
            </div>
          </div>
          <ChevronLeft className="w-5 h-5 text-amber-600" />
        </motion.div>
      )}

      {(() => {
        const rawChartData = trendMode === 'daily' ? dailySales : trendMode === 'monthly' ? monthlySalesTrend : yearlySalesTrend;
        const chartData: TrendDatum[] = Array.isArray(rawChartData) ? rawChartData : [];
        const totalInPeriod = chartData.reduce((sum, d) => sum + Number(d.total || 0), 0);
        const totalInvoices = chartData.reduce((sum, d) => sum + Number(d.count || 0), 0);
        const avgInPeriod = chartData.length > 0 ? totalInPeriod / chartData.length : 0;
        const maxVal = Math.max(...chartData.map(d => Number(d.total || 0)), 0);
        const peakEntry = chartData.find(d => Number(d.total || 0) === maxVal && maxVal > 0) || null;
        const selectedEntry = selectedPeriodDate ? chartData.find(d => d.date === selectedPeriodDate) || null : null;
        const maxLabelLen = formatFullMetric(maxVal).length;
        const yAxisWidth = Math.max(58, Math.min(105, maxLabelLen * 7.5 + 20));

        return (
          <Card className="p-4 sm:p-6 rounded-3xl shadow-sm border border-slate-200/90 bg-white flex flex-col gap-4 relative overflow-hidden">
            {/* Subtle top accent bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500" />

            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-1">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-sm shadow-indigo-500/25 shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-base sm:text-lg text-slate-900 tracking-tight">
                      تحليل ومتابعة المبيعات
                    </h3>
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded-full border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      مباشر
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                    {trendMode === 'daily'
                      ? 'توزيع المبيعات خلال آخر 7 أيام'
                      : trendMode === 'monthly'
                      ? 'الأداء الشهري المتصل لآخر 12 شهراً'
                      : 'المقارنة السنوية لحركة المبيعات'}
                  </p>
                </div>
              </div>

              {/* Toolbar Controls: Timeframe + Chart Style */}
              <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                <div className="flex bg-slate-100 p-1 rounded-2xl gap-1 border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => {
                      setTrendMode('daily');
                      setSelectedPeriodDate(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      trendMode === 'daily'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    الأيام (7)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrendMode('monthly');
                      setSelectedPeriodDate(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      trendMode === 'monthly'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    الأشهر (12)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrendMode('yearly');
                      setSelectedPeriodDate(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      trendMode === 'yearly'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                  >
                    السنوات
                  </button>
                </div>

                <div className="flex bg-slate-100 p-1 rounded-2xl gap-1 border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setChartStyle('bar')}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-1 ${
                      chartStyle === 'bar'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                    title="عرض بالأعمدة"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>أعمدة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartStyle('area')}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center gap-1 ${
                      chartStyle === 'area'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                    }`}
                    title="عرض بالمنحنى"
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>منحنى</span>
                  </button>
                </div>
              </div>
            </div>

            {isChartsHidden ? (
              <div className="h-[260px] flex flex-col items-center justify-center text-center p-4 space-y-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="p-3 bg-indigo-100 text-indigo-700 rounded-2xl border border-indigo-200 shadow-2xs">
                  <BarChart3 className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-black text-sm text-slate-900">المخططات والرسوم البيانية محجوبة 🔒</h4>
                  <p className="text-xs text-slate-500 font-bold max-w-sm">
                    تم حجب رسم متابعة حركة المبيعات بالصفحة الرئيسية لحماية خصوصية المحل
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnlockSection('charts', 'hide_dashboard_charts', '🔑 عرض المخططات والرسوم البيانية')}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-xs transition-all cursor-pointer shadow-md flex items-center gap-1.5"
                >
                  <Unlock className="w-4 h-4" />
                  <span>عرض الرسوم البيانية برمز المدير 🔓</span>
                </button>
              </div>
            ) : (
              <>
                {/* Collapsible Period Statistics Dropdown */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setIsPeriodStatsOpen(prev => !prev)}
                    aria-expanded={isPeriodStatsOpen}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border transition-all cursor-pointer ${
                      isPeriodStatsOpen
                        ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950 shadow-2xs'
                        : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/80 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="p-1.5 rounded-xl bg-indigo-100 text-indigo-700 shrink-0">
                        <BarChart3 className="w-3.5 h-3.5" />
                      </span>
                      <div className="text-right min-w-0">
                        <span className="text-xs font-black block">
                          ملخص وإحصائيات الفترة
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 block truncate">
                          إجمالي الفترة، المتوسط، أعلى ذروة، وعدد الفواتير
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-indigo-700">
                        {isPeriodStatsOpen ? 'إخفاء' : 'عرض التفاصيل'}
                      </span>
                      {isPeriodStatsOpen ? (
                        <ChevronUp className="w-4 h-4 text-indigo-600" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isPeriodStatsOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        {/* 4-Card KPI Summary Strip */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 pt-1">
                          <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-2.5 sm:p-3">
                            <span className="text-[10px] font-black text-indigo-700 block">إجمالي الفترة</span>
                            <span className="text-sm sm:text-base font-black text-indigo-950 font-mono tabular-nums mt-0.5 block truncate">
                              {formatPrice(totalInPeriod)}
                            </span>
                          </div>
                          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-2.5 sm:p-3">
                            <span className="text-[10px] font-black text-slate-500 block">متوسط الفترة</span>
                            <span className="text-sm sm:text-base font-black text-slate-900 font-mono tabular-nums mt-0.5 block truncate">
                              {formatPrice(avgInPeriod)}
                            </span>
                          </div>
                          <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-2.5 sm:p-3">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-black text-emerald-700">أعلى ذروة</span>
                              {peakEntry && (
                                <span className="text-[9px] font-black bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-md">
                                  {formatTrendShortLabel(peakEntry.date, trendMode)}
                                </span>
                              )}
                            </div>
                            <span className="text-sm sm:text-base font-black text-emerald-950 font-mono tabular-nums mt-0.5 block truncate">
                              {formatPrice(maxVal)}
                            </span>
                          </div>
                          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-2.5 sm:p-3">
                            <span className="text-[10px] font-black text-slate-500 block">عدد الفواتير</span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <Receipt className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span className="text-sm sm:text-base font-black text-slate-900 font-mono tabular-nums">
                                {totalInvoices}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500">فاتورة</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Interactive Selected Period Inspector */}
                {selectedEntry && (
                  <div className="bg-indigo-50/90 border border-indigo-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 bg-indigo-600 text-white rounded-xl shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-indigo-950 truncate">
                          {formatTrendFullLabel(selectedEntry.date, trendMode)}
                        </p>
                        <p className="text-[10px] font-bold text-indigo-700 mt-0.5">
                          {selectedEntry.count ?? 0} فاتورة •{' '}
                          {totalInPeriod > 0
                            ? `${Math.round(((selectedEntry.total || 0) / totalInPeriod) * 100)}% من إجمالي الفترة`
                            : '0% من الفترة'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black font-mono text-indigo-950 bg-white px-3 py-1 rounded-xl border border-indigo-200">
                        {formatPrice(selectedEntry.total || 0)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedPeriodDate(null)}
                        className="p-1.5 bg-white hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 cursor-pointer"
                        aria-label="إغلاق تفاصيل الفترة"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Chart Surface */}
                <div dir="ltr" className="h-[260px] sm:h-[300px] w-full bg-slate-50/70 rounded-2xl border border-slate-200/80 p-2 sm:p-3 select-none">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    {chartStyle === 'bar' ? (
                      <BarChart
                        data={chartData}
                        margin={{ top: 28, right: 14, left: 10, bottom: 6 }}
                        onClick={(state: any) => {
                          const clickedDate = state?.activePayload?.[0]?.payload?.date;
                          if (clickedDate) {
                            setSelectedPeriodDate(prev => (prev === clickedDate ? null : clickedDate));
                          }
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis
                          dataKey="date"
                          interval={trendMode === 'monthly' ? 'preserveStartEnd' : 0}
                          minTickGap={10}
                          axisLine={{ stroke: '#cbd5e1' }}
                          tickLine={false}
                          tickMargin={8}
                          tick={{
                            fontSize: trendMode === 'monthly' ? 9.5 : 10,
                            fill: '#334155',
                            fontWeight: 800
                          }}
                          tickFormatter={(val) => formatTrendShortLabel(String(val), trendMode)}
                        />
                        <YAxis
                          width={yAxisWidth}
                          axisLine={false}
                          tickLine={false}
                          tickMargin={8}
                          tick={{ fontSize: 9.5, fill: '#64748b', fontWeight: 700 }}
                          tickFormatter={(val) => formatFullMetric(Number(val))}
                          domain={[0, (dataMax: number) => (dataMax > 0 ? Math.ceil(dataMax * 1.22) : 100)]}
                        />
                        {avgInPeriod > 0 && (
                          <ReferenceLine
                            y={avgInPeriod}
                            stroke="#6366f1"
                            strokeDasharray="4 4"
                            strokeOpacity={0.65}
                          />
                        )}
                        <Tooltip
                          cursor={{ fill: 'rgba(99, 102, 241, 0.08)', radius: 8 }}
                          wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                          content={({ active, payload }) => {
                            if (!active || !payload || !payload.length) return null;
                            const item = payload[0]?.payload as TrendDatum | undefined;
                            if (!item) return null;
                            const val = Number(item.total || 0);
                            const count = Number(item.count || 0);
                            const share = totalInPeriod > 0 ? Math.round((val / totalInPeriod) * 100) : 0;
                            return (
                              <div
                                dir="rtl"
                                className="bg-slate-900 text-white rounded-2xl px-3.5 py-2.5 shadow-xl border border-slate-700 text-right space-y-1 min-w-[155px]"
                              >
                                <p className="text-[11px] font-black text-indigo-300">
                                  {formatTrendFullLabel(item.date, trendMode)}
                                </p>
                                <p className="text-sm font-black font-mono text-white">
                                  {formatPrice(val)}
                                </p>
                                <div className="flex items-center justify-between gap-3 text-[10px] font-bold text-slate-300 pt-1 border-t border-slate-700/80">
                                  <span>{count} فاتورة</span>
                                  <span>{share}% من الفترة</span>
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Bar
                          dataKey="total"
                          radius={[8, 8, 4, 4]}
                          maxBarSize={trendMode === 'monthly' ? 24 : 38}
                          minPointSize={4}
                          background={{ fill: '#e2e8f0', fillOpacity: 0.45, radius: 8 }}
                          isAnimationActive={false}
                        >
                          {chartData.map((entry, index) => {
                            const val = Number(entry.total || 0);
                            const ratio = maxVal > 0 ? val / maxVal : 0;
                            let fillHex = '#cbd5e1';
                            if (selectedPeriodDate === entry.date) {
                              fillHex = '#4338ca';
                            } else if (val > 0) {
                              if (ratio >= 0.7) {
                                fillHex = '#10b981';
                              } else if (ratio >= 0.3) {
                                fillHex = '#6366f1';
                              } else {
                                fillHex = '#0ea5e9';
                              }
                            }
                            return (
                              <Cell
                                key={`sales-cell-${entry.date}-${index}`}
                                fill={fillHex}
                                className="cursor-pointer transition-opacity hover:opacity-85"
                              />
                            );
                          })}
                          <LabelList
                            dataKey="total"
                            content={(props: any) => {
                              const { x, y, width, value, index } = props;
                              const num = Number(value || 0);
                              if (num <= 0) return null;

                              const entry = chartData[index];
                              const isPeak = maxVal > 0 && num === maxVal;
                              const isSelected = selectedPeriodDate && entry?.date === selectedPeriodDate;

                              // In monthly mode with 12 dense bars, avoid cluttering every bar: display peak, selected, or if bars are wide enough
                              if (trendMode === 'monthly' && !isPeak && !isSelected && width < 38) {
                                return null;
                              }

                              const labelText = formatFullMetric(num);
                              const centerX = (x ?? 0) + (width ?? 0) / 2;
                              const labelY = Math.max(14, (y ?? 0) - 7);
                              const textWidth = labelText.length * 5.8;

                              return (
                                <g key={`bar-label-${index}`} className="pointer-events-none select-none">
                                  {isPeak ? (
                                    <>
                                      <rect
                                        x={centerX - (textWidth / 2 + 5)}
                                        y={labelY - 11}
                                        width={textWidth + 10}
                                        height={14}
                                        rx={4}
                                        fill="#dcfce7"
                                        stroke="#86efac"
                                        strokeWidth={1}
                                      />
                                      <text
                                        x={centerX}
                                        y={labelY}
                                        textAnchor="middle"
                                        fill="#15803d"
                                        fontSize={trendMode === 'monthly' ? 8.5 : 9.5}
                                        fontWeight={800}
                                        fontFamily="monospace"
                                      >
                                        {labelText}
                                      </text>
                                    </>
                                  ) : isSelected ? (
                                    <>
                                      <rect
                                        x={centerX - (textWidth / 2 + 5)}
                                        y={labelY - 11}
                                        width={textWidth + 10}
                                        height={14}
                                        rx={4}
                                        fill="#e0e7ff"
                                        stroke="#a5b4fc"
                                        strokeWidth={1}
                                      />
                                      <text
                                        x={centerX}
                                        y={labelY}
                                        textAnchor="middle"
                                        fill="#3730a3"
                                        fontSize={trendMode === 'monthly' ? 8.5 : 9.5}
                                        fontWeight={800}
                                        fontFamily="monospace"
                                      >
                                        {labelText}
                                      </text>
                                    </>
                                  ) : (
                                    <text
                                      x={centerX}
                                      y={labelY}
                                      textAnchor="middle"
                                      fill="#1e293b"
                                      fontSize={trendMode === 'monthly' ? 8.5 : 9.5}
                                      fontWeight={800}
                                      fontFamily="monospace"
                                    >
                                      {labelText}
                                    </text>
                                  )}
                                </g>
                              );
                            }}
                          />
                        </Bar>
                      </BarChart>
                    ) : (
                      <AreaChart
                        data={chartData}
                        margin={{ top: 28, right: 14, left: 10, bottom: 6 }}
                        onClick={(state: any) => {
                          const clickedDate = state?.activePayload?.[0]?.payload?.date;
                          if (clickedDate) {
                            setSelectedPeriodDate(prev => (prev === clickedDate ? null : clickedDate));
                          }
                        }}
                      >
                        <defs>
                          <linearGradient id="salesAreaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.32} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis
                          dataKey="date"
                          interval={trendMode === 'monthly' ? 'preserveStartEnd' : 0}
                          minTickGap={10}
                          axisLine={{ stroke: '#cbd5e1' }}
                          tickLine={false}
                          tickMargin={8}
                          tick={{
                            fontSize: trendMode === 'monthly' ? 9.5 : 10,
                            fill: '#334155',
                            fontWeight: 800
                          }}
                          tickFormatter={(val) => formatTrendShortLabel(String(val), trendMode)}
                        />
                        <YAxis
                          width={yAxisWidth}
                          axisLine={false}
                          tickLine={false}
                          tickMargin={8}
                          tick={{ fontSize: 9.5, fill: '#64748b', fontWeight: 700 }}
                          tickFormatter={(val) => formatFullMetric(Number(val))}
                          domain={[0, (dataMax: number) => (dataMax > 0 ? Math.ceil(dataMax * 1.22) : 100)]}
                        />
                        {avgInPeriod > 0 && (
                          <ReferenceLine
                            y={avgInPeriod}
                            stroke="#6366f1"
                            strokeDasharray="4 4"
                            strokeOpacity={0.65}
                          />
                        )}
                        <Tooltip
                          cursor={{ stroke: '#6366f1', strokeWidth: 1.5, strokeDasharray: '3 3' }}
                          wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                          content={({ active, payload }) => {
                            if (!active || !payload || !payload.length) return null;
                            const item = payload[0]?.payload as TrendDatum | undefined;
                            if (!item) return null;
                            const val = Number(item.total || 0);
                            const count = Number(item.count || 0);
                            const share = totalInPeriod > 0 ? Math.round((val / totalInPeriod) * 100) : 0;
                            return (
                              <div
                                dir="rtl"
                                className="bg-slate-900 text-white rounded-2xl px-3.5 py-2.5 shadow-xl border border-slate-700 text-right space-y-1 min-w-[155px]"
                              >
                                <p className="text-[11px] font-black text-indigo-300">
                                  {formatTrendFullLabel(item.date, trendMode)}
                                </p>
                                <p className="text-sm font-black font-mono text-white">
                                  {formatPrice(val)}
                                </p>
                                <div className="flex items-center justify-between gap-3 text-[10px] font-bold text-slate-300 pt-1 border-t border-slate-700/80">
                                  <span>{count} فاتورة</span>
                                  <span>{share}% من الفترة</span>
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="total"
                          stroke="#4f46e5"
                          strokeWidth={2.5}
                          fill="url(#salesAreaGradient)"
                          isAnimationActive={false}
                          dot={(dotProps: any) => {
                            const { cx, cy, payload, index } = dotProps;
                            if (cx == null || cy == null) return null;
                            const val = Number(payload?.total || 0);
                            const isPeak = maxVal > 0 && val === maxVal;
                            const isSelected = selectedPeriodDate && payload?.date === selectedPeriodDate;

                            if (isPeak) {
                              return (
                                <g key={`area-dot-peak-${index}`} className="cursor-pointer">
                                  <circle cx={cx} cy={cy} r={7} fill="#10b981" fillOpacity={0.25} />
                                  <circle cx={cx} cy={cy} r={4.5} fill="#10b981" stroke="#ffffff" strokeWidth={2} />
                                </g>
                              );
                            }
                            if (isSelected) {
                              return (
                                <g key={`area-dot-sel-${index}`} className="cursor-pointer">
                                  <circle cx={cx} cy={cy} r={7} fill="#4f46e5" fillOpacity={0.25} />
                                  <circle cx={cx} cy={cy} r={4.5} fill="#4338ca" stroke="#ffffff" strokeWidth={2} />
                                </g>
                              );
                            }
                            return (
                              <circle
                                key={`area-dot-${index}`}
                                cx={cx}
                                cy={cy}
                                r={val > 0 ? 3.5 : 2}
                                fill={val > 0 ? '#6366f1' : '#cbd5e1'}
                                stroke="#ffffff"
                                strokeWidth={1.5}
                                className="cursor-pointer"
                              />
                            );
                          }}
                          activeDot={{ r: 6.5, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2.5 }}
                        >
                          <LabelList
                            dataKey="total"
                            content={(props: any) => {
                              const { x, y, value, index } = props;
                              const num = Number(value || 0);
                              if (num <= 0) return null;

                              const entry = chartData[index];
                              const isPeak = maxVal > 0 && num === maxVal;
                              const isSelected = selectedPeriodDate && entry?.date === selectedPeriodDate;

                              // In monthly mode, only render peak and selected to avoid numbers colliding along the curve
                              if (trendMode === 'monthly' && !isPeak && !isSelected) {
                                return null;
                              }

                              const labelText = formatFullMetric(num);
                              const posX = x ?? 0;
                              const posY = Math.max(14, (y ?? 0) - 8);
                              const textWidth = labelText.length * 5.8;

                              return (
                                <g key={`area-label-${index}`} className="pointer-events-none select-none">
                                  {isPeak ? (
                                    <>
                                      <rect
                                        x={posX - (textWidth / 2 + 5)}
                                        y={posY - 11}
                                        width={textWidth + 10}
                                        height={14}
                                        rx={4}
                                        fill="#dcfce7"
                                        stroke="#86efac"
                                        strokeWidth={1}
                                      />
                                      <text
                                        x={posX}
                                        y={posY}
                                        textAnchor="middle"
                                        fill="#15803d"
                                        fontSize={9}
                                        fontWeight={800}
                                        fontFamily="monospace"
                                      >
                                        {labelText}
                                      </text>
                                    </>
                                  ) : isSelected ? (
                                    <>
                                      <rect
                                        x={posX - (textWidth / 2 + 5)}
                                        y={posY - 11}
                                        width={textWidth + 10}
                                        height={14}
                                        rx={4}
                                        fill="#e0e7ff"
                                        stroke="#a5b4fc"
                                        strokeWidth={1}
                                      />
                                      <text
                                        x={posX}
                                        y={posY}
                                        textAnchor="middle"
                                        fill="#3730a3"
                                        fontSize={9}
                                        fontWeight={800}
                                        fontFamily="monospace"
                                      >
                                        {labelText}
                                      </text>
                                    </>
                                  ) : (
                                    <text
                                      x={posX}
                                      y={posY}
                                      textAnchor="middle"
                                      fill="#4338ca"
                                      fontSize={8.5}
                                      fontWeight={700}
                                      fontFamily="monospace"
                                    >
                                      {labelText}
                                    </text>
                                  )}
                                </g>
                              );
                            }}
                          />
                        </Area>
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                </div>

                {/* Clean Color & Guide Legend */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold text-slate-600 px-1">
                  <div className="flex flex-wrap items-center gap-3">
                    {chartStyle === 'bar' ? (
                      <>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                          ذروة المبيعات
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
                          أداء قوي
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                          مبيعات نشطة
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-slate-300" />
                          بلا مبيعات
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-3 h-1 rounded-full bg-indigo-600" />
                          منحنى المبيعات الإجمالي
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
                          أعلى ذروة
                        </span>
                      </>
                    )}
                    {avgInPeriod > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3.5 border-t-2 border-dashed border-indigo-500" />
                        خط المتوسط
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400">اضغط على أي عمود أو نقطة لعرض التفاصيل</span>
                </div>
              </>
            )}
          </Card>
        );
      })()}

      {topProducts.length > 0 && (
        <Card className="p-4 sm:p-5 rounded-3xl shadow-2xs border border-slate-200 bg-gradient-to-br from-white to-slate-50/60 relative overflow-hidden">
          {isTopProductsHidden ? (
            <div className="flex flex-col items-center justify-center text-center py-6 space-y-3 z-10 relative">
              <div className="p-3 bg-emerald-100 text-emerald-700 rounded-2xl border border-emerald-200 shadow-2xs">
                <BarChart3 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="font-black text-slate-800 text-sm sm:text-base">الأصناف الأكثر مبيعاً ونسبة المساهمة</h3>
                <p className="text-xs font-bold text-slate-500 max-w-[250px] mx-auto">القائمة محجوبة بناءً على إعدادات الحماية والصلاحيات</p>
              </div>
              <button
                onClick={() => handleUnlockSection('top_products', 'hide_dashboard_top_products', '🔑 عرض الأصناف الأكثر مبيعاً')}
                className="mt-2 bg-slate-800 hover:bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-md"
              >
                فتح وعرض قائمة الأصناف
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl border border-emerald-200">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm sm:text-base text-slate-900">الأصناف الأكثر مبيعاً ونسبة المساهمة</h3>
                    <p className="text-xs font-bold text-slate-500">المنتجات الخمسة الأعلى أداءً وتحقيقاً للإيرادات بالكامل</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bg-indigo-100 text-indigo-800 text-xs font-black px-2.5 py-1 rounded-full border border-indigo-200 self-start sm:self-auto">
                  تحديث فوري نشط
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(() => {
                  const maxRevenue = Math.max(...topProducts.map(t => t.revenue || 1));
              return topProducts.map((item, index) => {
                const contributionPercent = Math.round((item.revenue / maxRevenue) * 100);
                const isLowStock = item.product ? item.product.stock_quantity <= getProductMinStockAlert(item.product) : false;
                const indexBadges = [
                  { label: '🏆 الأول', bg: 'bg-amber-100 text-amber-900 border-amber-300 font-black' },
                  { label: '🥈 الثاني', bg: 'bg-slate-200 text-slate-900 border-slate-300 font-black' },
                  { label: '🥉 الثالث', bg: 'bg-orange-100 text-orange-900 border-orange-300 font-black' },
                  { label: '🏅 الرابع', bg: 'bg-indigo-100 text-indigo-900 border-indigo-200 font-black' },
                  { label: '🏅 الخامس', bg: 'bg-slate-100 text-slate-800 border-slate-300 font-black' },
                ];
                const badgeStyle = indexBadges[index] || { label: `${index + 1}`, bg: 'bg-slate-100 text-slate-800 border-slate-300 font-black' };

                return (
                  <div 
                    key={`top-product-${item.product?.id ?? 'no-id'}-${index}`} 
                    className="group bg-white hover:bg-slate-50 p-3 rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-xs transition-all duration-300 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className={`px-2.5 py-1 shrink-0 rounded-xl text-xs ${badgeStyle.bg} border shadow-2xs flex items-center justify-center`}>
                        {badgeStyle.label}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-black text-xs sm:text-sm text-slate-900 group-hover:text-indigo-700 transition-colors truncate">{item.product?.name || 'منتج غير معروف'}</p>
                        <div className="flex items-center gap-1.5 mt-0.5 text-xs font-bold">
                          <span className="text-slate-500 truncate">{item.product?.category || 'بدون تصنيف'}</span>
                          <span className="text-slate-300">•</span>
                          {isLowStock ? (
                            <span className="text-rose-700 font-black animate-pulse">مخزون حرج: {item.product?.stock_quantity}</span>
                          ) : (
                            <span className="text-slate-600 font-black">المخزون: {item.product?.stock_quantity}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 text-left">
                      <div className="flex flex-col items-end">
                        <span className="font-black text-indigo-700 text-xs bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-lg">
                          {item.count} وحدة
                        </span>
                        <span className="text-xs font-black text-slate-700 font-mono mt-1">
                          {formatPrice(item.revenue)}
                        </span>
                      </div>
                      
                      {/* Subtly show contribution strength as an accent indicator */}
                      <div className="w-2 h-9 bg-slate-200 rounded-full overflow-hidden shrink-0 flex flex-col justify-end">
                        <div 
                          className={`w-full rounded-full ${
                            index === 0 ? 'bg-amber-500' :
                            index === 1 ? 'bg-indigo-600' :
                            'bg-violet-600'
                          }`}
                          style={{ height: `${contributionPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
            </>
          )}
        </Card>
      )}
    </motion.div>
  );
};

export const DashboardView = memo(DashboardViewComponent);
export default DashboardView;
