import { getUserProductStockLimit } from './cashBox';

/**
 * Pure selectors used by the UI. They take their inputs explicitly so that the
 * derivations can be tested without rendering the application.
 */

type Identified = { id?: number | string | null };

export function enrichSalesWithCustomerNames<T extends { customer_id?: number | null }>(
  sales: T[],
  customers: Array<{ id?: number | string | null; name: string }>
) {
  const customerMap = new Map(customers.map(c => [c.id, c.name]));
  return sales.map(s => ({
    ...s,
    customer_name: s.customer_id ? customerMap.get(s.customer_id) : 'زبون نقدي'
  }));
}

export function enrichSupplierPaymentsWithNames<T extends { supplier_id: number; payment_date: string }>(
  payments: T[],
  suppliers: Array<{ id?: number | string | null; name: string }>
) {
  const supplierMap = new Map(suppliers.map(s => [s.id, s.name]));
  return [...payments]
    .map(p => ({
      ...p,
      supplier_name: supplierMap.get(p.supplier_id) || 'مورد مجهول'
    }))
    .sort((a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime());
}

export function filterSettlementsForCashBox<T extends { cash_box_id?: number | null }>(
  settlements: T[],
  viewedCashBoxId: number | null | undefined,
  defaultMainBoxId: number | null | undefined
): T[] {
  if (viewedCashBoxId == null) return settlements;
  return settlements.filter(s => (s.cash_box_id ?? defaultMainBoxId) === viewedCashBoxId);
}

export function filterVisibleOwnerNotices<
  T extends { id: string; isActive?: boolean; targetDeviceId?: string | null }
>(notices: T[], dismissedIds: string[], deviceID: string | null | undefined): T[] {
  return notices.filter((n) => {
    if (n.isActive === false) return false;
    if (dismissedIds.includes(n.id)) return false;
    const target = (n.targetDeviceId || 'all').trim();
    if (!target || target === 'all') return true;
    return Boolean(deviceID && target.toUpperCase() === deviceID.toUpperCase());
  });
}

export function computeCustomerStats(
  history: { sales: any[]; debts: any[] },
  showDetails: unknown, // truthy when a customer's details are open (selected customer object)
  getSaleCashPaid: (sale: any) => number
): { totalPurchased: number; totalPaid: number } {
  if (!showDetails) return { totalPurchased: 0, totalPaid: 0 };
  // Total purchases: sum of sales + standalone debt adjustments (type === 'purchase')
  const salesTotal = history.sales.reduce((sum, s) => sum + (Number(s.total_amount) || 0), 0);
  const manualDebtIncreases = history.debts
    .filter(d => !d.sale_id && d.type === 'purchase')
    .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const totalPurchased = salesTotal + manualDebtIncreases;

  // Total payments: standalone debt payments + capped sale payments (excess > total_amount is already counted in directPayments/debts)
  const directPayments = history.debts
    .filter(d => (!d.sale_id && d.type === 'payment') || (d.sale_id && d.type === 'payment'))
    .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const salesPaid = history.sales.reduce((sum, s) => sum + getSaleCashPaid(s), 0);
  const totalPaid = directPayments + salesPaid;

  return { totalPurchased, totalPaid };
}

export function buildCustomerLedgerEntries(history: { sales: any[]; debts: any[] }) {
  const entries = [
    ...history.sales.map(s => ({ ...s, entryType: 'sale' })),
    ...history.debts.filter(d => !d.sale_id).map(d => ({ ...d, entryType: 'debt_entry' }))
  ];
  return entries.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function deriveProductCategories(products: Array<{ category?: string | null }>): string[] {
  const rawCategories = Array.from(new Set(products.map(p => p.category).filter(Boolean) as string[]));
  const filtered = rawCategories.filter(cat => cat !== 'الكل');
  return ['الكل', ...filtered];
}

export function countProductsByCategory(products: Array<{ category?: string | null }>): Record<string, number> {
  const counts: Record<string, number> = {};
  products.forEach(p => {
    const cat = p.category || 'عام';
    counts[cat] = (counts[cat] || 0) + 1;
  });
  // For 'الكل', count all products
  counts['الكل'] = products.length;
  return counts;
}

export function computePosProducts<P extends { id?: number }>(
  products: P[],
  activeUser: any,
  allStockAllocations: any[]
): P[] {
  if (!activeUser || activeUser.role === 'admin' || !activeUser.offline_stock_only) {
    return products;
  }
  return products.map(p => ({
    ...p,
    stock_quantity: getUserProductStockLimit({ user: activeUser, product: p as any, allocations: allStockAllocations })
  })) as P[];
}

export type { Identified };
