import type { AppUser } from '../db';

export type AccountingRoleTemplateId =
  | 'assistant_manager'
  | 'senior_accountant'
  | 'standard_cashier'
  | 'warehouse_keeper'
  | 'sales_rep'
  | 'custom';

export type ActionPermissionKey =
  | 'delete_sale'
  | 'debt_sale'
  | 'discount_application'
  | 'cash_withdrawal'
  | 'settlement'
  | 'supplier_payment'
  | 'customer_adjustment'
  | 'switch_cash_box'
  | 'transfer_between_boxes'
  | 'direct_vouchers'
  | 'direct_transfers'
  | 'edit_product'
  | 'smart_import'
  | 'analytics'
  | 'settings'
  | 'reset_database'
  | 'view_dashboard_stats'
  | 'view_dashboard_charts'
  | 'view_dashboard_alerts'
  | 'view_dashboard_top_products';

export interface PermissionDefinitionItem {
  key: ActionPermissionKey;
  label: string;
  desc: string;
  legacyProtectedKey?: string;
}

export interface PermissionDefinitionGroup {
  category: 'pos' | 'finance' | 'admin' | 'dashboard_ui';
  categoryTitle: string;
  items: PermissionDefinitionItem[];
}

export const UNIFIED_PERMISSION_GROUPS: PermissionDefinitionGroup[] = [
  {
    category: 'pos',
    categoryTitle: '🛒 المبيعات ونقطة البيع',
    items: [
      {
        key: 'debt_sale',
        label: 'البيع بالآجل / الدَّيْن للزبائن',
        desc: 'السماح بإتمام فواتير البيع بالآجل وتسجيل مديونية على العميل مباشرة',
        legacyProtectedKey: 'debt_sale',
      },
      {
        key: 'discount_application',
        label: 'تطبيق الخصم وتعديل الأسعار',
        desc: 'السماح بتعديل سعر البيع أو منح خصم أثناء الفاتورة في الكاشير',
        legacyProtectedKey: 'discount_application',
      },
      {
        key: 'delete_sale',
        label: 'إلغاء وعكس المبيعات (المرتجع)',
        desc: 'السماح بحذف أو إلغاء الفواتير المسجلة واسترجاع مبالغها من الصندوق',
        legacyProtectedKey: 'delete_sale',
      },
    ],
  },
  {
    category: 'finance',
    categoryTitle: '💰 الخزينة والصناديق والعمليات المالية',
    items: [
      {
        key: 'settlement',
        label: 'تصفية الصندوق وتسوية الوردية',
        desc: 'السماح بإجراء الجرد المادي وإغلاق الوردية لصندوقه المخصص مباشرة',
        legacyProtectedKey: 'settlement',
      },
      {
        key: 'cash_withdrawal',
        label: 'مسحوبات الصندوق والسلف',
        desc: 'السماح بتسجيل السحبيات النقدية أو السلف والعهد من الصندوق',
        legacyProtectedKey: 'cash_withdrawal',
      },
      {
        key: 'supplier_payment',
        label: 'تسديد دفعات الموردين',
        desc: 'السماح بتسجيل الدفعات المالية للموردين وسداد الذمم المستحقة',
        legacyProtectedKey: 'supplier_payment',
      },
      {
        key: 'customer_adjustment',
        label: 'تعديل وتسوية مديونيات الزبائن',
        desc: 'السماح بزيادة أو خصم أو تسوية أرصدة الديون للزبائن يدوياً',
        legacyProtectedKey: 'customer_adjustment',
      },
      {
        key: 'switch_cash_box',
        label: 'الاطلاع والتبديل بين الصناديق الأخرى',
        desc: 'السماح بعرض أرصدة وحركات الصناديق الأخرى غير صندوقه المخصص',
      },
      {
        key: 'transfer_between_boxes',
        label: 'التحويل النقدي بين الصناديق',
        desc: 'السماح بإجراء تحويل نقدي من صندوقه إلى صندوق آخر',
      },
      {
        key: 'direct_vouchers',
        label: 'ترحيل السندات مباشرة بدون اعتماد',
        desc: 'تنفيذ سندات القبض والصرف فوراً دون انتظار موافقة المدير في صندوق الاعتمادات',
      },
      {
        key: 'direct_transfers',
        label: 'تنفيذ التحويلات مباشرة بدون اعتماد',
        desc: 'تنفيذ التحويلات المالية والمخزنية فوراً دون تعليقها لموافقة المدير',
      },
    ],
  },
  {
    category: 'admin',
    categoryTitle: '⚙️ المخزون والتقارير وإدارة النظام',
    items: [
      {
        key: 'edit_product',
        label: 'تعديل الأصناف والأسعار والمخزون',
        desc: 'إضافة وتعديل أسعار الشراء والبيع وحذف السلع من المخزن',
        legacyProtectedKey: 'edit_product',
      },
      {
        key: 'analytics',
        label: 'الوصول للتقارير وصافي الأرباح',
        desc: 'فتح شاشة التحليل البصري الذكي ورؤية الأرباح الحقيقية ورأس المال',
        legacyProtectedKey: 'analytics',
      },
      {
        key: 'smart_import',
        label: 'الاستيراد الذكي (AI) والبيانات',
        desc: 'استيراد البيانات وفواتير الشراء بالذكاء الاصطناعي وملفات Excel',
        legacyProtectedKey: 'smart_import',
      },
      {
        key: 'settings',
        label: 'إعدادات النظام والنسخ الاحتياطي',
        desc: 'الوصول لإعدادات المتجر والعملة والتصدير والنسخ الاحتياطي',
        legacyProtectedKey: 'settings',
      },
      {
        key: 'reset_database',
        label: 'تصفير وإعادة ضبط البيانات',
        desc: 'صلاحية حساسة جداً: مسح وتصفير بيانات قاعدة البيانات بالكامل',
        legacyProtectedKey: 'reset_database',
      },
    ],
  },
  {
    category: 'dashboard_ui',
    categoryTitle: '🖥️ ما يظهر في الواجهة الرئيسية للموظف',
    items: [
      {
        key: 'view_dashboard_stats',
        label: 'عرض بطاقات الإحصائيات والأرقام المالية',
        desc: 'إظهار إجمالي المبيعات، الأرباح، تكلفة المخزون والديون بالصفحة الرئيسية',
        legacyProtectedKey: 'hide_dashboard_stats',
      },
      {
        key: 'view_dashboard_charts',
        label: 'عرض المخططات والرسوم البيانية',
        desc: 'إظهار رسوم ومخططات تحليل ومتابعة حركة المبيعات بالصفحة الرئيسية',
        legacyProtectedKey: 'hide_dashboard_charts',
      },
      {
        key: 'view_dashboard_alerts',
        label: 'عرض تنبيهات النواقص وتواريخ الانتهاء',
        desc: 'إظهار شريط تنبيهات نواقص المخزون والمنتجات القريبة من الانتهاء',
        legacyProtectedKey: 'hide_dashboard_alerts',
      },
      {
        key: 'view_dashboard_top_products',
        label: 'عرض الأصناف الأكثر مبيعاً ونسبة المساهمة',
        desc: 'إظهار قائمة المنتجات الخمسة الأعلى أداءً وإيراداً بالصفحة الرئيسية',
        legacyProtectedKey: 'hide_dashboard_top_products',
      },
    ],
  },
];

