export interface CheckoutLine {
  price: number;
  quantity: number;
}

export interface CheckoutAmountsInput {
  cart: CheckoutLine[];
  /** Raw text from the paid-amount input ('' when left empty). */
  paidAmountInput: string;
  paymentType: 'cash' | 'debt' | string;
  hasCustomer: boolean;
  applyRounding: (value: number) => number;
}

export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'overpaid';

export type CheckoutAmounts =
  | {
      ok: true;
      total: number;
      actualPaid: number;
      remaining: number;
      effectivePaymentType: 'cash' | 'debt';
      paymentStatus: PaymentStatus;
    }
  | { ok: false; reason: 'customer_required' };

/**
 * Calculates the invoice totals at checkout.
 *
 * - `remaining > 0` (unpaid balance) requires a customer, otherwise the sale is refused.
 * - Anonymous walk-in customers never accumulate credit: any overpayment is change.
 */
export function computeCheckoutAmounts(input: CheckoutAmountsInput): CheckoutAmounts {
  const { cart, paidAmountInput, paymentType, hasCustomer, applyRounding } = input;

  const rawTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const total = applyRounding(rawTotal);

  let actualPaid: number;
  if (paidAmountInput !== '' && !isNaN(parseFloat(paidAmountInput))) {
    actualPaid = applyRounding(Math.max(0, parseFloat(paidAmountInput)));
  } else {
    actualPaid = paymentType === 'cash' ? total : 0;
  }

  let remaining = applyRounding(total - actualPaid);

  // Require customer whenever there is an unpaid debt balance
  if (remaining > 0 && !hasCustomer) {
    return { ok: false, reason: 'customer_required' };
  }

  // For anonymous walk-in cash customers, any amount handed over above total is change, not stored customer credit
  if (!hasCustomer && remaining < 0) {
    actualPaid = total;
    remaining = 0;
  }

  const effectivePaymentType: 'cash' | 'debt' = remaining > 0 ? 'debt' : 'cash';

  let paymentStatus: PaymentStatus;
  if (actualPaid <= 0 && remaining > 0) {
    paymentStatus = 'unpaid';
  } else if (remaining > 0) {
    paymentStatus = 'partial';
  } else if (remaining === 0) {
    paymentStatus = 'paid';
  } else {
    paymentStatus = 'overpaid';
  }

  return { ok: true, total, actualPaid, remaining, effectivePaymentType, paymentStatus };
}
