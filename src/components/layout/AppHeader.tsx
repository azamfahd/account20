import React from 'react';
import { motion } from 'motion/react';
import {
  Menu,
  TrendingUp,
  Download,
  Lock,
  Crown,
  User,
  Megaphone,
  Clock,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { AppUser, CashBox } from '../../db';

export interface AppHeaderProps {
  setIsSidebarOpen: (open: boolean) => void;
  storeName: string;
  isBackupSyncing: boolean;
  isBackupOverdue: boolean;
  setShowBackupOptionsModal: (show: boolean) => void;
  permissionsEnabled: boolean;
  appLockEnabled: boolean;
  allAppUsers: AppUser[];
  activeUser: AppUser | null;
  allCashBoxes: CashBox[];
  effectiveOperationBoxId: number | undefined;
  setIsAppLocked: (locked: boolean) => void;
  showNotification: (msg: string, type?: 'success' | 'error') => void;
  isSuperOwnerUser: boolean;
  handleOpenOwnerPortal: () => void;
  allCloudRequests: any[];
  setShowGoogleAccountModal: (show: boolean) => void;
  authenticatedUser: any;
  authenticatedEmail: string | null;
  extractUserEmail: (userOrEmail?: any, fallbackEmail?: string | null) => string;
  visibleOwnerNotices: any[];
  handleDismissOwnerNotice: (id: string) => void;
  isActivated: boolean;
  isInTrial: boolean;
  trialDaysLeft: number;
  activationDaysLeft: number | null;
  setActiveTab: (tab: string) => void;
  onOpenJoinWorkspacePrompt?: () => void;
  isOnline: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  setIsSidebarOpen,
  storeName,
  isBackupSyncing,
  isBackupOverdue,
  setShowBackupOptionsModal,
  permissionsEnabled,
  appLockEnabled,
  allAppUsers,
  activeUser,
  allCashBoxes,
  effectiveOperationBoxId,
  setIsAppLocked,
  showNotification,
  isSuperOwnerUser,
  handleOpenOwnerPortal,
  allCloudRequests,
  setShowGoogleAccountModal,
  authenticatedUser,
  authenticatedEmail,
  extractUserEmail,
  visibleOwnerNotices,
  handleDismissOwnerNotice,
  isActivated,
  isInTrial,
  trialDaysLeft,
  activationDaysLeft,
  setActiveTab,
  onOpenJoinWorkspacePrompt,
  isOnline,
}) => {
  return (
    <>
      {/* Header */}
      <header className="p-4 bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="flex justify-between items-center max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <Menu className="w-6 h-6 text-slate-600" />
          </button>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-emerald-700">{storeName}</h1>
            {isBackupSyncing && (
              <span className="text-[10px] font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full border border-violet-200 animate-pulse flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-ping" />
                تحديث...
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {isBackupOverdue && (
              <motion.button
                type="button"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: [1, 1.05, 1], opacity: 1 }}
                transition={{ repeat: Infinity, duration: 2 }}
                onClick={() => setShowBackupOptionsModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-red-600 to-rose-600 text-white text-[11px] font-black rounded-xl shadow-[0_0_15px_rgba(239,68,68,0.65)] border border-red-400/80 cursor-pointer hover:from-red-500 hover:to-rose-500 active:scale-95 transition-all"
                title="مطلوب أخذ نسخة احتياطية للبيانات فوراً"
              >
                <Download className="w-3.5 h-3.5 animate-bounce" />
                <span className="hidden sm:inline">نسخة احتياطية ⚠️</span>
                <span className="sm:hidden">احتياطية ⚠️</span>
              </motion.button>
            )}
            {(permissionsEnabled || appLockEnabled || allAppUsers.some(u => u.is_active)) && (
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem('session_app_unlocked');
                  localStorage.removeItem('temp_reload_unlock');
                  setIsAppLocked(true);
                  showNotification('🔒 تم قفل الشاشة / جاهز لتبديل المستخدم', 'success');
                }}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-xl transition-all border border-slate-200/80 cursor-pointer flex items-center gap-1.5 text-[11px] font-black"
                title="قفل الشاشة أو تبديل المستخدم والصندوق"
              >
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate max-w-[90px]">{activeUser ? activeUser.name : 'المدير العام'}</span>
                {allCashBoxes.length > 1 && (
                  <span className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-black">
                    {allCashBoxes.find(b => b.id === effectiveOperationBoxId)?.name || 'الرئيسي'}
                  </span>
                )}
              </button>
            )}
            {isSuperOwnerUser && (
              <button
                type="button"
                onClick={handleOpenOwnerPortal}
                className="px-2.5 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1 text-[11px] font-black"
                title="نافذة إدارة البرنامج"
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>نافذة المالك</span>
                {allCloudRequests.filter(r => r.status === 'pending').length > 0 && (
                  <span className="px-1.5 py-0.2 bg-rose-600 text-white rounded-full text-[9px] font-mono">
                    {allCloudRequests.filter(r => r.status === 'pending').length}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowGoogleAccountModal(true)}
              className={`px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 text-[11px] font-black ${
                authenticatedUser
                  ? isOnline && !authenticatedUser?.isOfflineCached
                    ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200 shadow-xs'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200 shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200/80'
              }`}
              title={
                authenticatedUser
                  ? isOnline && !authenticatedUser?.isOfflineCached
                    ? `متصل سحابياً كـ ${extractUserEmail(authenticatedUser, authenticatedEmail) || authenticatedUser.displayName || 'Google'} (اضغط لإدارة الحساب ومساحة العمل)`
                    : `حساب Google محفوظ محلياً (أوفلاين): ${extractUserEmail(authenticatedUser, authenticatedEmail) || authenticatedUser.displayName || 'Google'}`
                  : 'تسجيل الدخول بحساب Google ومساحة العمل'
              }
            >
              {authenticatedUser?.photoURL ? (
                <img
                  src={authenticatedUser.photoURL}
                  alt="Google"
                  className={`w-4 h-4 rounded-full border object-cover ${isOnline && !authenticatedUser?.isOfflineCached ? 'border-indigo-300' : 'border-amber-400'}`}
                />
              ) : (
                <User className={`w-3.5 h-3.5 shrink-0 ${authenticatedUser && (!isOnline || authenticatedUser?.isOfflineCached) ? 'text-amber-600' : 'text-indigo-600'}`} />
              )}
              <span className="hidden sm:inline">
                {authenticatedUser
                  ? authenticatedUser.displayName
                    ? authenticatedUser.displayName.split(' ')[0]
                    : 'حسابي'
                  : 'Google'}
              </span>
            </button>
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="text-emerald-600 w-5 h-5" />
            </div>
          </div>
        </div>
      </header>

      {/* Banner / Notices Container */}
      <div className="p-4 max-w-lg mx-auto pb-0">
        {visibleOwnerNotices.map(notice => (
          <div
            key={`main-notice-${notice.id}`}
            className={`mb-4 rounded-2xl p-3.5 border shadow-xs text-right space-y-1.5 ${
              notice.priority === 'important'
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : notice.priority === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-sky-50 border-sky-200 text-sky-950'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleDismissOwnerNotice(notice.id)}
                className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-white/80 hover:bg-white border border-black/10 cursor-pointer shrink-0"
              >
                تمت القراءة ✕
              </button>
              <div className="flex items-center gap-1.5 font-black text-xs">
                <span>{notice.title}</span>
                <Megaphone
                  className={`w-4 h-4 shrink-0 ${
                    notice.priority === 'important'
                      ? 'text-rose-600'
                      : notice.priority === 'warning'
                        ? 'text-amber-600'
                        : 'text-sky-600'
                  }`}
                />
              </div>
            </div>
            <p className="text-xs leading-relaxed font-medium whitespace-pre-line">{notice.message}</p>
          </div>
        ))}

        {/* 1. Free Trial Banner */}
        {!isActivated && isInTrial && (
          <div className="mb-6 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-3xl p-4 flex flex-col gap-3 shadow-sm text-right">
            <div className="flex items-center gap-3">
              <div className="bg-amber-100 p-2.5 rounded-xl text-amber-600 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 flex-1">
                <p className="text-xs font-black text-amber-800">أنت تستخدم النسخة التجريبية المجانية ⏳</p>
                <p className="text-[10px] text-amber-700 font-bold">
                  متبقي لديك {trialDaysLeft} أيام تجريبية مجانية للبرنامج على هذا الجهاز.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('settings');
                  showNotification('يمكنك إرسال طلب التفعيل السحابي عبر حساب Google من قسم السحابة والترخيص');
                }}
                className="flex-1 min-w-[130px] px-3.5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer active:scale-95 shadow-md shadow-amber-600/10 text-center"
              >
                طلب التفعيل الآن
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onOpenJoinWorkspacePrompt) {
                    onOpenJoinWorkspacePrompt();
                  } else {
                    setActiveTab('settings');
                    showNotification('أدخل كود مساحة العمل (WS-XXXXXX) في الإعدادات للانضمام لفريق المتجر');
                  }
                }}
                className="flex-1 min-w-[155px] px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer active:scale-95 shadow-md shadow-indigo-600/15 flex items-center justify-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>الانضمام لمساحة عمل / فريق</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. Expiring Subscription Banner */}
        {isActivated && activationDaysLeft !== null && activationDaysLeft <= 7 && (
          <div className="mb-6 bg-gradient-to-r from-rose-50 to-amber-50 border border-rose-200/80 rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm text-right animate-pulse">
            <div className="flex items-center gap-3">
              <div className="bg-rose-100 p-2.5 rounded-xl text-rose-600 shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-black text-rose-800">تنبيه: اقترب انتهاء صلاحية تفعيل النظام ⚠️</p>
                <p className="text-[10px] text-rose-700 font-bold">
                  متبقي لديك {activationDaysLeft} أيام فقط على انتهاء التفعيل الحالي.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab('settings');
                showNotification('يمكنك إرسال طلب تجديد الصلاحية السحابي مباشرة من الإعدادات');
              }}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer active:scale-95 shadow-md shadow-rose-600/10"
            >
              تجديد التفعيل الآن
            </button>
          </div>
        )}

        {!isOnline && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 bg-slate-900/95 border border-amber-500/40 p-3 sm:px-4 rounded-2xl text-slate-200 flex flex-wrap items-center justify-between gap-2 shadow-lg text-xs"
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
              <span className="font-extrabold text-amber-300">وضع العمل بدون إنترنت (أوفلاين 📴):</span>
              <span className="text-slate-300 text-[11px] font-medium">
                النظام يعمل محلياً بالكامل، وكافة الفواتير والديون والحركات تُحفظ تلقائياً في جهازك.
              </span>
            </div>
            <span className="text-[10px] bg-amber-500/15 text-amber-300 font-bold px-2 py-0.5 rounded-lg border border-amber-500/30">
              مخزن محلياً 100%
            </span>
          </motion.div>
        )}
      </div>
    </>
  );
};
