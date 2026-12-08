import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Crown, ShieldCheck, RefreshCw, Smartphone, 
  Users, CheckCircle2, Clock, Trash2, Copy, AlertTriangle, 
  ExternalLink, Key, Sparkles, LogOut, Activity,
  UserCheck, BarChart3, Radio, Check, Megaphone, Send, Bell
} from 'lucide-react';
import { 
  publishOwnerNotice,
  deleteOwnerNotice,
  subscribeToOwnerNotices,
  testCloudConnection, 
  subscribeToAllUserProfiles,
  extractUserEmail,
  CLOUD_PROJECT_ID,
  OWNER_EMAIL,
  type ActivationRequest,
  type OwnerNotice,
  type UserProfile
} from '../../services/firebase';
import { generateLicenseKey } from '../../utils/licensing';
import type { User } from 'firebase/auth';

interface OwnerDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  allCloudRequests: ActivationRequest[];
  requestsError?: string;
  onRefreshRequests?: () => Promise<void> | void;
  processingDeviceId?: string | null;
  onApproveRequest: (req: ActivationRequest, durationDays: number) => void;
  onRejectRequest: (deviceId: string, storeName: string) => void;
  onDeleteRequest: (deviceId: string) => void;
  onSignOut: () => void;
  showNotification: (msg: string, type?: 'success' | 'error') => void;
}

