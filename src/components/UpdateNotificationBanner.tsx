import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Download, X, ShieldCheck, AlertCircle, CheckCircle2, Loader2, Minimize2 } from 'lucide-react';
import { sanitizeReleaseNotesForUser, type ApkUpdateProgress } from '../services/updateService';

interface UpdateNotificationBannerProps {
  show: boolean;
  onUpdateNow: () => void;
  onDismiss: () => void;
  updateMessage?: string;
  currentVersion?: string;
  versionName?: string;
  isNativeAndroid?: boolean;
  progressState?: ApkUpdateProgress;
}

function formatMb(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const UpdateNotificationBanner: React.FC<UpdateNotificationBannerProps> = ({
  show,
  onUpdateNow,
  onDismiss,
  updateMessage,
  currentVersion,
  versionName,
  isNativeAndroid = false,
  progressState = { status: 'idle', progress: 0 },
}) => {
  const [isMinimized, setIsMinimized] = useState(false);

  const isDownloading = progressState.status === 'downloading';
  const isInstalling = progressState.status === 'installing' || progressState.status === 'downloaded';
  const needsPermission = progressState.status === 'permission_required';
  const hasError = progressState.status === 'error';
  const percent = Math.max(0, Math.min(100, Math.round(progressState.progress || 0)));
  const cleanMessage = sanitizeReleaseNotesForUser(updateMessage, '');
  const cleanError = sanitizeReleaseNotesForUser(
    progressState.errorMessage,
    'تعذر إتمام التحديث داخل التطبيق، تأكد من اتصال الإنترنت وأعد المحاولة.'
  );

  // Auto-expand when an error or permission step needs the user's attention, and reset when hidden.
  useEffect(() => {
    if (!show) {
      setIsMinimized(false);
    } else if (hasError || needsPermission) {
      setIsMinimized(false);
    }
  }, [show, hasError, needsPermission]);

  // Never render the update prompt inside web browsers / PWA; web updates apply automatically on deploy.
  if (!isNativeAndroid) return null;

  const canMinimize = isDownloading || isInstalling;

  return (
    <AnimatePresence>
      {show && isMinimized && canMinimize && (
        <motion.button
          key="app-update-progress-pill"
          id="app-update-progress-pill"
          type="button"
          dir="rtl"
          onClick={() => setIsMinimized(false)}
          initial={{ y: -40, opacity: 0, scale: 0.92 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -40, opacity: 0, scale: 0.92 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          className="fixed top-3 left-3 sm:left-auto sm:right-6 z-[95] bg-slate-950/95 text-white border border-emerald-500/70 rounded-full px-3.5 py-2 shadow-2xl backdrop-blur-md flex items-center gap-2.5 cursor-pointer hover:border-emerald-400 transition-colors"
          title="عرض تفاصيل تقدم التحديث"
          aria-label="عرض تفاصيل تقدم التحديث"
        >
          <span className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            {isInstalling ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            )}
          </span>
          <div className="flex flex-col items-start min-w-[116px] gap-1">
            <div className="flex items-center justify-between w-full gap-2 text-[10px] font-black">
              <span className="text-emerald-100">
                {isInstalling ? 'جاري التثبيت...' : 'جاري التحديث'}
              </span>
              <span className="font-mono text-emerald-400">{isInstalling ? '100%' : `${percent}%`}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-200"
                style={{ width: `${isInstalling ? 100 : Math.max(percent, 6)}%` }}
              />
            </div>
          </div>
        </motion.button>
      )}

      {show && !(isMinimized && canMinimize) && (
        <motion.div
          key="app-update-notification-banner-motion"
          id="app-update-notification-banner"
          dir="rtl"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ type: 'spring', damping: 20, stiffness: 260 }}
          className="fixed top-3 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-[95] bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 text-white border border-emerald-500/70 rounded-2xl p-4 shadow-2xl backdrop-blur-md text-right space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isInstalling ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : hasError ? (
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="font-extrabold text-xs sm:text-sm text-white">
                    {isDownloading
                      ? 'جاري تنزيل التحديث داخل التطبيق...'
                      : needsPermission
                        ? 'يلزم السماح بالتثبيت'
                        : isInstalling
                          ? 'جاري تثبيت التحديث...'
                          : 'يتوفر إصدار جديد للتطبيق'}
                  </h4>
                  {versionName && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-black">
                      v{versionName}
                    </span>
                  )}
                </div>
                {currentVersion && versionName && (
                  <p className="text-[11px] text-slate-300 font-mono">
                    الإصدار الحالي v{currentVersion} ← الجديد v{versionName}
                  </p>
                )}
              </div>
            </div>

            {canMinimize ? (
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
                title="متابعة العمل في الخلفية"
                aria-label="إخفاء النافذة ومتابعة التحديث في الخلفية"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onDismiss}
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
                title="إغلاق التنبيه"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {!isDownloading && !hasError && !needsPermission && cleanMessage && (
            <p className="text-[11px] text-emerald-100/90 font-medium leading-relaxed line-clamp-3">
              {cleanMessage}
            </p>
          )}

          {needsPermission && (
            <p className="text-[11px] text-amber-200 font-bold leading-relaxed">
              اكتمل تنزيل التحديث داخل التطبيق. فعّل خيار «السماح بتثبيت التطبيقات من هذا المصدر» وسيبدأ التثبيت تلقائياً فور العودة.
            </p>
          )}

          {hasError && (
            <div className="bg-rose-950/70 border border-rose-500/40 rounded-xl px-3 py-2 text-[11px] text-rose-200 font-bold">
              {cleanError}
            </div>
          )}

          {(isDownloading || isInstalling) && (
            <div className="space-y-1.5">
              <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700/80">
                <div
                  className="h-full bg-emerald-400 transition-all duration-200 rounded-full"
                  style={{ width: `${isInstalling ? 100 : Math.max(percent, 4)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-emerald-300">
                <span>
                  {isInstalling
                    ? 'اكتمل التنزيل — جارٍ التشغيل التلقائي للتثبيت'
                    : progressState.totalBytes && progressState.totalBytes > 0
                      ? `${formatMb(progressState.downloadedBytes)} / ${formatMb(progressState.totalBytes)}`
                      : formatMb(progressState.downloadedBytes) || 'جاري التحميل داخلياً...'}
                </span>
                <span>{isInstalling ? '100%' : `${percent}%`}</span>
              </div>
            </div>
          )}

          <div className="bg-emerald-900/35 border border-emerald-500/25 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 text-[10px] text-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>تحميل وتثبيت داخلي وآمن داخل التطبيق مع الحفاظ التام على بياناتك وفواتيرك.</span>
          </div>

          <button
            id="refresh-update-btn"
            type="button"
            disabled={isDownloading}
            onClick={onUpdateNow}
            className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-70 active:scale-[0.98] text-slate-950 font-black text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isDownloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري التنزيل داخلياً ({percent}%)...</span>
              </>
            ) : needsPermission ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>متابعة التثبيت الآن</span>
              </>
            ) : hasError ? (
              <>
                <Download className="w-4 h-4" />
                <span>إعادة محاولة التحديث</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>تحديث التطبيق الآن</span>
              </>
            )}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
