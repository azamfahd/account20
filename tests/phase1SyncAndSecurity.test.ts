import test from 'node:test';
import assert from 'node:assert/strict';
import { getEffectiveTrialStatus, resetTrialPeriod } from '../src/utils/licensing';
import { isCurrentDeviceWorkspaceOwner } from '../src/services/workspaceCloud';
import { sanitizeAndRepairDatabase } from '../src/services/dataSanitizer';

function installMemoryStorage() {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
  return store;
}

test('1. getEffectiveTrialStatus and trial expiration integrity', () => {
  installMemoryStorage();
  const initial = getEffectiveTrialStatus();
  assert.equal(initial.isInTrial, true);
  assert.equal(initial.trialDaysLeft, 7);

  const reset = resetTrialPeriod();
  assert.equal(reset.success, true);

  const secondReset = resetTrialPeriod();
  assert.equal(secondReset.success, false);
});

test('2. isCurrentDeviceWorkspaceOwner returns false when no primary workspace meta exists', () => {
  installMemoryStorage();
  localStorage.removeItem('__SYS_PRIMARY_WORKSPACE_META__');
  localStorage.removeItem('__workspace_entitlement__');
  
  const isOwner = isCurrentDeviceWorkspaceOwner('ws_test_123');
  assert.equal(isOwner, false);
});

test('3. DataSanitizer preserves cloud sync fields across entities', async () => {
  const mockDbData = {
    products: [
      { id: 'p1', name: 'Test', cloud_id: 'cloud_p1', source_device_id: 'dev_1', updated_at: '2026-12-17T00:00:00.000Z', price: 100, cost: 50, stock: 10 }
    ],
    customers: [
      { id: 'c1', name: 'Cust 1', cloud_id: 'cloud_c1', source_device_id: 'dev_1', updated_at: '2026-12-17T00:00:00.000Z', phone: '12345' }
    ],
    cashBoxes: [
      { id: 'b1', name: 'Main Box', cloud_id: 'cloud_b1', source_device_id: 'dev_1', updated_at: '2026-12-17T00:00:00.000Z', balance: 500 }
    ],
    appUsers: [
      { id: 'u1', username: 'admin', google_email: 'admin@store.com', role: 'admin', cloud_id: 'cloud_u1' }
    ],
    vouchers: [],
    stockTransfers: [],
    stockAllocations: [],
    syncAuditLog: []
  };

  const res = sanitizeAndRepairDatabase(mockDbData as any);
  const sanitized = res.sanitizedData;
  assert.equal(sanitized.products[0].cloud_id, 'cloud_p1');
  assert.equal(sanitized.products[0].source_device_id, 'dev_1');
  assert.equal(sanitized.customers[0].cloud_id, 'cloud_c1');
  assert.equal(sanitized.cashBoxes[0].cloud_id, 'cloud_b1');
  assert.equal(sanitized.appUsers[0].google_email, 'admin@store.com');
});
