import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPIN, isSHA256 } from '../src/utils/pin';

test('hashPIN returns a 64-char lowercase hex SHA-256 digest', async () => {
  const h = await hashPIN('1234');
  assert.match(h, /^[a-f0-9]{64}$/);
  assert.equal(h, '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4');
});

test('hashPIN is deterministic', async () => {
  assert.equal(await hashPIN('9876'), await hashPIN('9876'));
});

test('isSHA256 recognises only 64-char hex strings', () => {
  assert.equal(isSHA256('a'.repeat(64)), true);
  assert.equal(isSHA256('A'.repeat(64)), true);
  assert.equal(isSHA256('1234'), false);
  assert.equal(isSHA256('g'.repeat(64)), false);
  assert.equal(isSHA256(''), false);
  assert.equal(isSHA256(undefined as any), false);
});
