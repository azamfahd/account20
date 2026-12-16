import test from 'node:test';
import assert from 'node:assert';
import {
  ACCOUNTING_ROLE_TEMPLATES,
  getRoleTemplateById,
  resolveUserPermissionsMap,
  isUserActionAllowed,
  countAllowedPermissions,
} from '../src/utils/permissions';
import type { AppUser } from '../src/db';

test('accounting role templates exist and have correct defaults', () => {
  assert.ok(ACCOUNTING_ROLE_TEMPLATES.length >= 6);
  const cashierTpl = getRoleTemplateById('standard_cashier');
  assert.strictEqual(cashierTpl.baseRole, 'cashier');
  assert.strictEqual(cashierTpl.permissions.settlement, true);
  assert.strictEqual(cashierTpl.permissions.analytics, false);

  const managerTpl = getRoleTemplateById('assistant_manager');
  assert.strictEqual(managerTpl.baseRole, 'admin');
  assert.strictEqual(managerTpl.permissions.analytics, true);
  assert.strictEqual(managerTpl.permissions.reset_database, false);
});

test('resolveUserPermissionsMap handles store owner (null user) with full access', () => {
  const map = resolveUserPermissionsMap(null);
  assert.strictEqual(map.analytics, true);
  assert.strictEqual(map.settings, true);
  assert.strictEqual(map.delete_sale, true);
});

test('resolveUserPermissionsMap handles custom action_permissions overrides', () => {
  const mockUser: AppUser = {
    id: 1,
    name: 'Test Cashier',
    role: 'cashier',
    role_template: 'standard_cashier',
    action_permissions: {
      analytics: true,
      delete_sale: false,
    },
    is_active: true,
  };

  const map = resolveUserPermissionsMap(mockUser);
  assert.strictEqual(map.analytics, true);
  assert.strictEqual(map.delete_sale, false);
});

test('isUserActionAllowed allows owner and checks user permissions', () => {
  const ownerAllowed = isUserActionAllowed({
    actionType: 'analytics',
    activeUser: null,
  });
  assert.strictEqual(ownerAllowed, true);

  const cashierUser: AppUser = {
    id: 2,
    name: 'Cashier 2',
    role: 'cashier',
    role_template: 'standard_cashier',
    is_active: true,
  };

  const cashierAnalytics = isUserActionAllowed({
    actionType: 'analytics',
    activeUser: cashierUser,
  });
  assert.strictEqual(cashierAnalytics, false);

  const cashierSettlement = isUserActionAllowed({
    actionType: 'settlement',
    activeUser: cashierUser,
  });
  assert.strictEqual(cashierSettlement, true);
});

test('security_settings allows owner and admin sub-users, denies cashiers', () => {
  assert.strictEqual(
    isUserActionAllowed({ actionType: 'security_settings', activeUser: null }),
    true
  );

  const assistantManager: AppUser = {
    id: 3,
    name: 'Assistant Manager',
    role: 'admin',
    role_template: 'assistant_manager',
    is_active: true,
  };
  assert.strictEqual(
    isUserActionAllowed({ actionType: 'security_settings', activeUser: assistantManager }),
    true
  );

  const cashier: AppUser = {
    id: 4,
    name: 'Cashier',
    role: 'cashier',
    role_template: 'standard_cashier',
    is_active: true,
  };
  assert.strictEqual(
    isUserActionAllowed({ actionType: 'security_settings', activeUser: cashier }),
    false
  );
});

test('legacy cashbox boolean flags act as fallback when action_permissions is absent', () => {
  const legacyCashier: AppUser = {
    id: 5,
    name: 'Legacy Cashier',
    role: 'cashier',
    can_switch_cash_box: true,
    can_transfer_between_boxes: false,
    can_settle_cash_box: false,
    require_approval_for_vouchers: false,
    require_approval_for_transfers: true,
    is_active: true,
  };

  assert.strictEqual(isUserActionAllowed({ actionType: 'switch_cash_box', activeUser: legacyCashier }), true);
  assert.strictEqual(isUserActionAllowed({ actionType: 'transfer_between_boxes', activeUser: legacyCashier }), false);
  assert.strictEqual(isUserActionAllowed({ actionType: 'settlement', activeUser: legacyCashier }), false);
  assert.strictEqual(isUserActionAllowed({ actionType: 'direct_vouchers', activeUser: legacyCashier }), true);
  assert.strictEqual(isUserActionAllowed({ actionType: 'direct_transfers', activeUser: legacyCashier }), false);
});

test('hide_dashboard_* legacy action strings map seamlessly to view_dashboard_* permissions', () => {
  const warehouseKeeper: AppUser = {
    id: 6,
    name: 'Warehouse Keeper',
    role: 'cashier',
    role_template: 'warehouse_keeper',
    is_active: true,
  };

  assert.strictEqual(isUserActionAllowed({ actionType: 'hide_dashboard_stats', activeUser: warehouseKeeper }), false);
  assert.strictEqual(isUserActionAllowed({ actionType: 'hide_dashboard_charts', activeUser: warehouseKeeper }), false);
  assert.strictEqual(isUserActionAllowed({ actionType: 'hide_dashboard_alerts', activeUser: warehouseKeeper }), true);
  assert.strictEqual(isUserActionAllowed({ actionType: 'hide_dashboard_top_products', activeUser: warehouseKeeper }), true);
});

test('warehouse_keeper and sales_rep templates enforce scoped duties and countAllowedPermissions counts accurately', () => {
  const keeperTpl = getRoleTemplateById('warehouse_keeper');
  assert.strictEqual(keeperTpl.offlineStockOnly, true);
  assert.strictEqual(keeperTpl.permissions.edit_product, true);
  assert.strictEqual(keeperTpl.permissions.settlement, false);

  const repTpl = getRoleTemplateById('sales_rep');
  assert.strictEqual(repTpl.permissions.debt_sale, true);
  assert.strictEqual(repTpl.permissions.settlement, true);
  assert.strictEqual(repTpl.permissions.delete_sale, false);

  const managerMap = resolveUserPermissionsMap({
    id: 7,
    name: 'Manager',
    role: 'admin',
    role_template: 'assistant_manager',
    is_active: true,
  });
  assert.strictEqual(countAllowedPermissions(managerMap), 19);
});

