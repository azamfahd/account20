import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCheckoutAmounts } from '../src/utils/checkoutAmounts';

const round = (v: number) => Number(v.toFixed(2));
const cart = [{ price: 10, quantity: 2 }]; // total 20

test('empty paid input on a cash sale is fully paid', () => {
  const r = computeCheckoutAmounts({ cart, paidAmountInput: '', paymentType: 'cash', hasCustomer: false, applyRounding: round });
  assert.deepEqual(r, { ok: true, total: 20, actualPaid: 20, remaining: 0, effectivePaymentType: 'cash', paymentStatus: 'paid' });
});

test('partial payment with a customer becomes debt for the remainder', () => {
  const r = computeCheckoutAmounts({ cart, paidAmountInput: '12', paymentType: 'cash', hasCustomer: true, applyRounding: round });
  assert.deepEqual(r, { ok: true, total: 20, actualPaid: 12, remaining: 8, effectivePaymentType: 'debt', paymentStatus: 'partial' });
});

test('unpaid debt without a customer is refused', () => {
  const r = computeCheckoutAmounts({ cart, paidAmountInput: '5', paymentType: 'cash', hasCustomer: false, applyRounding: round });
  assert.deepEqual(r, { ok: false, reason: 'customer_required' });
});

test('zero payment with a customer is recorded as unpaid debt', () => {
  const r = computeCheckoutAmounts({ cart, paidAmountInput: '', paymentType: 'debt', hasCustomer: true, applyRounding: round });
  assert.deepEqual(r, { ok: true, total: 20, actualPaid: 0, remaining: 20, effectivePaymentType: 'debt', paymentStatus: 'unpaid' });
});

test('anonymous overpayment is change: stored as fully paid with no credit', () => {
  const r = computeCheckoutAmounts({ cart, paidAmountInput: '50', paymentType: 'cash', hasCustomer: false, applyRounding: round });
  assert.deepEqual(r, { ok: true, total: 20, actualPaid: 20, remaining: 0, effectivePaymentType: 'cash', paymentStatus: 'paid' });
});

test('customer overpayment is kept as negative remaining (credit)', () => {
  const r = computeCheckoutAmounts({ cart, paidAmountInput: '25', paymentType: 'cash', hasCustomer: true, applyRounding: round });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.remaining, -5);
  assert.equal(r.actualPaid, 25);
  assert.equal(r.effectivePaymentType, 'cash');
  assert.equal(r.paymentStatus, 'overpaid');
});

test('negative or non-numeric paid input is clamped or ignored', () => {
  const neg = computeCheckoutAmounts({ cart, paidAmountInput: '-4', paymentType: 'cash', hasCustomer: true, applyRounding: round });
  assert.ok(neg.ok && neg.actualPaid === 0 && neg.paymentStatus === 'unpaid');
  const junk = computeCheckoutAmounts({ cart, paidAmountInput: 'abc', paymentType: 'cash', hasCustomer: true, applyRounding: round });
  assert.ok(junk.ok && junk.actualPaid === 20 && junk.paymentStatus === 'paid');
});

test('rounding function is applied to the total and the paid amount', () => {
  const roundTo5 = (v: number) => Math.round(v / 5) * 5;
  const r = computeCheckoutAmounts({ cart: [{ price: 3.3, quantity: 1 }], paidAmountInput: '', paymentType: 'cash', hasCustomer: false, applyRounding: roundTo5 });
  assert.ok(r.ok && r.total === 5 && r.actualPaid === 5);
});