export const ALL_PERMISSION_KEYS: ActionPermissionKey[] = UNIFIED_PERMISSION_GROUPS.flatMap((g) =>
  g.items.map((item) => item.key)
);

export interface AccountingRoleTemplate {
  id: AccountingRoleTemplateId;
  title: string;
  shortTitle: string;
  desc: string;
  baseRole: 'admin' | 'cashier';
  offlineStockOnly: boolean;
  permissions: Record<ActionPermissionKey, boolean>;
}

const buildPermissionsMap = (
  allowedKeys: ActionPermissionKey[]
): Record<ActionPermissionKey, boolean> => {
  const allowed = new Set(allowedKeys);
  const map = {} as Record<ActionPermissionKey, boolean>;
  for (const key of ALL_PERMISSION_KEYS) {
    map[key] = allowed.has(key);
  }
  return map;
};

export const ACCOUNTING_ROLE_TEMPLATES: AccountingRoleTemplate[] = [
  {
    id: 'standard_cashier',
    title: '🛒 كاشير قياسي (مبيعات ودرج)',
    shortTitle: 'كاشير قياسي',
    desc: 'يبيع نقداً ويصفي صندوقه فقط؛ محمي ضد حذف الفواتير، الخصم، الآجل، ورؤية الأرباح إلا برمز المدير.',
    baseRole: 'cashier',
    offlineStockOnly: false,
    permissions: buildPermissionsMap(['settlement', 'view_dashboard_alerts']),
  },
  {
    id: 'senior_accountant',
    title: '📊 محاسب رئيسي (إدارة مالية وتقارير)',
    shortTitle: 'محاسب رئيسي',
    desc: 'صلاحية التقارير والأرباح، الصناديق والتحويلات، الموردين والزبائن، والبيع الآجل؛ محمي ضد الحذف والإعدادات الحساسة.',
    baseRole: 'cashier',
    offlineStockOnly: false,
    permissions: buildPermissionsMap([
      'debt_sale',
      'settlement',
      'supplier_payment',
      'customer_adjustment',
      'switch_cash_box',
      'transfer_between_boxes',
      'direct_vouchers',
      'direct_transfers',
      'edit_product',
      'analytics',
      'view_dashboard_stats',
      'view_dashboard_charts',
      'view_dashboard_alerts',
      'view_dashboard_top_products',
    ]),
  },
  {
    id: 'warehouse_keeper',
    title: '📦 مسؤول مخزن وموزع (حصص أوفلاين)',
    shortTitle: 'مسؤول مخزن',
    desc: 'يدير المخزون ويبيع من حصته المسندة أوفلاين فقط دون صلاحيات نقدية واسعة أو كشف الأرباح.',
    baseRole: 'cashier',
    offlineStockOnly: true,
    permissions: buildPermissionsMap([
      'edit_product',
      'view_dashboard_alerts',
      'view_dashboard_top_products',
    ]),
  },
  {
    id: 'sales_rep',
    title: '💼 مندوب مبيعات ميداني (سقف وعُهدة)',
    shortTitle: 'مندوب مبيعات',
    desc: 'مبيعات نقدية وآجلة ضمن سقف محدد مع صندوق عُهدة وتصفية، مع اعتماد السندات من المدير.',
    baseRole: 'cashier',
    offlineStockOnly: false,
    permissions: buildPermissionsMap([
      'debt_sale',
      'settlement',
      'view_dashboard_alerts',
    ]),
  },
  {
    id: 'assistant_manager',
    title: '⭐ مدير مساعد (صلاحية تشغيلية كاملة)',
    shortTitle: 'مدير مساعد',
    desc: 'كامل الصلاحيات التشغيلية والمحاسبية والتقارير والإعدادات (باستثناء تصفير قاعدة البيانات).',
    baseRole: 'admin',
    offlineStockOnly: false,
    permissions: buildPermissionsMap(
      ALL_PERMISSION_KEYS.filter((k) => k !== 'reset_database')
    ),
  },
  {
    id: 'custom',
    title: '⚙️ تخصيص يدوي مخصص (حسب رغبتك)',
    shortTitle: 'صلاحية مخصصة',
    desc: 'ضبط كل صلاحية وسقف واعتماد وحركة بشكل يدوي ودقيق حسب حاجة الموظف.',
    baseRole: 'cashier',
    offlineStockOnly: false,
    permissions: buildPermissionsMap(['settlement', 'view_dashboard_alerts']),
  },
];

