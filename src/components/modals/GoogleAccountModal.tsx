import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, Cloud, Crown, LogOut, CheckCircle2, ShieldCheck, Copy } from 'lucide-react';
import { Button } from '../ui/Button';
import { CLOUD_PROJECT_ID, extractUserEmail } from '../../services/firebase';

interface GoogleAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  authenticatedUser: any;
  resolvedEmail?: string;
  isSuperOwnerLoggedIn: boolean;
  isSuperOwner: (emailOrUser?: any) => boolean;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onSyncWorkspaceNow: () => void;
  isSyncingWorkspace: boolean;
  handleOpenOwnerPortal: () => void;
  workspaceMeta: any;
  workspaceEntitlement: any;
  isOnline?: boolean;
  showNotification: (msg: string, type?: string) => void;
}

export const GoogleAccountModal: React.FC<GoogleAccountModalProps> = ({
  isOpen,
  onClose,
  authenticatedUser,
  resolvedEmail,
  isSuperOwnerLoggedIn,
  isSuperOwner,
  onGoogleSignIn,
  onGoogleSignOut,
  onSyncWorkspaceNow,
  isSyncingWorkspace,
  handleOpenOwnerPortal,
  workspaceMeta,
  workspaceEntitlement,
  isOnline = true,
  showNotification
}) => {
  if (!isOpen) return null;

  const displayEmail = extractUserEmail(authenticatedUser, resolvedEmail);
  const isOwner = Boolean(
    authenticatedUser && (isSuperOwnerLoggedIn || isSuperOwner(authenticatedUser) || isSuperOwner(displayEmail))
  );
  const code = workspaceMeta?.workspaceCode || workspaceEntitlement?.workspaceCode;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden text-right flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="px-5 py-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                <User className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white">حساب Google ومساحة العمل السحابية</h3>
                <p className="text-[10px] text-slate-300">إدارة الربط السحابي والصناديق والفريق</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 space-y-4 overflow-y-auto">
            {authenticatedUser ? (
              <div className="space-y-4">
                {/* User Info Card */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center gap-3">
                  {authenticatedUser.photoURL ? (
                    <img
                      src={authenticatedUser.photoURL}
                      alt={authenticatedUser.displayName || 'Google'}
                      className="w-12 h-12 rounded-full border-2 border-emerald-500 shadow-sm"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 font-black text-base flex items-center justify-center shadow-sm">
                      {authenticatedUser.displayName ? authenticatedUser.displayName[0] : 'G'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-black text-slate-900 text-sm truncate">{authenticatedUser.displayName || 'مستخدم Google'}</p>
                    <p className="text-xs font-mono text-slate-500 truncate">{displayEmail || 'حساب Google مرتبط'}</p>
                    {isOnline && !authenticatedUser?.isOfflineCached ? (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                        <CheckCircle2 className="w-3 h-3" /> متصل سحابياً ✅
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black border border-amber-200">
                        محفوظ محلياً (أوفلاين) 📴
                      </span>
                    )}
                  </div>
                </div>

                {/* Owner Portal Banner (If Super Owner) */}
                {isOwner && (
                  <div className="p-4 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl text-white shadow-lg space-y-2">
                    <div className="flex items-center gap-2">
                      <Crown className="w-5 h-5 text-slate-950" />
                      <h4 className="text-xs font-black text-slate-950">لوحة تحكم مالك النظام المعتمد 👑</h4>
                    </div>
                    <p className="text-[11px] text-slate-950 font-bold leading-relaxed">
                      لديك صلاحيات كاملة لإدارة تفعيلات الأجهزة، صلاحيات المستخدمين، الطلبات المعلقة، ونشر التحديثات.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        handleOpenOwnerPortal();
                      }}
                      className="w-full py-2.5 bg-slate-950 hover:bg-slate-900 text-amber-400 font-black text-xs rounded-xl shadow transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Crown className="w-4 h-4" />
                      <span>نافذة إدارة البرنامج (نافذة المالك)</span>
                    </button>
                  </div>
                )}

                {/* Workspace Code Card */}
                {code ? (
                  <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-black text-indigo-900">
                      <span>كود مساحة العمل للموظفين والفروع:</span>
                      <span className="font-mono text-[10px] text-indigo-600">{CLOUD_PROJECT_ID}</span>
                    </div>
                    <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-indigo-200">
                      <span className="font-mono font-black text-sm text-indigo-900 tracking-wider select-all">
                        {code}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(code);
                          showNotification('تم نسخ كود مساحة العمل لمشاركته مع موظفيك ✅', 'success');
                        }}
                        className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-black cursor-pointer flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" /> نسخ كود العمل 📋
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] text-slate-600 leading-relaxed font-bold">
                    تم تسجيل الدخول بحساب Google فقط. لتفعيل العمل المشترك والمزامنة السحابية اضغط على زر «الربط بمساحة العمل وتوليد الكود» بالأسفل.
                  </div>
                )}

                {/* Actions */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    onClick={() => {
                      onClose();
                      onSyncWorkspaceNow();
                    }}
                    disabled={isSyncingWorkspace}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2.5 flex items-center justify-center gap-1.5"
                  >
                    <Cloud className={`w-4 h-4 ${isSyncingWorkspace ? 'animate-spin' : ''}`} />
                    <span>
                      {code
                        ? (isSyncingWorkspace ? 'جاري المزامنة...' : 'مزامنة مساحة العمل ☁️')
                        : (isSyncingWorkspace ? 'جاري الربط...' : 'الربط بمساحة العمل وتوليد الكود')}
                    </span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      onClose();
                      onGoogleSignOut();
                    }}
                    className="text-xs py-2.5 text-rose-600 border-rose-200 hover:bg-rose-50 flex items-center justify-center gap-1"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل الخروج</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto border border-indigo-100 shadow-sm">
                  <Cloud className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-black text-slate-900">المتابعة عبر حساب Google ☁️</h4>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                    سجّل دخولك بحساب Google أولاً. لن يتم الربط بمساحة العمل أو تفعيل المزامنة إلا بعد الضغط على زر «الربط بمساحة العمل وتوليد الكود».
                  </p>
                </div>
                <Button
                  onClick={() => {
                    onClose();
                    onGoogleSignIn();
                  }}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs py-3 flex items-center justify-center gap-2 font-black shadow-lg"
                >
                  <Cloud className="w-4 h-4 text-emerald-400" />
                  <span>المتابعة عبر حساب Google ومساحة العمل ☁️</span>
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
