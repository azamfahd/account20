import test from 'node:test';
import assert from 'node:assert/strict';
import { getProductBadgeStyles } from '../src/utils/productBadge';

test('empty name falls back to the first palette entry', () => {
  assert.equal(getProductBadgeStyles('').dot, 'bg-indigo-500');
});

test('same name always yields the same colour', () => {
  assert.deepEqual(getProductBadgeStyles('زيت زيتون'), getProductBadgeStyles('زيت زيتون'));
});

test('every palette entry has background and dot classes', () => {
  for (const name of ['منتج', 'Milk', 'ملح', 'زيت', 'رز', 'سكر', 'شاي']) {
    const style = getProductBadgeStyles(name);
    assert.ok(style.bg.length > 0);
    assert.ok(style.dot.startsWith('bg-'));
  }
});
