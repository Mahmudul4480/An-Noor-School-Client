import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Wallet, X } from 'lucide-react';
import { useT } from '../../i18n';
import { invoiceDue } from '../../lib/feeDue';
import { fetchInvoices } from '../../lib/invoices';
import { fetchAccounts, ONLINE_PAYMENT_ACCOUNT_ID } from '../../lib/ledger';
import { userErrorMessage } from '../../lib/errorMessages';
import { showToast } from '../../lib/toast';
import { formatDateTime } from '../../lib/utils';
import { CollectFeeModal } from './CollectFeeModal';
import { bnFont, goldButton, panelTitle } from './panelChrome';
import type { LedgerAccount, Student, StudentInvoice } from '../../types';

export function StudentFeeLedger({ student, onClose }: { student: Student; onClose: () => void }) {
  const { t, n } = useT();
  const [invoices, setInvoices] = React.useState<StudentInvoice[]>([]);
  const [accounts, setAccounts] = React.useState<LedgerAccount[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [collecting, setCollecting] = React.useState<StudentInvoice | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [rows, books] = await Promise.all([
        fetchInvoices({ studentId: student.studentId }),
        fetchAccounts(),
      ]);
      setInvoices(rows);
      setAccounts(books);
    } catch (error) {
      showToast('error', t('fee.ledger'), userErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [student.studentId, t]);

  React.useEffect(() => { load().catch(() => undefined); }, [load]);

  const collectionAccounts = accounts.filter((account) => account.id !== ONLINE_PAYMENT_ACCOUNT_ID);
  const nominalAccounts = accounts.filter((account) => account.type === 'nominal');
  const openDue = invoices.reduce((sum, invoice) => sum + (invoice.status === 'cancelled' || invoice.status === 'paid' ? 0 : invoiceDue(invoice)), 0);

  const dialog = (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.div role="dialog" aria-modal="true" aria-labelledby="fee-ledger-title" className="bg-white rounded-[2rem] border border-school-border shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto" style={bnFont} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="p-6 border-b border-school-border flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black text-school-muted uppercase tracking-widest">{student.studentId} · {student.class}</p>
              <h3 id="fee-ledger-title" className={panelTitle}>{t('fee.ledger')}</h3>
              <p className="text-xs font-bold text-school-blue mt-1">{student.name}</p>
            </div>
            <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-school-muted"><X size={18} /></button>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <span className="text-[10px] font-black uppercase tracking-widest text-school-muted">{t('fee.due')}</span>
              <span className={openDue > 0 ? 'text-lg font-black text-red-600' : 'text-lg font-black text-emerald-600'}>৳ {n(openDue)}</span>
            </div>
            {loading ? (
              <div className="py-12 text-center"><Loader2 className="animate-spin mx-auto text-school-blue" /></div>
            ) : invoices.length === 0 ? (
              <p className="text-sm text-school-muted text-center py-8">{t('fee.empty')}</p>
            ) : (
              invoices.map((invoice) => {
                const due = invoice.status === 'cancelled' ? 0 : invoiceDue(invoice);
                const approved = (invoice.installments ?? []).filter((item) => item.status === 'approved');
                return (
                  <article key={invoice.id} className="p-4 rounded-2xl border border-slate-100 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-black text-school-gold uppercase tracking-widest">{invoice.invoiceNumber}</p>
                        <p className="text-sm font-black text-school-blue">{invoice.lineItems.map((item) => item.label).join(', ')}</p>
                        <p className="text-[10px] font-bold text-school-muted">{formatDateTime(invoice.generatedAt)} · {invoice.status}</p>
                      </div>
                      <div className="text-right text-[11px] font-black">
                        <p className="text-school-muted">{t('fee.total')} ৳ {n(invoice.totalAmount)}</p>
                        <p className="text-emerald-600">{t('fee.paid')} ৳ {n(invoice.paidAmount)}</p>
                        <p className={due > 0 ? 'text-red-600' : 'text-school-muted'}>{t('fee.due')} ৳ {n(due)}</p>
                      </div>
                    </div>
                    {approved.length > 0 && (
                      <ul className="text-[11px] font-bold text-school-muted space-y-1">
                        {approved.map((item) => (
                          <li key={item.id}>{formatDateTime(item.approvedAt || item.requestedAt)} · {item.receiptNumber} · ৳ {n(item.amount)}</li>
                        ))}
                      </ul>
                    )}
                    {due > 0 && invoice.paymentApprovalStatus !== 'pending' && (
                      <button type="button" onClick={() => setCollecting(invoice)} className={goldButton}>
                        <Wallet size={14} /> {t('fee.collect')}
                      </button>
                    )}
                    {invoice.paymentApprovalStatus === 'pending' && (
                      <p className="text-[11px] font-bold text-school-blue">{t('fee.pending', { amount: n(invoice.pendingPaymentAmount || 0) })}</p>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );

  return (
    <>
      {typeof document === 'undefined' ? dialog : createPortal(dialog, document.body)}
      {collecting && (
        <CollectFeeModal
          invoice={collecting}
          accounts={collectionAccounts}
          nominalAccounts={nominalAccounts}
          onClose={() => setCollecting(null)}
          onSubmitted={() => { setCollecting(null); load().catch(() => undefined); }}
        />
      )}
    </>
  );
}
