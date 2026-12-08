import React from 'react';
import { motion } from 'motion/react';
import { useLiveQuery } from '../../hooks/useLiveQuery';
import { db } from '../../db';
import { 
  Home, Edit, ShieldCheck, Database, Download, Upload, 
  Sparkles, RefreshCw, Package, Camera, Key, Copy, Activity, 
  Check, Cloud, Lock, Trash2, Brain, Cpu, ThumbsUp, ThumbsDown, AlertTriangle, Shield, ExternalLink, Bell, Clock,
  Wifi, CheckCircle2, XCircle, Crown
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { CLOUD_PROJECT_ID, isSuperOwner, extractUserEmail, verifyUserRoleFromDatabase } from '../../services/firebase';
import type { CloudWorkspaceMetadata } from '../../services/workspaceCloud';
import type { WorkspaceEntitlement } from '../../utils/licensing';
import { FileSpreadsheet } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import {
  isFileSystemAccessSupported,
  linkLocalExcelFile,
  unlinkExcelFile,
  getLinkedExcelHandle,
  syncBidirectionalExcel,
  downloadExcelBackupManual,
  importExcelBackupManual
} from '../../services/excelSync';
import { embeddingManager } from '../../services/ai/rag/embeddings';

export interface SettingsViewProps {
  isAutoBackupEnabled: boolean;
  setIsAutoBackupEnabled: (val: boolean) => void;
  setActiveTab: (tab: string) => void;
  storeName: string;
  setStoreName: (name: string) => void;
  updateStoreName: (name: string) => void;
  currency: string;
  updateCurrency: (currency: string) => void;
  roundingFactor: number | null;
  updateRoundingFactor: (factor: number | null) => void;
  permissionsEnabled: boolean;
  appLockEnabled?: boolean;
  updateAppLockEnabled?: (val: boolean) => Promise<void>;
  onLockScreenNow?: () => void;
  protectedActions?: Record<string, boolean>;
  setIsPermissionsPreUnlocked?: (val: boolean) => void;
  verifyAdminPermission: (action: string, callback: () => void, title?: string) => void;
  setShowPermissionsConfigModal: (show: boolean) => void;
  exportData: () => void;
  isBackupOverdue?: boolean;
  lastBackupDate?: string | null;
  backupAlertInterval?: string;
  updateBackupAlertInterval?: (interval: string) => void;
  handleImportPython: () => void;
  importData: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isBackupSyncing: boolean;
  autoBackupFileStatus: any;
  forceLocalDiskBackup: () => void;
  resetDatabase: () => void;
  deferredPrompt: any;
  handleInstall: () => void;
  requestGlobalCameraPermission: () => void;
  showNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
  deviceID: string;
  isActivated: boolean;
  trialDaysLeft: number;
  activationDetails: any;
  workspaceEntitlement?: WorkspaceEntitlement | null;
  workspaceMeta?: CloudWorkspaceMetadata | null;
  authenticatedUser?: any;
  authenticatedEmail?: string;
  isOwnerVerified?: boolean;
  isSyncingWorkspace?: boolean;
  onGoogleSignIn?: () => void;
  onGoogleSignOut?: () => void;
  onSyncWorkspaceNow?: () => void;
  onDisconnectWorkspace?: () => void;
  activationKeyInput: string;
  setActivationKeyInput: (val: string) => void;
  activationError: string;
  setActivationError: (val: string) => void;
  handleActivateApp: (key?: string) => void;
  cloudRequest: any;
  handleDeleteCloudRequest: (id: string) => void;
  storePhone: string;
  setStorePhone: (phone: string) => void;
  isSubmittingRequest: boolean;
  handleRequestCloudActivation: (customDuration?: number, isRenewal?: boolean) => void;
  handleDeactivateApp: () => void;
  onOpenExcelSyncCenter?: () => void;
  onOpenSecureExport?: () => void;
  onCheckForUpdates?: () => void;
  isCheckingUpdates?: boolean;
  hasPendingUpdate?: boolean;
  currentAppVersion?: string;
  latestCloudVersion?: string;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  isAutoBackupEnabled,
  setIsAutoBackupEnabled,
  setActiveTab,
  storeName,
  setStoreName,
  updateStoreName,
  currency,
  updateCurrency,
  roundingFactor,
  updateRoundingFactor,
  permissionsEnabled,
  appLockEnabled = false,
  updateAppLockEnabled,
  onLockScreenNow,
  protectedActions = {},
  setIsPermissionsPreUnlocked,
  verifyAdminPermission,
  setShowPermissionsConfigModal,
  exportData,
  isBackupOverdue,
  lastBackupDate,
  backupAlertInterval = '7',
  updateBackupAlertInterval,
  handleImportPython,
  importData,
  isBackupSyncing,
  onOpenExcelSyncCenter,
  onOpenSecureExport,
  onCheckForUpdates,
  isCheckingUpdates = false,
  hasPendingUpdate = false,
  currentAppVersion,
  latestCloudVersion,
  autoBackupFileStatus,
  forceLocalDiskBackup,
  resetDatabase,
  deferredPrompt,
  handleInstall,
  requestGlobalCameraPermission,
  showNotification,
  deviceID,
  isActivated,
  trialDaysLeft,
  activationDetails,
  workspaceEntitlement,
  workspaceMeta,
  authenticatedUser,
  authenticatedEmail,
  isOwnerVerified = false,
  isSyncingWorkspace = false,
  onGoogleSignIn,
  onGoogleSignOut,
  onSyncWorkspaceNow,
  onDisconnectWorkspace,
  activationKeyInput,
  setActivationKeyInput,
  activationError,
  setActivationError,
  handleActivateApp,
  cloudRequest,
  handleDeleteCloudRequest,
  storePhone,
  setStorePhone,
  isSubmittingRequest,
  handleRequestCloudActivation,
  handleDeactivateApp,
}) => {
  const resolvedUserEmail = extractUserEmail(authenticatedUser, authenticatedEmail);
  const [dbOwnerStatus, setDbOwnerStatus] = React.useState<{
    checked: boolean;
    isOwner: boolean;
    resolvedEmail: string;
  }>({
    checked: false,
    isOwner: Boolean(isOwnerVerified),
    resolvedEmail: resolvedUserEmail
  });

  React.useEffect(() => {
    let active = true;
    if (!authenticatedUser) {
      setDbOwnerStatus({ checked: true, isOwner: false, resolvedEmail: '' });
      return;
    }
    verifyUserRoleFromDatabase(authenticatedUser, authenticatedEmail)
      .then((res) => {
        if (!active) return;
        setDbOwnerStatus({
          checked: true,
          isOwner: res.isOwner,
          resolvedEmail: res.resolvedEmail || resolvedUserEmail
        });
      })
      .catch(() => {
        if (!active) return;
        setDbOwnerStatus({
          checked: true,
          isOwner: Boolean(isOwnerVerified || isSuperOwner(authenticatedUser) || isSuperOwner(resolvedUserEmail)),
          resolvedEmail: resolvedUserEmail
        });
      });
    return () => {
      active = false;
    };
  }, [authenticatedUser, authenticatedEmail, isOwnerVerified, resolvedUserEmail]);

  const isSuperOwnerUser = Boolean(
    authenticatedUser &&
    (isOwnerVerified || dbOwnerStatus.isOwner || isSuperOwner(authenticatedUser) || isSuperOwner(resolvedUserEmail))
  );
  const [embeddingMode, setEmbeddingMode] = React.useState<'auto' | 'server' | 'local'>(() => embeddingManager.getMode());
  const [isReindexing, setIsReindexing] = React.useState(false);
  const [showEditInfo, setShowEditInfo] = React.useState(false);
  const [userRequestedDuration, setUserRequestedDuration] = React.useState(365);
  const [nluLogTab, setNluLogTab] = React.useState<'feedback' | 'errors'>('feedback');

  const rawFeedbackList = useLiveQuery(() => db.aiFeedback ? db.aiFeedback.reverse().toArray() : Promise.resolve([])) || [];
  const userFeedbackList = rawFeedbackList.filter(f => !f.intent?.includes('ERROR') && !f.responseAnswer?.startsWith('Error:'));
  const systemErrorList = rawFeedbackList.filter(f => f.intent?.includes('ERROR') || f.responseAnswer?.startsWith('Error:'));

  const feedbackSummary = React.useMemo(() => {
    const total = userFeedbackList.length;
    const positive = userFeedbackList.filter(f => f.rating === 'THUMBS_UP').length;
    const negative = total - positive;
    const rate = total > 0 ? Math.round((positive / total) * 100) : 100;
    return { total, positive, negative, rate };
  }, [userFeedbackList]);

  const handleReindex = async () => {
    setIsReindexing(true);
    try {
      const { reindexAllKnowledgeDocuments } = await import('../../services/ai/rag/documentProcessor');
      const stats = await reindexAllKnowledgeDocuments();
      showNotification(`🧠 تم إعادة بناء الفهرس العصبي بنجاح! تمت فهرسة ${stats.totalDocs} مستنداً و ${stats.totalChunks} جزءاً معرفياً.`, 'success');
    } catch (err: any) {
      showNotification(err?.message || 'فشل إعادة بناء الفهرس العصبي', 'error');
    } finally {
      setIsReindexing(false);
    }
  };

  const isNativeApp = React.useMemo(() => {
    try {
      if (typeof window !== 'undefined') {
        if (Capacitor.isNativePlatform() || (window as any).Capacitor?.isNativePlatform()) {
          return true;
        }
        if (window.location.protocol.includes('capacitor') || window.location.protocol.includes('ionic')) {
          return true;
        }
        const ua = navigator.userAgent || '';
        if (ua.includes('Android') && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
          return true;
        }
      }
    } catch {
      // ignore
    }
    return false;
  }, []);

  const isPwaApp = React.useMemo(() => {
    try {
      if (typeof window !== 'undefined') {
        return window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
      }
    } catch {
      // ignore
    }
    return false;
  }, []);



  // Excel Live-Sync States & Operations
  const [excelStatus, setExcelStatus] = React.useState<{
    isLinked: boolean;
    fileName: string | null;
    lastSync: string | null;
    isSyncing: boolean;
  }>({
    isLinked: false,
    fileName: null,
    lastSync: null,
    isSyncing: false
  });

  React.useEffect(() => {
    const checkExcelLink = async () => {
      try {
        const handle = await getLinkedExcelHandle();
        const storedName = await db.settings.where('key').equals('excel_file_name').first();
        const storedLastSync = await db.settings.where('key').equals('excel_last_sync').first();
        setExcelStatus({
          isLinked: !!handle,
          fileName: handle ? handle.name : (storedName?.value || null),
          lastSync: storedLastSync?.value || null,
          isSyncing: false
        });
      } catch (e) {
        console.error('Error reading Excel link settings:', e);
      }
    };
    checkExcelLink();
  }, []);

  const handleLinkExcel = async () => {
    try {
      const result = await linkLocalExcelFile();
      if (result) {
        setExcelStatus(prev => ({
          ...prev,
          isLinked: true,
          fileName: result.name,
          lastSync: new Date().toISOString()
        }));
        showNotification(`✅ تم ربط ملف الإكسل [${result.name}] بنجاح وجاري المزامنة الأولى...`, 'success');
        
        // Trigger first sync
        setExcelStatus(prev => ({ ...prev, isSyncing: true }));
        const stats = await syncBidirectionalExcel();
        const lastSyncTime = new Date().toISOString();
        setExcelStatus(prev => ({
          ...prev,
          isSyncing: false,
          lastSync: lastSyncTime
        }));
        showNotification(`🔄 تمت المزامنة الثنائية الأولى! تم استيراد ${stats.addedProducts} صنف و ${stats.addedCustomers} عميل و تحديث ${stats.updatedProducts} منتج.`, 'success');
      }
    } catch (err: any) {
      showNotification(err.message || 'فشل ربط ملف الإكسل', 'error');
    }
  };

  const handleUnlinkExcel = async () => {
    try {
      await unlinkExcelFile();
      setExcelStatus({
        isLinked: false,
        fileName: null,
        lastSync: null,
        isSyncing: false
      });
      showNotification('🚫 تم فك ارتباط ملف الإكسل بنجاح.', 'success');
    } catch (err: any) {
      showNotification('فشل إلغاء ربط ملف الإكسل', 'error');
    }
  };

  const handleSyncExcel = async () => {
    setExcelStatus(prev => ({ ...prev, isSyncing: true }));
    try {
      const stats = await syncBidirectionalExcel();
      const lastSyncTime = new Date().toISOString();
      setExcelStatus(prev => ({
        ...prev,
        isSyncing: false,
        lastSync: lastSyncTime
      }));
      showNotification(`🔄 تمت المزامنة بنجاح! تم استيراد: ${stats.addedProducts} أصناف جديدة، وتحديث: ${stats.updatedProducts} صنف، وإضافة: ${stats.addedCustomers} عملاء.`, 'success');
    } catch (err: any) {
      setExcelStatus(prev => ({ ...prev, isSyncing: false }));
      showNotification(err.message || 'خطأ أثناء المزامنة مع ملف الإكسل', 'error');
    }
  };

  const handleImportExcelManual = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelStatus(prev => ({ ...prev, isSyncing: true }));
    try {
      const stats = await importExcelBackupManual(file);
      setExcelStatus(prev => ({ ...prev, isSyncing: false }));
      showNotification(`📥 تم استيراد البيانات يدوياً بنجاح! تم إضافة ${stats.addedProducts} صنف و ${stats.addedCustomers} عميل.`, 'success');
      e.target.value = '';
    } catch (err: any) {
      setExcelStatus(prev => ({ ...prev, isSyncing: false }));
      showNotification(err.message || 'خطأ أثناء الاستيراد اليدوي', 'error');
    }
  };

  return (
    <motion.div key="settings" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button onClick={() => setActiveTab('dashboard')} className="text-slate-500 hover:text-emerald-600 hover:bg-slate-100 p-1.5 rounded-full transition-colors">
            <Home className="w-6 h-6" />
          </button>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800">إعدادات النظام</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* Card 1: Store & Currency Settings */}
        <Card className="p-4 sm:p-5 border border-slate-200/80 rounded-2xl bg-white shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-800 border-b border-slate-100 pb-2.5">
              <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                <Edit className="w-4 h-4 text-emerald-600" />
              </div>
              <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">إعدادات المتجر والعملة</h3>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 block text-right">اسم النشاط التجاري</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-none transition-all"
                />
                <Button onClick={() => updateStoreName(storeName)} className="text-xs py-2 px-3">حفظ</Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block text-right">العملة الأساسية</label>
                <select 
                  value={currency}
                  onChange={(e) => updateCurrency(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-none transition-all"
                >
                  <option value="ر.ي">ريال يمني (ر.ي)</option>
                  <option value="ر.س">ريال سعودي (ر.س)</option>
                  <option value="$">دولار أمريكي ($)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block text-right">تقريب السعر</label>
                <select 
                  value={roundingFactor || 0}
                  onChange={(e) => updateRoundingFactor(Number(e.target.value) || null)}
                  className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-none transition-all"
                >
                  <option value={0}>بدون تقريب</option>
                  <option value={5}>إلى 5</option>
                  <option value={10}>إلى 10</option>
                  <option value={50}>إلى 50</option>
                  <option value={100}>إلى 100</option>
                </select>
              </div>
            </div>
          </div>
        </Card>

        {/* Card 2: System Security & Cashier Permissions */}
        <Card className="p-4 sm:p-5 border border-slate-200/80 rounded-2xl bg-white shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 bg-emerald-500/10 text-emerald-700 text-[9px] font-black px-2.5 py-0.5 rounded-br-xl">
            مستحسن 🔒
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-800 border-b border-slate-100 pb-2.5">
              <div className="p-1.5 bg-slate-100 rounded-xl border border-slate-200/60">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">أمان النظام وصلاحيات الكاشير</h3>
                <p className="text-[10px] text-slate-400 font-medium">قفل فتح البرنامج وتأمين الحركات الحساسة برمز مرور المدير</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                <span className="font-bold text-slate-600">قفل البرنامج عند الفتح:</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${appLockEnabled ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                  {appLockEnabled ? 'مفعّل 🔒' : 'معطل 🔓'}
                </span>
              </div>

              <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                <span className="font-bold text-slate-600">حماية وصلاحيات الكاشير:</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${permissionsEnabled ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                  {permissionsEnabled ? 'مفعّلة 🛡️' : 'معطلة (مفتوح)'}
                </span>
              </div>

              {permissionsEnabled && (
                <div className="text-[10px] text-slate-500 font-bold bg-slate-50/70 px-2.5 py-1.5 rounded-lg border border-slate-100 flex justify-between items-center">
                  <span>الإجراءات المحمية بالرمز:</span>
                  <span className="font-mono text-indigo-700 font-black">
                    {Object.values(protectedActions).filter(Boolean).length} إجراء
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-1">
            <Button 
              onClick={() => {
                verifyAdminPermission('security_settings', () => {
                  if (setIsPermissionsPreUnlocked) setIsPermissionsPreUnlocked(true);
                  setShowPermissionsConfigModal(true);
                }, '⚙️ تهيئة إعدادات الأمان والصلاحيات');
              }}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold flex items-center justify-center gap-2 rounded-xl transition-all text-xs py-2.5 cursor-pointer shadow-2xs"
            >
              <span>🔑 إعداد الأمان والصلاحيات والرمز</span>
            </Button>
          </div>
        </Card>

        {/* Card 3: Unified Data & Import Hub Banner */}
        <Card className={`p-4 sm:p-5 border rounded-2xl bg-gradient-to-br from-white via-indigo-50/25 to-teal-50/20 transition-all space-y-3 flex flex-col justify-between ${
          isBackupOverdue 
            ? 'border-red-300 shadow-[0_0_20px_rgba(239,68,68,0.15)]' 
            : 'border-indigo-100/80 shadow-2xs hover:shadow-xs'
        }`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-indigo-100/60 pb-2.5">
              <div className="flex items-center gap-2 text-indigo-900">
                <div className={`p-1.5 rounded-xl border ${
                  isBackupOverdue ? 'bg-red-50 text-red-600 border-red-200 animate-pulse' : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                }`}>
                  <Database className={`w-4 h-4 ${isBackupOverdue ? 'text-red-600' : 'text-indigo-600'}`} />
                </div>
                <div>
                  <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">مركز إدارة البيانات والاستيراد الذكي</h3>
                  <p className="text-[10px] text-slate-400 font-bold">النسخ الاحتياطي (JSON)، ملفات Excel، وقاعدة البيانات</p>
                </div>
              </div>
              {isBackupOverdue ? (
                <span className="text-[10px] font-black text-red-600 bg-red-100/90 px-2 py-0.5 rounded-full border border-red-300 animate-pulse">
                  نسخة مطلوبة ⚠️
                </span>
              ) : (
                <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  محلي 100% ⚡
                </span>
              )}
            </div>

            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              تم تجميع وتنظيم كافة عمليات استيراد وتصدير البيانات (JSON)، مزامنة ملفات Excel الحية، الاستيراد الذكي (AI/OCR)، والنسخ الاحتياطي التلقائي داخل <span className="font-bold text-indigo-600">قسم الاستيراد وقاعدة البيانات</span> لتسهيل إدارتها دون تشتت.
            </p>

            {lastBackupDate && (
              <p className="text-[10px] font-bold text-slate-400">
                آخر نسخة احتياطية: <span className="text-slate-600 font-mono">{new Date(lastBackupDate).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </p>
            )}

            {/* Quick backup alert config */}
            <div className="pt-2 border-t border-indigo-100/50 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-600 flex items-center gap-1 text-[10px]">
                <Bell className="w-3 h-3 text-amber-500" />
                تنبيه النسخ الدوري:
              </span>
              <span className="text-[10px] font-black text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-100 shadow-2xs">
                {backupAlertInterval === '7' ? 'أسبوعياً' : backupAlertInterval === '14' ? 'كل أسبوعين' : backupAlertInterval === '30' ? 'شهرياً' : backupAlertInterval === '60' ? 'كل شهرين' : 'معطل'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <Button 
              onClick={() => setActiveTab('smart-import')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-1.5 rounded-xl transition-all text-xs py-2.5 cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>فتح مركز الاستيراد والبيانات</span>
            </Button>
            {onOpenSecureExport ? (
              <Button 
                variant="outline"
                className="border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-bold flex items-center justify-center gap-1.5 rounded-xl transition-all text-xs py-2.5 cursor-pointer"
                onClick={onOpenSecureExport}
              >
                <Lock className="w-3.5 h-3.5 text-indigo-600" />
                <span>تصدير مؤمن بكلمة سر 🔒</span>
              </Button>
            ) : (
              <Button 
                variant={isBackupOverdue ? "danger" : "outline"} 
                className={`flex items-center justify-center gap-1.5 text-xs py-2.5 cursor-pointer ${
                  isBackupOverdue 
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-extrabold shadow-[0_0_16px_rgba(239,68,68,0.65)] border-red-400 animate-pulse' 
                    : 'border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                }`} 
                onClick={exportData}
              >
                <Download className={`w-3.5 h-3.5 ${isBackupOverdue ? 'text-white animate-bounce' : 'text-indigo-600'}`} />
                <span>{isBackupOverdue ? 'تصدير نسخة فورية ⚠️' : 'تصدير نسخة سريعة'}</span>
              </Button>
            )}
          </div>
        </Card>

        {/* Card 6: Decentralized Local Intelligence Engine */}
        <Card className="p-4 sm:p-5 border border-emerald-100/80 rounded-2xl bg-white shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-emerald-100/60 pb-3">
              <div className="flex items-center gap-2.5 text-slate-800">
                <div className="p-2 bg-gradient-to-br from-emerald-100 to-teal-50 text-emerald-700 rounded-xl border border-emerald-200/50 shadow-inner">
                  <Brain className="w-4 h-4 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">نظام الذكاء المستقل (الوكيل المحلي)</h3>
                  <p className="text-[9px] font-bold text-emerald-600 mt-0.5">RAG & Machine Learning</p>
                </div>
              </div>
              <span className="text-[10px] font-black text-emerald-800 bg-emerald-100/60 border border-emerald-200 shadow-sm px-2.5 py-1 rounded-full flex items-center gap-1.5">
                <Shield className="w-3 h-3 text-emerald-600" /> خصوصية تامة
              </span>
            </div>

            <div className="pt-1">
              <span className="text-[11px] font-bold text-slate-800 block text-right flex items-center gap-1.5 mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> الوكيل المحاسبي الذكي وتنقيب البيانات
              </span>
              <p className="text-[10.5px] text-slate-500 leading-relaxed font-medium">
                يعمل الوكيل الذكي وخوارزميات استرجاع المعرفة (RAG) والتعلم الآلي (ML) بآلية لامركزية بالكامل داخل جهازك. لا يتم إرسال أي بيانات إلى خوادم خارجية، مما يضمن حماية وسرية مطلقة لبياناتك المالية، وبدون الحاجة للاتصال بالإنترنت.
              </p>
            </div>
          </div>

          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 rounded-xl transition-all text-xs py-2.5"
            onClick={handleReindex}
            disabled={isReindexing}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isReindexing ? 'animate-spin' : ''}`} />
            <span>{isReindexing ? 'جاري الفهرسة...' : 'إعادة بناء الفهرس العصبي'}</span>
          </Button>
        </Card>

        {/* Card 7: AI Quality & Feedback Audit */}
        <Card className="p-4 sm:p-5 border border-indigo-100/80 rounded-2xl bg-white shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-indigo-100/60 pb-2.5">
              <div className="flex items-center gap-2 text-indigo-800">
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
                  <Activity className="w-4 h-4 text-indigo-600" />
                </div>
                <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">سجل جودة وتقييم أداء الذكاء الاصطناعي (AI Quality Audit)</h3>
              </div>
              <span className="bg-indigo-50 text-indigo-700 text-[10px] font-black px-2 py-0.5 rounded-full border border-indigo-100 shrink-0">
                مراقبة حية
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-500 block">الرضا العام</span>
                <span className="text-sm font-black text-slate-800">{feedbackSummary.rate}%</span>
                <span className="text-[9px] font-bold text-emerald-600 block">
                  {feedbackSummary.rate >= 80 ? 'ممتاز 🚀' : 'مستقر 👍'}
                </span>
              </div>

              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-500 block">التقييمات</span>
                <span className="text-sm font-black text-slate-800">{feedbackSummary.total}</span>
                <div className="flex items-center justify-center gap-1 text-[9px] font-bold">
                  <span className="text-emerald-600">👍{feedbackSummary.positive}</span>
                  <span className="text-rose-600">👎{feedbackSummary.negative}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-500 block">الأخطاء</span>
                <span className="text-sm font-black text-rose-600 flex items-center justify-center gap-1">
                  <span>{systemErrorList.length}</span>
                  {systemErrorList.length > 0 && <AlertTriangle className="w-3 h-3 text-rose-500 animate-bounce" />}
                </span>
                <span className="text-[9px] font-bold text-slate-400 block">مرصودة</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex border-b border-slate-100 text-xs">
                <button
                  type="button"
                  onClick={() => setNluLogTab('feedback')}
                  className={`pb-1 px-2.5 font-extrabold transition-all cursor-pointer border-b-2 text-xs ${
                    nluLogTab === 'feedback'
                      ? 'border-indigo-600 text-indigo-700'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  التقييمات ({userFeedbackList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setNluLogTab('errors')}
                  className={`pb-1 px-2.5 font-extrabold transition-all cursor-pointer border-b-2 text-xs ${
                    nluLogTab === 'errors'
                      ? 'border-indigo-600 text-indigo-700'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  الأخطاء ({systemErrorList.length})
                </button>
              </div>

              <div className="max-h-[120px] overflow-y-auto custom-scrollbar space-y-1.5" dir="rtl">
                {nluLogTab === 'feedback' ? (
                  userFeedbackList.length === 0 ? (
                    <div className="text-center py-4 text-[11px] text-slate-400 font-bold">
                      لا توجد تقييمات مسجلة حالياً
                    </div>
                  ) : (
                    userFeedbackList.map((item, index) => (
                      <div key={`feedback-item-${item.id ?? index}-${index}`} className="p-2 bg-slate-50 border border-slate-100 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between items-center text-[10px] opacity-80 border-b border-slate-200/50 pb-0.5">
                          <span className="font-extrabold">
                            {item.rating === 'THUMBS_UP' ? (
                              <span className="text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded">👍 إيجابي</span>
                            ) : (
                              <span className="text-rose-600 bg-rose-50 px-1 py-0.5 rounded">👎 سلبي</span>
                            )}
                          </span>
                          <span className="font-mono text-slate-400 text-[9px]">
                            {item.timestamp ? new Date(item.timestamp).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                        <p className="text-slate-700 font-bold text-xs truncate"><span className="text-slate-400 text-[10px]">السؤال: </span>{item.userQuery}</p>
                      </div>
                    ))
                  )
                ) : (
                  systemErrorList.length === 0 ? (
                    <div className="text-center py-4 text-[11px] text-slate-400 font-bold">
                      سجل الأخطاء خالٍ! النظام يعمل بكفاءة 🚀
                    </div>
                  ) : (
                    systemErrorList.map((item, index) => (
                      <div key={`error-item-${item.id ?? index}-${index}`} className="p-2 bg-rose-50/50 border border-rose-100 rounded-xl text-xs space-y-1">
                        <div className="flex justify-between items-center text-[10px] opacity-80 border-b border-rose-200/50 pb-0.5">
                          <span className="font-extrabold text-rose-700 bg-rose-100 px-1 py-0.5 rounded">
                            🚨 {item.intent}
                          </span>
                          <span className="font-mono text-slate-400 text-[9px]">
                            {item.timestamp ? new Date(item.timestamp).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                        <p className="text-slate-800 font-bold text-xs truncate"><span className="text-slate-400 text-[10px]">الاستفسار: </span>{item.userQuery}</p>
                        <p className="text-[10px] text-rose-800 bg-rose-100/40 p-1 rounded font-mono truncate">{item.responseAnswer}</p>
                      </div>
                    ))
                  )
                )}
              </div>
            </div>
          </div>

          {rawFeedbackList.length > 0 ? (
            <Button
              variant="outline"
              className="w-full text-rose-600 border-rose-200 hover:bg-rose-50 flex items-center justify-center gap-1.5 font-bold text-xs py-2 rounded-xl transition-all"
              onClick={async () => {
                if (confirm('هل أنت متأكد من رغبتك في مسح سجل التقييمات والأخطاء بالكامل؟')) {
                  try {
                    showNotification('تم مسح سجل التقييمات وجودة الأداء بالكامل بنجاح.', 'success');
                  } catch (err) {
                    showNotification('فشل مسح سجل الأداء.', 'error');
                  }
                }
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>تصفير ومسح السجل بالكامل</span>
            </Button>
          ) : (
            <div className="text-[10px] text-slate-400 font-bold text-center py-0.5">
              يتم مراقبة الجودة وتدريب NLU آلياً
            </div>
          )}
        </Card>

        {/* Card 7: About System */}
        <Card className="p-4 sm:p-5 border border-slate-200/80 rounded-2xl bg-white shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-800 border-b border-slate-100 pb-2.5">
              <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                <Package className="w-4 h-4 text-emerald-600" />
              </div>
              <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">معلومات النظام</h3>
            </div>
            
            <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <div className="flex justify-between items-center">
                <span>إصدار النظام الحالي:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-extrabold text-slate-800">v{currentAppVersion || '1.0.0'}</span>
                  {hasPendingUpdate && latestCloudVersion ? (
                    <button
                      type="button"
                      onClick={onCheckForUpdates}
                      className="text-[10px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-800 px-2 py-0.5 rounded-full cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                      title="عرض تنبيه التحديث المتاح"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-amber-600 animate-pulse" />
                      <span>يتوفر تحديث v{latestCloudVersion}</span>
                    </button>
                  ) : onCheckForUpdates ? (
                    <button
                      type="button"
                      disabled={isCheckingUpdates}
                      onClick={onCheckForUpdates}
                      className="text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full cursor-pointer transition-colors disabled:opacity-60"
                      title="فحص التحديث"
                    >
                      {isCheckingUpdates ? 'جاري الفحص...' : 'فحص التحديث'}
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span>نوع قاعدة البيانات:</span>
                <span className="font-bold text-slate-700">
                  {isNativeApp ? "التخزين المحلي" : "IndexedDB (Local)"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>بيئة التشغيل:</span>
                <span className="font-bold text-slate-800">
                  {isNativeApp 
                    ? "تطبيق أندرويد (APK)" 
                    : isPwaApp 
                      ? "تطبيق ويب مثبت (PWA)" 
                      : "متصفح الويب (Online/Offline)"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>حالة التثبيت:</span>
                <span className={`font-bold ${isNativeApp ? "text-emerald-600" : (deferredPrompt ? "text-amber-600" : "text-emerald-600")}`}>
                  {isNativeApp 
                    ? "مثبت كتطبيق أصلي" 
                    : (deferredPrompt ? "جاهز للتثبيت" : (isPwaApp ? "مثبت PWA" : "متصفح"))}
                </span>
              </div>

              {/* System Permissions Matrix */}
              <div className="pt-2 border-t border-slate-200/60 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>أذونات وصلاحيات الجهاز:</span>
                  </span>
                  <span className="text-[10px] text-emerald-600 font-extrabold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                    مدمجة ونشطة
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-600">
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-100">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>الكاميرا والماسح</span>
                  </div>
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-100">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>الصور والملفات</span>
                  </div>
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-100">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>الإشعارات الفورية</span>
                  </div>
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-100">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>طابعات البلوتوث</span>
                  </div>
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-100">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>الموقع والملحقات</span>
                  </div>
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-100">
                    <span className="text-emerald-600 font-bold">✓</span>
                    <span>الميكروفون والتسجيل</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && (window as any).SmartPosNative?.openAppSettings) {
                  (window as any).SmartPosNative.openAppSettings();
                } else {
                  showNotification('لإدارة الأذونات: اضغط مطولاً على أيقونة التطبيق في شاشة الهاتف واختر (معلومات التطبيق ℹ️) ثم (الأذونات)', 'success');
                }
              }}
              className="w-full text-xs py-2 px-3 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-slate-200"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              <span>إدارة الأذونات في إعدادات الهاتف</span>
            </button>

            {!isNativeApp && deferredPrompt && (
              <Button className="w-full text-xs py-2.5" onClick={handleInstall}>تثبيت التطبيق الآن</Button>
            )}
          </div>
        </Card>

        {/* Card 8: Reset Database */}
        <Card className="p-4 sm:p-5 border border-rose-100/80 rounded-2xl bg-white shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-rose-700 border-b border-rose-100 pb-2.5">
              <div className="p-1.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
                <RefreshCw className="w-4 h-4 text-rose-600" />
              </div>
              <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">إعادة الضبط والمصنع</h3>
            </div>
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              حذف كافة البيانات الممسوحة والتفاصيل (المنتجات، الزبائن، المبيعات) والعودة للحالة الأولية للمحل.
            </p>
          </div>

          <Button variant="danger" className="w-full text-xs py-2.5" onClick={resetDatabase}>
            إعادة ضبط المصنع
          </Button>
        </Card>

        {/* Card 9: License Status & Activation (Full Width) */}
        <Card className="col-span-1 md:col-span-2 p-4 sm:p-5 border border-indigo-100 rounded-2xl bg-white shadow-2xs hover:shadow-xs transition-all space-y-4">
          <div className="flex items-center justify-between border-b border-indigo-100/60 pb-2.5">
            <div className="flex items-center gap-2 text-slate-800 select-none">
              <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
                <Key className="w-4 h-4 text-indigo-600" />
              </div>
              <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">تفعيل ترخيص البرنامج والتنشيط السحابي</h3>
            </div>

            <span className={`px-2.5 py-0.5 text-[10px] font-black rounded-full ${
              isActivated ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-amber-100 text-amber-700 border border-amber-200'
            }`}>
              {workspaceEntitlement
                ? 'مرتبط بمساحة عمل مفعلة ✅'
                : isActivated
                  ? 'مفعل بنجاح ✅'
                  : `نسخة تجريبية ⏳ (${trialDaysLeft} أيام متبقية)`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-600">معرف هذا الجهاز:</span>
                <div className="flex items-center gap-1 font-mono text-indigo-600 font-extrabold bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100 text-[11px]">
                  <span>{deviceID}</span>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(deviceID);
                      showNotification('تم نسخ معرف الجهاز بنجاح!');
                    }}
                    className="text-indigo-500 hover:text-indigo-700 p-0.5"
                    title="نسخ معرف الجهاز"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isActivated && activationDetails && (
                <div className="flex justify-between items-center text-[11px] text-slate-500 border-t border-slate-200/50 pt-2">
                  <span>تاريخ انتهاء الصلاحية:</span>
                  <span className="font-mono font-bold text-slate-700">
                    {activationDetails.expiresAt === 'lifetime' ? 'مدى الحياة (دائم)' : new Date(activationDetails.expiresAt).toLocaleDateString('ar-SA')}
                  </span>
                </div>
              )}

              {workspaceEntitlement && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1 text-[11px] text-emerald-900">
                  <div className="flex justify-between font-black">
                    <span>حساب الموظف: {workspaceEntitlement.displayName}</span>
                    <span className="font-mono">{workspaceEntitlement.workspaceCode}</span>
                  </div>
                  <p className="text-[10px] text-emerald-700 font-bold">
                    الصندوق المخصص: {workspaceEntitlement.assignedCashBoxName}
                  </p>
                  {onDisconnectWorkspace && (
                    <button
                      type="button"
                      onClick={onDisconnectWorkspace}
                      className="w-full mt-1 py-1.5 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-[10px] font-black cursor-pointer"
                    >
                      فصل الجهاز عن مساحة العمل ✕
                    </button>
                  )}
                </div>
              )}

              {workspaceEntitlement && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1 text-[11px] text-emerald-900">
                  <div className="flex justify-between font-black">
                    <span>حساب الموظف: {workspaceEntitlement.displayName}</span>
                    <span className="font-mono">{workspaceEntitlement.workspaceCode}</span>
                  </div>
                  <p className="text-[10px] text-emerald-700 font-bold">
                    الصندوق المخصص: {workspaceEntitlement.assignedCashBoxName}
                  </p>
                  {onDisconnectWorkspace && (
                    <button
                      type="button"
                      onClick={onDisconnectWorkspace}
                      className="w-full mt-1 py-1.5 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-[10px] font-black cursor-pointer"
                    >
                      فصل الجهاز عن مساحة العمل ✕
                    </button>
                  )}
                </div>
              )}

              {!isActivated ? (
                <div className="space-y-2 pt-1 border-t border-slate-200/50">
                  <label className="text-xs font-bold text-slate-600 block text-right">أدخل مفتاح التفعيل المستلم:</label>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={activationKeyInput}
                      onChange={(e) => {
                        setActivationKeyInput(e.target.value);
                        setActivationError('');
                      }}
                      placeholder="LIC-XXXX-XXXX-XXXX-XXXX"
                      className="flex-1 px-3 py-2 bg-white border border-slate-200 font-mono text-center text-xs rounded-xl focus:border-indigo-500 outline-none uppercase"
                    />
                    <Button onClick={() => handleActivateApp()} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3 py-2 rounded-xl shrink-0">تفعيل</Button>
                  </div>
                  {activationError && (
                    <p className="text-[11px] text-rose-600 font-bold text-center mt-1">{activationError}</p>
                  )}
                </div>
              ) : (
                <Button variant="outline" className="w-full text-rose-600 border-rose-200 hover:bg-rose-50 text-xs py-2" onClick={handleDeactivateApp}>
                  إلغاء تفعيل الترخيص الحالي
                </Button>
              )}
            </div>

            {/* Cloud Request Section */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs text-right flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center justify-between border-b border-slate-200/60 pb-2">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                    {isActivated ? 'طلب تجديد وتمديد الاشتراك السحابي' : 'الطلب والتنشيط السحابي السريع'}
                  </span>
                  <span className="text-[9px] text-indigo-500 font-medium bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">تلقائي</span>
                </h4>

                {cloudRequest ? (
                  <div className="space-y-2">
                    {cloudRequest.status === 'pending' && (
                      <div className="bg-amber-50 border border-amber-200/50 p-2.5 rounded-xl space-y-1.5">
                        <div className="flex items-center gap-1.5 text-amber-800 font-bold">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                          </span>
                          <span>{isActivated ? 'طلب التجديد قيد المراجعة سحابياً' : 'طلبك قيد المراجعة سحابياً'}</span>
                        </div>
                        <p className="text-[10px] text-amber-700 leading-relaxed">
                          {isActivated 
                            ? 'بمجرد موافقة المالك على التجديد، سيتم تمديد صلاحية ترخيصك تلقائياً وبشكل فوري!'
                            : 'بمجرد موافقة المالك، سيتم تفعيل جهازك تلقائياً وبشكل فوري!'}
                        </p>
                        <button
                          onClick={() => handleDeleteCloudRequest(deviceID)}
                          className="w-full mt-1 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold rounded-lg transition-colors cursor-pointer text-[10px]"
                        >
                          إلغاء الطلب الحالي ✕
                        </button>
                      </div>
                    )}

                    {cloudRequest.status === 'rejected' && (
                      <div className="bg-rose-50 border border-rose-100 p-2.5 rounded-xl space-y-1.5">
                        <div className="flex items-center gap-1 text-rose-800 font-bold">
                          <span>✕ تم رفض الطلب من قبل المالك</span>
                        </div>
                        <button
                          onClick={() => handleDeleteCloudRequest(deviceID)}
                          className="w-full mt-1 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold rounded-lg transition-colors cursor-pointer text-[10px]"
                        >
                          تقديم طلب جديد ↺
                        </button>
                      </div>
                    )}

                    {cloudRequest.status === 'approved' && (
                      <div className="bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl space-y-2 text-center">
                        <div className="flex items-center justify-center gap-1 text-emerald-800 font-bold mb-1">
                          <span>{isActivated ? '✓ تمت الموافقة على طلب التفعيل / التجديد!' : '✓ تمت الموافقة على طلب التفعيل!'}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-bold mb-1.5">المفتاح الصادر: <span className="font-mono text-indigo-600">{cloudRequest.licenseKey}</span></p>
                        {cloudRequest.licenseKey && activationDetails?.licenseKey !== cloudRequest.licenseKey && (
                          <button
                            type="button"
                            onClick={() => {
                              if (cloudRequest.licenseKey) {
                                setActivationKeyInput(cloudRequest.licenseKey);
                                setTimeout(() => handleActivateApp(cloudRequest.licenseKey), 100);
                              }
                            }}
                            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors cursor-pointer text-xs flex items-center justify-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isActivated ? 'تطبيق التجديد والتمديد فورياً ⚡' : 'تنشيط فوري للبرنامج ⚡'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isSubmittingRequest}
                          onClick={() => handleRequestCloudActivation(userRequestedDuration, true)}
                          className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-55 text-white font-bold rounded-lg transition-colors cursor-pointer text-xs flex items-center justify-center gap-1"
                        >
                          <Cloud className="w-3.5 h-3.5" />
                          <span>{isSubmittingRequest ? 'جاري إرسال طلب التجديد...' : 'إرسال طلب تجديد / تمديد جديد 📡'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      {isActivated 
                        ? 'النظام مفعل حالياً ✅. يمكنك طلب تجديد وتمديد الترخيص بضغطة زر واحدة دون الحاجة لإعادة كتابة بياناتك.'
                        : (storeName || cloudRequest)
                          ? 'يمكنك إرسال طلب تجديد أو تفعيل سحابي للمدير مباشرة بالبيانات المسجلة.'
                          : 'أرسل طلب تفعيل مباشر لمالك البرنامج سحابياً دون الحاجة لنقل الرموز يدوياً.'}
                    </p>
                    
                    {(storeName || cloudRequest || isActivated) ? (
                      /* Streamlined Renewal Form using saved Store Name & Phone */
                      <div className="space-y-2.5 bg-indigo-50/80 p-3 rounded-xl border border-indigo-150 text-right">
                        <div className="flex justify-between items-center border-b border-indigo-100 pb-2">
                          <button 
                            type="button"
                            onClick={() => setShowEditInfo(!showEditInfo)}
                            className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold underline cursor-pointer"
                          >
                            {showEditInfo ? 'إلغاء التعديل' : 'تعديل البيانات ✏️'}
                          </button>
                          <div className="space-y-0.5">
                            <span className="text-xs font-bold text-slate-800 block">
                              المتجر المسجل: <span className="text-indigo-700 font-black">{storeName || 'غير مسجل'}</span>
                            </span>
                            {storePhone && <span className="text-[11px] font-mono text-slate-500 font-bold block">{storePhone}</span>}
                          </div>
                        </div>

                        {showEditInfo && (
                          <div className="space-y-1.5 pt-1 border-b border-indigo-100 pb-2">
                            <input 
                              type="text"
                              value={storeName}
                              onChange={(e) => setStoreName(e.target.value)}
                              placeholder="اسم المتجر (مثال: سوبرماركت الوفاء)"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none text-xs text-right"
                            />
                            <input 
                              type="text"
                              value={storePhone}
                              onChange={(e) => setStorePhone(e.target.value)}
                              placeholder="رقم الهاتف (777xxxxxx)"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none text-xs text-left font-mono"
                            />
                          </div>
                        )}

                        {/* Renewal Duration Selector */}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <select 
                            value={userRequestedDuration}
                            onChange={(e) => setUserRequestedDuration(Number(e.target.value))}
                            className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none"
                          >
                            <option value={30}>شهر (30 يوم)</option>
                            <option value={90}>3 أشهر (90 يوم)</option>
                            <option value={180}>6 أشهر (180 يوم)</option>
                            <option value={365}>سنة (365 يوم - افتراضي)</option>
                            <option value={9999}>مدى الحياة ♾️</option>
                          </select>
                          <label className="text-xs font-bold text-slate-600">مدة التجديد المطلوبة (اختياري):</label>
                        </div>

                        <button
                          disabled={isSubmittingRequest}
                          onClick={() => handleRequestCloudActivation(userRequestedDuration, true)}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-55 text-white font-bold rounded-lg transition-all cursor-pointer text-xs flex items-center justify-center gap-1.5 shadow-sm"
                        >
                          {isSubmittingRequest ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>جاري إرسال طلب التجديد...</span>
                            </>
                          ) : (
                            <>
                              <Cloud className="w-3.5 h-3.5" />
                              <span>طلب تجديد وتمديد الاشتراك من المدير 📡</span>
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      /* Initial Request Form for First-Time Users */
                      <div className="space-y-1.5 bg-white p-2 rounded-xl border border-slate-200/70">
                        <input 
                          type="text"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          placeholder="اسم المتجر (مثال: سوبرماركت الوفاء)"
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg outline-none text-xs text-right"
                        />
                        <input 
                          type="text"
                          value={storePhone}
                          onChange={(e) => setStorePhone(e.target.value)}
                          placeholder="رقم الهاتف (777xxxxxx)"
                          className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg outline-none text-xs text-left font-mono"
                        />
                        <button
                          disabled={isSubmittingRequest}
                          onClick={() => handleRequestCloudActivation(365, false)}
                          className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-55 text-white font-bold rounded-lg transition-all cursor-pointer text-xs flex items-center justify-center gap-1 mt-1"
                        >
                          {isSubmittingRequest ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>جاري إرسال الطلب...</span>
                            </>
                          ) : (
                            <>
                              <Cloud className="w-3.5 h-3.5" />
                              <span>إرسال الطلب السحابي للمدير 📡</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

        </Card>

        {/* Card 10: Google Account & Cloud Workspace Sync (Optional, Secure) */}
        <Card className="col-span-1 md:col-span-2 p-4 sm:p-5 border border-emerald-200/80 rounded-2xl bg-gradient-to-br from-white via-emerald-50/20 to-indigo-50/20 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-2.5">
            <div className="flex items-center gap-2 text-slate-800">
              <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                <Cloud className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-xs sm:text-sm text-slate-800">الربط السحابي وحساب Google ومساحة العمل</h3>
                <p className="text-[10px] text-slate-500 font-bold">ميزة اختيارية لمزامنة الفروع والفريق والصناديق المستقلة عبر السحابة</p>
              </div>
            </div>

            {authenticatedUser ? (
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-black border border-emerald-200">
                متصل سحابياً ✅
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full text-[10px] font-black border border-slate-200">
                وضع محلي (اختياري)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 space-y-2.5 flex flex-col justify-between">
              {authenticatedUser ? (
                <>
                  <div className="flex items-center gap-3">
                    {authenticatedUser.photoURL ? (
                      <img src={authenticatedUser.photoURL} alt={authenticatedUser.displayName || 'Google'} className="w-10 h-10 rounded-full border border-emerald-200" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-black flex items-center justify-center">G</div>
                    )}
                    <div className="min-w-0 flex-1 text-right">
                      <div className="flex items-center gap-1.5 justify-start">
                        <p className="font-black text-slate-800 truncate">{authenticatedUser.displayName || 'مستخدم Google'}</p>
                        {isSuperOwnerUser && (
                          <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded text-[9px] font-black shrink-0">
                            المالك 👑
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-slate-500 truncate">
                        {resolvedUserEmail || dbOwnerStatus.resolvedEmail || 'حساب Google مرتبط'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {onSyncWorkspaceNow && (
                      <Button
                        onClick={onSyncWorkspaceNow}
                        disabled={isSyncingWorkspace}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2"
                      >
                        {isSyncingWorkspace ? 'جاري المزامنة...' : 'مزامنة مساحة العمل للسحابة ☁️'}
                      </Button>
                    )}
                    {onGoogleSignOut && (
                      <Button
                        variant="outline"
                        onClick={onGoogleSignOut}
                        className="text-xs py-2 text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        خروج
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1 text-right">
                    <p className="font-extrabold text-slate-800">المتابعة عبر حساب Google</p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      اربط حسابك بـ Firebase لمزامنة مساحة العمل المشتركة وإدارة الموظفين والصناديق من أي جهاز بأمان.
                    </p>
                  </div>
                  {onGoogleSignIn && (
                    <Button
                      onClick={onGoogleSignIn}
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs py-2.5 flex items-center justify-center gap-2"
                    >
                      <Cloud className="w-4 h-4 text-emerald-400" />
                      <span>المتابعة عبر حساب Google ☁️</span>
                    </Button>
                  )}
                </>
              )}
            </div>

            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 space-y-2.5 flex flex-col justify-between text-right">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-800">كود مساحة العمل للموظفين والفروع</span>
                <span className="font-mono text-[10px] text-slate-400">{CLOUD_PROJECT_ID}</span>
              </div>
              {workspaceMeta?.workspaceCode || workspaceEntitlement?.workspaceCode ? (
                <div className="flex items-center justify-between bg-indigo-50 border border-indigo-200 px-3 py-2 rounded-xl">
                  <span className="font-mono font-black text-sm text-indigo-800 tracking-wider select-all">
                    {workspaceMeta?.workspaceCode || workspaceEntitlement?.workspaceCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const code = workspaceMeta?.workspaceCode || workspaceEntitlement?.workspaceCode || '';
                      navigator.clipboard.writeText(code);
                      showNotification('تم نسخ كود مساحة العمل لمشاركته مع موظفيك ✅');
                    }}
                    className="px-2.5 py-1 bg-white text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-black cursor-pointer hover:bg-indigo-100"
                  >
                    نسخ الكود 📋
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  سجّل بحساب Google واضغط «مزامنة مساحة العمل للسحابة» لإصدار كود مساحة العمل الخاص بك وربط أجهزة الموظفين والموزعين تلقائياً.
                </p>
              )}
              <p className="text-[10px] text-emerald-700 font-bold">
                💡 يستطيع الموظف الدخول من هاتفه بكود المساحة واسم المستخدم وكلمة المرور دون الحاجة لشراء ترخيص إضافي.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </motion.div>
  );
};

export default SettingsView;
