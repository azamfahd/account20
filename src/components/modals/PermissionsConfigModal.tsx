import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  X, 
  Lock, 
  Unlock, 
  Eye, 
  EyeOff, 
  CheckSquare, 
  Square, 
  ShoppingBag, 
  Wallet, 
  Settings, 
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Users as UsersIcon,
  UserPlus,
  Vault,
  Edit2,
  Trash2,
  Power,
  LogIn,
  Copy,
  Cloud,
  Package,
  Smartphone
} from 'lucide-react';
import { Button } from '../ui/Button';
import type { AppUser, CashBox } from '../../db';
import type { CloudLinkedDevice, CloudWorkspaceJoinRequest } from '../../services/workspaceCloud';
import { getPinLockoutState, recordPinFailure, resetPinFailures, verifySaltedSecret } from '../../utils/licensing';

export interface PermissionsConfigModalProps {
  showPermissionsConfigModal: boolean;
  setShowPermissionsConfigModal: (val: boolean) => void;
  permissionsEnabled: boolean;
  updatePermissionsEnabled: (val: boolean) => Promise<void>;
  appLockEnabled?: boolean;
  updateAppLockEnabled?: (val: boolean) => Promise<void>;
  protectedActions: Record<string, boolean>;
  updateProtectedActions: (val: Record<string, boolean>) => Promise<void>;
  adminPin: string;
  updateAdminPin: (val: string) => Promise<void>;
  showNotification: (msg: string, type?: string) => void;
  isPreUnlocked?: boolean;
  appUsers?: AppUser[];
  cashBoxes?: CashBox[];
  activeUser?: AppUser | null;
  workspaceCode?: string;
  onSyncWorkspace?: () => void;
  onOpenStockTransfers?: () => void;
  onAddUser?: (payload: {
    name: string;
    username?: string;
    google_email?: string;
    role: 'admin' | 'cashier';
    pin: string;
    password?: string;
    assigned_cash_box_id: number | null;
    can_switch_cash_box: boolean;
    can_transfer_between_boxes: boolean;
    can_settle_cash_box: boolean;
    assigned_sales_ceiling?: number | null;
    assigned_remittance_ceiling?: number | null;
    offline_stock_only?: boolean;
    require_approval_for_vouchers?: boolean;
    require_approval_for_transfers?: boolean;
  }) => Promise<boolean>;
  onUpdateUser?: (id: number, updates: Partial<AppUser> & { newPin?: string; newPassword?: string }) => Promise<boolean>;
  onDeleteUser?: (id: number) => Promise<boolean>;
  onSwitchActiveUser?: (user: AppUser | null) => void;
  linkedDevices?: CloudLinkedDevice[];
  onToggleDeviceBlock?: (deviceId: string, block: boolean) => Promise<void>;
  onRemoveLinkedDevice?: (deviceId: string) => Promise<void>;
  joinRequests?: CloudWorkspaceJoinRequest[];
  onApproveJoinRequest?: (req: CloudWorkspaceJoinRequest, assignedUser: AppUser) => Promise<void>;
  onRejectJoinRequest?: (requesterUid: string) => Promise<void>;
}

export const ALL_ACTION_DEFINITIONS = [
  // 1. المبيعات وحماية شاشة الكاشير
  {
    category: 'pos',
    categoryTitle: '🛒 المبيعات وحماية الكاشير',
    items: [
      { key: 'delete_sale', label: 'إلغاء وعكس مبيعات الفاتورة (المرتجع)', desc: 'منع الكاشير من حذف أو إلغاء أو عكس الفواتير المسجلة إلا برمز المدير' },
      { key: 'debt_sale', label: 'البيع بالآجل / الدَّيْن للزبائن', desc: 'اشتراط موافقة المدير عند إجراء بيع بالآجل أو تسجيل دين على الزبون' },
      { key: 'discount_application', label: 'تطبيقات الخصم وتغيير أسعار الكاشير', desc: 'حماية إدخال خصم استثنائي أو تعديل أسعار البيع أثناء الفاتورة' }
    ]
  },
  // 2. المالية والصندوق
  {
    category: 'finance',
    categoryTitle: '💰 المالية والصندوق',
    items: [
      { key: 'cash_withdrawal', label: 'مسحوبات الصندوق والسحبيات والعهد', desc: 'تأمين تسجيل السحبيات الشخصية أو السلف أو المنصرفات الكاش' },
      { key: 'settlement', label: 'تصفية الصندوق وتسوية الوردية', desc: 'إجراء الجرد المادي وإغلاق الوردية ومطابقة النقدية' },
      { key: 'supplier_payment', label: 'تسديد الموردين والمدفوعات', desc: 'تسجيل الدفعات المالية للموردين وسداد الذمم المستحقة' },
      { key: 'customer_adjustment', label: 'تعديل وتسوية مديونيات الزبائن', desc: 'زيادة أو خصم أو تسوية أرصدة الديون للزبائن يدوياً' }
    ]
  },
  // 3. المخزون والإدارة
  {
    category: 'admin',
    categoryTitle: '⚙️ المخزون وإدارة النظام',
    items: [
      { key: 'edit_product', label: 'تعديل الأصناف وحذف المنتجات', desc: 'تعديل أسعار الشراء والبيع أو حذف السلع والكميات من المخزن' },
      { key: 'smart_import', label: 'الاستيراد الذكي بالذكاء الاصطناعي', desc: 'استيراد البيانات وفواتير الشراء تلقائياً باستخدام الذكاء الاصطناعي' },
      { key: 'analytics', label: 'الوصول للتقارير وصافي الأرباح', desc: 'رؤية الأرباح الحقيقية وإحصاءات المبيعات ورأس المال' },
      { key: 'settings', label: 'إعدادات النظام والنسخ الاحتياطي', desc: 'الوصول لإعدادات النظام العامة وتغيير العملة وتصدير النسخ' },
      { key: 'reset_database', label: 'تصفير وإعادة ضبط البيانات', desc: 'حماية تصفية ومسح بيانات قاعدة البيانات بالكامل' }
    ]
  },
  // 4. الواجهة الرئيسية والإحصائيات
  {
    category: 'dashboard_ui',
    categoryTitle: '🖥️ حماية وتخصيص الواجهة الرئيسية للإحصائيات',
    items: [
      { key: 'hide_dashboard_stats', label: 'إخفاء بطاقات الإحصائيات والأرقام المالية بالصفحة الرئيسية', desc: 'حجب وإخفاء أرقام المبيعات اليومية، أرباح الشهر، تكلفة المخزون والديون في الشاشة الرئيسية' },
      { key: 'hide_dashboard_charts', label: 'إخفاء المخططات والرسوم البيانية بالصفحة الرئيسية', desc: 'حجب إحصائيات ورسوم متابعة حركة المبيعات بالصفحة الرئيسية' },
      { key: 'hide_dashboard_alerts', label: 'إخفاء شريط تنبيهات النواقص وتواريخ الانتهاء بالصفحة الرئيسية', desc: 'حجب التنبيهات المباشرة لنواقص المخزون والسلع القريبة من الانتهاء في الشاشة الرئيسية' },
      { key: 'hide_dashboard_top_products', label: 'إخفاء الأصناف الأكثر مبيعاً ونسبة المساهمة بالصفحة الرئيسية', desc: 'حجب قائمة المنتجات الخمسة الأعلى أداءً وتحقيقاً للإيرادات بالكامل' }
    ]
  }
];

