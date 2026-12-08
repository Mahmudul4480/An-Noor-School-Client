import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Banknote, FileText, Loader2, X } from 'lucide-react';
import { useT } from '../../i18n';
import { formatDateTime } from '../../lib/utils';
import { cn } from '../../lib/utils';
import { invoiceDue, planCollection } from '../../lib/feeDue';
import { markInvoicePaidAtSchool } from '../../lib/invoices';
import { getCurrentActorLabel } from '../../lib/actor';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { InvoiceReceiptModal } from '../InvoiceReceiptModal';
import { bnFont, fieldInput, fieldLabel, goldButton, ghostButton } from './panelChrome';
import type { LedgerAccount, PaymentMethod, StudentInvoice } from '../../types';

type CollectionMethod = Exclude<PaymentMethod, 'gateway' | 'online'>;

const METHOD_FOR_ACCOUNT: Record<LedgerAccount['type'], CollectionMethod> = {
  cash: 'cash',
  bank: 'bank',
  mobile: 'mobile',
  online: 'bank',
  nominal: 'cash',
};

interface CollectFeeModalProps {
  invoice: StudentInvoice;
  accounts: LedgerAccount[];
  nominalAccounts: LedgerAccount[];
  onClose: () => void;
  onSubmitted: (message: string) => void;
}

