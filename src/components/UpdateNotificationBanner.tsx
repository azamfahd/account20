import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, RefreshCw, Download, X, ShieldCheck } from 'lucide-react';

interface UpdateNotificationBannerProps {
  show: boolean;
  onUpdateNow: () => void;
  onDismiss: () => void;
  onDownloadAPK: () => void;
  updateMessage?: string;
  currentVersion?: string;
  versionName?: string;
  isNativeAndroid?: boolean;
}

export const UpdateNotificationBanner: React.FC<UpdateNotificationBannerProps> = ({
  show,
  onUpdateNow,
  onDismiss,
  onDownloadAPK,
  updateMessage,
  currentVersion,
  versionName,
  isNativeAndroid = false,
}) => {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="app-update-notification-banner-motion"
          id="app-update-notification-banner"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ type: 'spring', damping: 20, stiffness: 260 }}
          className="fixed top-3 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-md z-[95] bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-900 text-white border-2 border-emerald-500/80 rounded-2xl p-4 shadow-2xl backdrop-blur-md text-right space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <button
              onClick={onDismiss}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
              title="إغلاق التنبيه"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                  {versionName && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-mono font-black">
                      v{versionName}
                    </span>
                  )}
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black uppercase">
                    تحديث جديد
                  </span>
                  <h4 className="font-extrabold text-xs text-white">
                    يتوفر إصدار أحدث للتطبيق!
                  </h4>
                </div>
                {currentVersion && versionName && (
                  <p className="text-[10px] text-slate-300 font-mono mt-0.5">
                    الحالي: v{currentVersion} ← الجديد: v{versionName}
                  </p>
                )}
                <p className="text-[11px] text-emerald-200/90 font-medium mt-0.5 whitespace-pre-line">
                  {updateMessage ||
                    (isNativeAndroid
                      ? 'يتوفر إصدار APK أحدث من المستودع. اضغط لتنزيله وتثبيته فوق نسختك الحالية.'
                      : 'تم نشر نسخة أحدث للنظام. اضغط لتطبيق التحديث فوراً.')}
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
            </div>
          </div>

          <div className="bg-emerald-900/40 border border-emerald-500/30 rounded-xl px-2.5 py-1.5 flex items-center justify-end gap-1.5 text-[10px] text-emerald-200">
            <span>التحديث آمن ويثبت فوق النسخة الحالية مع الحفاظ التام على بياناتك وفواتيرك.</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          </div>

          <div className="flex flex-col gap-2 pt-0.5">
            <button
              id="refresh-update-btn"
              onClick={onUpdateNow}
              className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isNativeAndroid ? <Download className="w-4 h-4" /> : <RefreshCw className="w-4 h-4" />}
              <span>{isNativeAndroid ? 'تحميل وتثبيت الإصدار الجديد (APK)' : 'تحديث التطبيق الآن'}</span>
            </button>

            <div className="flex items-center justify-between text-[11px] pt-0.5 px-1">
              {!isNativeAndroid ? (
                <button
                  id="download-apk-update-btn"
                  onClick={onDownloadAPK}
                  className="text-emerald-300 hover:text-emerald-200 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>تنزيل نسخة Android (APK)</span>
                </button>
              ) : (
                <span className="text-[10px] text-slate-400 font-medium">إصدار موثق من المستودع</span>
              )}

              <a
                href="https://github.com/azamfahd/account20/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-slate-200 transition-colors font-mono text-[10px]"
              >
                الإصدارات على GitHub ↗
              </a>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