export const ACCOUNTING_PROFILES = [
  {
    id: 'standard_cashier',
    title: '🛒 كاشير قياسي (مبيعات ودرج)',
    desc: 'يبيع نقداً ويصفي صندوقه فقط؛ محمي ضد حذف الفواتير، الخصم، الآجل، ورؤية الأرباح إلا برمز المدير.',
    role: 'cashier' as const,
    canSwitchBox: false,
    canTransferBoxes: false,
    canSettleBox: true,
    offlineStockOnly: false,
    requireApprovalVouchers: true,
    requireApprovalTransfers: true,
  },
  {
    id: 'senior_accountant',
    title: '📊 محاسب رئيسي (إدارة مالية وتقارير)',
    desc: 'صلاحية التقارير والأرباح، الصناديق والتحويلات، الموردين والزبائن، والبيع الآجل؛ محمي ضد الحذف والإعدادات الحساسة.',
    role: 'cashier' as const,
    canSwitchBox: true,
    canTransferBoxes: true,
    canSettleBox: true,
    offlineStockOnly: false,
    requireApprovalVouchers: false,
    requireApprovalTransfers: false,
  },
  {
    id: 'warehouse_keeper',
    title: '📦 مسؤول مخزن وموزع (حصص أوفلاين)',
    desc: 'يدير المخزون ويبيع من حصته المسندة أوفلاين فقط دون صلاحيات نقدية واسعة أو كشف الأرباح.',
    role: 'cashier' as const,
    canSwitchBox: false,
    canTransferBoxes: false,
    canSettleBox: false,
    offlineStockOnly: true,
    requireApprovalVouchers: true,
    requireApprovalTransfers: true,
  },
  {
    id: 'sales_rep',
    title: '💼 مندوب مبيعات ميداني (سقف وعُهدة)',
    desc: 'مبيعات نقدية وآجلة ضمن سقف محدد مع صندوق عُهدة وتصفية، مع اعتماد السندات من المدير.',
    role: 'cashier' as const,
    canSwitchBox: false,
    canTransferBoxes: false,
    canSettleBox: true,
    offlineStockOnly: false,
    requireApprovalVouchers: true,
    requireApprovalTransfers: true,
  },
  {
    id: 'assistant_manager',
    title: '⭐ مدير مساعد (صلاحية تشغيلية كاملة)',
    desc: 'كامل الصلاحيات التشغيلية والمحاسبية والتقارير والإعدادات (باستثناء تصفير قاعدة البيانات).',
    role: 'admin' as const,
    canSwitchBox: true,
    canTransferBoxes: true,
    canSettleBox: true,
    offlineStockOnly: false,
    requireApprovalVouchers: false,
    requireApprovalTransfers: false,
  },
  {
    id: 'custom',
    title: '⚙️ تخصيص يدوي مخصص (حسب رغبتك)',
    desc: 'ضبط كل صلاحية وسقف واعتماد وحركة بشكل يدوي ودقيق حسب حاجة الموظف.',
    role: 'cashier' as const,
    canSwitchBox: false,
    canTransferBoxes: true,
    canSettleBox: true,
    offlineStockOnly: false,
    requireApprovalVouchers: true,
    requireApprovalTransfers: true,
  }
];

