import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { X, CheckCircle2, XCircle, Clock, ShieldCheck, ArrowLeftRight, Receipt, Package, Radio, Smartphone, ShoppingBag } from 'lucide-react';
import type { AccountingVoucher, AppUser, CashBox, CashBoxTransfer, StockTransfer } from '../../db';
import type { CloudBranchActivity } from '../../services/workspaceCloud';

export interface ApprovalInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  vouchers: AccountingVoucher[];
  cashBoxTransfers: CashBoxTransfer[];
  stockTransfers: StockTransfer[];
  cashBoxes: CashBox[];
  activeUser: AppUser | null;
  formatPrice: (val: number) => string;
  liveActivities?: CloudBranchActivity[];
  currentDeviceId?: string;
  onApproveVoucher: (voucher: AccountingVoucher) => Promise<void>;
  onRejectVoucher: (voucher: AccountingVoucher, reason: string) => Promise<void>;
  onApproveCashTransfer: (transfer: CashBoxTransfer) => Promise<void>;
  onRejectCashTransfer: (transfer: CashBoxTransfer, reason: string) => Promise<void>;
  onApproveStockTransfer: (transfer: StockTransfer) => Promise<void>;
  onRejectStockTransfer: (transfer: StockTransfer, reason: string) => Promise<void>;
}