export const OwnerDashboardModal: React.FC<OwnerDashboardModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  allCloudRequests,
  requestsError = '',
  onRefreshRequests,
  processingDeviceId = null,
  onApproveRequest,
  onRejectRequest,
  onDeleteRequest,
  onSignOut,
  showNotification
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'requests' | 'generator' | 'notices' | 'system'>('overview');
  const [requestFilter, setRequestFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [isRefreshingRequests, setIsRefreshingRequests] = useState(false);
  
  // Cloud Users State
  const [cloudUsers, setCloudUsers] = useState<UserProfile[]>([]);

  // Owner Broadcast Notices State
  const [sentNotices, setSentNotices] = useState<OwnerNotice[]>([]);
  const [noticeTitle, setNoticeTitle] = useState('تنبيه هام من إدارة البرنامج');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [noticePriority, setNoticePriority] = useState<'info' | 'warning' | 'important'>('info');
  const [noticeTargetDeviceId, setNoticeTargetDeviceId] = useState<string>('all');
  const [isSendingNotice, setIsSendingNotice] = useState(false);
  const [deletingNoticeId, setDeletingNoticeId] = useState<string | null>(null);

  // Generator State
  const [genDeviceId, setGenDeviceId] = useState('');
  const [genDuration, setGenDuration] = useState(365);
  const [generatedKey, setGeneratedKey] = useState('');

  // Diagnostic State
  const [diagResult, setDiagResult] = useState<any>(null);
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  // Custom durations per request
  const [requestDurations, setRequestDurations] = useState<Record<string, number>>({});

  useEffect(() => {
    if (isOpen) {
      const unsubUsers = subscribeToAllUserProfiles((users) => {
        setCloudUsers(users);
      });
      const unsubNotices = subscribeToOwnerNotices((notices) => {
        setSentNotices(notices);
      });
      return () => {
        unsubUsers();
        unsubNotices();
      };
    }
  }, [isOpen]);

  const handleManualRefresh = async () => {
    if (!onRefreshRequests) return;
    setIsRefreshingRequests(true);
    try {
      await onRefreshRequests();
    } finally {
      setIsRefreshingRequests(false);
    }
  };

  const pendingRequests = allCloudRequests.filter(r => r.status === 'pending');
  const approvedRequests = allCloudRequests.filter(r => r.status === 'approved');
  const rejectedRequests = allCloudRequests.filter(r => r.status === 'rejected');
  const filteredRequests = allCloudRequests.filter(r => requestFilter === 'all' ? true : r.status === requestFilter);

  const handleSendNotice = async () => {
    if (!noticeMessage.trim()) {
      showNotification('يرجى كتابة نص الملاحظة المراد إرسالها للمستخدمين', 'error');
      return;
    }
    setIsSendingNotice(true);
    try {
      await publishOwnerNotice({
        title: noticeTitle.trim() || 'ملاحظة من إدارة البرنامج',
        message: noticeMessage.trim(),
        priority: noticePriority,
        targetDeviceId: noticeTargetDeviceId || 'all',
        createdBy: extractUserEmail(currentUser, OWNER_EMAIL)
      });
      setNoticeMessage('');
      showNotification('📢 تم إرسال الملاحظة إلى المستخدمين عبر السحابة بنجاح!', 'success');
    } catch (err: any) {
      showNotification(err?.message || 'حدث خطأ أثناء إرسال الملاحظة للمستخدمين', 'error');
    } finally {
      setIsSendingNotice(false);
    }
  };

  const handleDeleteNotice = async (noticeId: string) => {
    setDeletingNoticeId(noticeId);
    try {
      await deleteOwnerNotice(noticeId);
      showNotification('تم حذف الملاحظة بنجاح', 'success');
    } catch (err: any) {
      showNotification(err?.message || 'تعذر حذف الملاحظة', 'error');
    } finally {
      setDeletingNoticeId(null);
    }
  };

  const handleGenerate = () => {
    if (!genDeviceId.trim()) {
      showNotification('يرجى إدخال معرّف الجهاز', 'error');
      return;
    }
    const key = generateLicenseKey(genDeviceId.trim(), genDuration);
    setGeneratedKey(key);
    showNotification('تم توليد مفتاح الترخيص بنجاح!', 'success');
  };

  const runDiagnostics = async () => {
    setIsDiagnosing(true);
    try {
      const fb = await testCloudConnection();
      setDiagResult(fb);
      if (fb.success) {
        showNotification(`✅ اتصال السحابة ممتاز (${fb.latencyMs}ms)`, 'success');
      } else {
        showNotification('⚠️ تعذر الاتصال بالسحابة', 'error');
      }
    } finally {
      setIsDiagnosing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 overflow-y-auto no-scrollbar">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ scale: 0.93, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.93, opacity: 0, y: 15 }}
          className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border-2 border-amber-500/40 overflow-hidden text-right z-10 my-auto"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white p-4 sm:p-5 border-b border-amber-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="إغلاق النافذة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-black flex items-center gap-1">
                    <Crown className="w-3 h-3 text-amber-400" />
                    <span>المالك والمطور الرئيسي</span>
                  </span>
                  <h3 className="font-black text-sm sm:text-base text-white">
                    {currentUser?.displayName || 'أستاذ عزام'}
                  </h3>
                </div>
                <p className="text-[11px] font-mono text-amber-200/80 dir-ltr text-right mt-0.5">
                  {extractUserEmail(currentUser, OWNER_EMAIL)}
                </p>
              </div>

              {currentUser?.photoURL ? (
                <img 
                  src={currentUser.photoURL} 
                  alt="Owner" 
                  className="w-11 h-11 rounded-2xl border-2 border-amber-400 shadow-lg object-cover" 
                />
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border-2 border-amber-400 text-amber-300 flex items-center justify-center font-black text-lg">
                  👑
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats Bar */}
          <div className="grid grid-cols-4 gap-2 p-2.5 bg-slate-900 text-white border-b border-slate-800 text-center text-xs">
            <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
              <span className="text-[10px] text-indigo-300 font-bold block">مستخدمو Google</span>
              <span className="text-sm sm:text-base font-black text-indigo-400">{cloudUsers.length}</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
              <span className="text-[10px] text-amber-300 font-bold block">طلبات معلقة</span>
              <span className="text-sm sm:text-base font-black text-amber-400">{pendingRequests.length}</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
              <span className="text-[10px] text-emerald-300 font-bold block">أجهزة مفعلة</span>
              <span className="text-sm sm:text-base font-black text-emerald-400">{approvedRequests.length}</span>
            </div>
            <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
              <span className="text-[10px] text-slate-300 font-bold block">مشروع Firebase</span>
              <span className="text-[11px] font-mono font-black text-amber-300 truncate block mt-0.5">{CLOUD_PROJECT_ID}</span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50 p-1.5 gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'overview', label: '📊 نظرة عامة ومستخدمين' },
              { id: 'requests', label: '📡 طلبات التفعيل', count: pendingRequests.length },
              { id: 'generator', label: '🛠️ توليد ترخيص' },
              { id: 'notices', label: '📢 إرسال ملاحظات', count: sentNotices.length },
              { id: 'system', label: '⚡ حالة السحابة' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 py-2 px-2.5 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="px-1.5 py-0.2 bg-red-500 text-white text-[9px] rounded-full font-mono animate-pulse">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-5 max-h-[58vh] overflow-y-auto no-scrollbar space-y-4">
            
            {/* Tab 0: Overview & Cloud Users */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50 to-indigo-100/60 border border-indigo-200 text-right space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="p-1.5 rounded-xl bg-indigo-600 text-white"><Users className="w-4 h-4" /></span>
                      <span className="text-[11px] font-bold text-indigo-900">المستخدمين المسجلين</span>
                    </div>
                    <p className="text-xl font-black text-indigo-950 font-mono pt-1">{cloudUsers.length} مستخدم</p>
                    <p className="text-[10px] text-indigo-600 font-medium">سجلوا دخولهم عبر Google</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/60 border border-amber-200 text-right space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="p-1.5 rounded-xl bg-amber-600 text-white"><Radio className="w-4 h-4" /></span>
                      <span className="text-[11px] font-bold text-amber-900">طلبات الأجهزة</span>
                    </div>
                    <p className="text-xl font-black text-amber-950 font-mono pt-1">{allCloudRequests.length} جهاز</p>
                    <p className="text-[10px] text-amber-700 font-medium">{pendingRequests.length} طلب ينتظر موافقتك</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/60 border border-emerald-200 text-right space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="p-1.5 rounded-xl bg-emerald-600 text-white"><ShieldCheck className="w-4 h-4" /></span>
                      <span className="text-[11px] font-bold text-emerald-900">الأجهزة المرخصة</span>
                    </div>
                    <p className="text-xl font-black text-emerald-950 font-mono pt-1">{approvedRequests.length} رخصة</p>
                    <p className="text-[10px] text-emerald-700 font-medium">تعمل بكفاءة وتراخيص رسمية</p>
                  </div>
                </div>

                {/* Cloud Users Table */}
                <div className="space-y-2 text-right">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs text-slate-500 font-bold">إجمالي: {cloudUsers.length}</span>
                    <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-indigo-600" />
                      <span>قائمة المستخدمين الموثقين عبر السحابة:</span>
                    </h4>
                  </div>

                  {cloudUsers.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      لم يقم أي مستخدم عادي بتسجيل الدخول عبر Google حتى الآن، ستظهر بياناتهم هنا فور دخولهم.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {cloudUsers.map((u, i) => (
                        <div 
                          key={`user-profile-${u.uid || i}`}
                          className="p-3 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between text-right"
                        >
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              u.isOwner ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {u.isOwner ? '👑 المالك' : '🟢 مستخدم'}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('ar-SA') : 'الآن'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5">
                            <div>
                              <p className="text-xs font-black text-slate-800 flex items-center justify-end gap-1">
                                <span>{u.displayName || 'مستخدم بدون اسم'}</span>
                                {u.isOwner && <Crown className="w-3 h-3 text-amber-500" />}
                              </p>
                              <p className="text-[10px] font-mono text-slate-500 dir-ltr text-right">{u.email}</p>
                            </div>
                            {u.photoURL ? (
                              <img src={u.photoURL} alt="User" className="w-8 h-8 rounded-full border border-slate-200 object-cover" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                                {u.displayName?.[0] || 'U'}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 1: Requests */}
            {activeTab === 'requests' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    disabled={isRefreshingRequests || !onRefreshRequests}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-60 text-indigo-700 border border-indigo-200 rounded-xl text-[11px] font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingRequests ? 'animate-spin' : ''}`} />
                    <span>{isRefreshingRequests ? 'جاري التحديث...' : 'تحديث الطلبات من السحابة'}</span>
                  </button>

                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-black">
                    {[
                      { id: 'all', label: `الكل (${allCloudRequests.length})` },
                      { id: 'pending', label: `معلق (${pendingRequests.length})` },
                      { id: 'approved', label: `مفعّل (${approvedRequests.length})` },
                      { id: 'rejected', label: `مرفوض (${rejectedRequests.length})` }
                    ].map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setRequestFilter(f.id as any)}
                        className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                          requestFilter === f.id
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {requestsError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-right space-y-2">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={handleManualRefresh}
                        className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-black cursor-pointer"
                      >
                        إعادة المحاولة
                      </button>
                      <span className="text-xs font-black text-rose-800 flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4" />
                        <span>تعذر جلب الطلبات من قاعدة البيانات</span>
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-rose-700 leading-relaxed">{requestsError}</p>
                  </div>
                )}

                {filteredRequests.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 font-bold text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                    <p>
                      {requestFilter === 'all'
                        ? 'لا توجد أي طلبات تفعيل سحابية في السحابة حالياً.'
                        : 'لا توجد طلبات مطابقة للتصنيف المحدد.'}
                    </p>
                    {onRefreshRequests && (
                      <button
                        type="button"
                        onClick={handleManualRefresh}
                        className="text-indigo-600 hover:underline font-black text-[11px] cursor-pointer"
                      >
                        اضغط هنا لإعادة التحقق من السحابة ↻
                      </button>
                    )}
                  </div>
                ) : (
                  filteredRequests.map((req, idx) => {
                    const selectedDuration = requestDurations[req.deviceId] || req.requestedDuration || 365;
                    const isBusy = processingDeviceId === req.deviceId;
                    return (
                      <div 
                        key={`modal-req-${req.deviceId}-${idx}`}
                        className={`p-4 rounded-2xl border transition-all space-y-2.5 text-right ${
                          req.status === 'pending'
                            ? 'bg-amber-50/70 border-amber-200'
                            : req.status === 'approved'
                              ? 'bg-emerald-50/50 border-emerald-200'
                              : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onDeleteRequest(req.deviceId)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                            title="حذف الطلب"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {req.requestType === 'renewal' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800">
                                تجديد
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              req.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                              req.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                              'bg-rose-100 text-rose-800'
                            }`}>
                              {req.status === 'pending' ? 'معلق ⏳' : req.status === 'approved' ? 'مفعّل ✅' : 'مرفوض ❌'}
                            </span>
                            <h4 className="font-black text-slate-800 text-xs sm:text-sm">{req.storeName || 'متجر بدون اسم'}</h4>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] bg-white p-2.5 rounded-xl border border-slate-150">
                          <div>
                            <span className="text-slate-400 font-bold block mb-0.5">الهاتف:</span>
                            <span className="font-mono font-bold text-slate-700">{req.phone || 'غير مسجل'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 font-bold block mb-0.5">معرف الجهاز:</span>
                            <span className="font-mono font-bold text-indigo-600 truncate block dir-ltr text-right">{req.deviceId}</span>
                          </div>
                        </div>

                        {req.requestedAt && (
                          <p className="text-[10px] text-slate-400 font-bold">
                            وقت الطلب: {new Date(req.requestedAt).toLocaleString('ar-SA')}
                          </p>
                        )}

                        {req.status === 'approved' && req.licenseKey && (
                          <div className="p-2 bg-white rounded-xl border border-emerald-200 flex items-center justify-between gap-2 text-[11px]">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onRejectRequest(req.deviceId, req.storeName)}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg border border-rose-200 cursor-pointer shrink-0"
                            >
                              تجميد / إلغاء
                            </button>
                            <span className="font-mono font-bold text-emerald-700 truncate dir-ltr">{req.licenseKey}</span>
                          </div>
                        )}

                        {req.status === 'rejected' && (
                          <div className="p-2.5 bg-rose-50/70 rounded-xl border border-rose-200 space-y-2">
                            {req.rejectReason && (
                              <p className="text-[11px] font-bold text-rose-700">سبب الرفض: {req.rejectReason}</p>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onApproveRequest(req, selectedDuration)}
                              className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-xs rounded-lg cursor-pointer"
                            >
                              {isBusy ? 'جاري التنفيذ...' : 'إعادة تفعيل الجهاز والموافقة ✅'}
                            </button>
                          </div>
                        )}

                        {req.status === 'pending' && (
                          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-1">
                            <select
                              value={selectedDuration}
                              disabled={isBusy}
                              onChange={(e) => setRequestDurations(prev => ({ ...prev, [req.deviceId]: Number(e.target.value) }))}
                              className="text-xs bg-white border border-slate-200 rounded-xl p-2 font-bold text-slate-700 outline-none"
                            >
                              <option value={30}>30 يوم (شهر)</option>
                              <option value={90}>90 يوم (3 أشهر)</option>
                              <option value={180}>180 يوم (6 أشهر)</option>
                              <option value={365}>365 يوم (سنة كاملة)</option>
                              <option value={9999}>ترخيص دائم (مدى الحياة)</option>
                            </select>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onApproveRequest(req, selectedDuration)}
                              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                            >
                              {isBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                              <span>{isBusy ? 'جاري التفعيل...' : 'موافقة وتفعيل فوري ✅'}</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onRejectRequest(req.deviceId, req.storeName)}
                              className="py-2 px-3 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition-colors cursor-pointer"
                            >
                              رفض
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab 2: Generator */}
            {activeTab === 'generator' && (
              <div className="space-y-3.5 text-right">
                <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 font-bold">
                  توليد كود ترخيص رقمي مستقل ومباشر لأي هاتف أو جهاز عميل دون الحاجة لطلب مسبق.
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">معرف الجهاز (Device ID):</label>
                  <input
                    type="text"
                    value={genDeviceId}
                    onChange={(e) => setGenDeviceId(e.target.value.toUpperCase())}
                    placeholder="GR-XXXX-XXXX-XXXX"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-center text-xs font-black text-indigo-700 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">مدة الترخيص:</label>
                  <select
                    value={genDuration}
                    onChange={(e) => setGenDuration(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none"
                  >
                    <option value={30}>30 يوم (تجريبي / شهر)</option>
                    <option value={90}>90 يوم (3 أشهر)</option>
                    <option value={180}>180 يوم (6 أشهر)</option>
                    <option value={365}>365 يوم (سنة كاملة)</option>
                    <option value={9999}>ترخيص دائم (مدى الحياة ♾️)</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleGenerate}
                  className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Key className="w-4 h-4" />
                  <span>توليد مفتاح الترخيص الآن 🔑</span>
                </button>

                {generatedKey && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
                    <span className="text-[10px] font-bold text-emerald-800 block">المفتاح الصادر:</span>
                    <span className="font-mono font-black text-xs text-emerald-700 select-all block">{generatedKey}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedKey);
                        showNotification('تم نسخ المفتاح إلى الحافظة!');
                      }}
                      className="text-xs font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
                    >
                      نسخ المفتاح 📋
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Owner Notices to Users */}
            {activeTab === 'notices' && (
              <div className="space-y-4 text-right">
                <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-200 text-xs text-indigo-900 font-bold flex items-center justify-end gap-2">
                  <span>أرسل ملاحظة أو تنبيهاً مباشراً ليظهر فوراً لدى جميع مستخدمي التطبيق أو لجهاز عميل محدد.</span>
                  <Megaphone className="w-4 h-4 text-indigo-600 shrink-0" />
                </div>

                <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">عنوان الملاحظة:</label>
                    <input
                      type="text"
                      value={noticeTitle}
                      onChange={(e) => setNoticeTitle(e.target.value)}
                      placeholder="مثال: تنبيه بخصوص الصيانة أو التجديد"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-indigo-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">أهمية الملاحظة:</label>
                      <select
                        value={noticePriority}
                        onChange={(e) => setNoticePriority(e.target.value as any)}
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none"
                      >
                        <option value="info">ملاحظة عادية ℹ️</option>
                        <option value="warning">تنبيه مهم ⚠️</option>
                        <option value="important">إشعار عاجل 🔴</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">المستلم:</label>
                      <select
                        value={noticeTargetDeviceId}
                        onChange={(e) => setNoticeTargetDeviceId(e.target.value)}
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none"
                      >
                        <option value="all">جميع المستخدمين والأجهزة 🌐</option>
                        {allCloudRequests.map((req) => (
                          <option key={`target-${req.deviceId}`} value={req.deviceId}>
                            {req.storeName || 'متجر'} ({req.deviceId})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">نص الملاحظة:</label>
                    <textarea
                      rows={3}
                      value={noticeMessage}
                      onChange={(e) => setNoticeMessage(e.target.value)}
                      placeholder="اكتب رسالتك أو ملاحظتك للمستخدمين هنا..."
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-indigo-400 resize-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSendNotice}
                    disabled={isSendingNotice}
                    className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-amber-600 hover:from-indigo-700 hover:to-amber-700 disabled:opacity-60 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSendingNotice ? 'جاري إرسال الملاحظة...' : 'إرسال الملاحظة للمستخدمين الآن 📢'}</span>
                  </button>
                </div>

                {/* Sent Notices History */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span className="text-[11px] font-bold text-slate-500">العدد: {sentNotices.length}</span>
                    <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-amber-600" />
                      <span>الملاحظات المرسلة للمستخدمين:</span>
                    </h4>
                  </div>

                  {sentNotices.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      لم تقم بإرسال أي ملاحظات للمستخدمين حتى الآن.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sentNotices.map((notice) => (
                        <div
                          key={notice.id}
                          className={`p-3 rounded-2xl border space-y-1.5 text-right ${
                            notice.priority === 'important'
                              ? 'bg-rose-50/70 border-rose-200'
                              : notice.priority === 'warning'
                                ? 'bg-amber-50/70 border-amber-200'
                                : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={deletingNoticeId === notice.id}
                              onClick={() => handleDeleteNotice(notice.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                              title="حذف الملاحظة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700">
                                {notice.targetDeviceId === 'all' ? 'الجميع 🌐' : notice.targetDeviceId}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                notice.priority === 'important'
                                  ? 'bg-rose-100 text-rose-800'
                                  : notice.priority === 'warning'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-sky-100 text-sky-800'
                              }`}>
                                {notice.priority === 'important' ? 'عاجل 🔴' : notice.priority === 'warning' ? 'تنبيه ⚠️' : 'عادي ℹ️'}
                              </span>
                              <h5 className="text-xs font-black text-slate-800">{notice.title}</h5>
                            </div>
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{notice.message}</p>
                          {notice.createdAt && (
                            <p className="text-[10px] text-slate-400 font-bold">
                              {new Date(notice.createdAt).toLocaleString('ar-SA')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 4: System Status */}
            {activeTab === 'system' && (
              <div className="space-y-3 text-right">
                <div className="p-3 bg-slate-900 text-white rounded-2xl border border-slate-800 space-y-2.5 text-xs">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                    <span className="font-mono text-emerald-400 font-bold">{CLOUD_PROJECT_ID}</span>
                    <span className="text-slate-400">مشروع Firebase الشخصي:</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                    <span className="font-mono text-indigo-300 font-bold">active & real-time</span>
                    <span className="text-slate-400">حالة الربط السحابي:</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-amber-300 font-bold">{extractUserEmail(currentUser, OWNER_EMAIL)}</span>
                    <span className="text-slate-400">المالك المصرح:</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={runDiagnostics}
                  disabled={isDiagnosing}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-black text-xs rounded-xl border border-slate-700 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Activity className={`w-4 h-4 ${isDiagnosing ? 'animate-spin' : ''}`} />
                  <span>{isDiagnosing ? 'جاري فحص الاتصال...' : 'فحص الاستجابة الحية الآن ⚡'}</span>
                </button>

                {diagResult && (
                  diagResult.success ? (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center text-xs font-bold text-emerald-800">
                      قاعدة Firebase متصلة وسريعة الاستجابة: {diagResult.latencyMs}ms ✅
                    </div>
                  ) : (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-center text-xs font-bold text-rose-800 space-y-1">
                      <p>⚠️ تعذر الاتصال بقاعدة البيانات ({diagResult.latencyMs}ms)</p>
                      {diagResult.error && <p className="text-[11px] font-mono break-all text-rose-700">{diagResult.error}</p>}
                    </div>
                  )
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <a
                    href={`https://console.firebase.google.com/project/${CLOUD_PROJECT_ID}/firestore/databases/-default-/data`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>فتح قاعدة البيانات (-default-)</span>
                  </a>
                  <a
                    href={`https://console.firebase.google.com/project/${CLOUD_PROJECT_ID}/authentication/providers`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>إعدادات دخول Google</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onSignOut();
                onClose();
              }}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>تسجيل الخروج</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-xs rounded-xl transition-colors cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
