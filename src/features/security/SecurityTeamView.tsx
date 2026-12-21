import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Unlock,
  KeyRound,
  AlertCircle,
  CheckSquare,
  Square,
  Eye,
  EyeOff,
  Users as UsersIcon,
  UserPlus,
  Vault,
  Trash2,
  Edit2,
  Power,
  LogIn,
  Cloud,
  Smartphone,
  Package,
  Copy,
  ChevronRight,
  ChevronDown,
  Sliders,
  Check,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import type { AppUser, CashBox } from '../../db';
import type { CloudLinkedDevice, CloudWorkspaceJoinRequest } from '../../services/workspaceCloud';
import {
  ACCOUNTING_ROLE_TEMPLATES,
  ALL_PERMISSION_KEYS,
  UNIFIED_PERMISSION_GROUPS,
  countAllowedPermissions,
  getRoleTemplateById,
  resolveUserPermissionsMap,
  type AccountingRoleTemplateId,
  type ActionPermissionKey,
} from '../../utils/permissions';

export type SecurityCenterTab = 'team' | 'permissions' | 'security' | 'cloud';

export interface SecurityTeamViewProps {
  onBack: () => void;
  initialTab?: SecurityCenterTab;
  appLockEnabled: boolean;
  updateAppLockEnabled: (val: boolean) => Promise<void>;
  onLockScreenNow?: () => void;
  adminPin: string;
  updateAdminPin: (pin: string) => Promise<void>;
  updatePermissionsEnabled: (val: boolean) => Promise<void>;
  showNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
  appUsers: AppUser[];
  cashBoxes: CashBox[];
  activeUser: AppUser | null;
  workspaceCode?: string;
  onSyncWorkspace?: () => Promise<void>;
  onOpenStockTransfers?: () => void;
  onAddUser: (userData: {
    name: string;
    username?: string;
    google_email?: string;
    role: 'admin' | 'cashier';
    role_template?: AccountingRoleTemplateId;
    action_permissions?: Record<string, boolean>;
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
  onUpdateUser: (
    id: number,
    updates: Partial<AppUser> & { newPin?: string; newPassword?: string }
  ) => Promise<boolean>;
  onDeleteUser: (id: number) => Promise<boolean>;
  onSwitchActiveUser: (user: AppUser | null) => void;
  linkedDevices?: CloudLinkedDevice[];
  onToggleDeviceBlock?: (deviceId: string, block: boolean) => Promise<void>;
  onRemoveLinkedDevice?: (deviceId: string) => Promise<void>;
  joinRequests?: CloudWorkspaceJoinRequest[];
  onApproveJoinRequest?: (req: CloudWorkspaceJoinRequest, assignedUser: AppUser) => Promise<void>;
  onRejectJoinRequest?: (requesterUid: string) => Promise<void>;
  legacyProtectedActions?: Record<string, boolean>;
  legacyPermissionsEnabled?: boolean;
}

export const SecurityTeamView: React.FC<SecurityTeamViewProps> = ({
  onBack,
  initialTab = 'team',
  appLockEnabled,
  updateAppLockEnabled,
  onLockScreenNow,
  adminPin,
  updateAdminPin,
  updatePermissionsEnabled,
  showNotification,
  appUsers,
  cashBoxes,
  activeUser,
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
  legacyProtectedActions,
  legacyPermissionsEnabled,
}) => {
  const [activeTab, setActiveTab] = useState<SecurityCenterTab>(initialTab);

  // PIN change state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [pinChangeError, setPinChangeError] = useState('');

  // Unified User & Permissions Form State
  const defaultTemplate = getRoleTemplateById('standard_cashier');
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [userName, setUserName] = useState('');
  const [userUsername, setUserUsername] = useState('');
  const [userGoogleEmail, setUserGoogleEmail] = useState('');
  const [roleTemplate, setRoleTemplate] = useState<AccountingRoleTemplateId>('standard_cashier');
  const [userRole, setUserRole] = useState<'admin' | 'cashier'>(defaultTemplate.baseRole);
  const [actionPermissions, setActionPermissions] = useState<Record<ActionPermissionKey, boolean>>({
    ...defaultTemplate.permissions,
  });
  const [userPin, setUserPin] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [assignedBoxId, setAssignedBoxId] = useState<string>(
    cashBoxes[0]?.id ? String(cashBoxes[0].id) : ''
  );
  const [salesCeiling, setSalesCeiling] = useState('');
  const [remittanceCeiling, setRemittanceCeiling] = useState('');
  const [offlineStockOnly, setOfflineStockOnly] = useState(false);
  const [userFormError, setUserFormError] = useState('');
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [selectedJoinUserMap, setSelectedJoinUserMap] = useState<Record<string, number>>({});
  const [processingJoinUid, setProcessingJoinUid] = useState<string | null>(null);
  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState(false);
  const [isPermissionsSectionOpen, setIsPermissionsSectionOpen] = useState(false);
  const [openPermissionGroups, setOpenPermissionGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!assignedBoxId && cashBoxes.length > 0) {
      setAssignedBoxId(String(cashBoxes[0].id ?? ''));
    }
  }, [cashBoxes, assignedBoxId]);

  const resetUserForm = (targetTemplate: AccountingRoleTemplateId = 'standard_cashier') => {
    const tpl = getRoleTemplateById(targetTemplate);
    setEditingUserId(null);
    setUserName('');
    setUserUsername('');
    setUserGoogleEmail('');
    setRoleTemplate(targetTemplate);
    setUserRole(tpl.baseRole);
    setActionPermissions({ ...tpl.permissions });
    setUserPin('');
    setUserPassword('');
    setAssignedBoxId(cashBoxes[0]?.id ? String(cashBoxes[0].id) : '');
    setSalesCeiling('');
    setRemittanceCeiling('');
    setOfflineStockOnly(tpl.offlineStockOnly);
    setUserFormError('');
  };

