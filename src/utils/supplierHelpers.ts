import type { AccountingVoucher, Supplier, SupplierPayment } from '../db';
import type { SupplierBreakdownMetrics } from './accounting';

export type SupplierSortType =
  | 'net_desc'
  | 'balance_desc'
  | 'paid_desc'
  | 'newest'
  | 'oldest'
  | 'name_asc';

export type SupplierStatusFilter = 'all' | 'due' | 'pending_debt' | 'settled';

export interface FilterAndSortSuppliersParams {
  suppliers: Supplier[];
  metricsById: Map<number, SupplierBreakdownMetrics>;
  searchTerm: string;
  statusFilter: SupplierStatusFilter;
  sortType: SupplierSortType;
}

export function filterAndSortSuppliers({
  suppliers,
  metricsById,
  searchTerm,
  statusFilter,
  sortType,
}: FilterAndSortSuppliersParams): Supplier[] {
  const term = searchTerm.trim().toLowerCase();

  const filtered = suppliers.filter((s) => {
    const m = s.id !== undefined ? metricsById.get(s.id) : undefined;
    const currentBalance = m ? m.currentBalance : Number(s.balance || 0);
    const pendingDebt = m ? m.pendingDebtDues : 0;
    const netWithInventory = m ? m.netTotalWithInventory : currentBalance;

    if (statusFilter === 'due' && currentBalance <= 0.001) return false;
    if (statusFilter === 'pending_debt' && pendingDebt <= 0.001) return false;
    if (statusFilter === 'settled' && (currentBalance > 0.001 || netWithInventory > 0.001)) return false;

    if (!term) return true;
    const nameMatch = (s.name || '').toLowerCase().includes(term);
    const phoneMatch = (s.phone || '').toLowerCase().includes(term);
    const companyMatch = (s.company || '').toLowerCase().includes(term);
    const notesMatch = (s.notes || '').toLowerCase().includes(term);
    return nameMatch || phoneMatch || companyMatch || notesMatch;
  });

  return [...filtered].sort((a, b) => {
    const mA = a.id !== undefined ? metricsById.get(a.id) : undefined;
    const mB = b.id !== undefined ? metricsById.get(b.id) : undefined;
    const balA = mA ? mA.currentBalance : Number(a.balance || 0);
    const balB = mB ? mB.currentBalance : Number(b.balance || 0);
    const netA = mA ? mA.netTotalWithInventory : balA;
    const netB = mB ? mB.netTotalWithInventory : balB;
    const paidA = mA ? mA.totalPaid : 0;
    const paidB = mB ? mB.totalPaid : 0;

    switch (sortType) {
      case 'net_desc':
        if (Math.abs(netB - netA) > 0.001) return netB - netA;
        return balB - balA;
      case 'balance_desc':
        if (Math.abs(balB - balA) > 0.001) return balB - balA;
        return netB - netA;
      case 'paid_desc':
        if (Math.abs(paidB - paidA) > 0.001) return paidB - paidA;
        return (b.id || 0) - (a.id || 0);
      case 'newest':
        return (b.id || 0) - (a.id || 0);
      case 'oldest':
        return (a.id || 0) - (b.id || 0);
      case 'name_asc':
        return (a.name || '').localeCompare(b.name || '', 'ar');
      default:
        return 0;
    }
  });
}

export interface SupplierReversalStore {
  getPayment: (id: number) => Promise<SupplierPayment | undefined>;
  deletePayment: (id: number) => Promise<void>;
  getSupplier: (id: number) => Promise<Supplier | undefined>;
  updateSupplierBalance: (id: number, balance: number) => Promise<void>;
  findLinkedVouchers: (paymentId: number) => Promise<AccountingVoucher[]>;
  deleteVoucher: (id: number) => Promise<void>;
}

export interface ReverseSupplierPaymentResult {
  reversed: boolean;
  amount: number;
  supplierId?: number;
  supplierName?: string;
  newBalance?: number;
  deletedVouchers: AccountingVoucher[];
}

export async function executeReverseSupplierPayment(
  paymentId: number,
  store: SupplierReversalStore,
  roundAmount: (val: number) => number = (val) => Number(val.toFixed(2))
): Promise<ReverseSupplierPaymentResult> {
  const freshPayment = await store.getPayment(paymentId);
  if (!freshPayment) {
    return { reversed: false, amount: 0, deletedVouchers: [] };
  }

  const amount = Number(freshPayment.amount || 0);
  const freshSupplier = await store.getSupplier(freshPayment.supplier_id);
  let newBalance: number | undefined;

  if (freshSupplier && freshSupplier.id != null) {
    newBalance = roundAmount(Number(freshSupplier.balance || 0) + amount);
    await store.updateSupplierBalance(freshSupplier.id, newBalance);
  }

  const linkedVouchers = await store.findLinkedVouchers(paymentId);
  for (const voucher of linkedVouchers) {
    if (voucher.id != null) {
      await store.deleteVoucher(voucher.id);
    }
  }

  await store.deletePayment(paymentId);

  return {
    reversed: true,
    amount,
    supplierId: freshPayment.supplier_id,
    supplierName: freshSupplier?.name,
    newBalance,
    deletedVouchers: linkedVouchers,
  };
}