export const ApprovalInboxModal: React.FC<ApprovalInboxModalProps> = ({
  isOpen,
  onClose,
  vouchers,
  cashBoxTransfers,
  stockTransfers,
  cashBoxes,
  activeUser,
  formatPrice,
  liveActivities = [],
  currentDeviceId,
  onApproveVoucher,
  onRejectVoucher,
  onApproveCashTransfer,
  onRejectCashTransfer,
  onApproveStockTransfer,
  onRejectStockTransfer
}) => {
  const [tab, setTab] = useState<'pending' | 'history' | 'live_feed'>('pending');
  const [liveFilter, setLiveFilter] = useState<'all' | 'sale' | 'finance' | 'stock' | 'device'>('all');
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const filteredLiveActivities = useMemo(() => {
    return liveActivities.filter((item) => {
      if (liveFilter === 'all') return true;
      if (liveFilter === 'sale') return item.kind === 'sale';
      if (liveFilter === 'finance') return item.kind === 'voucher' || item.kind === 'cash_transfer';
      if (liveFilter === 'stock') return item.kind === 'stock_transfer' || item.kind === 'stock_adjustment';
      if (liveFilter === 'device') return item.kind === 'device_joined';
      return true;
    });
  }, [liveActivities, liveFilter]);

  const canApprove = !activeUser || activeUser.role === 'admin';
  const boxName = (id?: number | null) => cashBoxes.find((b) => b.id === id)?.name || `صندوق #${id ?? '-'}`;

  const pendingVouchers = useMemo(() => vouchers.filter((v) => v.approval_status === 'pending'), [vouchers]);
  const pendingCashTransfers = useMemo(() => cashBoxTransfers.filter((t) => t.approval_status === 'pending'), [cashBoxTransfers]);
  const pendingStockTransfers = useMemo(() => stockTransfers.filter((s) => s.approval_status === 'pending'), [stockTransfers]);
  const totalPending = pendingVouchers.length + pendingCashTransfers.length + pendingStockTransfers.length;

  const historyItems = useMemo(() => {
    const items: Array<{ id: string; title: string; subtitle: string; amountLabel: string; status: 'approved' | 'rejected'; by?: string; at?: string; reason?: string }> = [];
    vouchers
      .filter((v) => v.approval_status === 'approved' || v.approval_status === 'rejected')
      .slice(0, 25)
      .forEach((v) => {
        items.push({
          id: `hv-${v.id}`,
          title: `${v.voucher_type === 'receipt' ? 'سند قبض' : 'سند صرف'} #${v.voucher_number}`,
          subtitle: `${v.party_name} • ${boxName(v.cash_box_id)}`,
          amountLabel: formatPrice(v.amount),
          status: v.approval_status === 'rejected' ? 'rejected' : 'approved',
          by: v.approved_by,
          at: v.approved_at || v.created_at,
          reason: v.rejection_reason
        });
      });
    cashBoxTransfers
      .filter((t) => t.approval_status === 'approved' || t.approval_status === 'rejected')
      .slice(0, 25)
      .forEach((t) => {
        items.push({
          id: `hct-${t.id}`,
          title: `تحويل نقدي ${t.voucher_number || `#${t.id}`}`,
          subtitle: `${boxName(t.from_cash_box_id)} ➔ ${boxName(t.to_cash_box_id)}`,
          amountLabel: formatPrice(t.amount),
          status: t.approval_status === 'rejected' ? 'rejected' : 'approved',
          by: t.approved_by,
          at: t.approved_at || t.created_at,
          reason: t.rejection_reason
        });
      });
    stockTransfers
      .filter((s) => s.approval_status === 'approved' || s.approval_status === 'rejected')
      .slice(0, 25)
      .forEach((s) => {
        items.push({
          id: `hst-${s.id}`,
          title: `تحويل مخزني ${s.transfer_number}`,
          subtitle: `${s.product_name} (${s.to_user_name || 'الموزع'})`,
          amountLabel: `${s.quantity} وحدة`,
          status: s.approval_status === 'rejected' ? 'rejected' : 'approved',
          by: s.approved_by,
          at: s.approved_at || s.created_at,
          reason: s.rejection_reason
        });
      });
    return items.sort((a, b) => new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime());
  }, [vouchers, cashBoxTransfers, stockTransfers, cashBoxes]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[92] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md" dir="rtl">
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 14 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 14 }}
        className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] text-right"
      >
        <div className="bg-gradient-to-l from-amber-600 to-orange-600 p-5 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/15 rounded-2xl border border-white/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">مركز الاعتمادات والموافقات ({totalPending})</h3>
              <p className="text-[11px] text-amber-100 font-medium">
                مراجعة واعتماد السندات المالية، تحويلات الصناديق، وحوالات المخزون قبل ترحيلها
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3.5 pb-2 border-b border-slate-100 bg-slate-50 flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
              tab === 'pending' ? 'bg-amber-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            المعلقة بانتظار القرار ({totalPending})
          </button>
          <button
            type="button"
            onClick={() => setTab('live_feed')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer inline-flex items-center gap-1.5 ${
              tab === 'live_feed' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>متابعة الفروع والموظفين ({liveActivities.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
              tab === 'history' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            سجل الاعتمادات السابقة
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-3 custom-scrollbar">
          {tab === 'pending' ? (
            totalPending === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                ✅ لا توجد طلبات أو سندات معلقة بانتظار الاعتماد حالياً.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingVouchers.map((v) => {
                  const key = `v-${v.id}`;
                  return (
                    <div key={key} className="p-4 rounded-2xl border-2 border-amber-200 bg-amber-50/40 space-y-2.5">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="text-[10px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                            <Receipt className="w-3 h-3" /> {v.voucher_type === 'receipt' ? 'سند قبض' : 'سند صرف'} ({v.voucher_number})
                          </span>
                          <h4 className="text-sm font-black text-slate-800 mt-1">{v.party_name}</h4>
                          <p className="text-[11px] text-slate-600 font-bold">
                            الصندوق: {boxName(v.cash_box_id)} • المحرر: {v.user_name || 'موظف'}
                          </p>
                          {v.notes && <p className="text-[11px] text-slate-500 mt-0.5">{v.notes}</p>}
                        </div>
                        <span className="font-mono font-black text-base text-amber-800">{formatPrice(v.amount)}</span>
                      </div>
                      {canApprove && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={rejectReasons[key] || ''}
                            onChange={(e) => setRejectReasons((p) => ({ ...p, [key]: e.target.value }))}
                            placeholder="سبب الرفض (اختياري)..."
                            className="flex-1 p-2 bg-white border border-slate-200 rounded-xl text-[11px]"
                          />
                          <button
                            type="button"
                            disabled={busyKey === key}
                            onClick={async () => {
                              setBusyKey(key);
                              try {
                                await onApproveVoucher(v);
                              } finally {
                                setBusyKey(null);
                              }
                            }}
                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black cursor-pointer"
                          >
                            اعتماد وترحيل ✅
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === key}
                            onClick={async () => {
                              setBusyKey(key);
                              try {
                                await onRejectVoucher(v, rejectReasons[key] || 'مرفوض من الإدارة');
                              } finally {
                                setBusyKey(null);
                              }
                            }}
                            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black cursor-pointer"
                          >
                            رفض ❌
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {pendingCashTransfers.map((t) => {
                  const key = `ct-${t.id}`;
                  return (
                    <div key={key} className="p-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 space-y-2.5">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="text-[10px] font-black text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                            <ArrowLeftRight className="w-3 h-3" /> تحويل نقدي بين الصناديق ({t.voucher_number || `#${t.id}`})
                          </span>
                          <h4 className="text-sm font-black text-slate-800 mt-1">
                            {boxName(t.from_cash_box_id)} ➔ {boxName(t.to_cash_box_id)}
                          </h4>
                          <p className="text-[11px] text-slate-600 font-bold">بواسطة: {t.created_by || 'موظف'}</p>
                          {t.notes && <p className="text-[11px] text-slate-500 mt-0.5">{t.notes}</p>}
                        </div>
                        <span className="font-mono font-black text-base text-indigo-800">{formatPrice(t.amount)}</span>
                      </div>
                      {canApprove && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={rejectReasons[key] || ''}
                            onChange={(e) => setRejectReasons((p) => ({ ...p, [key]: e.target.value }))}
                            placeholder="سبب الرفض (اختياري)..."
                            className="flex-1 p-2 bg-white border border-slate-200 rounded-xl text-[11px]"
                          />
                          <button
                            type="button"
                            disabled={busyKey === key}
                            onClick={async () => {
                              setBusyKey(key);
                              try {
                                await onApproveCashTransfer(t);
                              } finally {
                                setBusyKey(null);
                              }
                            }}
                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black cursor-pointer"
                          >
                            اعتماد التحويل ✅
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === key}
                            onClick={async () => {
                              setBusyKey(key);
                              try {
                                await onRejectCashTransfer(t, rejectReasons[key] || 'مرفوض من الإدارة');
                              } finally {
                                setBusyKey(null);
                              }
                            }}
                            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black cursor-pointer"
                          >
                            رفض ❌
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {pendingStockTransfers.map((s) => {
                  const key = `st-${s.id}`;
                  return (
                    <div key={key} className="p-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 space-y-2.5">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                            <Package className="w-3 h-3" /> تحويل مخزني ({s.transfer_number})
                          </span>
                          <h4 className="text-sm font-black text-slate-800 mt-1">{s.product_name}</h4>
                          <p className="text-[11px] text-slate-600 font-bold">
                            {s.from_location === 'main_warehouse' ? `المستودع الرئيسي ➔ ${s.to_user_name}` : `${s.to_user_name} ➔ إرجاع للمستودع`}
                            {' • '}مقدم الطلب: {s.requested_by || 'موظف'}
                          </p>
                          {s.notes && <p className="text-[11px] text-slate-500 mt-0.5">{s.notes}</p>}
                        </div>
                        <span className="font-mono font-black text-base text-emerald-800">{s.quantity} قطعة</span>
                      </div>
                      {canApprove && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={rejectReasons[key] || ''}
                            onChange={(e) => setRejectReasons((p) => ({ ...p, [key]: e.target.value }))}
                            placeholder="سبب الرفض (اختياري)..."
                            className="flex-1 p-2 bg-white border border-slate-200 rounded-xl text-[11px]"
                          />
                          <button
                            type="button"
                            disabled={busyKey === key}
                            onClick={async () => {
                              setBusyKey(key);
                              try {
                                await onApproveStockTransfer(s);
                              } finally {
                                setBusyKey(null);
                              }
                            }}
                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black cursor-pointer"
                          >
                            اعتماد وترحيل المخزون ✅
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === key}
                            onClick={async () => {
                              setBusyKey(key);
                              try {
                                await onRejectStockTransfer(s, rejectReasons[key] || 'مرفوض من الإدارة');
                              } finally {
                                setBusyKey(null);
                              }
                            }}
                            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black cursor-pointer"
                          >
                            رفض ❌
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : tab === 'live_feed' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'sale', label: 'المبيعات' },
                  { id: 'finance', label: 'السندات والتحويلات' },
                  { id: 'stock', label: 'المخزون' },
                  { id: 'device', label: 'الأجهزة المتصلة' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLiveFilter(f.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer transition-colors ${
                      liveFilter === f.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredLiveActivities.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  📡 لا توجد حركات مسجلة من الفروع والموظفين حتى الآن في هذا القسم.
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredLiveActivities.slice(0, 60).map((act) => {
                    const isRemote = Boolean(act.sourceDeviceId && currentDeviceId && act.sourceDeviceId !== currentDeviceId);
                    const isMoney = act.kind === 'sale' || act.kind === 'voucher' || act.kind === 'cash_transfer';
                    const formattedAmount = isMoney && !Number.isNaN(Number(act.amountLabel.replace(/,/g, '')))
                      ? formatPrice(Number(act.amountLabel.replace(/,/g, '')))
                      : act.amountLabel;

                    return (
                      <div key={act.id} className="p-3 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className={`p-2 rounded-xl shrink-0 ${
                            act.kind === 'sale' ? 'bg-emerald-50 text-emerald-700' :
                            act.kind === 'voucher' ? 'bg-amber-50 text-amber-700' :
                            act.kind === 'cash_transfer' ? 'bg-indigo-50 text-indigo-700' :
                            act.kind === 'device_joined' ? 'bg-sky-50 text-sky-700' :
                            'bg-violet-50 text-violet-700'
                          }`}>
                            {act.kind === 'sale' ? <ShoppingBag className="w-4 h-4" /> :
                             act.kind === 'voucher' ? <Receipt className="w-4 h-4" /> :
                             act.kind === 'cash_transfer' ? <ArrowLeftRight className="w-4 h-4" /> :
                             act.kind === 'device_joined' ? <Smartphone className="w-4 h-4" /> :
                             <Package className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-black text-slate-800">{act.title}</span>
                              {isRemote && (
                                <span className="text-[9px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded-full">
                                  من فرع/موظف 📡
                                </span>
                              )}
                              {act.status === 'pending' && (
                                <span className="text-[9px] font-black bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">
                                  بانتظار الاعتماد
                                </span>
                              )}
                              {act.status === 'rejected' && (
                                <span className="text-[9px] font-black bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded-full">
                                  مرفوض
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 font-bold truncate mt-0.5">{act.subtitle}</p>
                            {act.createdAt && (
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{new Date(act.createdAt).toLocaleString('ar-SA')}</span>
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="font-mono font-black text-xs text-slate-900 shrink-0">{formattedAmount}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : historyItems.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs font-bold">لا يوجد سجل اعتمادات سابقة حتى الآن.</div>
          ) : (
            <div className="space-y-2">
              {historyItems.map((h) => (
                <div key={h.id} className="p-3 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-slate-800">{h.title}</span>
                      {h.status === 'approved' ? (
                        <span className="text-[9px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" /> معتمد
                        </span>
                      ) : (
                        <span className="text-[9px] font-black bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                          <XCircle className="w-2.5 h-2.5" /> مرفوض
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 font-bold">
                      {h.subtitle} {h.by ? `• المعتمد: ${h.by}` : ''}
                    </p>
                    {h.reason && <p className="text-[10px] text-rose-600">{h.reason}</p>}
                  </div>
                  <span className="font-mono font-black text-xs text-slate-800">{h.amountLabel}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