  const loadUserIntoForm = (u: AppUser) => {
    const resolvedMap = resolveUserPermissionsMap(
      u,
      legacyProtectedActions,
      legacyPermissionsEnabled
    );
    const tplId: AccountingRoleTemplateId =
      u.role_template || (u.role === 'admin' ? 'assistant_manager' : 'standard_cashier');
    setEditingUserId(u.id ?? null);
    setUserName(u.name);
    setUserUsername(u.username || '');
    setUserGoogleEmail(u.google_email || '');
    setRoleTemplate(tplId);
    setUserRole(u.role);
    setActionPermissions({ ...resolvedMap });
    setUserPin('');
    setUserPassword('');
    setAssignedBoxId(u.assigned_cash_box_id ? String(u.assigned_cash_box_id) : '');
    setSalesCeiling(u.assigned_sales_ceiling != null ? String(u.assigned_sales_ceiling) : '');
    setRemittanceCeiling(
      u.assigned_remittance_ceiling != null ? String(u.assigned_remittance_ceiling) : ''
    );
    setOfflineStockOnly(Boolean(u.offline_stock_only));
    setUserFormError('');
    setActiveTab('permissions');
  };

  const handleSelectRoleTemplate = (tplId: AccountingRoleTemplateId) => {
    setRoleTemplate(tplId);
    const tpl = getRoleTemplateById(tplId);
    setUserRole(tpl.baseRole);
    if (tplId !== 'custom') {
      setActionPermissions({ ...tpl.permissions });
      setOfflineStockOnly(tpl.offlineStockOnly);
    }
    setIsTemplateDropdownOpen(false);
  };

