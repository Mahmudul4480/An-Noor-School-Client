import React from 'react';
import { Printer, Stamp } from 'lucide-react';
import { fetchTransferCertificates, reviewTransferCertificate, type TransferCertificate } from '../../lib/transferCertificates';
import { buildTransferHtml } from '../../lib/resultPrint';
import { downloadHtmlPdf } from '../../lib/printHtml';
import { isOwnerLevel, readStoredRole } from '../../lib/roles';
import { getCurrentActorLabel } from '../../lib/actor';
import { formatDateTime } from '../../lib/utils';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { useT } from '../../i18n';
import type { DictKey } from '../../i18n/en';
import { bnFont, goldButton, ghostButton, kicker, panelCard, panelTitle, tableHead } from './panelChrome';

const STATUS_KEY: Record<string, DictKey> = {
  pending: 'status.pending',
  issued: 'status.issued',
  rejected: 'status.rejected',
};

function labelsOf(t: ReturnType<typeof useT>['t']) {
  return {
    title: t('tc.title'),
    serial: t('field.serial'),
    student: t('field.student'),
    father: 'Father',
    guardian: 'Guardian',
    lastClass: t('tc.lastClass'),
    session: t('field.session'),
    dues: t('field.status'),
    reason: t('tc.reason'),
    issueDate: t('tc.issueDate'),
    principal: t('results.principalSign'),
  };
}

export function TransferCertificatePanel() {
  const { t, lang } = useT();
  const owner = isOwnerLevel(readStoredRole());
  const [rows, setRows] = React.useState<TransferCertificate[]>([]);

  const load = React.useCallback(async () => {
    setRows(await fetchTransferCertificates());
  }, []);

  React.useEffect(() => { load().catch((error) => showToast('error', t('tc.title'), userErrorMessage(error))); }, [load, t]);

  const printOne = async (record: TransferCertificate) => {
    const html = buildTransferHtml([{
      serial: record.serial || '—',
      studentName: record.studentName,
      studentId: record.studentId,
      fatherName: record.fatherName,
      guardianName: record.guardianName,
      className: record.className,
      section: record.section,
      academicYear: record.academicYear || '',
      duesText: record.duesClear ? t('status.duesClear') : t('status.duesDue'),
      reason: record.reason,
      issueDate: formatDateTime(record.issuedAt || record.requestedAt),
      labels: { ...labelsOf(t), father: lang === 'bn' ? 'পিতা' : 'Father', guardian: lang === 'bn' ? 'অভিভাবক' : 'Guardian' },
    }], lang);
    await downloadHtmlPdf(`${record.serial || record.id}.pdf`, html);
  };

  const review = async (record: TransferCertificate, action: 'approved' | 'rejected') => {
    try {
      await reviewTransferCertificate({ record, action, actor: getCurrentActorLabel('Principal') });
      showToast('success', action === 'approved' ? t('tc.issued') : t('tc.rejected'));
      await load();
    } catch (error) {
      showToast('error', t('tc.title'), userErrorMessage(error));
    }
  };

  return (
    <section className={`${panelCard} space-y-4`} style={bnFont}>
      <div>
        <p className={kicker}>TC</p>
        <h3 className={panelTitle}>{t('tc.list')}</h3>
        <p className="text-xs text-school-muted font-medium mt-1">{t('tc.subtitle')}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-school-border">
              <th className={tableHead}>{t('field.serial')}</th>
              <th className={tableHead}>{t('field.student')}</th>
              <th className={tableHead}>{t('tc.lastClass')}</th>
              <th className={tableHead}>{t('field.status')}</th>
              <th className={tableHead}>{t('field.action')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-sm text-school-muted">{t('empty.noTc')}</td></tr>
            )}
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100">
                <td className="p-3 font-black text-school-blue">{row.serial || '—'}</td>
                <td className="p-3">
                  <p className="font-bold text-school-blue">{row.studentName}</p>
                  <p className="text-[11px] text-school-muted">{row.studentId}</p>
                </td>
                <td className="p-3">{row.className}{row.section ? ` · ${row.section}` : ''} · {row.academicYear || '—'}</td>
                <td className="p-3 text-[10px] font-black uppercase tracking-widest">{t(STATUS_KEY[row.status] ?? 'status.pending')}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    {owner && row.status === 'pending' && (
                      <>
                        <button type="button" onClick={() => review(row, 'approved')} className={goldButton}><Stamp size={14} /> {t('tc.approveIssue')}</button>
                        <button type="button" onClick={() => review(row, 'rejected')} className={ghostButton}>{t('action.reject')}</button>
                      </>
                    )}
                    {row.status === 'issued' && (
                      <button type="button" onClick={() => { void printOne(row); }} className={goldButton}><Printer size={14} /> {t('action.reprint')}</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