export function CollectFeeModal({ invoice, accounts, nominalAccounts, onClose, onSubmitted }: CollectFeeModalProps) {
  const { t, n } = useT();
  const due = invoiceDue(invoice);
  const [amountInput, setAmountInput] = React.useState(String(due));
  const [touched, setTouched] = React.useState(false);
  const [note, setNote] = React.useState('');
  const [accountId, setAccountId] = React.useState(accounts.find((account) => account.id === 'main-cash')?.id || accounts[0]?.id || '');
  const [method, setMethod] = React.useState<CollectionMethod>('cash');
  const [reference, setReference] = React.useState('');
  const [discount, setDiscount] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [discountAccount, setDiscountAccount] = React.useState('');
  const [fieldError, setFieldError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [receiptId, setReceiptId] = React.useState<string | undefined>();

  const discountNum = Math.max(0, parseFloat(discount) || 0);
  const cashNum = touched ? (parseFloat(amountInput) || 0) : Math.max(0, due - discountNum);
  const plan = planCollection(invoice, cashNum, discountNum);
  const history = (invoice.installments ?? []).filter((item) => item.status === 'approved');

  const flag = (message: string) => {
    setFieldError(message);
    const el = document.getElementById('field-collectAmount');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => el?.focus(), 200);
    showToast('error', message, t('common.fixField'));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!accountId) {
      showToast('error', t('fee.collect'), 'Receiving account select করুন।');
      return;
    }
    if (method !== 'cash' && !reference.trim()) {
      showToast('error', t('fee.collect'), 'Bank / mobile payment-এর deposit slip বা transaction number দিন।');
      return;
    }
    if (plan.ok === false) {
      flag(plan.code === 'over' ? t('fee.over', { due: n(due) }) : t('fee.badAmount', { due: n(due) }));
      return;
    }
    setBusy(true);
    try {
      await markInvoicePaidAtSchool({
        invoiceId: invoice.id,
        accountId,
        paymentMethod: method,
        reference: reference.trim() || undefined,
        amount: plan.cash,
        note: note.trim() || undefined,
        discountAmount: plan.discount || undefined,
        discountReason: reason || undefined,
        discountAccountId: discountAccount || undefined,
        requestedBy: getCurrentActorLabel('Accounts Department'),
      });
      showToast('success', t('fee.collect'), t('fee.sent'));
      onSubmitted(t('fee.sent'));
    } catch (error) {
      flag(userErrorMessage(error, t('fee.badAmount', { due: n(due) })));
    } finally {
      setBusy(false);
    }
  };

  const dialog = (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="collect-fee-title"
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="bg-white rounded-[2rem] border border-school-border shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          style={bnFont}
        >
          <div className="p-6 border-b border-school-border flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-school-muted uppercase tracking-widest">{invoice.invoiceNumber}</p>
              <h3 id="collect-fee-title" className="text-lg font-black text-school-blue uppercase tracking-tight">{t('fee.collect')}</h3>
            </div>
            <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-school-muted"><X size={18} /></button>
          </div>
          <form onSubmit={submit} className="p-6 space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <p className="text-sm font-black text-school-blue uppercase">{invoice.studentName}</p>
              <p className="text-[10px] font-bold text-school-muted mt-0.5">{invoice.className} · {invoice.lineItems.map((item) => item.label).join(', ')}</p>
              <p className="text-lg font-black text-school-blue mt-2">৳ {n(due)} <span className="text-[10px] font-bold text-school-muted uppercase tracking-widest">{t('fee.due')}</span></p>
              {invoice.paymentApprovalStatus === 'pending' && (
                <p className="mt-2 text-[11px] font-bold text-school-blue">{t('fee.pending', { amount: n(invoice.pendingPaymentAmount || 0) })}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className={fieldLabel}>{t('fee.amountNow')}
                <input
                  id="field-collectAmount"
                  type="number"
                  min={0}
                  value={touched ? amountInput : String(Math.max(0, due - discountNum))}
                  onChange={(event) => { setTouched(true); setAmountInput(event.target.value); setFieldError(''); }}
                  className={cn(fieldInput, fieldError && 'border-red-500 bg-red-50 ring-2 ring-red-200')}
                />
              </label>
              <div>
                <p className={fieldLabel}>{t('fee.dueAfter')}</p>
                <div className={cn('mt-1 px-4 py-2.5 rounded-xl border text-sm font-black', plan.ok && plan.dueAfter > 0 ? 'bg-red-50 border-red-200 text-red-600' : 'bg-slate-50 border-slate-100 text-school-muted')}>
                  ৳ {n(plan.ok ? plan.dueAfter : due)}
                </div>
              </div>
            </div>
            {fieldError && <p className="text-[11px] font-bold text-red-600">{fieldError}</p>}

            <label className={fieldLabel}>{t('fee.note')}
              <input value={note} onChange={(event) => setNote(event.target.value)} className={fieldInput} />
            </label>

            <label className={fieldLabel}>Received In Account
              <select
                value={accountId}
                onChange={(event) => {
                  const next = event.target.value;
                  setAccountId(next);
                  const account = accounts.find((item) => item.id === next);
                  if (account) setMethod(METHOD_FOR_ACCOUNT[account.type]);
                }}
                className={fieldInput}
              >
                <option value="">Select account...</option>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.name} ({account.type})</option>)}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              {(['cash', 'bank', 'mobile'] as CollectionMethod[]).map((item) => (
                <button key={item} type="button" onClick={() => setMethod(item)} className={cn('px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border', method === item ? 'bg-school-blue text-white border-school-blue' : 'bg-slate-50 text-school-muted border-slate-100')}>
                  {item}
                </button>
              ))}
            </div>
            {method !== 'cash' && (
              <input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Deposit slip / transaction no" className={fieldInput} />
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input value={discount} onChange={(event) => { setDiscount(event.target.value); setTouched(false); }} placeholder="ছাড় (৳)" className={fieldInput} />
              <select value={reason} onChange={(event) => setReason(event.target.value)} className={fieldInput}>
                <option value="">কারণ</option>
                <option>ভাই-বোন</option>
                <option>শিক্ষকের সন্তান</option>
                <option>আর্থিক অস্বচ্ছলতা</option>
                <option>মেধাবৃত্তি</option>
                <option>অন্যান্য</option>
              </select>
              <select value={discountAccount} onChange={(event) => setDiscountAccount(event.target.value)} className={fieldInput}>
                <option value="">ছাড়ের খাত</option>
                {nominalAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
            </div>
            <p className="text-[10px] font-bold text-school-muted">ছাড় না থাকলে ম্যানেজার অনুমোদন করেন। ছাড় থাকলে প্রিন্সিপাল অনুমোদন করেন।</p>

            <div>
              <p className="text-[10px] font-black text-school-muted uppercase tracking-widest mb-2">{t('fee.history')}</p>
              {history.length === 0 ? (
                <p className="text-xs text-school-muted">{t('fee.noHistory')}</p>
              ) : (
                <ul className="space-y-2">
                  {history.map((item) => {
                    const account = accounts.find((entry) => entry.id === item.accountId);
                    return (
                      <li key={item.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <div>
                          <p className="text-xs font-black text-school-blue">৳ {item.amount.toLocaleString('en-BD')} · {item.receiptNumber}</p>
                          <p className="text-[10px] font-bold text-school-muted">{formatDateTime(item.approvedAt || item.requestedAt)} · {account?.name || item.accountId}</p>
                        </div>
                        <button type="button" onClick={() => setReceiptId(item.id)} className="inline-flex items-center gap-1 px-3 py-2 bg-white rounded-lg text-[9px] font-black uppercase tracking-widest text-school-blue border border-slate-100">
                          <FileText size={12} /> {t('fee.receipt')}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className={ghostButton}>{t('action.cancel')}</button>
              <button type="submit" disabled={busy || invoice.paymentApprovalStatus === 'pending' || due <= 0} className={goldButton}>
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Banknote size={14} />}
                {t('action.submitForApproval')}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
      {receiptId && (
        <InvoiceReceiptModal
          invoice={invoice}
          installmentId={receiptId}
          account={accounts.find((account) => account.id === history.find((item) => item.id === receiptId)?.accountId)}
          onClose={() => setReceiptId(undefined)}
        />
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return dialog;
  return createPortal(dialog, document.body);
}
