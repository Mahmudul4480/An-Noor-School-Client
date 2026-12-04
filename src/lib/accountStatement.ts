import type { LedgerAccount, LedgerEntry } from '../types';

function liveEntries(entries: LedgerEntry[]): LedgerEntry[] {
  const reversed = new Set<string>();
  for (const entry of entries) {
    if (entry.reversed) reversed.add(entry.id);
    if (entry.reversalOfEntryId) reversed.add(entry.reversalOfEntryId);
  }
  return entries.filter((entry) => !(reversed.has(entry.id) || entry.relatedType === 'reversal' || entry.reversalOfEntryId || entry.reference?.startsWith('REVERSAL —')));
}

export interface StatementRow {
  date: string;
  voucher: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface AccountStatement {
  accountId: string;
  accountName: string;
  from: string;
  to: string;
  opening: number;
  closing: number;
  rows: StatementRow[];
}

function day(value: string): string {
  return value.slice(0, 10);
}

function round(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function periodRange(mode: 'day' | 'month' | 'year' | 'custom', anchor: string, customTo?: string): { from: string; to: string } {
  const date = anchor.slice(0, 10);
  if (mode === 'day') return { from: date, to: date };
  if (mode === 'month') {
    const [year, month] = date.split('-');
    const last = new Date(Number(year), Number(month), 0).getDate();
    return { from: `${year}-${month}-01`, to: `${year}-${month}-${String(last).padStart(2, '0')}` };
  }
  if (mode === 'year') {
    const year = date.slice(0, 4);
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }
  return { from: date, to: (customTo || date).slice(0, 10) };
}

export function buildAccountStatement(
  account: Pick<LedgerAccount, 'id' | 'name' | 'openingBalance'>,
  entries: LedgerEntry[],
  from: string,
  to: string,
): AccountStatement {
  const mine = liveEntries(entries)
    .filter((entry) => entry.accountId === account.id)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const prior = mine.filter((entry) => day(entry.date) < from);
  const opening = round(
    account.openingBalance
    + prior.filter((entry) => entry.type === 'credit').reduce((sum, entry) => sum + entry.amount, 0)
    - prior.filter((entry) => entry.type === 'debit').reduce((sum, entry) => sum + entry.amount, 0),
  );
  let balance = opening;
  const rows: StatementRow[] = mine
    .filter((entry) => day(entry.date) >= from && day(entry.date) <= to)
    .map((entry) => {
      const debit = entry.type === 'debit' ? entry.amount : 0;
      const credit = entry.type === 'credit' ? entry.amount : 0;
      balance = round(balance + credit - debit);
      return {
        date: day(entry.date),
        voucher: entry.id,
        description: entry.reference || entry.note || '',
        debit,
        credit,
        balance,
      };
    });
  return {
    accountId: account.id,
    accountName: account.name,
    from,
    to,
    opening,
    closing: balance,
    rows,
  };
}

export function statementToCsv(statements: AccountStatement[]): string {
  const lines = ['Account,Date,Voucher,Description,Debit,Credit,Balance'];
  for (const statement of statements) {
    lines.push(`${csv(statement.accountName)},${statement.from},,Opening,,,${statement.opening}`);
    for (const row of statement.rows) {
      lines.push([csv(statement.accountName), row.date, csv(row.voucher), csv(row.description), row.debit, row.credit, row.balance].join(','));
    }
    lines.push(`${csv(statement.accountName)},${statement.to},,Closing,,,${statement.closing}`);
  }
  return lines.join('\n');
}

function csv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}
