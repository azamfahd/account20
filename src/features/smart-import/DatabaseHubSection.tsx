import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Database,
  Download,
  Upload,
  RefreshCw,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Package,
  Users,
  Truck,
  FileText,
  DollarSign,
  Activity,
  FileSpreadsheet,
  Lock,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { db } from '../../db';
import { downloadExcelBackupManual } from '../../services/excelSync';

interface DatabaseHubSectionProps {
  exportData?: () => void;
  importData?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  isBackupOverdue?: boolean;
  lastBackupDate?: string | null;
  backupAlertInterval?: string;
  updateBackupAlertInterval?: (interval: string) => void;
  showNotification?: (msg: string, type?: 'success' | 'error') => void;
  onOpenSecureExport?: () => void;
  refreshTrigger?: number;
}

export const DatabaseHubSection: React.FC<DatabaseHubSectionProps> = ({
  exportData,
  importData,
  isBackupOverdue,
  lastBackupDate,
  backupAlertInterval = '7',
  updateBackupAlertInterval,
  showNotification,
  onOpenSecureExport,
  refreshTrigger = 0,
}) => {
  const [stats, setStats] = useState({
    products: 0,
    customers: 0,
    suppliers: 0,
    invoices: 0,
    expenses: 0,
  });
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isExportingExcel, setIsExportingExcel] = useState<boolean>(false);

  const isMountedRef = useRef<boolean>(true);
  const showNotificationRef = useRef(showNotification);
  showNotificationRef.current = showNotification;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const refreshStats = useCallback(async () => {
    if (isMountedRef.current) setIsRefreshing(true);
    try {
      const [pCount, cCount, sCount, iCount, eCount] = await Promise.all([
        db.products.count(),
        db.customers.count(),
        db.suppliers.count(),
        db.sales.count(),
        db.expenses ? db.expenses.count() : Promise.resolve(0),
      ]);
      if (!isMountedRef.current) return;
      setStats({
        products: pCount,
        customers: cCount,
        suppliers: sCount,
        invoices: iCount,
        expenses: eCount,
      });
    } catch (err) {
      console.error('Failed to load DB stats:', err);
      if (isMountedRef.current) {
        showNotificationRef.current?.('تعذر تحديث إحصائيات قاعدة البيانات المحلية', 'error');
      }
    } finally {
      if (isMountedRef.current) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshStats();
  }, [refreshStats, refreshTrigger]);

  const handleExportExcelDirect = async () => {
    setIsExportingExcel(true);
    try {
      await downloadExcelBackupManual();
      showNotification?.('تم تصدير نسخة إكسل كاملة بنجاح وتحديث تاريخ النسخ الاحتياطي', 'success');
    } catch (err: any) {
      console.error('Excel export failed:', err);
      showNotification?.('حدث خطأ أثناء تصدير ملف الإكسل', 'error');
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-violet-50 text-violet-600 rounded-xl">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-black text-sm text-slate-800">قاعدة البيانات والنسخ الاحتياطي</h3>
            <p className="text-[11px] text-slate-400">
              ملخص السجلات المحلية وتصدير أو استرجاع نسخة كاملة (Excel / JSON / مشفر)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isBackupOverdue ? (
            <span className="text-[10px] font-black bg-rose-50 text-rose-600 px-2.5 py-1 rounded-full border border-rose-200 animate-pulse flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              <span>تأخر النسخ</span>
            </span>
          ) : (
            <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>آمن ومحدث</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => void refreshStats()}
            disabled={isRefreshing}
            className="text-xs font-bold text-slate-600 hover:text-emerald-700 disabled:opacity-60 flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 rounded-xl border border-slate-200 cursor-pointer"
            title="تحديث عداد السجلات"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'جاري...' : 'تحديث'}</span>
          </button>
        </div>
      </div>

      {/* Compact DB Counts */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-500">
          <Activity className="w-3.5 h-3.5 text-emerald-600" />
          <span>حجم السجلات المحلية</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="p-2.5 bg-emerald-50/60 border border-emerald-100 rounded-xl">
            <div className="flex items-center justify-between text-emerald-700 mb-0.5">
              <span className="text-[11px] font-bold">المنتجات</span>
              <Package className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <p className="text-lg font-black font-mono text-emerald-950">{stats.products}</p>
          </div>
          <div className="p-2.5 bg-blue-50/60 border border-blue-100 rounded-xl">
            <div className="flex items-center justify-between text-blue-700 mb-0.5">
              <span className="text-[11px] font-bold">العملاء</span>
              <Users className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <p className="text-lg font-black font-mono text-blue-950">{stats.customers}</p>
          </div>
          <div className="p-2.5 bg-amber-50/60 border border-amber-100 rounded-xl">
            <div className="flex items-center justify-between text-amber-700 mb-0.5">
              <span className="text-[11px] font-bold">الموردين</span>
              <Truck className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <p className="text-lg font-black font-mono text-amber-950">{stats.suppliers}</p>
          </div>
          <div className="p-2.5 bg-indigo-50/60 border border-indigo-100 rounded-xl">
            <div className="flex items-center justify-between text-indigo-700 mb-0.5">
              <span className="text-[11px] font-bold">الفواتير</span>
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
            </div>
            <p className="text-lg font-black font-mono text-indigo-950">{stats.invoices}</p>
          </div>
          <div className="p-2.5 bg-rose-50/60 border border-rose-100 rounded-xl">
            <div className="flex items-center justify-between text-rose-700 mb-0.5">
              <span className="text-[11px] font-bold">المصروفات</span>
              <DollarSign className="w-3.5 h-3.5 text-rose-600" />
            </div>
            <p className="text-lg font-black font-mono text-rose-950">{stats.expenses}</p>
          </div>
        </div>
      </div>

      {/* Last Backup & Interval */}
      <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-500 font-bold flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>آخر نسخة احتياطية:</span>
          </span>
          <span className="font-bold text-slate-700">{lastBackupDate || 'لم يتم تصدير نسخة بعد'}</span>
        </div>

        {updateBackupAlertInterval && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
            <span className="text-slate-500 font-bold">تنبيه بالنسخ الاحتياطي كل:</span>
            <select
              value={backupAlertInterval}
              onChange={(e) => updateBackupAlertInterval(e.target.value)}
              aria-label="تحديد فترة تنبيه النسخ الاحتياطي"
              className="bg-white border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1 font-bold focus:outline-hidden focus:ring-1 focus:ring-violet-500 cursor-pointer"
            >
              <option value="7">كل أسبوع (مستحسن)</option>
              <option value="14">كل أسبوعين</option>
              <option value="30">كل شهر</option>
              <option value="60">كل شهرين</option>
              <option value="disabled">معطل</option>
            </select>
          </div>
        )}
      </div>

      {/* Single Unified Export & Restore Actions */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Button
            onClick={handleExportExcelDirect}
            disabled={isExportingExcel}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black py-2.5 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{isExportingExcel ? 'جاري التصدير...' : 'تصدير Excel شامل'}</span>
          </Button>

          {exportData && (
            <Button
              onClick={exportData}
              className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-black py-2.5 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>تصدير JSON</span>
            </Button>
          )}

          {onOpenSecureExport && (
            <Button
              onClick={onOpenSecureExport}
              className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-black py-2.5 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Lock className="w-4 h-4 text-emerald-300" />
              <span>تصدير مشفر برمز</span>
            </Button>
          )}
        </div>

        {importData && (
          <label className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black rounded-xl border border-slate-200 transition-all cursor-pointer shadow-2xs">
            <Upload className="w-4 h-4 text-slate-600" />
            <span>استرجاع نسخة احتياطية (JSON أو Excel أو ملف مشفر)</span>
            <input
              type="file"
              accept=".json,.xlsx,.xls,.smartpos"
              onChange={importData}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  );
};
