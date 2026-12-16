import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPriceRounding,
  formatPriceWithCurrency,
  formatDateTimeWithDay,
  formatDateWithDay,
} from '../src/utils/formatters';

test('applyPriceRounding rounds to 2 decimals when no factor is set', () => {
  assert.equal(applyPriceRounding(1.005), 1);
  assert.equal(applyPriceRounding(12.345), 12.35);
  assert.equal(applyPriceRounding(7, null), 7);
  assert.equal(applyPriceRounding(7, 0), 7);
});

test('applyPriceRounding rounds to the configured factor', () => {
  assert.equal(applyPriceRounding(1234, 5), 1235);
  assert.equal(applyPriceRounding(1232, 5), 1230);
  assert.equal(applyPriceRounding(10.3, 0.5), 10.5);
});

test('formatPriceWithCurrency groups thousands and appends currency', () => {
  assert.equal(formatPriceWithCurrency(12345.678, 'YER', null), '12,345.68 YER');
  assert.equal(formatPriceWithCurrency(1234, 'SAR', 5), '1,235 SAR');
});

test('formatPriceWithCurrency treats NaN and non-numbers as zero', () => {
  assert.equal(formatPriceWithCurrency(NaN, 'USD', null), '0 USD');
  assert.equal(formatPriceWithCurrency(undefined as any, 'USD', null), '0 USD');
});

test('formatDateWithDay returns empty string for empty or invalid input', () => {
  assert.equal(formatDateWithDay(undefined), '');
  assert.equal(formatDateWithDay(null), '');
  assert.equal(formatDateWithDay(''), '');
  assert.equal(formatDateWithDay('not a date'), '');
});

test('formatDateWithDay formats local date with Arabic weekday', () => {
  // 2026-06-30 is a Tuesday (الثلاثاء)
  assert.equal(formatDateWithDay(new Date(2026, 5, 30, 23, 5)), 'الثلاثاء، 2026/06/30');
});

test('formatDateTimeWithDay uses 12-hour clock with Arabic AM/PM markers', () => {
  // 2026-07-04 is a Saturday (السبت)
  assert.equal(formatDateTimeWithDay(new Date(2026, 6, 4, 0, 7)), 'السبت، 2026/07/04 - 12:07 ص');
  assert.equal(formatDateTimeWithDay(new Date(2026, 6, 4, 13, 5)), 'السبت، 2026/07/04 - 01:05 م');
  assert.equal(formatDateTimeWithDay(new Date(2026, 6, 4, 12, 0)), 'السبت، 2026/07/04 - 12:00 م');
});
