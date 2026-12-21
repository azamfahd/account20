import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  ArrowLeftRight,
  HardDrive,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import {
  isFileSystemAccessSupported,
  linkLocalExcelFile,
  unlinkExcelFile,
  syncBidirectionalExcel,
  type SyncResult,
} from '../../services/excelSync';
import { db } from '../../db';

interface ExcelHubSectionProps {
  showNotification?: (msg: string, type?: 'success' | 'error') => void;
  onImportSuccess?: () => void;
}

export const ExcelHubSection: React.FC<ExcelHubSectionProps> = ({
  showNotification,
  onImportSuccess,
}) => {
  const [isLinked, setIsLinked] = useState<boolean>(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);

  const isSupported = isFileSystemAccessSupported();

  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      try {
        const nameRec = await db.settings.where('key').equals('excel_file_name').first();
        const syncRec = await db.settings.where('key').equals('excel_last_sync').first();
        if (!active) return;
        if (nameRec?.value) {
          setFileName(nameRec.value);
          setIsLinked(true);
        } else {
          setFileName(null);
          setIsLinked(false);
        }
        if (syncRec?.value) {
          setLastSync(syncRec.value);
        }
      } catch (err) {
        console.error('Error reading excel sync settings:', err);
      }
    };
    void checkStatus();
    return () => {
      active = false;
    };
  }, []);

  const handleLinkFile = async () => {
    try {
      setIsSyncing(true);
      const res = await linkLocalExcelFile();
      if (res && res.name) {
        setFileName(res.name);
        setIsLinked(true);
        setLastSync(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }));
        showNotification?.(`تم ربط ملف Excel بنجاح: ${res.name}`, 'success');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      showNotification?.(err.message || 'حدث خطأ أثناء ربط الملف', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUnlink = async () => {
    try {
      await unlinkExcelFile();
      setIsLinked(false);
      setFileName(null);
      setLastSync(null);
      showNotification?.('تم إلغاء ربط ملف Excel المحلي.', 'success');
    } catch (err: any) {
      showNotification?.(err.message || 'خطأ في إلغاء الربط', 'error');
    }
  };

  const handleSyncNow = async () => {
    if (isSyncing) return;
    try {
      setIsSyncing(true);
      const res = await syncBidirectionalExcel();
      if (res) {
        setSyncResult(res);
        setLastSync(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }));
        const total =
          (res.addedProducts || 0) +
          (res.updatedProducts || 0) +
          (res.addedCustomers || 0) +
          (res.updatedCustomers || 0) +
          (res.addedSuppliers || 0) +
          (res.updatedSuppliers || 0) +
          (res.addedExpenses || 0) +
          (res.updatedExpenses || 0);
        showNotification?.(`اكتملت المزامنة بنجاح! تم تحديث ومعالجة ${total} سجلاً.`, 'success');
        onImportSuccess?.();
      }
    } catch (err: any) {
      showNotification?.(err.message || 'خطأ أثناء المزامنة الحية', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-800">المزامنة الحية المباشرة مع Excel المحلي</h3>
              <p className="text-[11px] text-slate-400">ربط ملف إكسل على جهازك ليتم تحديثه ومزامنته محلياً بدون إنترنت</p>
            </div>
          </div>
          <span
            className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border shrink-0 ${
              isLinked
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            {isLinked ? '● متصل ومقترن' : 'غير مقترن'}
          </span>
        </div>

        {isLinked ? (
          <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold">الملف المقترن بالجهاز:</span>
              <span className="font-black text-emerald-800 dir-ltr text-left max-w-[200px] truncate">
                {fileName || 'ملف إكسل'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold">آخر مزامنة ناجحة:</span>
              <span className="font-bold text-slate-700">{lastSync || 'الآن'}</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium pt-1 border-t border-emerald-100/60">
              أي فاتورة جديدة أو تعديل بالمخزون ينعكس على ملفك، وأي تعديل تفتحه في Excel يمكنك مزامنته فوراً.
            </p>
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 text-xs text-slate-600 space-y-2">
            <div className="flex items-start gap-2">
              <HardDrive className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                قم بربط ملف Excel موجود على جهازك ليتم حفظ وتحديث المبيعات والمخزون والعملاء فيه مباشرة.
              </p>
            </div>
            {!isSupported && (
              <p className="text-[10px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
                ملاحظة: متصفحك الحالي لا يدعم ربط الملف المباشر؛ يمكنك استخدام التصدير والاستيراد أدناه بسلاسة تامة.
              </p>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          {isLinked ? (
            <>
              <Button
                onClick={handleSyncNow}
                disabled={isSyncing}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black py-2.5 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'جاري المزامنة...' : 'مزامنة فورية الآن'}</span>
              </Button>
              <Button
                onClick={handleUnlink}
                disabled={isSyncing}
                variant="outline"
                className="text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50 py-2.5 cursor-pointer"
              >
                إلغاء الربط
              </Button>
            </>
          ) : (
            <Button
              onClick={handleLinkFile}
              disabled={isSyncing || !isSupported}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black py-2.5 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <HardDrive className="w-4 h-4" />
              <span>ربط ملف إكسل محلي من جهازك</span>
            </Button>
          )}
        </div>
      </div>

      {syncResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-black text-xs text-emerald-900">ملخص آخر عملية مزامنة ناجحة:</p>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                الأصناف: (+{syncResult.addedProducts} جديد، {syncResult.updatedProducts} محدث) |
                العملاء: (+{syncResult.addedCustomers} جديد، {syncResult.updatedCustomers} محدث) |
                الموردين: (+{syncResult.addedSuppliers} جديد، {syncResult.updatedSuppliers} محدث)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSyncResult(null)}
            className="text-emerald-500 hover:text-emerald-700 p-1 cursor-pointer"
            title="إغلاق الملخص"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