  const togglePermissionGroup = (category: string) => {
    setOpenPermissionGroups((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const handleTogglePermissionKey = (key: ActionPermissionKey, checked: boolean) => {
    setActionPermissions((prev) => ({
      ...prev,
      [key]: checked,
    }));
    if (roleTemplate !== 'custom') {
      setRoleTemplate('custom');
      setUserRole('cashier');
    }
  };

  const handleSetAllPermissions = (allowed: boolean) => {
    const next = {} as Record<ActionPermissionKey, boolean>;
    for (const k of ALL_PERMISSION_KEYS) {
      next[k] = allowed;
    }
    setActionPermissions(next);
    setRoleTemplate('custom');
    setUserRole('cashier');
  };

  const handleSaveUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError('');

    if (!userName.trim()) {
      setUserFormError('يرجى إدخال اسم الموظف / المستخدم');
      return;
    }
    const cleanPin = userPin.trim();
    const cleanPwd = userPassword.trim();
    if (editingUserId === null) {
      if (cleanPin.length < 4 && cleanPwd.length < 4) {
        setUserFormError('يرجى إدخال رمز دخول سريع (PIN) أو كلمة مرور من 4 خانات على الأقل للموظف الجديد');
        return;
      }
      if (cleanPin.length > 0 && cleanPin.length < 4) {
        setUserFormError('رمز الدخول السريع (PIN) يجب أن يتكون من 4 خانات على الأقل');
        return;
      }
      if (cleanPwd.length > 0 && cleanPwd.length < 4) {
        setUserFormError('كلمة المرور السحابية يجب أن تتكون من 4 خانات على الأقل');
        return;
      }
    } else {
      if (cleanPin.length > 0 && cleanPin.length < 4) {
        setUserFormError('رمز الدخول الجديد يجب أن يتكون من 4 خانات على الأقل');
        return;
      }
      if (cleanPwd.length > 0 && cleanPwd.length < 4) {
        setUserFormError('كلمة المرور الجديدة يجب أن تتكون من 4 خانات على الأقل');
        return;
      }
    }

    const parsedBoxId = assignedBoxId ? Number(assignedBoxId) : null;
    const parsedSalesCeiling = salesCeiling.trim() ? Number(salesCeiling) : null;
    const parsedRemittanceCeiling = remittanceCeiling.trim()
      ? Number(remittanceCeiling)
      : null;

    // Derive role cleanly: only Assistant Manager template retains admin role
    const derivedRole: 'admin' | 'cashier' =
      roleTemplate === 'assistant_manager' ? 'admin' : 'cashier';
    const canSwitchCashBox = Boolean(actionPermissions.switch_cash_box);
    const canTransferBetweenBoxes = Boolean(actionPermissions.transfer_between_boxes);
    const canSettleCashBox = Boolean(actionPermissions.settlement);
    const requireApprovalVouchers = !actionPermissions.direct_vouchers;
    const requireApprovalTransfers = !actionPermissions.direct_transfers;

    setIsSavingUser(true);
    try {
      if (editingUserId !== null) {
        const ok = await onUpdateUser(editingUserId, {
          name: userName.trim(),
          username: userUsername.trim() ? userUsername.trim().toLowerCase() : undefined,
          google_email: userGoogleEmail.trim() ? userGoogleEmail.trim().toLowerCase() : undefined,
          role: derivedRole,
          role_template: roleTemplate,
          action_permissions: { ...actionPermissions },
          assigned_cash_box_id: parsedBoxId,
          can_switch_cash_box: derivedRole === 'admin' ? true : canSwitchCashBox,
          can_transfer_between_boxes:
            derivedRole === 'admin' ? true : canTransferBetweenBoxes,
          can_settle_cash_box: derivedRole === 'admin' ? true : canSettleCashBox,
          assigned_sales_ceiling:
            derivedRole === 'admin' ? null : parsedSalesCeiling,
          assigned_remittance_ceiling:
            derivedRole === 'admin' ? null : parsedRemittanceCeiling,
          offline_stock_only: derivedRole === 'admin' ? false : offlineStockOnly,
          require_approval_for_vouchers:
            derivedRole === 'admin' ? false : requireApprovalVouchers,
          require_approval_for_transfers:
            derivedRole === 'admin' ? false : requireApprovalTransfers,
          ...(userPin.trim() ? { newPin: userPin.trim() } : {}),
          ...(userPassword.trim() ? { newPassword: userPassword.trim() } : {}),
        });
        if (ok) {
          resetUserForm();
          setActiveTab('team');
        }
      } else {
        const resolvedPin = userPin.trim() || userPassword.trim();
        const ok = await onAddUser({
          name: userName.trim(),
          username: userUsername.trim() ? userUsername.trim().toLowerCase() : undefined,
          google_email: userGoogleEmail.trim() ? userGoogleEmail.trim().toLowerCase() : undefined,
          role: derivedRole,
          role_template: roleTemplate,
          action_permissions: { ...actionPermissions },
          pin: resolvedPin,
          password: userPassword.trim() || resolvedPin,
          assigned_cash_box_id: parsedBoxId,
          can_switch_cash_box: derivedRole === 'admin' ? true : canSwitchCashBox,
          can_transfer_between_boxes:
            derivedRole === 'admin' ? true : canTransferBetweenBoxes,
          can_settle_cash_box: derivedRole === 'admin' ? true : canSettleCashBox,
          assigned_sales_ceiling:
            derivedRole === 'admin' ? null : parsedSalesCeiling,
          assigned_remittance_ceiling:
            derivedRole === 'admin' ? null : parsedRemittanceCeiling,
          offline_stock_only: derivedRole === 'admin' ? false : offlineStockOnly,
          require_approval_for_vouchers:
            derivedRole === 'admin' ? false : requireApprovalVouchers,
          require_approval_for_transfers:
            derivedRole === 'admin' ? false : requireApprovalTransfers,
        });
        if (ok) {
          resetUserForm();
          setActiveTab('team');
        }
      }
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleSaveNewPin = async () => {
    setPinChangeError('');
    if (!newPin || !newPin.trim()) {
      setPinChangeError('الرجاء إدخال الرمز / كلمة السر الجديدة');
      return;
    }
    if (newPin.trim().length < 4) {
      setPinChangeError('يجب أن تتكون كلمة السر أو الرمز من 4 خانات على الأقل');
      return;
    }
    if (newPin !== confirmPin) {
      setPinChangeError('رمز المرور وتأكيده غير متطابقين');
      return;
    }

    await updateAdminPin(newPin.trim());
    if (!legacyPermissionsEnabled) {
      await updatePermissionsEnabled(true);
    }
    setNewPin('');
    setConfirmPin('');
    showNotification('🔑 تم حفظ وتحديث رمز المدير العام وتفعيل الحماية بنجاح!', 'success');
  };

  const allowedCount = countAllowedPermissions(actionPermissions);
  const totalPermissionsCount = ALL_PERMISSION_KEYS.length;

  return (
    <div className="space-y-4 sm:space-y-5 pb-12" dir="rtl">
      {/* Top Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-4 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-2xl border border-slate-700 transition-colors cursor-pointer shrink-0"
            aria-label="العودة"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-black tracking-tight">
                مركز الأمان والفريق والصلاحيات
              </h1>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                نظام صلاحيات موحّد
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-bold mt-0.5">
              إدارة الموظفين، القوالب المحاسبية، الصناديق المخصصة، وقفل الشاشة في مكان واحد
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="bg-slate-800/90 border border-slate-700 rounded-2xl px-3 py-1.5 flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                activeUser ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
            <span className="text-[11px] font-black text-slate-200">
              {activeUser
                ? `${activeUser.name} (${getRoleTemplateById(activeUser.role_template).shortTitle})`
                : 'المدير العام (صلاحية كاملة)'}
            </span>
          </div>
          {onLockScreenNow && (
            <button
              type="button"
              onClick={onLockScreenNow}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>قفل الآن</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Tab Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'team'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UsersIcon className="w-4 h-4 shrink-0" />
          <span className="truncate">الفريق والأدوار ({appUsers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('permissions')}
          className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'permissions'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sliders className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {editingUserId ? 'تعديل صلاحية الموظف' : 'الصلاحيات والقوالب'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'security'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span className="truncate">الأمان وقفل الشاشة</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cloud')}
          className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'cloud'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Cloud className="w-4 h-4 shrink-0" />
          <span className="truncate">الربط السحابي ({linkedDevices.length})</span>
          {joinRequests.filter((r) => r.status === 'pending').length > 0 && (
            <span className="px-1.5 py-0.5 bg-amber-500 text-white rounded-full text-[9px] font-black animate-pulse">
              {joinRequests.filter((r) => r.status === 'pending').length}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: TEAM & ROLES */}
      {activeTab === 'team' && (
        <div className="space-y-4">
          {/* Active Session Banner */}
          <Card className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-black text-indigo-700 block">
                الجلسة النشطة على هذا الجهاز حالياً
              </span>
              <p className="text-sm font-black text-slate-900">
                {activeUser
                  ? `${activeUser.name} — ${getRoleTemplateById(activeUser.role_template).title}`
                  : 'المدير العام (المالك — صلاحية كاملة على جميع الشاشات والصناديق)'}
              </p>
              <p className="text-[11px] font-bold text-slate-600">
                {activeUser
                  ? 'أي حركة خارج صلاحيات هذا الموظف تطلب رمز المدير العام للسماح المؤقت دون إنهاء جلسته.'
                  : 'عند العمل بجهاز واحد بدون تسجيل دخول موظف، لا توجد أي قيود مزعجة وتبقى صلاحياتك مفتوحة بالكامل.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeUser && (
                <Button
                  type="button"
                  onClick={() => onSwitchActiveUser(null)}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer"
                >
                  العودة لوضع المدير العام
                </Button>
              )}
              <Button
                type="button"
                onClick={() => {
                  resetUserForm('standard_cashier');
                  setActiveTab('permissions');
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>إضافة موظف جديد</span>
              </Button>
            </div>
          </Card>

          {/* Users List */}
          <Card className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h2 className="text-sm font-black text-slate-900">
                  فريق العمل والصناديق المخصصة ({appUsers.length})
                </h2>
                <p className="text-[11px] text-slate-500 font-bold">
                  لكل مستخدم دوره المحاسبي وصلاحياته الدقيقة وصندوقه المرتبط به
                </p>
              </div>
            </div>

            {appUsers.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6 text-center space-y-3">
                <UsersIcon className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-black text-slate-700">
                    لم يتم إضافة موظفين أو كاشيرات بعد
                  </p>
                  <p className="text-xs font-bold text-slate-500 max-w-md mx-auto">
                    أنت تعمل حالياً كمدير عام بصلاحية كاملة. إذا أردت إضافة كاشير أو محاسب أو مسؤول مخزن وتخصيص صندوق وصلاحيات لكل شخص، اضغط على زر الإضافة.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    resetUserForm('standard_cashier');
                    setActiveTab('permissions');
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black px-4 py-2.5 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>إضافة أول موظف وتعيين صلاحياته</span>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {appUsers.map((u) => {
                  const boxName = u.assigned_cash_box_id
                    ? cashBoxes.find((b) => b.id === u.assigned_cash_box_id)?.name ||
                      `صندوق #${u.assigned_cash_box_id}`
                    : 'جميع الصناديق';
                  const isCurrent = activeUser?.id === u.id;
                  const tpl = getRoleTemplateById(
                    u.role_template ||
                      (u.role === 'admin' ? 'assistant_manager' : 'standard_cashier')
                  );
                  const resolvedMap = resolveUserPermissionsMap(
                    u,
                    legacyProtectedActions,
                    legacyPermissionsEnabled
                  );
                  const userAllowedCount = countAllowedPermissions(resolvedMap);

                  return (
                    <div
                      key={`team-user-${u.id}`}
                      className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-all ${
                        !u.is_active
                          ? 'bg-slate-50 border-slate-200 opacity-65'
                          : isCurrent
                          ? 'bg-emerald-50/70 border-emerald-300 shadow-2xs'
                          : 'bg-white border-slate-200 hover:border-indigo-200'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-black text-slate-900">{u.name}</span>
                          <span
                            className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                              u.role === 'admin'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {tpl.shortTitle}
                          </span>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
                            <Vault className="w-3 h-3 text-indigo-600" />
                            {boxName}
                          </span>
                          {u.username && (
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                              @{u.username}
                            </span>
                          )}
                          {u.google_email && (
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {u.google_email}
                            </span>
                          )}
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                            {userAllowedCount}/{totalPermissionsCount} صلاحية
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                              نشط الآن
                            </span>
                          )}
                          {!u.is_active && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white">
                              معطّل
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 text-[10px] font-bold text-slate-500">
                          <span>
                            {resolvedMap.switch_cash_box
                              ? '✓ تبديل الصناديق'
                              : '🔒 مقيد بصندوقه'}
                          </span>
                          <span>•</span>
                          <span>
                            {resolvedMap.analytics
                              ? '✓ يرى التقارير والأرباح'
                              : '🔒 الأرباح محمية'}
                          </span>
                          <span>•</span>
                          <span>
                            {resolvedMap.delete_sale
                              ? '✓ إلغاء فواتير'
                              : '🔒 الحذف محمي'}
                          </span>
                          {u.assigned_sales_ceiling != null && (
                            <>
                              <span>•</span>
                              <span className="text-indigo-700">
                                سقف البيع: {u.assigned_sales_ceiling}
                              </span>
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

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {u.is_active && !isCurrent && (
                          <button
                            type="button"
                            onClick={() => onSwitchActiveUser(u)}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            <span>تفعيل الجلسة</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => loadUserIntoForm(u)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>تعديل الصلاحيات</span>
                        </button>
                        {workspaceCode && u.username && (
                          <button
                            type="button"
                            onClick={() => {
                              const msg = `بيانات الارتباط السحابي بمساحة العمل:\nرمز المساحة: ${workspaceCode}\nاسم المستخدم: ${u.username}\nكلمة المرور / الرمز: (استخدم كلمة المرور المخصصة لك من المدير)`;
                              navigator.clipboard.writeText(msg);
                              showNotification('📋 تم نسخ بيانات دخول الموظف لإرسالها له!', 'success');
                            }}
                            className="p-2 bg-sky-50 hover:bg-sky-100 text-sky-700 rounded-xl border border-sky-200 cursor-pointer"
                            title="نسخ بيانات الربط السحابي للموظف"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {u.id !== undefined && (
                          <button
                            type="button"
                            onClick={() => onUpdateUser(u.id!, { is_active: !u.is_active })}
                            className={`p-2 rounded-xl border cursor-pointer ${
                              u.is_active
                                ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            }`}
                            title={u.is_active ? 'تعطيل الحساب' : 'تنشيط الحساب'}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {u.id !== undefined && (
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u.id!)}
                            className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl border border-rose-200 cursor-pointer"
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
          </Card>
        </div>
      )}

      {/* TAB 2: UNIFIED PERMISSIONS & ACCOUNTING ROLE TEMPLATES */}
      {activeTab === 'permissions' && (
        <form onSubmit={handleSaveUserSubmit} className="space-y-4">
          {/* Form Header + Quick Edit Indicator */}
          <Card className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900">
                    {editingUserId
                      ? `تعديل بيانات وصلاحيات: ${userName}`
                      : 'إضافة موظف جديد وتحديد دوره وصلاحياته الموحدة'}
                  </h2>
                  <p className="text-[11px] text-slate-500 font-bold">
                    اختر قالباً محاسبياً جاهزاً أو خصّص كل صلاحية وصندوق في نفس الشاشة
                  </p>
                </div>
              </div>
              {editingUserId && (
                <button
                  type="button"
                  onClick={() => resetUserForm()}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black cursor-pointer"
                >
                  إلغاء التعديل (إضافة جديد)
                </button>
              )}
            </div>

            {/* Basic Info + Cashbox + Ceilings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-700 block">
                  اسم الموظف / الكاشير *
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="مثال: أحمد - كاشير الصباح"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-700 block">
                  اسم الدخول السحابي (Username)
                </label>
                <input
                  type="text"
                  value={userUsername}
                  onChange={(e) => setUserUsername(e.target.value)}
                  placeholder="مثال: ahmad_1"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-left dir-ltr focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-700 block">
                  بريد Google للربط الفوري (اختياري)
                </label>
                <input
                  type="email"
                  value={userGoogleEmail}
                  onChange={(e) => setUserGoogleEmail(e.target.value)}
                  placeholder="employee@gmail.com"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-left dir-ltr focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-700 block">
                  الصندوق المخصص للموظف
                </label>
                <select
                  value={assignedBoxId}
                  onChange={(e) => setAssignedBoxId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">كل الصناديق (بدون تقييد لصندوق واحد)</option>
                  {cashBoxes
                    .filter((b) => b.is_active !== false)
                    .map((box) => (
                      <option key={`perm-box-${box.id}`} value={box.id}>
                        {box.name} {box.is_default ? '(رئيسي)' : '(فرعي)'}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-700 block">
                  {editingUserId ? 'رمز دخول PIN جديد (اختياري)' : 'رمز الدخول السريع (PIN) *'}
                </label>
                <input
                  type="password"
                  maxLength={32}
                  value={userPin}
                  onChange={(e) => setUserPin(e.target.value)}
                  placeholder="مثال: 2244"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-black text-center focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 dir-ltr"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-700 block">
                  {editingUserId ? 'كلمة مرور سحابية جديدة (اختياري)' : 'كلمة المرور للربط السحابي'}
                </label>
                <input
                  type="password"
                  maxLength={48}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="تُحفظ مشفرة بأمان"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-black text-center focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 dir-ltr"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-600 block">
                    سقف المبيعات
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={salesCeiling}
                    onChange={(e) => setSalesCeiling(e.target.value)}
                    placeholder="بلا سقف"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-600 block">
                    سقف العهدة
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={remittanceCeiling}
                    onChange={(e) => setRemittanceCeiling(e.target.value)}
                    placeholder="بلا سقف"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 bg-amber-50/70 border border-amber-200/80 p-2.5 rounded-xl text-xs font-bold text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={offlineStockOnly}
                onChange={(e) => setOfflineStockOnly(e.target.checked)}
                className="rounded border-amber-300 text-indigo-600 w-4 h-4"
              />
              <span>📦 تقييد الموظف بالبيع أوفلاين من الحصة المخزنية المسندة إليه فقط</span>
            </label>
          </Card>

          {/* Accounting Role Templates Dropdown Selector */}
          <Card className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  1. اختر القالب المحاسبي الجاهز للدور الوظيفي
                </h3>
                <p className="text-[11px] text-slate-500 font-bold">
                  يضبط تلقائياً جميع صلاحيات الكاشير والتقارير والصناديق؛ أو خصص أي بند يدوياً بالأسفل
                </p>
              </div>
              <span className="text-[11px] font-black px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200">
                المسموح: {allowedCount} من {totalPermissionsCount}
              </span>
            </div>

            {(() => {
              const activeTpl = getRoleTemplateById(roleTemplate);
              return (
                <div className="space-y-2">
                  <button
                    type="button"
                    data-testid="role_template_dropdown_button"
                    onClick={() => setIsTemplateDropdownOpen((prev) => !prev)}
                    aria-expanded={isTemplateDropdownOpen}
                    className={`w-full p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isTemplateDropdownOpen
                        ? 'bg-indigo-50/90 border-indigo-400 ring-2 ring-indigo-500/20'
                        : 'bg-slate-50/80 border-slate-200 hover:bg-white hover:border-indigo-300'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black text-indigo-950">
                          {activeTpl.title}
                        </span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                          {activeTpl.baseRole === 'admin' ? 'صلاحية إدارية' : 'دور تشغيلي'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-bold leading-snug line-clamp-2">
                        {activeTpl.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="hidden sm:inline text-[10px] font-black text-indigo-700">
                        {isTemplateDropdownOpen ? 'إغلاق القائمة' : 'تغيير القالب'}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-indigo-600 transition-transform duration-200 ${
                          isTemplateDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {isTemplateDropdownOpen && (
                    <div className="rounded-2xl border border-indigo-200/90 bg-slate-50/70 p-2 space-y-1.5 shadow-sm">
                      {ACCOUNTING_ROLE_TEMPLATES.map((tpl) => {
                        const isSelected = roleTemplate === tpl.id;
                        return (
                          <button
                            key={`tpl-card-${tpl.id}`}
                            type="button"
                            onClick={() => handleSelectRoleTemplate(tpl.id)}
                            className={`w-full p-3 rounded-xl border text-right transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                              isSelected
                                ? 'bg-indigo-50 border-indigo-400 shadow-2xs'
                                : 'bg-white border-slate-200/80 hover:border-indigo-200 hover:bg-indigo-50/30'
                            }`}
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <span
                                className={`text-xs font-black block ${
                                  isSelected ? 'text-indigo-950' : 'text-slate-800'
                                }`}
                              >
                                {tpl.title}
                              </span>
                              <p className="text-[10px] text-slate-500 font-bold leading-snug">
                                {tpl.desc}
                              </p>
                            </div>
                            {isSelected && (
                              <span className="p-1 rounded-full bg-indigo-600 text-white shrink-0 mt-0.5">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </Card>

          {/* Unified 20-Permission Collapsible Dropdown Matrix */}
          <Card className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-white space-y-3">
            <button
              type="button"
              data-testid="detailed_permissions_dropdown_button"
              onClick={() => setIsPermissionsSectionOpen((prev) => !prev)}
              aria-expanded={isPermissionsSectionOpen}
              className={`w-full p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-center justify-between gap-3 ${
                isPermissionsSectionOpen
                  ? 'bg-indigo-50/70 border-indigo-300'
                  : 'bg-slate-50/80 border-slate-200 hover:bg-white hover:border-indigo-200'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900">
                    2. تخصيص الصلاحيات التفصيلية ({roleTemplate === 'custom' ? 'وضع مخصص ✍️' : `حسب قالب: ${getRoleTemplateById(roleTemplate).shortTitle}`})
                  </h3>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {allowedCount} / {totalPermissionsCount} مسموح
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-bold">
                  أي صلاحية غير محددة تظهر للموظف مقفلة 🔒 مع إمكانية فتحها مؤقتاً برمز المدير العام
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="hidden sm:inline text-[11px] font-black text-indigo-700">
                  {isPermissionsSectionOpen ? 'إخفاء القائمة' : 'عرض الصلاحيات'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-indigo-600 transition-transform duration-200 ${
                    isPermissionsSectionOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {isPermissionsSectionOpen && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 p-2.5 rounded-2xl border border-slate-200/80">
                  <span className="text-[11px] font-black text-slate-600 px-1">
                    إجراءات سريعة على الصلاحيات:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSetAllPermissions(true)}
                      className="text-[10px] font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1 cursor-pointer"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>السماح بالكل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAllPermissions(false)}
                      className="text-[10px] font-black text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-xl border border-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>تقييد الكل</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectRoleTemplate('standard_cashier')}
                      className="text-[10px] font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-xl border border-indigo-200 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>افتراضي الكاشير</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {UNIFIED_PERMISSION_GROUPS.map((group) => {
                    const isGroupOpen = Boolean(openPermissionGroups[group.category]);
                    const groupAllowedCount = group.items.filter((i) =>
                      Boolean(actionPermissions[i.key])
                    ).length;
                    return (
                      <div
                        key={`perm-grp-${group.category}`}
                        className="rounded-2xl border border-slate-200/90 bg-slate-50/70 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => togglePermissionGroup(group.category)}
                          aria-expanded={isGroupOpen}
                          className={`w-full px-3.5 py-3 flex items-center justify-between gap-2 text-right cursor-pointer transition-colors ${
                            isGroupOpen ? 'bg-white border-b border-slate-200/80' : 'hover:bg-white/80'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-black text-slate-800 truncate">
                              {group.categoryTitle}
                            </span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full border shrink-0 ${
                                groupAllowedCount === group.items.length
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : groupAllowedCount === 0
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              }`}
                            >
                              {groupAllowedCount} / {group.items.length}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                              isGroupOpen ? 'rotate-180 text-indigo-600' : ''
                            }`}
                          />
                        </button>

                        {isGroupOpen && (
                          <div className="p-3 space-y-2">
                            {group.items.map((item) => {
                              const isAllowed = Boolean(actionPermissions[item.key]);
                              return (
                                <label
                                  key={`u-perm-${item.key}`}
                                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                                    isAllowed
                                      ? 'bg-white border-emerald-200 shadow-2xs'
                                      : 'bg-slate-100/60 border-slate-200/80 hover:bg-white'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isAllowed}
                                    onChange={(e) =>
                                      handleTogglePermissionKey(item.key, e.target.checked)
                                    }
                                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer shrink-0"
                                  />
                                  <div className="flex-1 text-right min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <span
                                        className={`text-xs font-black ${
                                          isAllowed ? 'text-slate-900' : 'text-slate-600'
                                        }`}
                                      >
                                        {item.label}
                                      </span>
                                      <span
                                        className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border shrink-0 flex items-center gap-0.5 ${
                                          isAllowed
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : 'bg-amber-50 text-amber-800 border-amber-200'
                                        }`}
                                      >
                                        {isAllowed ? (
                                          <>
                                            <Check className="w-2.5 h-2.5" />
                                            <span>مسموح</span>
                                          </>
                                        ) : (
                                          <>
                                            <Lock className="w-2.5 h-2.5" />
                                            <span>برمز المدير</span>
                                          </>
                                        )}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 font-bold mt-0.5 leading-snug">
                                      {item.desc}
                                    </p>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {userFormError && (
              <div className="flex items-center gap-2 text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-200 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{userFormError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="submit"
                disabled={isSavingUser}
                className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs px-6 py-3 rounded-2xl cursor-pointer shadow-sm"
              >
                {isSavingUser
                  ? 'جاري الحفظ...'
                  : editingUserId
                  ? 'حفظ تعديلات الموظف والصلاحيات ✓'
                  : 'إنشاء الموظف وحفظ الصلاحيات +'}
              </Button>
              {editingUserId && (
                <button
                  type="button"
                  onClick={() => {
                    resetUserForm();
                    setActiveTab('team');
                  }}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs rounded-2xl cursor-pointer"
                >
                  إلغاء والعودة للفريق
                </button>
              )}
            </div>
          </Card>
        </form>
      )}

      {/* TAB 3: DEVICE SECURITY & APP LOCK */}
      {activeTab === 'security' && (
        <div className="space-y-4">
          {/* Single-device clarity card */}
          <Card className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex items-start gap-3">
            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xs sm:text-sm font-black text-emerald-950">
                وضع الجهاز الواحد للمالك بدون تعقيد
              </h3>
              <p className="text-[11px] font-bold text-emerald-800 leading-relaxed">
                عندما تعمل على جهازك الخاص كمالك بدون تسجيل دخول موظف، تكون جميع شاشات وأرقام البرنامج مفتوحة لك بالكامل. وإذا أردت حماية البرنامج عند ترك الهاتف أو في المحل، فعّل «قفل البرنامج عند الفتح» بالأسفل.
              </p>
            </div>
          </Card>

          {/* App Lock Screen Master Switch */}
          <Card className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-white space-y-3">
            <div className="flex justify-between items-center gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-2xl shrink-0 ${
                    appLockEnabled
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-slate-900">
                      قفل البرنامج عند الفتح (شاشة تسجيل الدخول)
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        appLockEnabled
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {appLockEnabled ? 'مفعّل 🔒' : 'معطل'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-bold block mt-0.5">
                    يُظهر شاشة القفل لطلب رمز المدير أو رمز الموظف فور تشغيل التطبيق أو عند الضغط على زر القفل
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => updateAppLockEnabled(!appLockEnabled)}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-300 focus:outline-none cursor-pointer shrink-0 ${
                  appLockEnabled ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
                title={appLockEnabled ? 'تعطيل قفل البرنامج' : 'تفعيل قفل البرنامج'}
              >
                <div
                  className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${
                    appLockEnabled ? '-translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </Card>

          {/* General Manager Security PIN Card */}
          <Card className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-white space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="p-2 bg-slate-100 text-slate-700 rounded-xl">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  رمز الأمان للمدير العام (والسماح المؤقت للموظفين)
                </h3>
                <p className="text-[11px] text-slate-500 font-bold">
                  الحالة:{' '}
                  <span className="font-black text-slate-800">
                    {adminPin
                      ? 'رمز المرور نشط 🔒 (يُستخدم لفتح الإعدادات والسماح المؤقت)'
                      : 'لم يتم تعيين رمز مدير بعد (اضبطه الآن لتفعيل الحماية الكاملة) ⚠️'}
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-700 block">
                  الرمز / كلمة السر الجديدة:
                </label>
                <div className="relative">
                  <input
                    type={showPasswordText ? 'text' : 'password'}
                    maxLength={32}
                    value={newPin}
                    onChange={(e) => {
                      setNewPin(e.target.value);
                      if (pinChangeError) setPinChangeError('');
                    }}
                    placeholder="أدخل كلمة السر أو الرمز..."
                    className="w-full p-2.5 pl-9 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs font-black font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-700 dir-ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText(!showPasswordText)}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPasswordText ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-black text-slate-700 block">
                  تأكيد كلمة السر الجديدة:
                </label>
                <input
                  type={showPasswordText ? 'text' : 'password'}
                  maxLength={32}
                  value={confirmPin}
                  onChange={(e) => {
                    setConfirmPin(e.target.value);
                    if (pinChangeError) setPinChangeError('');
                  }}
                  placeholder="إعادة إدخال الرمز..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs font-black font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-700 dir-ltr"
                />
              </div>
            </div>

            {pinChangeError && (
              <div className="flex items-center gap-1.5 text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pinChangeError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="button"
                onClick={handleSaveNewPin}
                className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-black py-2.5 text-xs rounded-xl cursor-pointer"
              >
                حفظ وتأكيد رمز المدير العام 🔐
              </Button>
              {adminPin && (
                <button
                  type="button"
                  onClick={async () => {
                    await updateAdminPin('');
                    await updatePermissionsEnabled(false);
                    await updateAppLockEnabled(false);
                    showNotification(
                      '🔓 تم إيقاف قفل البرنامج وإلغاء رمز المدير العام بالكامل',
                      'success'
                    );
                    setNewPin('');
                    setConfirmPin('');
                  }}
                  className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-black text-xs rounded-xl border border-rose-200 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>إلغاء الرمز والقفل</span>
                </button>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: CLOUD LINKING & CONNECTED DEVICES */}
      {activeTab === 'cloud' && (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5 rounded-3xl border border-sky-200 bg-sky-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-[11px] font-black text-sky-800 block">
                {workspaceCode
                  ? `كود مساحة العمل السحابية للفروع والموظفين: ${workspaceCode}`
                  : 'المزامنة السحابية للفروع والموظفين'}
              </span>
              <p className="text-[11px] text-slate-600 font-bold">
                {workspaceCode
                  ? 'بعد إضافة الموظف وتحديد صلاحياته وصندوقه اضغط مزامنة لرفع الصلاحيات المحدثة إلى أجهزة الفروع فوراً.'
                  : 'اضغط على زر «الربط بمساحة العمل وتوليد الكود» لتفعيل العمل المشترك والمزامنة السحابية وربط أجهزة الموظفين.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenStockTransfers && (
                <button
                  type="button"
                  onClick={onOpenStockTransfers}
                  className="px-3 py-2 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Package className="w-4 h-4" />
                  <span>حصص البضاعة</span>
                </button>
              )}
              {onSyncWorkspace && (
                <button
                  type="button"
                  disabled={isSyncingCloud}
                  onClick={async () => {
                    setIsSyncingCloud(true);
                    try {
                      await onSyncWorkspace();
                    } finally {
                      setIsSyncingCloud(false);
                    }
                  }}
                  className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Cloud className="w-4 h-4" />
                  <span>
                    {workspaceCode
                      ? (isSyncingCloud ? 'جاري المزامنة...' : 'مزامنة الصلاحيات للسحابة')
                      : (isSyncingCloud ? 'جاري الربط والتوليد...' : 'الربط بمساحة العمل وتوليد الكود')}
                  </span>
                </button>
              )}
            </div>
          </Card>

          {workspaceCode && joinRequests.filter((r) => r.status === 'pending').length > 0 && (
            <Card className="p-4 sm:p-5 rounded-3xl border border-amber-300 bg-amber-50/70 space-y-3">
              <div className="flex items-center justify-between border-b border-amber-200/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-amber-700" />
                  <h3 className="text-sm font-black text-amber-950">
                    طلبات ربط أجهزة الموظفين بانتظار موافقتك ({joinRequests.filter((r) => r.status === 'pending').length})
                  </h3>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 bg-amber-200/80 text-amber-900 rounded-full">
                  تحقق أمني إلزامي
                </span>
              </div>

              <div className="space-y-2.5">
                {joinRequests
                  .filter((r) => r.status === 'pending')
                  .map((req) => {
                    const autoMatched = appUsers.find(
                      (u) =>
                        u.id &&
                        ((req.requestedUsername && (u.username || '').toLowerCase() === req.requestedUsername.toLowerCase()) ||
                          (req.requesterEmail && (u.google_email || '').toLowerCase() === req.requesterEmail.toLowerCase()))
                    );
                    const selectedUserId = selectedJoinUserMap[req.requesterUid] ?? autoMatched?.id ?? appUsers[0]?.id;
                    const assignedUser = appUsers.find((u) => u.id === selectedUserId);
                    const isBusy = processingJoinUid === req.requesterUid;

                    return (
                      <div
                        key={`join-req-${req.requesterUid}`}
                        className="p-3 bg-white rounded-2xl border border-amber-200 flex flex-col gap-2.5 shadow-2xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-0.5 text-right">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-black text-slate-900">{req.requesterName || req.requestedUsername}</span>
                              {req.requestedUsername && (
                                <span className="text-[10px] font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-full">
                                  @{req.requestedUsername}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 font-bold">
                              Google: <span className="font-mono text-slate-700">{req.requesterEmail || req.requesterUid.slice(0, 10)}</span> • جهاز:{' '}
                              <span className="font-mono">{req.deviceId.slice(-8)}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <select
                            value={selectedUserId ?? ''}
                            onChange={(e) =>
                              setSelectedJoinUserMap((prev) => ({
                                ...prev,
                                [req.requesterUid]: Number(e.target.value),
                              }))
                            }
                            className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                          >
                            {appUsers.length === 0 ? (
                              <option value="">أضف حساب موظف أولاً من تبويب الفريق</option>
                            ) : (
                              appUsers
                                .filter((u) => u.is_active !== false)
                                .map((u) => (
                                  <option key={`assign-u-${u.id}`} value={u.id}>
                                    ربط بحساب: {u.name} ({u.username ? `@${u.username}` : u.role})
                                  </option>
                                ))
                            )}
                          </select>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {onApproveJoinRequest && assignedUser && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setProcessingJoinUid(req.requesterUid);
                                  try {
                                    await onApproveJoinRequest(req, assignedUser);
                                  } finally {
                                    setProcessingJoinUid(null);
                                  }
                                }}
                                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-[11px] font-black cursor-pointer"
                              >
                                {isBusy ? 'جاري الربط...' : 'اعتماد وربط ✅'}
                              </button>
                            )}
                            {onRejectJoinRequest && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setProcessingJoinUid(req.requesterUid);
                                  try {
                                    await onRejectJoinRequest(req.requesterUid);
                                  } finally {
                                    setProcessingJoinUid(null);
                                  }
                                }}
                                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 border border-rose-200 rounded-xl text-[11px] font-black cursor-pointer"
                              >
                                رفض ✕
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </Card>
          )}

          <Card className="p-4 sm:p-5 rounded-3xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-black text-slate-900">
                  أجهزة الفروع والموظفين المرتبطة ({linkedDevices.length})
                </h3>
              </div>
              <span className="text-[10px] font-bold text-slate-400">
                تحكم سحابي فوري
              </span>
            </div>

            {linkedDevices.length === 0 ? (
              <p className="text-xs text-slate-500 font-bold bg-slate-50 p-5 rounded-2xl border border-dashed border-slate-200 text-center">
                {workspaceCode
                  ? `لم يرتبط أي جهاز فرعي حتى الآن. أرسل للموظف كود المساحة (${workspaceCode}) مع اسم المستخدم وكلمة المرور الخاصة به.`
                  : 'لا توجد أجهزة مرتبطة سحابياً حالياً.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {linkedDevices.map((dev) => (
                  <div
                    key={dev.deviceId}
                    className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      dev.isBlocked
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="space-y-0.5 text-right">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-black text-slate-900">
                          {dev.displayName}
                        </span>
                        <span className="text-[10px] font-mono font-bold bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-full">
                          @{dev.username}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            dev.isBlocked
                              ? 'bg-rose-600 text-white'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {dev.isBlocked ? 'موقوف / مجمد 🔒' : 'متصل ومفعّل 🟢'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-bold">
                        الصندوق: {dev.assignedCashBoxName || 'غير محدد'} • جهاز:{' '}
                        <span className="font-mono">{dev.deviceId.slice(-8)}</span>
                        {dev.lastSeenAt
                          ? ` • آخر نشاط: ${new Date(dev.lastSeenAt).toLocaleDateString('ar-SA')}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onToggleDeviceBlock && (
                        <button
                          type="button"
                          onClick={() => onToggleDeviceBlock(dev.deviceId, !dev.isBlocked)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer ${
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
                          className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl cursor-pointer"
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
          </Card>
        </div>
      )}
    </div>
  );
};