export function getRoleTemplateById(
  id?: string | null
): AccountingRoleTemplate {
  return (
    ACCOUNTING_ROLE_TEMPLATES.find((t) => t.id === id) ||
    ACCOUNTING_ROLE_TEMPLATES[0]
  );
}

/**
 * Resolves the unified permission map for a user, cleanly merging explicit
 * action_permissions, legacy AppUser cashbox flags, and legacy global protectedActions.
 */
export function resolveUserPermissionsMap(
  user: AppUser | null | undefined,
  legacyProtectedActions?: Record<string, boolean>,
  legacyPermissionsEnabled?: boolean
): Record<ActionPermissionKey, boolean> {
  if (!user) {
    return buildPermissionsMap(ALL_PERMISSION_KEYS);
  }

  const templateId: AccountingRoleTemplateId =
    user.role_template ||
    (user.role === 'admin' ? 'assistant_manager' : 'standard_cashier');
  const templateDefaults = getRoleTemplateById(templateId).permissions;
  const explicit = user.action_permissions;

  const resolved = {} as Record<ActionPermissionKey, boolean>;
  for (const key of ALL_PERMISSION_KEYS) {
    if (explicit && typeof explicit[key] === 'boolean') {
      resolved[key] = explicit[key];
      continue;
    }

    if (user.role === 'admin') {
      resolved[key] = key !== 'reset_database';
      continue;
    }

    // Legacy field fallback for pre-migration cashier accounts
    if (key === 'switch_cash_box') {
      resolved[key] = Boolean(user.can_switch_cash_box);
      continue;
    }
    if (key === 'transfer_between_boxes') {
      resolved[key] = user.can_transfer_between_boxes !== false;
      continue;
    }
    if (key === 'settlement') {
      resolved[key] = user.can_settle_cash_box !== false;
      continue;
    }
    if (key === 'direct_vouchers') {
      resolved[key] = user.require_approval_for_vouchers === false;
      continue;
    }
    if (key === 'direct_transfers') {
      resolved[key] = user.require_approval_for_transfers === false;
      continue;
    }

    // If legacy global protectedActions existed and was enabled, honor it for un-migrated users
    if (legacyPermissionsEnabled && legacyProtectedActions) {
      if (key === 'view_dashboard_stats') {
        resolved[key] = !legacyProtectedActions.hide_dashboard_stats;
        continue;
      }
      if (key === 'view_dashboard_charts') {
        resolved[key] = !legacyProtectedActions.hide_dashboard_charts;
        continue;
      }
      if (key === 'view_dashboard_alerts') {
        resolved[key] = !legacyProtectedActions.hide_dashboard_alerts;
        continue;
      }
      if (key === 'view_dashboard_top_products') {
        resolved[key] = !legacyProtectedActions.hide_dashboard_top_products;
        continue;
      }
      if (key in legacyProtectedActions) {
        resolved[key] = !legacyProtectedActions[key];
        continue;
      }
    }

    resolved[key] = templateDefaults[key] ?? false;
  }

  return resolved;
}

