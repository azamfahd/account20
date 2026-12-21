import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp,
  X,
  LayoutDashboard,
  BarChart3,
  ShoppingCart,
  Package,
  Users,
  Briefcase,
  BookOpen,
  TrendingDown,
  FileText,
  ShieldCheck,
  FileSpreadsheet,
  Sparkles,
  RefreshCw,
  Settings,
  Download,
  Smartphone,
  ChevronLeft,
  Lock,
} from 'lucide-react';
import { Product, Customer, Supplier, AppUser, AccountingVoucher, StockTransfer } from '../../db';
import { isUserActionAllowed } from '../../utils/permissions';

export interface AppSidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  storeName: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  verifyAdminPermission: (action: string, onSuccess: () => void, title: string) => void;
  activeUser: AppUser | null;
  protectedActions: Record<string, boolean>;
  permissionsEnabled: boolean;
  cart: any[];
  summary: any;
  customers: Customer[];
  suppliers: Supplier[];
  notes: any[];
  formatPrice: (price: number) => string;
  showExpensesModal: boolean;
  setShowExpensesModal: (show: boolean) => void;
  showVoucherCenterModal: boolean;
  setShowVoucherCenterModal: (show: boolean) => void;
  allVouchers: AccountingVoucher[];
  showApprovalInboxModal: boolean;
  setShowApprovalInboxModal: (show: boolean) => void;
  pendingApprovalsCount: number;
  showStockTransferModal: boolean;
  setShowStockTransferModal: (show: boolean) => void;
  allStockTransfers: StockTransfer[];
  allAppUsers: AppUser[];
  showExcelSyncModal: boolean;
  setShowExcelSyncModal: (show: boolean) => void;
  excelSyncLinked: boolean;
  handleManualCheckUpdates: () => void;
  isCheckingUpdates: boolean;
  hasPendingUpdate: boolean;
  remoteAppConfig?: { latestVersion?: string };
  currentAppVersion: string;
  setShowBackupOptionsModal: (show: boolean) => void;
  isBackupOverdue: boolean;
  isStandaloneMode: boolean;
  isNativeAndroid: boolean;
  setShowInstallModal: (show: boolean) => void;
  // Category sidebar props
  isCategorySidebarOpen: boolean;
  setIsCategorySidebarOpen: (open: boolean) => void;
  categories: string[];
  categoryCounts: Record<string, number>;
  categoryIcons: Record<string, React.ReactNode>;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  inventoryCategory: string;
  setInventoryCategory: (cat: string) => void;
  products: Product[];
  showNotification: (msg: string, type?: 'success' | 'error') => void;
}

export const SidebarButton = ({
  active,
  onClick,
  icon,
  label,
  badge,
  badgeColor = 'emerald',
  isLocked,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  badgeColor?: 'emerald' | 'amber' | 'red' | 'violet';
  isLocked?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center justify-between p-2 rounded-xl transition-all duration-200 cursor-pointer text-right group ${
      active
        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10 font-bold translate-x-[-1px]'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent hover:border-slate-100/50'
    }`}
  >
    <div className="flex items-center gap-3">
      <span
        className={`w-4 h-4 flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${
          active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600'
        }`}
      >
        {icon}
      </span>
      <span className="text-[11px] sm:text-xs font-bold leading-none">{label}</span>
    </div>
    {isLocked ? (
      <span
        className={`text-[9px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0 ${
          active
            ? 'bg-white/20 text-white'
            : 'bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs'
        }`}
      >
        <Lock className="w-2.5 h-2.5" />
        <span>محمي</span>
      </span>
    ) : badge ? (
      <span
        className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
          active
            ? 'bg-white/20 text-white'
            : badgeColor === 'red'
              ? 'bg-red-50 text-red-650 border border-red-100'
              : badgeColor === 'amber'
                ? 'bg-amber-50 text-amber-700 border border-amber-100'
                : badgeColor === 'violet'
                  ? 'bg-violet-50 text-violet-700 border border-violet-100'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
        }`}
      >
        {badge}
      </span>
    ) : null}
  </button>
);

