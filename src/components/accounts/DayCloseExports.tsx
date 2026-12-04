import React from 'react';
import * as XLSX from 'xlsx';
import { fetchAdmissions } from '../../lib/admissions';
import { buildAccountStatement, periodRange, statementToCsv, type AccountStatement } from '../../lib/accountStatement';
import { formatAccountLabel } from '../../lib/accountLabel';
import { buildDayCloseSheet } from '../../lib/dayCloseSheet';
import { downloadDayClosePdf } from '../../lib/dayClosePdf';
import { fetchExpenses } from '../../lib/expenses';
import { fetchIncomeEntries } from '../../lib/income';
import { fetchInvoices } from '../../lib/invoices';
import { fetchAccounts, fetchEntries } from '../../lib/ledger';
import { downloadHtmlPdf, downloadTextFile, printableDocument } from '../../lib/printHtml';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import type { LedgerAccount, LedgerEntry } from '../../types';

const bn = { fontFamily: "'Anek Bangla', sans-serif" };

function categoryOf(entry: LedgerEntry, maps: { income: Map<string, string>; expense: Map<string, string>; admission: Map<string, string>; invoice: Map<string, string> }): string {
  if (entry.relatedType === 'income' && entry.relatedId && maps.income.get(entry.relatedId)) return maps.income.get(entry.relatedId)!;
  if (entry.relatedType === 'expense' && entry.relatedId && maps.expense.get(entry.relatedId)) return maps.expense.get(entry.relatedId)!;
  if (entry.relatedType === 'admission') return 'Admission Fee';
  if (entry.relatedType === 'invoice' && entry.relatedId && maps.invoice.get(entry.relatedId)) return maps.invoice.get(entry.relatedId)!;
  return entry.reference || 'Other';
}

function statementHtml(statements: AccountStatement[]): string {
  const body = statements.map((statement) => `
    <h2 style="font-size:13px">${statement.accountName}</h2>
    <p>খোলার ব্যালেন্স: ${statement.opening.toLocaleString('en-BD')} · ${statement.from} থেকে ${statement.to}</p>
    <table><thead><tr><th>তারিখ</th><th>ভাউচার</th><th>বিবরণ</th><th>ডেবিট</th><th>ক্রেডিট</th><th>ব্যালেন্স</th></tr></thead>
    <tbody>${statement.rows.map((row) => `<tr><td>${row.date}</td><td>${row.voucher}</td><td>${row.description}</td><td class="right">${row.debit || ''}</td><td class="right">${row.credit || ''}</td><td class="right">${row.balance.toLocaleString('en-BD')}</td></tr>`).join('')}</tbody></table>
    <p>বন্ধের ব্যালেন্স: ${statement.closing.toLocaleString('en-BD')}</p>`).join('');
  return printableDocument('অ্যাকাউন্ট স্টেটমেন্ট', body);
}