/**
 * Central RBAC check:
 * - activeUser === null => Store Owner mode (full permissions automatically).
 * - activeUser !== null => Evaluates that specific user's unified permission matrix.
 * - 'security_settings' is always protected by Admin PIN whenever an Admin PIN is configured,
 *   and restricted for non-admin sub-users unless overridden by the General Manager PIN.
 */
export function isUserActionAllowed(params: {
  actionType: string;
  activeUser: AppUser | null | undefined;
  legacyProtectedActions?: Record<string, boolean>;
  legacyPermissionsEnabled?: boolean;
}): boolean {
  const {
    actionType,
    activeUser,
    legacyProtectedActions,
    legacyPermissionsEnabled,
  } = params;

  if (actionType === 'security_settings') {
    if (!activeUser) return true;
    return activeUser.role === 'admin';
  }

  // Single-device Owner mode (no employee logged in) => full access
  if (!activeUser) {
    return true;
  }

  const map = resolveUserPermissionsMap(
    activeUser,
    legacyProtectedActions,
    legacyPermissionsEnabled
  );

  // Map dashboard legacy hide_* action strings to view_* keys seamlessly
  if (actionType === 'hide_dashboard_stats') return map.view_dashboard_stats;
  if (actionType === 'hide_dashboard_charts') return map.view_dashboard_charts;
  if (actionType === 'hide_dashboard_alerts') return map.view_dashboard_alerts;
  if (actionType === 'hide_dashboard_top_products') {
    return map.view_dashboard_top_products;
  }

  if (actionType in map) {
    return Boolean(map[actionType as ActionPermissionKey]);
  }

  return activeUser.role === 'admin';
}

export function countAllowedPermissions(
  permissionsMap: Record<string, boolean>
): number {
  return ALL_PERMISSION_KEYS.filter((k) => Boolean(permissionsMap[k])).length;
}
