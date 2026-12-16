import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isWorkspaceCodeFormat,
  deriveWorkspaceCodeFromDevice,
} from '../src/services/workspaceCloud';
import { isSystemLicensingKey } from '../src/utils/licensing';

test('1. Workspace code auto-detection matches valid WS-XXXXXX codes and rejects license keys', () => {
  assert.equal(isWorkspaceCodeFormat('WS-8F2K9A'), true);
  assert.equal(isWorkspaceCodeFormat('  ws-12ab34  '), true);
  assert.equal(isWorkspaceCodeFormat('WS-ABCD'), true);

  assert.equal(isWorkspaceCodeFormat('LIC-1234-5678-90AB-CDEF'), false);
  assert.equal(isWorkspaceCodeFormat('ACT-ABCD-EFGH-IJKL'), false);
  assert.equal(isWorkspaceCodeFormat('WS-12'), false);
  assert.equal(isWorkspaceCodeFormat(''), false);

  assert.equal(isSystemLicensingKey('WS-8F2K9A'), false);
});

test('2. deriveWorkspaceCodeFromDevice consistently produces valid WS- code detected by isWorkspaceCodeFormat', () => {
  const code1 = deriveWorkspaceCodeFromDevice('GR-ABCD-1234-99ZZ');
  const code2 = deriveWorkspaceCodeFromDevice('gr-abcd-1234-99zz');
  assert.equal(code1, code2);
  assert.ok(code1.startsWith('WS-'));
  assert.equal(isWorkspaceCodeFormat(code1), true);
});