export function DayCloseExports({ date }: { date: string }) {
  const [accounts, setAccounts] = React.useState<LedgerAccount[]>([]);
  const [accountId, setAccountId] = React.useState('all');
  const [mode, setMode] = React.useState<'day' | 'month' | 'year' | 'custom'>('day');
  const [from, setFrom] = React.useState(date);
  const [to, setTo] = React.useState(date);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => { setFrom(date); setTo(date); }, [date]);
  React.useEffect(() => { fetchAccounts().then(setAccounts).catch(() => undefined); }, []);

  const loadContext = async () => {
    const [accountRows, entries, income, expenses, admissions, invoices] = await Promise.all([
      fetchAccounts(), fetchEntries(), fetchIncomeEntries(), fetchExpenses(), fetchAdmissions(), fetchInvoices(),
    ]);
    const maps = {
      income: new Map(income.map((row) => [row.id, row.category])),
      expense: new Map(expenses.map((row) => [row.id, row.category])),
      admission: new Map(admissions.map((row) => [row.id, 'Admission Fee'])),
      invoice: new Map(invoices.map((row) => [row.id, row.lineItems[0]?.label || 'Tuition Fee'])),
    };
    return { accountRows, entries, maps };
  };

  const pdf = async () => {
    setBusy(true);
    try {
      const { accountRows, entries, maps } = await loadContext();
      const advanceIds = new Set(
        (await fetchInvoices()).filter((invoice) => invoice.billingMonth > date.slice(0, 7)).map((invoice) => invoice.id),
      );
      const sheet = buildDayCloseSheet({
        date,
        accounts: accountRows,
        entries,
        categoryOf: (entry) => categoryOf(entry, maps),
        isAdvance: (entry) => entry.relatedType === 'invoice' && !!entry.relatedId && advanceIds.has(entry.relatedId),
      });
      await downloadDayClosePdf(sheet);
    } catch (error) {
      showToast('error', 'ডে ক্লোজ পিডিএফ', userErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const statements = async (): Promise<AccountStatement[]> => {
    const { accountRows, entries } = await loadContext();
    const range = mode === 'custom' ? { from, to } : periodRange(mode, from);
    const chosen = accountId === 'all' ? accountRows : accountRows.filter((account) => account.id === accountId);
    return chosen.map((account) => buildAccountStatement(account, entries, range.from, range.to));
  };

  const exportPdf = async () => {
    setBusy(true);
    try {
      const rows = await statements();
      await downloadHtmlPdf(`statement-${from}.pdf`, statementHtml(rows));
    } catch (error) {
      showToast('error', 'স্টেটমেন্ট', userErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    try {
      const rows = await statements();
      downloadTextFile(`statement-${from}.csv`, statementToCsv(rows), 'text/csv');
    } catch (error) {
      showToast('error', 'স্টেটমেন্ট', userErrorMessage(error));
    }
  };

  const exportExcel = async () => {
    try {
      const rows = await statements();
      const flat = rows.flatMap((statement) => statement.rows.map((row) => ({
        Account: statement.accountName,
        Date: row.date,
        Voucher: row.voucher,
        Description: row.description,
        Debit: row.debit,
        Credit: row.credit,
        Balance: row.balance,
      })));
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(flat), 'Statement');
      XLSX.writeFile(book, `statement-${from}.xlsx`);
    } catch (error) {
      showToast('error', 'স্টেটমেন্ট', userErrorMessage(error));
    }
  };

  return (
    <div className="space-y-4" style={bn}>
      <button type="button" disabled={busy} onClick={pdf} className="px-4 py-2 rounded-xl bg-school-blue text-white text-xs font-black disabled:opacity-60">আজকের ডে ক্লোজ পিডিএফ</button>
      <div className="bg-slate-50 rounded-2xl p-4 grid md:grid-cols-4 gap-3">
        <label className="text-xs font-bold">অ্যাকাউন্ট
          <select value={accountId} onChange={(event) => setAccountId(event.target.value)} className="mt-1 w-full border rounded-xl px-2 py-2 bg-white">
            <option value="all">সব অ্যাকাউন্ট</option>
            {accounts.map((account) => <option key={account.id} value={account.id}>{formatAccountLabel(account)}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold">সময়
          <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)} className="mt-1 w-full border rounded-xl px-2 py-2 bg-white">
            <option value="day">দিন</option>
            <option value="month">মাস</option>
            <option value="year">বছর</option>
            <option value="custom">নিজের পরিসর</option>
          </select>
        </label>
        <label className="text-xs font-bold">থেকে
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 w-full border rounded-xl px-2 py-2" />
        </label>
        <label className="text-xs font-bold">পর্যন্ত
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} disabled={mode !== 'custom'} className="mt-1 w-full border rounded-xl px-2 py-2" />
        </label>
        <div className="md:col-span-4 flex flex-wrap gap-2">
          <button type="button" onClick={exportPdf} className="px-3 py-2 rounded-xl bg-white border text-xs font-black">পিডিএফ</button>
          <button type="button" onClick={exportCsv} className="px-3 py-2 rounded-xl bg-white border text-xs font-black">CSV</button>
          <button type="button" onClick={exportExcel} className="px-3 py-2 rounded-xl bg-white border text-xs font-black">Excel</button>
        </div>
      </div>
    </div>
  );
}
