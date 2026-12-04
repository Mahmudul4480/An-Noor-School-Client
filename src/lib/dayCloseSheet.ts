import type { LedgerAccount, LedgerEntry } from '../types';
import { isLiquidityAccount } from './accountLabel';

/** Same cancellation as ledger.effectiveEntries, kept local so this file stays free of Firebase. */
function liveEntries(entries: LedgerEntry[]): LedgerEntry[] {
  const reversed = new Set<string>();
  for (const entry of entries) {
    if (entry.reversed) reversed.add(entry.id);
    if (entry.reversalOfEntryId) reversed.add(entry.reversalOfEntryId);
  }
  const transfers = new Set(
    entries.filter((entry) => reversed.has(entry.id) && entry.relatedType === 'transfer' && entry.relatedId).map((entry) => entry.relatedId as string),
  );
  return entries.filter((entry) => {
    if (reversed.has(entry.id) || entry.relatedType === 'reversal' || entry.reversalOfEntryId) return false;
    if (entry.reference?.startsWith('REVERSAL —')) return false;
    if (entry.relatedType === 'transfer' && entry.relatedId && transfers.has(entry.relatedId)) return false;
    return true;
  });
}

export interface SheetLine {
  label: string;
  amount: number;
  groupTotal?: number;
  note?: string;
}

export interface SheetGroup {
  title: string;
  lines: SheetLine[];
  total: number;
}

export interface DayCloseSheet {
  date: string;
  left: SheetGroup[];
  right: SheetGroup[];
  leftTotal: number;
  rightTotal: number;
}

export interface SheetSource {
  date: string;
  accounts: LedgerAccount[];
  entries: LedgerEntry[];
  /** Category label for a ledger entry, when the caller knows it. */
  categoryOf?: (entry: LedgerEntry) => string;
  /** True when this receipt is an advance (next month / অগ্রিম). */
  isAdvance?: (entry: LedgerEntry) => boolean;
}

const FEE_HEADS = [
  'Admission Form',
  'Admission Fee',
  'Tuition Fee',
  'Sports Fee',
  'Development Fee',
  'Students Welfare Fee',
  'Annual Events & Programme Fee',
  'Educational Excursions Fee',
  'Library & Laboratory Fee',
];