export const PermissionsConfigModal: React.FC<PermissionsConfigModalProps> = ({
  showPermissionsConfigModal,
  setShowPermissionsConfigModal,
  permissionsEnabled,
  updatePermissionsEnabled,
  appLockEnabled = false,
  updateAppLockEnabled,
  protectedActions,
  updateProtectedActions,
  adminPin,
  updateAdminPin,
  showNotification,
  isPreUnlocked = false,
  appUsers = [],
  cashBoxes = [],
  activeUser = null,
  workspaceCode,
  onSyncWorkspace,
  onOpenStockTransfers,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onSwitchActiveUser,
  linkedDevices = [],
  onToggleDeviceBlock,
  onRemoveLinkedDevice,
  joinRequests = [],
  onApproveJoinRequest,
  onRejectJoinRequest,
}) => {
  if (!showPermissionsConfigModal) return null;

  // Track unlock state
  const [isUnlocked, setIsUnlocked] = useState(isPreUnlocked || !adminPin);
  const [verifyPinInput, setVerifyPinInput] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [modalTab, setModalTab] = useState<'security' | 'users'>('security');

  // Track new PIN setup/change state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [pinChangeError, setPinChangeError] = useState('');

  // Multi-user CRUD form state
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [userName, setUserName] = useState('');
  const [userUsername, setUserUsername] = useState('');
  const [userGoogleEmail, setUserGoogleEmail] = useState('');
  const [userRole, setUserRole] = useState<'admin' | 'cashier'>('cashier');
  const [accountingProfile, setAccountingProfile] = useState<string>('standard_cashier');
  const [showDetailedPermissions, setShowDetailedPermissions] = useState<boolean>(false);
  const [userPin, setUserPin] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [assignedBoxId, setAssignedBoxId] = useState<string>('');
  const [canSwitchBox, setCanSwitchBox] = useState(false);
  const [canTransferBoxes, setCanTransferBoxes] = useState(false);
  const [canSettleBox, setCanSettleBox] = useState(true);
  const [salesCeiling, setSalesCeiling] = useState('');
  const [remittanceCeiling, setRemittanceCeiling] = useState('');
  const [offlineStockOnly, setOfflineStockOnly] = useState(false);
  const [requireApprovalVouchers, setRequireApprovalVouchers] = useState(true);
  const [requireApprovalTransfers, setRequireApprovalTransfers] = useState(true);
  const [userFormError, setUserFormError] = useState('');
  const [selectedJoinUserMap, setSelectedJoinUserMap] = useState<Record<string, number>>({});

  const handleSelectProfile = (profileId: string) => {
    setAccountingProfile(profileId);
    const found = ACCOUNTING_PROFILES.find(p => p.id === profileId);
    if (found) {
      setUserRole(found.role);
      setCanSwitchBox(found.canSwitchBox);
      setCanTransferBoxes(found.canTransferBoxes);
      setCanSettleBox(found.canSettleBox);
      setOfflineStockOnly(found.offlineStockOnly);
      setRequireApprovalVouchers(found.requireApprovalVouchers);
      setRequireApprovalTransfers(found.requireApprovalTransfers);
    }
  };

  const resetUserForm = () => {
    setEditingUserId(null);
    setUserName('');
    setUserUsername('');
    setUserGoogleEmail('');
    setAccountingProfile('standard_cashier');
    setUserRole('cashier');
    setUserPin('');
    setUserPassword('');
    setAssignedBoxId(cashBoxes[0]?.id ? String(cashBoxes[0].id) : '');
    setCanSwitchBox(false);
    setCanTransferBoxes(false);
    setCanSettleBox(true);
    setSalesCeiling('');
    setRemittanceCeiling('');
    setOfflineStockOnly(false);
    setRequireApprovalVouchers(true);
    setRequireApprovalTransfers(true);
    setUserFormError('');
  };

  useEffect(() => {
    if (isPreUnlocked || !adminPin) {
      setIsUnlocked(true);
    }
  }, [isPreUnlocked, adminPin]);

  useEffect(() => {
    if (showPermissionsConfigModal && !assignedBoxId && cashBoxes.length > 0) {
      setAssignedBoxId(String(cashBoxes[0].id ?? ''));
    }
  }, [showPermissionsConfigModal, cashBoxes]);

  const verifyPinMatches = async (inputPin: string, storedPinHashOrPlain: string): Promise<boolean> => {
    return verifySaltedSecret(inputPin, storedPinHashOrPlain);
  };

  const handleVerifyCurrentPin = async () => {
    if (!verifyPinInput.trim()) {
      setVerifyError('الرجاء إدخال الرمز الحالي أولاً');
      return;
    }
    const lockState = getPinLockoutState('admin_pin');
    if (lockState.isLockedOut) {
      setVerifyError(`⏳ تم إيقاف التحقق مؤقتاً لكثرة المحاولات. انتظر ${lockState.remainingSeconds} ثانية.`);
      return;
    }
    const isCorrect = await verifyPinMatches(verifyPinInput, adminPin);
    if (isCorrect) {
      resetPinFailures('admin_pin');
      setIsUnlocked(true);
      setVerifyError('');
      showNotification('🔓 تم التحقق من الهوية بنجاح وفك قفل لوحة الصلاحيات!', 'success');
    } else {
      const nextLock = recordPinFailure('admin_pin');
      setVerifyPinInput('');
      setVerifyError(
        nextLock.isLockedOut
          ? `⛔ محاولات خاطئة متكررة! تم القفل لمدة ${nextLock.remainingSeconds} ثانية.`
          : '❌ رمز الأمان المدخل غير صحيح! يرجى المحاولة مرة أخرى.'
      );
    }
  };

  const handleSaveNewPin = async () => {
    setPinChangeError('');
    if (!newPin || !newPin.trim()) {
      setPinChangeError('الرجاء إدخال الرمز / كلمة السر الجديدة');
      return;
    }
    if (newPin.trim().length < 4) {
      setPinChangeError('يجب أن تتكون كلمة السر من 4 خانات على الأقل');
      return;
    }
    if (newPin !== confirmPin) {
      setPinChangeError('رمز المرور وتأكيده غير متطابقين');
      return;
    }

    await updateAdminPin(newPin.trim());
    setNewPin('');
    setConfirmPin('');
    showNotification('🔑 تم حفظ وتحديث رمز / كلمة سر المدير الجديدة بنجاح!', 'success');
  };

  const handleSelectAll = (select: boolean) => {
    const updated = { ...protectedActions };
    ALL_ACTION_DEFINITIONS.forEach(cat => {
      cat.items.forEach(item => {
        updated[item.key] = select;
      });
    });
    updateProtectedActions(updated);
    showNotification(select ? 'تم تفعيل الحماية لجميع الإجراءات 🔒' : 'تم إلغاء تحديد كافة الإجراءات 🔓');
  };

  const totalProtectedCount = Object.values(protectedActions).filter(Boolean).length;
  const totalAvailableCount = ALL_ACTION_DEFINITIONS.reduce((acc, cat) => acc + cat.items.length, 0);

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-3 sm:p-4 backdrop-blur-md overflow-y-auto">
      <motion.div 
        initial={{ scale: 0.94, opacity: 0, y: 20 }} 
        animate={{ scale: 1, opacity: 1, y: 0 }} 
        exit={{ scale: 0.94, opacity: 0, y: 20 }}
        className="bg-white text-slate-800 w-full max-w-lg rounded-3xl overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.35)] border border-slate-100 text-right flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="bg-slate-900 p-4 sm:p-5 text-white flex justify-between items-center relative shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-800 rounded-2xl border border-slate-700">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black">إدارة أمان النظام وصلاحيات الكاشير</h3>
                {permissionsEnabled ? (
                  <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-emerald-500/30">
                    محمي ومقيد 🔒
                  </span>
                ) : (
                  <span className="bg-slate-700 text-slate-300 text-[10px] font-black px-2 py-0.5 rounded-full">
                    مفتوح (معطل) 🔓
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">تحديد العمليات التي تطلب رمز مرور المدير وحمايتها</p>
            </div>
          </div>
          <button 
            onClick={() => setShowPermissionsConfigModal(false)}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs Bar when unlocked */}
        {isUnlocked && onAddUser && (
          <div className="px-4 sm:px-6 pt-3 pb-2 bg-slate-50 border-b border-slate-100 flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setModalTab('security')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                modalTab === 'security'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>الصلاحيات والأمان</span>
            </button>
            <button
              type="button"
              onClick={() => setModalTab('users')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                modalTab === 'users'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <UsersIcon className="w-3.5 h-3.5" />
              <span>المستخدمون والصناديق ({appUsers.length})</span>
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
          {!isUnlocked ? (
            /* Lock Screen */
            <div className="space-y-4 py-6 text-center">
              <div className="w-16 h-16 bg-slate-100 text-slate-750 rounded-full flex items-center justify-center mx-auto text-3xl border border-slate-200 shadow-inner">
                🔒
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-black text-slate-800">التحقق من رمز المدير مطلوب</h4>
                <p className="text-xs text-slate-500 leading-relaxed px-4">
                  تم تفعيل نظام حماية الكاشير مسبقاً. للوصول لتعديل الصلاحيات وتعيين الأمان، يرجى إدخال رمز المدير الحالي.
                </p>
              </div>

              <div className="space-y-3 max-w-xs mx-auto pt-2">
                <input 
                  type="password"
                  maxLength={32}
                  value={verifyPinInput}
                  onChange={(e) => {
                    setVerifyPinInput(e.target.value);
                    if (verifyError) setVerifyError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleVerifyCurrentPin();
                    }
                  }}
                  placeholder="أدخل الرمز السرّي أو كلمة السر..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-center text-sm font-black font-mono focus:outline-none focus:ring-2 focus:ring-slate-700"
                />
                {verifyError && (
                  <p className="text-xs text-rose-600 font-extrabold">{verifyError}</p>
                )}
                
                <Button 
                  onClick={handleVerifyCurrentPin}
                  className="w-full bg-slate-800 hover:bg-slate-900 text-white font-extrabold py-3 text-xs rounded-2xl transition-all cursor-pointer shadow-md"
                >
                  تأكيد الرمز وفك القفل 🔓
                </Button>
              </div>
            </div>
          ) : modalTab === 'users' && onAddUser ? (
            <div className="space-y-4">
              {/* Active Session User Card */}
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black text-indigo-600 block">الجلسة النشطة حالياً:</span>
                  <span className="text-xs font-black text-slate-800">
                    {activeUser ? `${activeUser.name} (${activeUser.role === 'admin' ? 'مدير' : 'كاشير'})` : 'المدير العام (صلاحية كاملة على كل الصناديق)'}
                  </span>
                </div>
                {activeUser && onSwitchActiveUser && (
                  <button
                    type="button"
                    onClick={() => onSwitchActiveUser(null)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black rounded-xl cursor-pointer transition-colors"
                  >
                    العودة للمدير العام
                  </button>
                )}
              </div>

              {/* Users List */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-black text-slate-700">قائمة المستخدمين وصناديقهم المخصصة</h4>
                {appUsers.length === 0 ? (
                  <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-5 text-center text-xs text-slate-500 font-bold">
                    لم يتم إنشاء مستخدمين فرعيين بعد. أضف كاشيراً أو موظفاً بالأسفل وخصص له صندوقاً ورمز دخول خاصاً.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {appUsers.map(u => {
                      const boxName = u.assigned_cash_box_id
                        ? cashBoxes.find(b => b.id === u.assigned_cash_box_id)?.name || `صندوق #${u.assigned_cash_box_id}`
                        : 'جميع الصناديق';
                      const isCurrent = activeUser?.id === u.id;
                      return (
                        <div
                          key={`app-user-row-${u.id}`}
                          className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                            !u.is_active
                              ? 'bg-slate-50 border-slate-200 opacity-65'
                              : isCurrent
                              ? 'bg-emerald-50/70 border-emerald-300'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-black text-slate-800">{u.name}</span>
                              <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${
                                u.role === 'admin'
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}>
                                {u.role === 'admin' ? 'مدير' : 'كاشير'}
                              </span>
                              <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
                                <Vault className="w-2.5 h-2.5 text-indigo-600" />
                                {boxName}
                              </span>
                              {u.username && (
                                <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                                  @{u.username}
                                </span>
                              )}
                              {isCurrent && (
                                <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                                  نشط الآن
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5 text-[9px] font-bold text-slate-500">
                              <span>{u.can_switch_cash_box ? '✓ تبديل الصناديق' : '🔒 مقيد بصندوقه'}</span>
                              <span>•</span>
                              <span>{u.can_transfer_between_boxes !== false ? '✓ تحويل نقدي' : '✕ بلا تحويل'}</span>
                              {u.assigned_sales_ceiling != null && (
                                <>
                                  <span>•</span>
                                  <span className="text-indigo-600">سقف البيع: {u.assigned_sales_ceiling}</span>
                                </>
                              )}
                              {u.offline_stock_only && (
                                <>
                                  <span>•</span>
                                  <span className="text-amber-700">📦 بيع من الحصة فقط</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {u.is_active && onSwitchActiveUser && !isCurrent && (
                              <button
                                type="button"
                                onClick={() => onSwitchActiveUser(u)}
                                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer"
                                title="الدخول بهذا المستخدم فوراً"
                              >
                                <LogIn className="w-3 h-3" />
                                <span>تفعيل</span>
                              </button>
                            )}
                            {workspaceCode && u.username && (
                              <button
                                type="button"
                                onClick={() => {
                                  const msg = `بيانات الارتباط السحابي بمساحة العمل:\nرمز المساحة: ${workspaceCode}\nاسم المستخدم: ${u.username}\nكلمة المرور / الرمز: (استخدم كلمة المرور المخصصة لك من المدير)`;
                                  navigator.clipboard.writeText(msg);
                                  showNotification('📋 تم نسخ بيانات دخول الموظف لإرسالها له!', 'success');
                                }}
                                className="p-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl border border-sky-200 cursor-pointer"
                                title="نسخ بيانات الربط السحابي للموظف"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUserId(u.id ?? null);
                                setUserName(u.name);
                                setUserUsername(u.username || '');
                                setUserGoogleEmail(u.google_email || '');
                                setUserRole(u.role);
                                setUserPin('');
                                setUserPassword('');
                                setAssignedBoxId(u.assigned_cash_box_id ? String(u.assigned_cash_box_id) : '');
                                setCanSwitchBox(Boolean(u.can_switch_cash_box));
                                setCanTransferBoxes(u.can_transfer_between_boxes !== false);
                                setCanSettleBox(u.can_settle_cash_box !== false);
                                setSalesCeiling(u.assigned_sales_ceiling != null ? String(u.assigned_sales_ceiling) : '');
                                setRemittanceCeiling(u.assigned_remittance_ceiling != null ? String(u.assigned_remittance_ceiling) : '');
                                setOfflineStockOnly(Boolean(u.offline_stock_only));
                                setRequireApprovalVouchers(u.require_approval_for_vouchers !== false);
                                setRequireApprovalTransfers(u.require_approval_for_transfers !== false);
                                setUserFormError('');
                              }}
                              className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 rounded-xl border border-slate-200 cursor-pointer"
                              title="تعديل"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {onUpdateUser && u.id !== undefined && (
                              <button
                                type="button"
                                onClick={() => onUpdateUser(u.id!, { is_active: !u.is_active })}
                                className={`p-1.5 rounded-xl border cursor-pointer ${
                                  u.is_active
                                    ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                }`}
                                title={u.is_active ? 'تعطيل الحساب' : 'تنشيط الحساب'}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {onDeleteUser && u.id !== undefined && (
                              <button
                                type="button"
                                onClick={() => onDeleteUser(u.id!)}
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl border border-rose-200 cursor-pointer"
                                title="حذف المستخدم"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {(workspaceCode || onSyncWorkspace || onOpenStockTransfers) && (
                <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-right">
                    <span className="text-[10px] font-black text-sky-700 block">
                      {workspaceCode ? `رمز مساحة العمل للموظفين: ${workspaceCode}` : 'مساحة العمل السحابية والحصص'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold">
                      {workspaceCode
                        ? 'بعد إضافة الموظف وتخصيص صندوقه وحصته اضغط مزامنة لربط جهازه فوراً'
                        : 'اضغط على زر «الربط بمساحة العمل وتوليد الكود» لتفعيل العمل المشترك والمزامنة'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {onOpenStockTransfers && (
                      <button
                        type="button"
                        onClick={onOpenStockTransfers}
                        className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>حصص البضاعة</span>
                      </button>
                    )}
                    {onSyncWorkspace && (
                      <button
                        type="button"
                        onClick={onSyncWorkspace}
                        className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-[10px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Cloud className="w-3.5 h-3.5" />
                        <span>{workspaceCode ? 'مزامنة للسحابة' : 'الربط بمساحة العمل وتوليد الكود'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {workspaceCode && (
                <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-indigo-600" />
                      <h4 className="text-xs font-black text-slate-800">
                        أجهزة الفروع والموظفين المرتبطة ({linkedDevices.length})
                      </h4>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">تحكم سحابي فوري</span>
                  </div>

                  {linkedDevices.length === 0 ? (
                    <p className="text-[11px] text-slate-500 font-bold bg-slate-50 p-3 rounded-xl border border-dashed border-slate-200 text-center">
                      لم يرتبط أي جهاز موظف أو فرع حتى الآن. أرسل للموظف كود المساحة ({workspaceCode}) واسم المستخدم وكلمة المرور الخاصة به.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {linkedDevices.map((dev) => (
                        <div
                          key={dev.deviceId}
                          className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                            dev.isBlocked
                              ? 'bg-rose-50/70 border-rose-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="space-y-0.5 text-right">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-black text-slate-800">{dev.displayName}</span>
                              <span className="text-[9px] font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 px-1.5 py-0.5 rounded-full">
                                @{dev.username}
                              </span>
                              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                                dev.isBlocked
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}>
                                {dev.isBlocked ? 'موقوف / مجمد 🔒' : 'متصل ومفعّل 🟢'}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 font-bold">
                              الصندوق: {dev.assignedCashBoxName || 'غير محدد'} • جهاز: <span className="font-mono">{dev.deviceId.slice(-8)}</span>
                              {dev.lastSeenAt ? ` • آخر نشاط: ${new Date(dev.lastSeenAt).toLocaleDateString('ar-SA')}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {onToggleDeviceBlock && (
                              <button
                                type="button"
                                onClick={() => onToggleDeviceBlock(dev.deviceId, !dev.isBlocked)}
                                className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black border cursor-pointer ${
                                  dev.isBlocked
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                                }`}
                              >
                                {dev.isBlocked ? 'إعادة تفعيل ✓' : 'تجميد / إيقاف 🔒'}
                              </button>
                            )}
                            {onRemoveLinkedDevice && (
                              <button
                                type="button"
                                onClick={() => onRemoveLinkedDevice(dev.deviceId)}
                                className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl cursor-pointer"
                                title="إزالة الجهاز من السجل"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Add / Edit User Form */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setUserFormError('');
                  if (!userName.trim()) {
                    setUserFormError('يرجى إدخال اسم المستخدم');
                    return;
                  }
                  if (editingUserId === null && userPin.trim().length < 2 && userPassword.trim().length < 4) {
                    setUserFormError('يرجى إدخال رمز دخول (PIN) أو كلمة مرور من 4 خانات للمستخدم الجديد');
                    return;
                  }
                  const parsedBoxId = assignedBoxId ? Number(assignedBoxId) : null;
                  const parsedSalesCeiling = salesCeiling.trim() ? Number(salesCeiling) : null;
                  const parsedRemittanceCeiling = remittanceCeiling.trim() ? Number(remittanceCeiling) : null;

                  if (editingUserId !== null && onUpdateUser) {
                    const ok = await onUpdateUser(editingUserId, {
                      name: userName.trim(),
                      username: userUsername.trim() ? userUsername.trim().toLowerCase() : undefined,
                      google_email: userGoogleEmail.trim() ? userGoogleEmail.trim().toLowerCase() : undefined,
                      role: userRole,
                      assigned_cash_box_id: parsedBoxId,
                      can_switch_cash_box: userRole === 'admin' ? true : canSwitchBox,
                      can_transfer_between_boxes: userRole === 'admin' ? true : canTransferBoxes,
                      can_settle_cash_box: userRole === 'admin' ? true : canSettleBox,
                      assigned_sales_ceiling: userRole === 'admin' ? null : parsedSalesCeiling,
                      assigned_remittance_ceiling: userRole === 'admin' ? null : parsedRemittanceCeiling,
                      offline_stock_only: userRole === 'admin' ? false : offlineStockOnly,
                      require_approval_for_vouchers: userRole === 'admin' ? false : requireApprovalVouchers,
                      require_approval_for_transfers: userRole === 'admin' ? false : requireApprovalTransfers,
                      ...(userPin.trim() ? { newPin: userPin.trim() } : {}),
                      ...(userPassword.trim() ? { newPassword: userPassword.trim() } : {}),
                    });
                    if (ok) resetUserForm();
                  } else {
                    const resolvedPin = userPin.trim() || userPassword.trim();
                    const ok = await onAddUser({
                      name: userName.trim(),
                      username: userUsername.trim() ? userUsername.trim().toLowerCase() : undefined,
                      google_email: userGoogleEmail.trim() ? userGoogleEmail.trim().toLowerCase() : undefined,
                      role: userRole,
                      pin: resolvedPin,
                      password: userPassword.trim() || resolvedPin,
                      assigned_cash_box_id: parsedBoxId,
                      can_switch_cash_box: userRole === 'admin' ? true : canSwitchBox,
                      can_transfer_between_boxes: userRole === 'admin' ? true : canTransferBoxes,
                      can_settle_cash_box: userRole === 'admin' ? true : canSettleBox,
                      assigned_sales_ceiling: userRole === 'admin' ? null : parsedSalesCeiling,
                      assigned_remittance_ceiling: userRole === 'admin' ? null : parsedRemittanceCeiling,
                      offline_stock_only: userRole === 'admin' ? false : offlineStockOnly,
                      require_approval_for_vouchers: userRole === 'admin' ? false : requireApprovalVouchers,
                      require_approval_for_transfers: userRole === 'admin' ? false : requireApprovalTransfers,
                    });
                    if (ok) resetUserForm();
                  }
                }}
                className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3"
              >
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-indigo-600" />
                    {editingUserId ? 'تعديل بيانات وصلاحية المستخدم' : 'إضافة مستخدم وتخصيص صندوقه وحصته'}
                  </h4>
                  {editingUserId && (
                    <button
                      type="button"
                      onClick={resetUserForm}
                      className="text-[10px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      إلغاء التعديل
                    </button>
                  )}
                </div>

                {workspaceCode && joinRequests.filter((r) => r.status === 'pending').length > 0 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                    <span className="text-[11px] font-black text-amber-900 block">
                      طلبات ربط أجهزة بانتظار موافقتك ({joinRequests.filter((r) => r.status === 'pending').length})
                    </span>
                    {joinRequests
                      .filter((r) => r.status === 'pending')
                      .map((req) => {
                        const matched = appUsers.find(
                          (u) => u.id && req.requestedUsername && (u.username || '').toLowerCase() === req.requestedUsername.toLowerCase()
                        );
                        const selectedId = selectedJoinUserMap[req.requesterUid] ?? matched?.id ?? appUsers[0]?.id;
                        const assignedUser = appUsers.find((u) => u.id === selectedId);
                        return (
                          <div key={req.requesterUid} className="p-2 bg-white rounded-lg border border-amber-200 space-y-1.5 text-[10px]">
                            <div className="font-bold text-slate-800">
                              {req.requesterName || req.requestedUsername} ({req.requesterEmail || req.deviceId.slice(-6)})
                            </div>
                            <div className="flex gap-1.5">
                              <select
                                value={selectedId ?? ''}
                                onChange={(e) => setSelectedJoinUserMap((prev) => ({ ...prev, [req.requesterUid]: Number(e.target.value) }))}
                                className="flex-1 p-1.5 bg-slate-50 border border-slate-200 rounded-lg font-bold"
                              >
                                {appUsers.map((u) => (
                                  <option key={u.id} value={u.id}>{u.name}</option>
                                ))}
                              </select>
                              {onApproveJoinRequest && assignedUser && (
                                <button
                                  type="button"
                                  onClick={() => onApproveJoinRequest(req, assignedUser)}
                                  className="px-2 py-1 bg-emerald-600 text-white font-black rounded-lg cursor-pointer"
                                >
                                  اعتماد ✓
                                </button>
                              )}
                              {onRejectJoinRequest && (
                                <button
                                  type="button"
                                  onClick={() => onRejectJoinRequest(req.requesterUid)}
                                  className="px-2 py-1 bg-rose-100 text-rose-700 font-black rounded-lg cursor-pointer"
                                >
                                  رفض
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">اسم المستخدم / الكاشير *</label>
                    <input
                      type="text"
                      value={userName}
                      onChange={e => setUserName(e.target.value)}
                      placeholder="مثال: أحمد - موزع قطاع 1"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">اسم الدخول السحابي (Username)</label>
                    <input
                      type="text"
                      value={userUsername}
                      onChange={e => setUserUsername(e.target.value)}
                      placeholder="مثال: ahmad_1"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-left dir-ltr focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-black text-slate-600 block">بريد Google للربط الفوري (اختياري)</label>
                    <input
                      type="email"
                      value={userGoogleEmail}
                      onChange={e => setUserGoogleEmail(e.target.value)}
                      placeholder="employee@gmail.com"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-left dir-ltr focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-black text-slate-600 block">الدور الوظيفي والأدوار المحاسبية الجاهزة</label>
                      {accountingProfile !== 'custom' && (
                        <button
                          type="button"
                          onClick={() => setAccountingProfile('custom')}
                          className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200 cursor-pointer"
                        >
                          ⚙️ تخصيص صلاحية محددة على ما ترغب
                        </button>
                      )}
                    </div>
                    <select
                      value={accountingProfile}
                      onChange={e => handleSelectProfile(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {ACCOUNTING_PROFILES.map(prof => (
                        <option key={`acc-prof-${prof.id}`} value={prof.id}>
                          {prof.title}
                        </option>
                      ))}
                    </select>
                    {accountingProfile && (
                      <p className="text-[10px] text-slate-500 font-bold mt-1 px-1">
                        {ACCOUNTING_PROFILES.find(p => p.id === accountingProfile)?.desc}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">الصندوق المخصص للمستخدم</label>
                    <select
                      value={assignedBoxId}
                      onChange={e => setAssignedBoxId(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">كل الصناديق (بدون تقييد لصندوق واحد)</option>
                      {cashBoxes.filter(b => b.is_active !== false).map(box => (
                        <option key={`usr-box-${box.id}`} value={box.id}>
                          {box.name} {box.is_default ? '(رئيسي)' : '(فرعي)'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">
                      {editingUserId ? 'رمز دخول PIN جديد (اتركه فارغاً للإبقاء)' : 'رمز الدخول السريع (PIN)'}
                    </label>
                    <input
                      type="password"
                      maxLength={32}
                      value={userPin}
                      onChange={e => setUserPin(e.target.value)}
                      placeholder="مثال: 2244"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-black text-center focus:outline-none focus:ring-2 focus:ring-indigo-500 dir-ltr"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-600 block">
                      {editingUserId ? 'كلمة مرور سحابية جديدة (اختياري)' : 'كلمة المرور للربط السحابي'}
                    </label>
                    <input
                      type="password"
                      maxLength={48}
                      value={userPassword}
                      onChange={e => setUserPassword(e.target.value)}
                      placeholder="تُحفظ مشفرة بتجزئة مملّحة"
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-black text-center focus:outline-none focus:ring-2 focus:ring-indigo-500 dir-ltr"
                    />
                  </div>
                </div>

                {userRole === 'cashier' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowDetailedPermissions(!showDetailedPermissions)}
                      className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-xl text-xs font-black flex items-center justify-between transition-all cursor-pointer border border-slate-200"
                    >
                      <span className="flex items-center gap-1.5">
                        <span>⚙️ تخصيص الصلاحيات التفصيلية (حسب قالب: {ACCOUNTING_PROFILES.find(p => p.id === accountingProfile)?.title || 'كاشير قياسي'})</span>
                      </span>
                      <span className="text-[10px] bg-white px-2 py-0.5 rounded-lg border border-slate-200 font-mono">
                        {showDetailedPermissions ? 'إخفاء ▲' : 'إظهار 🔽'}
                      </span>
                    </button>

                    {showDetailedPermissions && (
                      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-3 text-[11px] font-bold text-slate-700">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-2 border-b border-slate-100">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-600 block">سقف البيع الأقصى للدورة (اختياري)</label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={salesCeiling}
                              onChange={e => setSalesCeiling(e.target.value)}
                              placeholder="بلا سقف"
                              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-600 block">سقف التوريد / عهدة الصندوق (اختياري)</label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={remittanceCeiling}
                              onChange={e => setRemittanceCeiling(e.target.value)}
                              placeholder="بلا سقف"
                              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="flex items-center gap-2 cursor-pointer hover:text-indigo-700">
                            <input
                              type="checkbox"
                              checked={offlineStockOnly}
                              onChange={e => setOfflineStockOnly(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 w-4 h-4"
                            />
                            <span>📦 دعم البيع أوفلاين من الحصة المخزنية المسندة للموزع فقط</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer hover:text-indigo-700">
                            <input
                              type="checkbox"
                              checked={requireApprovalVouchers}
                              onChange={e => setRequireApprovalVouchers(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 w-4 h-4"
                            />
                            <span>⏳ السندات (القبض والصرف) تتطلب اعتماد المدير قبل الترحيل</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer hover:text-indigo-700">
                            <input
                              type="checkbox"
                              checked={requireApprovalTransfers}
                              onChange={e => setRequireApprovalTransfers(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 w-4 h-4"
                            />
                            <span>⏳ التحويلات المالية والمخزنية تتطلب اعتماد المدير قبل التنفيذ</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer hover:text-indigo-700">
                            <input
                              type="checkbox"
                              checked={canSwitchBox}
                              onChange={e => setCanSwitchBox(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 w-4 h-4"
                            />
                            <span>السماح بالتبديل والاطلاع على باقي الصناديق الأخرى</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer hover:text-indigo-700">
                            <input
                              type="checkbox"
                              checked={canTransferBoxes}
                              onChange={e => setCanTransferBoxes(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 w-4 h-4"
                            />
                            <span>السماح بإجراء تحويل نقدي من صندوقه إلى صندوق آخر</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer hover:text-indigo-700">
                            <input
                              type="checkbox"
                              checked={canSettleBox}
                              onChange={e => setCanSettleBox(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 w-4 h-4"
                            />
                            <span>السماح له بتسوية وتصفية صندوقه المخصص مباشرة</span>
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {userFormError && (
                  <div className="flex items-center gap-1.5 text-rose-600 bg-rose-50 p-2 rounded-xl border border-rose-200 text-[10px] font-bold">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{userFormError}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs py-2.5 rounded-xl cursor-pointer"
                >
                  {editingUserId ? 'حفظ تعديلات المستخدم ✓' : 'إنشاء المستخدم وربط الصندوق +'}
                </Button>
              </form>
            </div>
          ) : (
            <>
              {/* Dual Independent Security Master Toggles */}
              <div className="space-y-3">
                {/* 1. App Lock Screen Master Switch */}
                <div className="bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-xl shrink-0 ${appLockEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        <Lock className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black block text-slate-800">قفل البرنامج عند الفتح (تسجيل الدخول) 🔒</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${appLockEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                            {appLockEnabled ? 'مفعّل' : 'معطل'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block">إظهار واجهة القفل وطلب الرمز فور فتح وتشغيل البرنامج أو عند الضغط على زر القفل</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (updateAppLockEnabled) {
                          updateAppLockEnabled(!appLockEnabled);
                        }
                      }}
                      className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none cursor-pointer shrink-0 ${
                        appLockEnabled ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                      title={appLockEnabled ? 'تعطيل قفل البرنامج' : 'تفعيل قفل البرنامج'}
                    >
                      <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${
                        appLockEnabled ? '-translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>

                {/* 2. Cashier Permissions & Protection Switch */}
                <div className="bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-xl shrink-0 ${permissionsEnabled ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'}`}>
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black block text-slate-800">صلاحيات وحماية الكاشير أثناء العمل 🛡️</span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${permissionsEnabled ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'}`}>
                            {permissionsEnabled ? 'مفعّلة' : 'معطلة'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block">مطالبة الكاشير برمز المرور قبل تنفيذ الحركات الحساسة (حذف، خصم، سحب، أرباح)</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => updatePermissionsEnabled(!permissionsEnabled)}
                      className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none cursor-pointer shrink-0 ${
                        permissionsEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                      }`}
                      title={permissionsEnabled ? 'تعطيل حماية الكاشير' : 'تفعيل حماية الكاشير'}
                    >
                      <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${
                        permissionsEnabled ? '-translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Protected Actions Checklist */}
              {permissionsEnabled ? (
                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <h4 className="text-xs font-black text-slate-800">تخصيص الحركات والإجراءات المحمية</h4>
                      <p className="text-[10px] text-slate-400">محمية حالياً: <span className="font-bold text-indigo-600">{totalProtectedCount}</span> من <span className="font-bold">{totalAvailableCount}</span> إجراء</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectAll(true)}
                        className="text-[10px] font-black text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg border border-indigo-200 transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <CheckSquare className="w-3 h-3" />
                        تحديد الكل
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectAll(false)}
                        className="text-[10px] font-black text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg border border-slate-200 transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <Square className="w-3 h-3" />
                        إلغاء الكل
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {ALL_ACTION_DEFINITIONS.map((catGroup) => (
                      <div key={`cat-group-${catGroup.category}`} className="space-y-2">
                        <h5 className="text-[11px] font-black text-slate-600 bg-slate-100/70 px-3 py-1.5 rounded-xl border border-slate-200/60 flex items-center gap-1.5">
                          {catGroup.categoryTitle}
                        </h5>

                        <div className="grid grid-cols-1 gap-2">
                          {catGroup.items.map((item) => {
                            const isChecked = protectedActions[item.key] || false;
                            return (
                              <label
                                key={`perm-${item.key}`}
                                className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                                  isChecked 
                                    ? 'bg-indigo-50/40 border-indigo-200 shadow-2xs' 
                                    : 'bg-white border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <input 
                                  type="checkbox" 
                                  checked={isChecked}
                                  onChange={(e) => {
                                    const updated = { ...protectedActions, [item.key]: e.target.checked };
                                    updateProtectedActions(updated);
                                  }}
                                  className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                                />
                                <div className="flex-1 text-right">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={`text-xs font-black block ${isChecked ? 'text-indigo-950' : 'text-slate-800'}`}>
                                      {item.label}
                                    </span>
                                    {isChecked && (
                                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/80 flex items-center gap-0.5 shrink-0 shadow-2xs">
                                        <Lock className="w-2.5 h-2.5 text-indigo-600" />
                                        <span>محمي 🔒</span>
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-slate-500 block mt-0.5 leading-snug">
                                    {item.desc}
                                  </span>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-amber-50/60 border border-amber-200/80 p-3 rounded-2xl flex items-center gap-2.5 text-right">
                  <div className="p-1.5 bg-amber-100 rounded-xl text-amber-700 shrink-0">
                    <Unlock className="w-4 h-4" />
                  </div>
                  <div className="text-[11px] text-amber-800 leading-snug">
                    <span className="font-black block">صلاحيات الكاشير معطلة حالياً:</span>
                    <span>يمكن للكاشير تنفيذ عمليات البيع، الخصم، الحذف، وتصفح الأرباح بدون المطالبة برمز المرور. {appLockEnabled ? 'قفل البرنامج عند الفتح ما زال مفعّلاً ومحمياً.' : ''}</span>
                  </div>
                </div>
              )}

              {/* PIN Management Section (Always Accessible) */}
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-200/60 pb-2">
                  <KeyRound className="w-4 h-4 text-slate-700" />
                  <div>
                    <h4 className="text-xs font-black text-slate-800">إدارة وتغيير رمز أمان المدير</h4>
                    <p className="text-[10px] text-slate-500">
                      الحالة: <span className="font-extrabold text-slate-700">{adminPin ? 'رمز المرور نشط 🔒' : 'لم يتم تعيين رمز بعد (يستخدم الرمز الافتراضي 1234) ⚠️'}</span>
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-600 block">الرمز / كلمة السر الجديدة (أحرف وأرقام):</label>
                      <div className="relative">
                        <input 
                          type={showPasswordText ? "text" : "password"} 
                          maxLength={32}
                          value={newPin}
                          onChange={(e) => {
                            setNewPin(e.target.value);
                            if (pinChangeError) setPinChangeError('');
                          }}
                          placeholder="أدخل كلمة السر أو الرمز..." 
                          className="w-full p-2.5 pl-9 bg-white border border-slate-200 rounded-xl text-center text-xs font-black font-mono focus:outline-none focus:ring-2 focus:ring-slate-700 dir-ltr"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswordText(!showPasswordText)}
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPasswordText ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-600 block">تأكيد كلمة السر الجديدة:</label>
                      <input 
                        type={showPasswordText ? "text" : "password"} 
                        maxLength={32}
                        value={confirmPin}
                        onChange={(e) => {
                          setConfirmPin(e.target.value);
                          if (pinChangeError) setPinChangeError('');
                        }}
                        placeholder="إعادة إدخال الرمز أو كلمة السر..." 
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-center text-xs font-black font-mono focus:outline-none focus:ring-2 focus:ring-slate-700 dir-ltr"
                      />
                    </div>
                  </div>

                  {pinChangeError && (
                    <div className="flex items-center gap-1.5 text-rose-600 bg-rose-50 p-2 rounded-xl border border-rose-200 text-[10px] font-bold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{pinChangeError}</span>
                    </div>
                  )}

                  <Button 
                    onClick={handleSaveNewPin}
                    className="w-full bg-slate-800 hover:bg-slate-900 text-white font-extrabold py-2.5 text-xs rounded-xl transition-all cursor-pointer shadow-xs"
                  >
                    حفظ وتأكيد رمز المرور الجديد 🔐
                  </Button>
                  
                  {adminPin && (
                    <button 
                      type="button"
                      onClick={async () => {
                        await updateAdminPin('');
                        await updatePermissionsEnabled(false);
                        if (updateAppLockEnabled) await updateAppLockEnabled(false);
                        showNotification('🔓 تم إيقاف نظام الحماية وإلغاء رمز المدير بالكامل', 'success');
                        setNewPin('');
                        setConfirmPin('');
                      }}
                      className="w-full bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 font-extrabold py-2 text-xs rounded-xl border border-rose-200 transition-all cursor-pointer text-center"
                    >
                      تعطيل نظام الأمان وإلغاء الرمز 🔓
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
          <Button 
            onClick={() => setShowPermissionsConfigModal(false)}
            className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-black px-6 py-2.5 rounded-xl cursor-pointer"
          >
            إغلاق وحفظ 
          </Button>
        </div>
      </motion.div>
    </div>
  );
};