export const AppSidebar: React.FC<AppSidebarProps> = ({
  isSidebarOpen,
  setIsSidebarOpen,
  storeName,
  activeTab,
  setActiveTab,
  verifyAdminPermission,
  activeUser,
  protectedActions,
  permissionsEnabled,
  cart,
  summary,
  customers,
  suppliers,
  notes,
  formatPrice,
  showExpensesModal,
  setShowExpensesModal,
  showVoucherCenterModal,
  setShowVoucherCenterModal,
  allVouchers,
  showApprovalInboxModal,
  setShowApprovalInboxModal,
  pendingApprovalsCount,
  showStockTransferModal,
  setShowStockTransferModal,
  allStockTransfers,
  allAppUsers,
  showExcelSyncModal,
  setShowExcelSyncModal,
  excelSyncLinked,
  handleManualCheckUpdates,
  isCheckingUpdates,
  hasPendingUpdate,
  remoteAppConfig,
  currentAppVersion,
  setShowBackupOptionsModal,
  isBackupOverdue,
  isStandaloneMode,
  isNativeAndroid,
  setShowInstallModal,
  isCategorySidebarOpen,
  setIsCategorySidebarOpen,
  categories,
  categoryCounts,
  categoryIcons,
  selectedCategory,
  setSelectedCategory,
  inventoryCategory,
  setInventoryCategory,
  products,
  showNotification,
}) => {
  return (
    <>
      {/* Sidebar Overlay and Drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <React.Fragment key="sidebar-nav-fragment">
            <motion.div
              key="sidebar-nav-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
            />

            <motion.aside
              key="sidebar-nav-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 250 }}
              className="fixed top-0 right-0 bottom-0 w-72 bg-white z-50 shadow-2xl border-l border-slate-100 flex flex-col"
            >
              <div className="p-6 border-b border-slate-50 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="bg-emerald-600 p-2 rounded-xl">
                    <TrendingUp className="text-white w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800">{storeName}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <nav className="flex-1 p-4 space-y-4 overflow-y-auto no-scrollbar">
                {/* المجموعة الأولى: التحليلات والمتابعة */}
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-450 mr-2 mb-1.5">الرئيسية والتحليل</p>
                  <SidebarButton
                    active={activeTab === 'dashboard'}
                    onClick={() => {
                      setActiveTab('dashboard');
                      setIsSidebarOpen(false);
                    }}
                    icon={<LayoutDashboard />}
                    label="الرئيسية"
                  />
                  <SidebarButton
                    active={activeTab === 'analytics'}
                    onClick={() => {
                      verifyAdminPermission(
                        'analytics',
                        () => {
                          setActiveTab('analytics');
                          setIsSidebarOpen(false);
                        },
                        '📊 صلاحية التقارير والتحليلات'
                      );
                    }}
                    icon={<BarChart3 />}
                    label="التحليل البصري الذكي Power BI"
                    badge="تقارير"
                    badgeColor="emerald"
                    isLocked={
                      !isUserActionAllowed({
                        actionType: 'analytics',
                        activeUser,
                        legacyProtectedActions: protectedActions,
                        legacyPermissionsEnabled: permissionsEnabled,
                      })
                    }
                  />
                </div>

                {/* المجموعة الثانية: الكاونتر والمبيعات */}
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-450 mr-2 mb-1.5">العمليات والبيع</p>
                  <SidebarButton
                    active={activeTab === 'pos'}
                    onClick={() => {
                      setActiveTab('pos');
                      setIsSidebarOpen(false);
                    }}
                    icon={<ShoppingCart />}
                    label="نقطة البيع (الكاشير)"
                    badge={
                      cart.length > 0
                        ? `${cart.reduce((sum, item) => sum + (item.cartQty || 1), 0)} قطع`
                        : undefined
                    }
                    badgeColor="amber"
                  />
                  <SidebarButton
                    active={activeTab === 'history'}
                    onClick={() => {
                      setActiveTab('history');
                      setIsSidebarOpen(false);
                    }}
                    icon={<TrendingUp />}
                    label="سجل المبيعات اليومية"
                  />
                </div>

                {/* المجموعة الثالثة: قواعد البيانات والسلع */}
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-455 mr-2 mb-1.5">إحصاءات السلع والحلفاء</p>
                  <SidebarButton
                    active={activeTab === 'products'}
                    onClick={() => {
                      setActiveTab('products');
                      setIsSidebarOpen(false);
                    }}
                    icon={<Package />}
                    label="إدارة المخزون"
                    badge={summary.lowStock > 0 ? `${summary.lowStock} تنبيه` : undefined}
                    badgeColor="red"
                  />
                  <SidebarButton
                    active={activeTab === 'customers'}
                    onClick={() => {
                      setActiveTab('customers');
                      setIsSidebarOpen(false);
                    }}
                    icon={<Users />}
                    label="الزبائن والديون"
                    badge={
                      customers.filter(c => c.balance > 0).length > 0
                        ? `${customers.filter(c => c.balance > 0).length} مدين`
                        : undefined
                    }
                    badgeColor="red"
                  />
                  <SidebarButton
                    active={activeTab === 'suppliers'}
                    onClick={() => {
                      setActiveTab('suppliers');
                      setIsSidebarOpen(false);
                    }}
                    icon={<Briefcase />}
                    label="الموردين والتسويات"
                    badge={suppliers.length > 0 ? `${suppliers.length} مورد` : undefined}
                    badgeColor="violet"
                  />
                </div>

                {/* المجموعة الرابعة: المحاسبة الذكية والمهام */}
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-450 mr-2 mb-1.5">الإدارة المالية والذكاء</p>
                  <SidebarButton
                    active={activeTab === 'notes'}
                    onClick={() => {
                      setActiveTab('notes');
                      setIsSidebarOpen(false);
                    }}
                    icon={<BookOpen />}
                    label="تصفية الصندوق والملاحظات"
                    badge={
                      notes.filter(n => !n.is_completed).length > 0
                        ? `${notes.filter(n => !n.is_completed).length} مهام`
                        : undefined
                    }
                    badgeColor="amber"
                  />
                  <SidebarButton
                    active={showExpensesModal}
                    onClick={() => {
                      setShowExpensesModal(true);
                      setIsSidebarOpen(false);
                    }}
                    icon={<TrendingDown className="text-rose-500" />}
                    label="المصروفات التشغيلية"
                    badge={
                      summary.totalExpenses && summary.totalExpenses > 0
                        ? formatPrice(summary.totalExpenses)
                        : undefined
                    }
                    badgeColor="red"
                  />
                  <SidebarButton
                    active={showVoucherCenterModal}
                    onClick={() => {
                      setShowVoucherCenterModal(true);
                      setIsSidebarOpen(false);
                    }}
                    icon={<FileText className="text-indigo-600" />}
                    label="سندات القبض والصرف"
                    badge={allVouchers.length > 0 ? `${allVouchers.length}` : undefined}
                    badgeColor="emerald"
                  />
                  <SidebarButton
                    active={showApprovalInboxModal}
                    onClick={() => {
                      setShowApprovalInboxModal(true);
                      setIsSidebarOpen(false);
                    }}
                    icon={<ShieldCheck className="text-amber-600" />}
                    label="مركز الاعتمادات والموافقات"
                    badge={pendingApprovalsCount > 0 ? `${pendingApprovalsCount} معلق` : undefined}
                    badgeColor="amber"
                  />
                  <SidebarButton
                    active={showStockTransferModal}
                    onClick={() => {
                      setShowStockTransferModal(true);
                      setIsSidebarOpen(false);
                    }}
                    icon={<Package className="text-cyan-600" />}
                    label="التحويل المخزني والحصص"
                    badge={
                      allStockTransfers.filter(t => t.approval_status === 'pending').length > 0
                        ? `${allStockTransfers.filter(t => t.approval_status === 'pending').length}`
                        : undefined
                    }
                    badgeColor="violet"
                  />
                  <SidebarButton
                    active={activeTab === 'security'}
                    onClick={() => {
                      verifyAdminPermission(
                        'security_settings',
                        () => {
                          setActiveTab('security');
                          setIsSidebarOpen(false);
                        },
                        '🛡️ مركز الأمان والفريق والصلاحيات'
                      );
                    }}
                    icon={<Users className="text-indigo-500" />}
                    label="الفريق والصلاحيات والأمان"
                    badge={
                      allAppUsers.filter(u => u.is_active).length > 0
                        ? `${allAppUsers.filter(u => u.is_active).length}`
                        : undefined
                    }
                    badgeColor="violet"
                  />
                  <SidebarButton
                    active={showExcelSyncModal}
                    onClick={() => {
                      setShowExcelSyncModal(true);
                      setIsSidebarOpen(false);
                    }}
                    icon={<FileSpreadsheet className="text-emerald-500" />}
                    label="مركز المزامنة مع Excel 📊"
                    badge={excelSyncLinked ? 'متصل' : undefined}
                    badgeColor="emerald"
                  />
                  <SidebarButton
                    active={activeTab === 'smart-import'}
                    onClick={() => {
                      verifyAdminPermission(
                        'smart_import',
                        () => {
                          setActiveTab('smart-import');
                          setIsSidebarOpen(false);
                        },
                        'الاستيراد الذكي والتقارير'
                      );
                    }}
                    icon={<Sparkles className="text-emerald-600" />}
                    label="الاستيراد الذكي والتقارير"
                    badge="تقارير ومحلي"
                    badgeColor="emerald"
                    isLocked={
                      !isUserActionAllowed({
                        actionType: 'smart_import',
                        activeUser,
                        legacyProtectedActions: protectedActions,
                        legacyPermissionsEnabled: permissionsEnabled,
                      })
                    }
                  />
                  {isNativeAndroid && (
                    <SidebarButton
                      active={false}
                      onClick={handleManualCheckUpdates}
                      icon={
                        <RefreshCw
                          className={`w-4 h-4 ${
                            isCheckingUpdates
                              ? 'animate-spin text-emerald-600'
                              : hasPendingUpdate
                                ? 'text-amber-500'
                                : 'text-emerald-500'
                          }`}
                        />
                      }
                      label={isCheckingUpdates ? 'جاري الفحص...' : 'فحص التحديث'}
                      badge={
                        hasPendingUpdate && remoteAppConfig?.latestVersion
                          ? `جديد v${remoteAppConfig.latestVersion}`
                          : `v${currentAppVersion}`
                      }
                      badgeColor={hasPendingUpdate ? 'amber' : 'emerald'}
                    />
                  )}
                </div>
              </nav>

              <div className="p-3 border-t border-slate-150/40 bg-slate-50/40 rounded-b-3xl">
                <p className="text-[9px] text-slate-400 font-extrabold uppercase mb-2 pr-1">النظام وأمان البيانات</p>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      verifyAdminPermission(
                        'settings',
                        () => {
                          setActiveTab('settings');
                          setIsSidebarOpen(false);
                        },
                        '⚙️ صلاحية إعدادات النظام'
                      );
                    }}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition-all text-right cursor-pointer group ${
                      activeTab === 'settings'
                        ? 'bg-indigo-600 border-indigo-700 text-white shadow-sm'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-lg transition-all shrink-0 ${
                        activeTab === 'settings'
                          ? 'bg-indigo-500 text-white'
                          : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100'
                      }`}
                    >
                      <Settings
                        className={`w-3.5 h-3.5 ${
                          activeTab === 'settings'
                            ? 'rotate-45'
                            : 'group-hover:rotate-45 transition-transform duration-350'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1 flex items-center justify-between gap-1">
                      <span className="text-[10px] font-black block truncate leading-tight">الإعدادات</span>
                      {!isUserActionAllowed({
                        actionType: 'settings',
                        activeUser,
                        legacyProtectedActions: protectedActions,
                        legacyPermissionsEnabled: permissionsEnabled,
                      }) && (
                        <span className="text-[8px] font-black px-1 py-0.2 bg-amber-100 text-amber-800 rounded border border-amber-300 flex items-center gap-0.5 shrink-0">
                          <Lock className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowBackupOptionsModal(true);
                      setIsSidebarOpen(false);
                    }}
                    className={`flex items-center gap-2 p-2 rounded-xl transition-all text-right cursor-pointer group ${
                      isBackupOverdue
                        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white border border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.6)] animate-pulse hover:from-red-500 hover:to-rose-500'
                        : 'bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-100/60'
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-lg transition-all shrink-0 ${
                        isBackupOverdue
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100'
                      }`}
                    >
                      <Download
                        className={`w-3.5 h-3.5 ${
                          isBackupOverdue ? 'animate-bounce text-white' : 'group-hover:translate-y-0.5 transition-transform'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <span
                        className={`text-[10px] font-black block truncate leading-tight ${
                          isBackupOverdue ? 'text-white' : 'text-slate-700'
                        }`}
                      >
                        {isBackupOverdue ? 'نسخة مطلوبة ⚠️' : 'النسخ الاحتياطي'}
                      </span>
                    </div>
                  </button>
                </div>

                {!isStandaloneMode && !isNativeAndroid && (
                  <button
                    type="button"
                    onClick={() => setShowInstallModal(true)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl transition-all mt-2 cursor-pointer shadow-sm bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white border border-emerald-500 font-bold"
                  >
                    <div className="flex items-center gap-2">
                      <div className="p-1 rounded-lg bg-white/20 text-white">
                        <Smartphone className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-black block leading-none">تثبيت البرنامج (APK / PWA)</span>
                        <span className="text-[8px] block font-medium mt-0.5 text-emerald-100">
                          تنزيل APK أو التثبيت السريع
                        </span>
                      </div>
                    </div>
                    <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full bg-white text-emerald-700">
                      تحميل
                    </span>
                  </button>
                )}
              </div>
            </motion.aside>
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* لوحة الأقسام التفصيلية الجانبية المرنة */}
      <AnimatePresence>
        {isCategorySidebarOpen && (
          <React.Fragment key="category-sidebar-fragment">
            <motion.div
              key="category-sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCategorySidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[80]"
            />

            <motion.aside
              key="category-sidebar-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 24, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 w-80 sm:w-85 bg-slate-50 z-[90] shadow-2xl border-l border-slate-100 flex flex-col text-right"
            >
              <div className="p-5 bg-white border-b border-slate-100 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-2.5">
                  <div className="bg-emerald-500 p-2 rounded-xl text-white shadow-sm">
                    <Package className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-xs text-slate-800">أقسام وتصنيفات المتجر</h3>
                    <p className="text-[10px] text-slate-400 font-bold">جميع أقسام السلع النشطة مع الإحصائيات</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCategorySidebarOpen(false)}
                  className="p-1.5 hover:bg-slate-100 hover:text-rose-500 text-slate-400 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">ملخص البيانات والرفوف</p>
                  <div className="grid grid-cols-2 gap-2 text-right">
                    <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold">إجمالي السلع</p>
                      <p className="text-sm font-black text-slate-700">{products.length}</p>
                    </div>
                    <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold">عدد الأقسام</p>
                      <p className="text-sm font-black text-slate-700">{categories.length - 1}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-black text-slate-400 mr-1.5">اختر القسم لفلترة النتائج فوراً:</p>

                  <div className="space-y-2.5">
                    {categories.map((cat, idx) => {
                      const itemsCount = categoryCounts[cat] || 0;
                      const isSelected =
                        (activeTab === 'pos' && selectedCategory === cat) ||
                        (activeTab === 'products' && inventoryCategory === cat);

                      return (
                        <motion.button
                          type="button"
                          whileHover={{ x: -2 }}
                          key={`drawer-cat-${cat}-${idx}`}
                          onClick={() => {
                            if (activeTab === 'pos') {
                              setSelectedCategory(cat);
                            } else {
                              setInventoryCategory(cat);
                            }
                            setIsCategorySidebarOpen(false);
                            showNotification(`تصفية المنتجات حسب قسم "${cat}"`, 'success');
                          }}
                          className={`w-full flex items-center justify-between p-3 rounded-xl transition-all duration-205 cursor-pointer border ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-transparent shadow-md shadow-emerald-500/10 font-bold'
                              : 'bg-white text-slate-700 border-slate-100 hover:border-slate-200 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-5 h-5 rounded-lg flex items-center justify-center ${
                                isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {categoryIcons[cat] || <Package className="w-3.5 h-3.5" />}
                            </span>
                            <span className="text-xs font-bold">{cat}</span>
                          </div>

                          <div className="flex items-center gap-1.55">
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                isSelected ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {itemsCount} قطعة
                            </span>
                            <ChevronLeft
                              className={`w-3.5 h-3.5 transition-transform ${
                                isSelected ? 'text-white' : 'text-slate-300'
                              }`}
                            />
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white border-t border-slate-100 text-center">
                <p className="text-[10px] text-slate-400 font-bold leading-relaxed">
                  يمكنك إضافة أقسام جديدة ببساطة عن طريق كتابة اسم القسم المطلوب في مربع "تصنيف السلعة" عند إضافتها أو تعديلها.
                </p>
              </div>
            </motion.aside>
          </React.Fragment>
        )}
      </AnimatePresence>
    </>
  );
};