function round(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function day(value: string): string {
  return value.slice(0, 10);
}

function moneyAccounts(accounts: LedgerAccount[]): LedgerAccount[] {
  return accounts.filter(isLiquidityAccount);
}

function balanceBefore(account: LedgerAccount, entries: LedgerEntry[], date: string): number {
  const prior = entries.filter((entry) => entry.accountId === account.id && day(entry.date) < date);
  const credits = prior.filter((entry) => entry.type === 'credit').reduce((sum, entry) => sum + entry.amount, 0);
  const debits = prior.filter((entry) => entry.type === 'debit').reduce((sum, entry) => sum + entry.amount, 0);
  return round(account.openingBalance + credits - debits);
}

function balanceOn(account: LedgerAccount, entries: LedgerEntry[], date: string): number {
  const upTo = entries.filter((entry) => entry.accountId === account.id && day(entry.date) <= date);
  const credits = upTo.filter((entry) => entry.type === 'credit').reduce((sum, entry) => sum + entry.amount, 0);
  const debits = upTo.filter((entry) => entry.type === 'debit').reduce((sum, entry) => sum + entry.amount, 0);
  return round(account.openingBalance + credits - debits);
}

function feeHead(label: string): string {
  const value = label.toLowerCase();
  if (/form|ফরম/.test(value) && /admission|ভর্তি/.test(value)) return 'Admission Form';
  if (/tuition|টিউশন/.test(value)) return 'Tuition Fee';
  if (/sport|খেলা/.test(value)) return 'Sports Fee';
  if (/develop|উন্নয়ন/.test(value)) return 'Development Fee';
  if (/welfare|কল্যাণ/.test(value)) return 'Students Welfare Fee';
  if (/event|programme|অনুষ্ঠান|picnic/.test(value)) return 'Annual Events & Programme Fee';
  if (/excursion|ভ্রমণ|সফর/.test(value)) return 'Educational Excursions Fee';
  if (/library|laboratory|ল্যাব|গ্রন্থাগার/.test(value)) return 'Library & Laboratory Fee';
  if (/admission|ভর্তি/.test(value)) return 'Admission Fee';
  return label || 'Other';
}

function annotation(advance: number, vouchers: number, opening: number, closing: number): string {
  return `(Advance: ${advance}) [Voucher: ${vouchers}] [Opening: ${opening}] [Closing: ${closing}]`;
}

function accountGroup(title: string, accounts: LedgerAccount[], amountOf: (account: LedgerAccount) => number): SheetGroup {
  const lines = accounts.map((account) => ({ label: account.name, amount: amountOf(account) }));
  const total = round(lines.reduce((sum, line) => sum + line.amount, 0));
  return {
    title,
    lines: lines.map((line, index) => ({ ...line, groupTotal: index === lines.length - 1 ? total : undefined })),
    total,
  };
}

/**
 * One-page day book. Left = opening + gross receipts + deposits.
 * Right = expenses (including discount) + withdrawals + closing.
 * The two totals match because closing = opening + net cash − expenses,
 * and gross − discount = net cash.
 */
export function buildDayCloseSheet(source: SheetSource): DayCloseSheet {
  const date = source.date;
  const live = liveEntries(source.entries);
  const accounts = moneyAccounts(source.accounts);
  const cash = accounts.filter((account) => account.type === 'cash');
  const bank = accounts.filter((account) => account.type !== 'cash');
  const today = live.filter((entry) => day(entry.date) === date);
  const categoryOf = source.categoryOf ?? ((entry) => entry.reference || 'Other');
  const isAdvance = source.isAdvance ?? (() => false);

  const openingOf = (account: LedgerAccount) => balanceBefore(account, live, date);
  const closingOf = (account: LedgerAccount) => balanceOn(account, live, date);
  const openingTotal = round(accounts.reduce((sum, account) => sum + openingOf(account), 0));

  const receiptEntries = today.filter(
    (entry) => entry.type === 'credit' && entry.relatedType !== 'transfer' && entry.relatedType !== 'revenue' && entry.relatedType !== 'discount',
  );
  const revenueByRelated = new Map(
    today.filter((entry) => entry.relatedType === 'revenue' && entry.relatedId).map((entry) => [entry.relatedId as string, entry.amount]),
  );
  const heads = new Map<string, { amount: number; advance: number; vouchers: number }>();
  for (const entry of receiptEntries) {
    const head = feeHead(categoryOf(entry));
    const row = heads.get(head) ?? { amount: 0, advance: 0, vouchers: 0 };
    const gross = revenueByRelated.get(entry.relatedId ?? '') ?? entry.amount;
    row.amount += gross;
    row.vouchers += 1;
    if (isAdvance(entry)) row.advance += gross;
    heads.set(head, row);
  }
  const orderedHeads = [
    ...FEE_HEADS.filter((head) => heads.has(head)),
    ...[...heads.keys()].filter((head) => !FEE_HEADS.includes(head)),
  ];
  const receiptLines: SheetLine[] = orderedHeads.map((head) => {
    const row = heads.get(head)!;
    const prior = live
      .filter((entry) => day(entry.date) < date && entry.type === 'credit' && entry.relatedType !== 'transfer' && entry.relatedType !== 'revenue' && feeHead(categoryOf(entry)) === head)
      .reduce((sum, entry) => sum + (revenueByRelated.has(entry.relatedId ?? '') ? 0 : entry.amount), 0);
    const opening = round(prior);
    const amount = round(row.amount);
    return {
      label: head,
      amount,
      note: annotation(round(row.advance), row.vouchers, opening, round(opening + amount)),
    };
  });
  const receiptTotal = round(receiptLines.reduce((sum, line) => sum + line.amount, 0));

  const deposits = today.filter((entry) => entry.type === 'credit' && entry.relatedType === 'transfer');
  const depositLines: SheetLine[] = deposits.map((entry) => ({
    label: entry.reference || 'Bank/Cash Deposit',
    amount: entry.amount,
  }));
  const depositTotal = round(depositLines.reduce((sum, line) => sum + line.amount, 0));

  const expenseEntries = today.filter(
    (entry) => entry.type === 'debit' && entry.relatedType !== 'transfer' && entry.relatedType !== 'revenue',
  );
  const expenseMap = new Map<string, { amount: number; vouchers: number }>();
  for (const entry of expenseEntries) {
    const head = entry.relatedType === 'discount' ? 'ছাড় (Discount)' : categoryOf(entry);
    const row = expenseMap.get(head) ?? { amount: 0, vouchers: 0 };
    row.amount += entry.amount;
    row.vouchers += 1;
    expenseMap.set(head, row);
  }
  const expenseLines: SheetLine[] = [...expenseMap.entries()].map(([label, row]) => {
    const prior = live
      .filter((entry) => day(entry.date) < date && entry.type === 'debit' && entry.relatedType !== 'transfer' && (entry.relatedType === 'discount' ? 'ছাড় (Discount)' : categoryOf(entry)) === label)
      .reduce((sum, entry) => sum + entry.amount, 0);
    const opening = round(prior);
    const amount = round(row.amount);
    return { label, amount, note: annotation(0, row.vouchers, opening, round(opening + amount)) };
  });
  const expenseTotal = round(expenseLines.reduce((sum, line) => sum + line.amount, 0));

  const withdrawals = today.filter((entry) => entry.type === 'debit' && entry.relatedType === 'transfer');
  const withdrawLines: SheetLine[] = withdrawals.map((entry) => ({
    label: entry.reference || 'Bank/Cash Withdraw',
    amount: entry.amount,
  }));
  const withdrawTotal = round(withdrawLines.reduce((sum, line) => sum + line.amount, 0));

  const cashOpening = accountGroup('Cash In Hand', cash, openingOf);
  const bankOpening = accountGroup('Cash at Bank', bank, openingOf);
  const cashClosing = accountGroup('Cash In Hand', cash, closingOf);
  const bankClosing = accountGroup('Cash at Bank', bank, closingOf);
  const closingTotal = round(cashClosing.total + bankClosing.total);

  const left: SheetGroup[] = [
    { title: 'Opening Balance', lines: [{ label: 'Opening Balance', amount: openingTotal, groupTotal: openingTotal }], total: openingTotal },
    cashOpening,
    bankOpening,
    { title: 'Cash Receipt', lines: receiptLines.map((line, index) => ({ ...line, groupTotal: index === receiptLines.length - 1 ? receiptTotal : undefined })), total: receiptTotal },
    { title: 'Bank/Cash Deposit', lines: depositLines, total: depositTotal },
  ];
  const right: SheetGroup[] = [
    { title: 'Expenses', lines: expenseLines, total: expenseTotal },
    { title: 'Bank/Cash Withdraw', lines: withdrawLines, total: withdrawTotal },
    { title: 'Closing Balance', lines: [], total: closingTotal },
    cashClosing,
    bankClosing,
  ];

  return {
    date,
    left,
    right,
    leftTotal: round(openingTotal + receiptTotal + depositTotal),
    rightTotal: round(expenseTotal + withdrawTotal + closingTotal),
  };
}
