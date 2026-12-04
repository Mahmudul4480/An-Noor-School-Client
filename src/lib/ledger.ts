import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  addDoc,
  updateDoc,
  type WriteBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { getCurrentActorLabel } from './actor';
import { isDemoLoginEnabled, waitForAuthUser } from './auth';
import { dhakaDateWithCurrentTime, dhakaToday, omitUndefined, toIsoString } from './utils';
import type { LedgerAccount, LedgerAccountType, LedgerEntry, ReverseRequest } from '../types';
import { FEE_DISCOUNT_ACCOUNT_ID, FEE_REVENUE_ACCOUNT_ID, recognitionLegs } from './feeRecognition';
import { isLiquidityAccount } from './accountLabel';

const ACCOUNTS_COLLECTION = 'ledgerAccounts';
const ENTRIES_COLLECTION = 'ledgerEntries';
const REVERSE_REQUESTS_COLLECTION = 'reverseRequests';
const LOCAL_ACCOUNTS_KEY = 'an-noor-ledger-accounts';
const LOCAL_ENTRIES_KEY = 'an-noor-ledger-entries';
const LOCAL_REVERSE_REQUESTS_KEY = 'an-noor-reverse-requests';

export const ONLINE_PAYMENT_ACCOUNT_ID = 'online-payment';
export const PETTY_CASH_ACCOUNT_ID = 'petty-cash';

const DEFAULT_ACCOUNTS: LedgerAccount[] = [
  { id: 'main-cash', name: 'Main Cash', type: 'cash', openingBalance: 125400, createdAt: new Date().toISOString() },
  {
    id: PETTY_CASH_ACCOUNT_ID,
    name: 'Petty Cash',
    type: 'cash',
    openingBalance: 0,
    allowsOverdraft: true,
    createdAt: new Date().toISOString(),
  },
  { id: 'city-bank', name: 'City Bank', type: 'bank', openingBalance: 1250000, createdAt: new Date().toISOString() },
  { id: 'bkash-merchant', name: 'bKash Merchant', type: 'mobile', openingBalance: 45600, createdAt: new Date().toISOString() },
  { id: 'nagad-business', name: 'Nagad Business', type: 'mobile', openingBalance: 28900, createdAt: new Date().toISOString() },
  {
    id: ONLINE_PAYMENT_ACCOUNT_ID,
    name: 'Online Payment',
    type: 'online',
    openingBalance: 0,
    systemManaged: true,
    createdAt: new Date().toISOString(),
  },
];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function mergeDefaultAccounts(accounts: LedgerAccount[]): LedgerAccount[] {
  const map = new Map(accounts.map((account) => [account.id, account]));
  for (const defaultAccount of DEFAULT_ACCOUNTS) {
    if (!map.has(defaultAccount.id)) {
      map.set(defaultAccount.id, defaultAccount);
    }
  }
  return Array.from(map.values());
}

async function ensureDefaultAccountsInFirestore(): Promise<LedgerAccount[]> {
  await waitForAuthUser();
  const snapshot = await getDocs(query(collection(db, ACCOUNTS_COLLECTION)));
  const existing = snapshot.docs.map((document) => document.data() as LedgerAccount);

  if (existing.length === 0) {
    await Promise.all(
      DEFAULT_ACCOUNTS.map((account) =>
        setDoc(doc(db, ACCOUNTS_COLLECTION, account.id), omitUndefined({ ...account, createdAt: serverTimestamp() })),
      ),
    );
    return DEFAULT_ACCOUNTS;
  }

  const merged = mergeDefaultAccounts(existing);
  const missing = merged.filter((account) => !existing.some((item) => item.id === account.id));
  if (missing.length > 0) {
    await Promise.all(
      missing.map((account) =>
        setDoc(doc(db, ACCOUNTS_COLLECTION, account.id), omitUndefined({ ...account, createdAt: serverTimestamp() })),
      ),
    );
  }
  return merged;
}

export async function fetchAccounts(): Promise<LedgerAccount[]> {
  if (isDemoLoginEnabled) {
    const accounts = mergeDefaultAccounts(readLocal<LedgerAccount[]>(LOCAL_ACCOUNTS_KEY, DEFAULT_ACCOUNTS));
    writeLocal(LOCAL_ACCOUNTS_KEY, accounts);
    return withPettyCashOverdraft(accounts);
  }

  return withPettyCashOverdraft(await ensureDefaultAccountsInFirestore());
}

export function getOnlinePaymentAccount(accounts: LedgerAccount[]): LedgerAccount | undefined {
  return accounts.find((account) => account.id === ONLINE_PAYMENT_ACCOUNT_ID);
}

export function isPettyCashAccount(account: Pick<LedgerAccount, 'id' | 'name' | 'allowsOverdraft'>): boolean {
  if (account.allowsOverdraft) return true;
  if (account.id === PETTY_CASH_ACCOUNT_ID) return true;
  return /petty\s*cash/i.test(account.name);
}

function withPettyCashOverdraft(accounts: LedgerAccount[]): LedgerAccount[] {
  return accounts.map((account) =>
    isPettyCashAccount(account) ? { ...account, allowsOverdraft: true } : account,
  );
}

export async function addAccount(input: {
  name: string;
  type: LedgerAccountType;
  openingBalance: number;
  accountNumber?: string;
  bankName?: string;
  statement?: LedgerAccount['statement'];
}): Promise<LedgerAccount> {
  const account: LedgerAccount = {
    id: generateId('acc'),
    name: input.name.trim(),
    type: input.type,
    accountNumber: input.accountNumber?.trim() || undefined,
    bankName: input.bankName?.trim() || undefined,
    statement: input.type === 'nominal' ? (input.statement ?? 'discount') : 'money',
    openingBalance: input.openingBalance,
    createdAt: new Date().toISOString(),
  };

  if (isDemoLoginEnabled) {
    const accounts = readLocal<LedgerAccount[]>(LOCAL_ACCOUNTS_KEY, DEFAULT_ACCOUNTS);
    writeLocal(LOCAL_ACCOUNTS_KEY, [...accounts, account]);
    return account;
  }

  await setDoc(doc(db, ACCOUNTS_COLLECTION, account.id), omitUndefined({ ...account, createdAt: serverTimestamp() }));
  return account;
}

export async function fetchEntries(): Promise<LedgerEntry[]> {
  if (isDemoLoginEnabled) {
    return readLocal<LedgerEntry[]>(LOCAL_ENTRIES_KEY, []);
  }

  const snapshot = await getDocs(query(collection(db, ENTRIES_COLLECTION)));
  return snapshot.docs.map((document) => document.data() as LedgerEntry);
}

export async function addEntry(input: Omit<LedgerEntry, 'id' | 'createdAt'>): Promise<LedgerEntry> {
  const entry: LedgerEntry = {
    ...input,
    id: generateId('led'),
    createdAt: new Date().toISOString(),
  };

  if (isDemoLoginEnabled) {
    const entries = readLocal<LedgerEntry[]>(LOCAL_ENTRIES_KEY, []);
    writeLocal(LOCAL_ENTRIES_KEY, [...entries, entry]);
    return entry;
  }

  await addDoc(collection(db, ENTRIES_COLLECTION), omitUndefined({ ...entry, createdAt: serverTimestamp() }));
  return entry;
}

export const LEDGER_ENTRIES_COLLECTION = ENTRIES_COLLECTION;

export function queueLedgerEntry(batch: WriteBatch, entry: LedgerEntry): void {
  batch.set(doc(db, ENTRIES_COLLECTION, entry.id), omitUndefined({ ...entry, createdAt: serverTimestamp() }));
}

export async function saveLedgerEntry(entry: LedgerEntry): Promise<void> {
  if (isDemoLoginEnabled) {
    const entries = readLocal<LedgerEntry[]>(LOCAL_ENTRIES_KEY, []);
    writeLocal(LOCAL_ENTRIES_KEY, [...entries, entry]);
    return;
  }
  await waitForAuthUser();
  await setDoc(doc(db, ENTRIES_COLLECTION, entry.id), omitUndefined({ ...entry, createdAt: serverTimestamp() }));
}

export async function recordCollection(params: {
  accountId: string;
  amount: number;
  reference: string;
  relatedId: string;
  relatedType?: LedgerEntry['relatedType'];
  date?: string;
  note?: string;
}): Promise<LedgerEntry> {
  return addEntry({
    accountId: params.accountId,
    type: 'credit',
    amount: params.amount,
    reference: params.reference,
    relatedType: params.relatedType ?? 'admission',
    relatedId: params.relatedId,
    date: params.date ?? new Date().toISOString(),
    note: params.note,
  });
}

export async function recordExpense(params: {
  accountId: string;
  amount: number;
  reference: string;
  relatedId: string;
  date?: string;
  note?: string;
}): Promise<LedgerEntry> {
  return addEntry({
    accountId: params.accountId,
    type: 'debit',
    amount: params.amount,
    reference: params.reference,
    relatedType: 'expense',
    relatedId: params.relatedId,
    date: params.date ?? new Date().toISOString(),
    note: params.note,
  });
}

export async function recordReversal(params: {
  accountId: string;
  amount: number;
  reference: string;
  relatedId: string;
  note?: string;
}): Promise<LedgerEntry> {
  return addEntry({
    accountId: params.accountId,
    type: 'debit',
    amount: params.amount,
    reference: params.reference,
    relatedType: 'admission',
    relatedId: params.relatedId,
    date: new Date().toISOString(),
    note: params.note,
  });
}

export async function transferBetweenAccounts(params: {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  /** Cashout / bank charge, deducted from the source account and posted as an expense */
  charge?: number;
  note?: string;
  /** Business date yyyy-mm-dd (Dhaka). Defaults to today in Dhaka. */
  date?: string;
}): Promise<{ debit: LedgerEntry; credit: LedgerEntry; transferId: string }> {
  if (params.fromAccountId === params.toAccountId) {
    throw new Error('From এবং To account আলাদা হতে হবে।');
  }
  if (!params.amount || params.amount <= 0) {
    throw new Error('Valid transfer amount দিন।');
  }
  const charge = Number(params.charge) || 0;
  if (charge < 0) {
    throw new Error('Charge negative হতে পারে না।');
  }

  const accounts = await fetchAccounts();
  const fromAccount = accounts.find((account) => account.id === params.fromAccountId);
  const toAccount = accounts.find((account) => account.id === params.toAccountId);
  if (!fromAccount || !toAccount) {
    throw new Error('Account খুঁজে পাওয়া যায়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।');
  }

  const businessDate = params.date?.trim() || dhakaToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(businessDate) || Number.isNaN(new Date(`${businessDate}T00:00:00+06:00`).getTime())) {
    throw new Error('Transfer-এর তারিখ সঠিক নয়। সঠিক তারিখ দিন।');
  }
  if (businessDate > dhakaToday()) {
    throw new Error('ভবিষ্যতের তারিখে transfer করা যাবে না।');
  }

  const transferId = generateId('xfer');
  // Business date + current Dhaka entry time; createdAt (server timestamp) is added by addEntry.
  const date = dhakaDateWithCurrentTime(businessDate);
  const noteParts = [params.note?.trim(), charge > 0 ? `Charge ৳ ${charge.toLocaleString('en-BD')}` : '']
    .filter(Boolean)
    .join(' • ');

  const debit = await addEntry({
    accountId: params.fromAccountId,
    type: 'debit',
    amount: params.amount,
    reference: `Internal Transfer (Out) → ${toAccount.name}`,
    relatedType: 'transfer',
    relatedId: transferId,
    date,
    note: noteParts || undefined,
  });

  const credit = await addEntry({
    accountId: params.toAccountId,
    type: 'credit',
    amount: params.amount,
    reference: `Internal Transfer (In) ← ${fromAccount.name}`,
    relatedType: 'transfer',
    relatedId: transferId,
    date,
    note: noteParts || undefined,
  });

  if (charge > 0) {
    const { postTransferChargeExpense } = await import('./expenses');
    await postTransferChargeExpense({
      date: businessDate,
      amount: charge,
      accountId: params.fromAccountId,
      fromAccountName: fromAccount.name,
      toAccountName: toAccount.name,
      transferId,
      note: params.note,
    });
  }

  return { debit, credit, transferId };
}

/**
 * Entries that really changed school money. A reversal pair (the reversed original
 * and its REVERSAL entry) cancels out, so both are dropped. Before, only the original
 * was skipped and the reversal still counted, so each reversal moved Net Liquidity.
 */
export function effectiveEntries(entries: LedgerEntry[]): LedgerEntry[] {
  const reversedIds = reversedEntryIds(entries);
  return entries.filter(
    (e) => !(reversedIds.has(e.id) || e.relatedType === 'reversal' || e.reversalOfEntryId || e.reference?.startsWith('REVERSAL —')),
  );
}

/**
 * IDs of entries that are cancelled by a reversal. An Internal Transfer has two legs
 * (Out + In) sharing one transfer id; reversing either leg cancels the whole transfer,
 * otherwise the un-reversed leg alone would add (or remove) money from Net Liquidity.
 */
export function reversedEntryIds(entries: LedgerEntry[]): Set<string> {
  const ids = new Set<string>();
  for (const e of entries) {
    if (e.reversed) ids.add(e.id);
    if (e.reversalOfEntryId) ids.add(e.reversalOfEntryId);
  }
  const reversedTransfers = new Set(
    entries.filter((e) => ids.has(e.id) && e.relatedType === 'transfer' && e.relatedId).map((e) => e.relatedId as string),
  );
  for (const e of entries) {
    if (e.relatedType === 'transfer' && e.relatedId && reversedTransfers.has(e.relatedId)) ids.add(e.id);
  }
  return ids;
}

export function computeBalance(account: LedgerAccount, entries: LedgerEntry[]): number {
  const accountEntries = effectiveEntries(entries).filter((entry) => entry.accountId === account.id);
  const credits = accountEntries.filter((entry) => entry.type === 'credit').reduce((sum, entry) => sum + entry.amount, 0);
  const debits = accountEntries.filter((entry) => entry.type === 'debit').reduce((sum, entry) => sum + entry.amount, 0);
  return account.openingBalance + credits - debits;
}

export function computeAllBalances(accounts: LedgerAccount[], entries: LedgerEntry[]): { account: LedgerAccount; balance: number }[] {
  return accounts.filter(isLiquidityAccount).map((account) => ({ account, balance: computeBalance(account, entries) }));
}

const NOMINAL_ACCOUNTS: LedgerAccount[] = [
  {
    id: FEE_REVENUE_ACCOUNT_ID,
    name: 'ফি আয়',
    type: 'nominal',
    statement: 'revenue',
    accountNumber: 'REVENUE',
    bankName: 'Revenue',
    openingBalance: 0,
    systemManaged: true,
    createdAt: new Date(0).toISOString(),
  },
  {
    id: FEE_DISCOUNT_ACCOUNT_ID,
    name: 'ছাড়',
    type: 'nominal',
    statement: 'discount',
    accountNumber: 'DISCOUNT',
    bankName: 'ছাড়',
    openingBalance: 0,
    systemManaged: true,
    createdAt: new Date(0).toISOString(),
  },
];

/** Creates the revenue and discount books if they are not there yet. Does not change existing accounts. */
export async function ensureStatementAccounts(): Promise<void> {
  if (isDemoLoginEnabled) {
    const accounts = readLocal<LedgerAccount[]>(LOCAL_ACCOUNTS_KEY, DEFAULT_ACCOUNTS);
    const ids = new Set(accounts.map((account) => account.id));
    const missing = NOMINAL_ACCOUNTS.filter((account) => !ids.has(account.id));
    if (missing.length) writeLocal(LOCAL_ACCOUNTS_KEY, [...accounts, ...missing]);
    return;
  }
  await waitForAuthUser();
  for (const account of NOMINAL_ACCOUNTS) {
    const ref = doc(db, ACCOUNTS_COLLECTION, account.id);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, omitUndefined({ ...account, createdAt: serverTimestamp() }));
    }
  }
}

/**
 * Cash receives only the net. Gross is credited to fee revenue and the discount
 * is debited to the chosen discount account. No discount means a single cash credit.
 */
export async function recordRecognizedFee(params: {
  cashAccountId: string;
  gross: number;
  discount: number;
  net: number;
  discountAccountId?: string;
  reference: string;
  relatedId: string;
  relatedType: 'admission' | 'invoice' | 'income';
  date?: string;
  note?: string;
}): Promise<void> {
  const legs = recognitionLegs(params);
  const date = params.date ?? new Date().toISOString();
  if (legs.net > 0) {
    await recordCollection({
      accountId: params.cashAccountId,
      amount: legs.net,
      reference: params.reference,
      relatedId: params.relatedId,
      relatedType: params.relatedType,
      date,
      note: params.note,
    });
  }
  if (legs.discount <= 0) return;
  await recordFeeDiscount({ ...params, date });
}

/** Gross revenue and the contra-revenue discount. Cash is posted separately so each fee line keeps its own account. */
export async function recordFeeDiscount(params: {
  gross: number;
  discount: number;
  net: number;
  discountAccountId?: string;
  reference: string;
  relatedId: string;
  date?: string;
}): Promise<void> {
  const legs = recognitionLegs(params);
  if (legs.discount <= 0) return;
  const date = params.date ?? new Date().toISOString();
  await ensureStatementAccounts();
  await addEntry({
    accountId: FEE_REVENUE_ACCOUNT_ID,
    type: 'credit',
    amount: legs.gross,
    reference: `Revenue — ${params.reference}`,
    relatedType: 'revenue',
    relatedId: params.relatedId,
    date,
  });
  await addEntry({
    accountId: params.discountAccountId || FEE_DISCOUNT_ACCOUNT_ID,
    type: 'debit',
    amount: legs.discount,
    reference: `Discount — ${params.reference}`,
    relatedType: 'discount',
    relatedId: params.relatedId,
    date,
  });
}

function normalizeEntry(entry: LedgerEntry): LedgerEntry {
  return {
    ...entry,
    reversed: Boolean(entry.reversed),
  };
}

export function isEntryReversed(entry: LedgerEntry, allEntries: LedgerEntry[]): boolean {
  return Boolean(entry.reversed) || reversedEntryIds(allEntries).has(entry.id);
}

export async function fetchReverseRequests(): Promise<ReverseRequest[]> {
  if (isDemoLoginEnabled) {
    return readLocal<ReverseRequest[]>(LOCAL_REVERSE_REQUESTS_KEY, [])
      .map(normalizeReverseRequest)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  await waitForAuthUser();
  const snapshot = await getDocs(query(collection(db, REVERSE_REQUESTS_COLLECTION)));
  return snapshot.docs
    .map((document) =>
      normalizeReverseRequest({
        ...(document.data() as ReverseRequest),
        id: (document.data() as ReverseRequest).id || document.id,
      }),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function normalizeReverseRequest(request: ReverseRequest): ReverseRequest {
  return {
    ...request,
    createdAt: toIsoString(request.createdAt),
    approvalStatus: request.approvalStatus ?? 'pending',
  };
}

async function persistReverseRequest(request: ReverseRequest): Promise<void> {
  if (isDemoLoginEnabled) {
    const existing = readLocal<ReverseRequest[]>(LOCAL_REVERSE_REQUESTS_KEY, []);
    const index = existing.findIndex((item) => item.id === request.id);
    if (index >= 0) existing[index] = request;
    else existing.push(request);
    writeLocal(LOCAL_REVERSE_REQUESTS_KEY, existing);
    return;
  }

  await waitForAuthUser();
  await setDoc(doc(db, REVERSE_REQUESTS_COLLECTION, request.id), omitUndefined({ ...request }), { merge: true });
}

export function hasPendingReverseRequest(entryId: string, requests: ReverseRequest[]): boolean {
  return requests.some((request) => request.entryId === entryId && request.approvalStatus === 'pending');
}

export async function requestReverseEntry(params: {
  entry: LedgerEntry;
  reason: string;
  accountName?: string;
  actorName?: string;
}): Promise<ReverseRequest> {
  const reason = params.reason.trim();
  if (!reason) throw new Error('Reverse entry-র জন্য reason লিখুন।');
  if (params.entry.reference.startsWith('REVERSAL —') || params.entry.relatedType === 'reversal') {
    throw new Error('Reversal entry আবার reverse করা যাবে না।');
  }

  const [entries, requests] = await Promise.all([fetchEntries(), fetchReverseRequests()]);
  if (isEntryReversed(params.entry, entries)) {
    throw new Error('এই entry ইতিমধ্যে reverse করা হয়েছে।');
  }
  if (hasPendingReverseRequest(params.entry.id, requests)) {
    throw new Error('এই entry-র reverse request ইতিমধ্যে Principal-এর কাছে pending আছে।');
  }

  const request: ReverseRequest = {
    id: generateId('rev'),
    entryId: params.entry.id,
    accountId: params.entry.accountId,
    accountName: params.accountName,
    reference: params.entry.reference,
    entryType: params.entry.type,
    amount: params.entry.amount,
    reason,
    requestedBy: params.actorName ?? getCurrentActorLabel('Accounts Department'),
    createdAt: new Date().toISOString(),
    approvalStatus: 'pending',
  };

  await persistReverseRequest(request);
  return request;
}

export async function reviewReverseRequest(params: {
  request: ReverseRequest;
  action: 'approved' | 'rejected';
  reviewedBy: string;
  note?: string;
}): Promise<ReverseRequest> {
  if (params.request.approvalStatus !== 'pending') {
    throw new Error('This reverse request is not pending approval.');
  }

  const updated: ReverseRequest = {
    ...params.request,
    approvalStatus: params.action,
    reviewedBy: params.reviewedBy,
    reviewedAt: new Date().toISOString(),
    reviewNote: params.note,
  };

  if (params.action === 'approved') {
    const entries = await fetchEntries();
    const entry = entries.find((item) => item.id === params.request.entryId);
    if (!entry) throw new Error('Original ledger entry পাওয়া যায়নি।');
    await reverseLedgerEntry({
      entry,
      reason: params.request.reason,
      actorName: params.reviewedBy,
    });
  }

  await persistReverseRequest(updated);
  return updated;
}

export async function reverseLedgerEntry(params: {
  entry: LedgerEntry;
  reason: string;
  actorName?: string;
}): Promise<LedgerEntry> {
  const reason = params.reason.trim();
  if (!reason) throw new Error('Reverse entry-র জন্য reason লিখুন।');

  const entries = await fetchEntries();
  if (isEntryReversed(params.entry, entries)) {
    throw new Error('এই entry ইতিমধ্যে reverse করা হয়েছে।');
  }
  if (params.entry.reference.startsWith('REVERSAL —')) {
    throw new Error('Reversal entry আবার reverse করা যাবে না।');
  }

  const reversal = await addEntry({
    accountId: params.entry.accountId,
    type: params.entry.type === 'credit' ? 'debit' : 'credit',
    amount: params.entry.amount,
    reference: `REVERSAL — ${params.entry.reference}`,
    relatedType: 'reversal',
    relatedId: params.entry.id,
    date: new Date().toISOString(),
    note: `${reason}${params.actorName ? ` • by ${params.actorName}` : ''}`,
    reversalOfEntryId: params.entry.id,
  });

  if (isDemoLoginEnabled) {
    const latest = readLocal<LedgerEntry[]>(LOCAL_ENTRIES_KEY, []);
    writeLocal(
      LOCAL_ENTRIES_KEY,
      latest.map((item) => (item.id === params.entry.id ? { ...item, reversed: true } : item)),
    );
  } else {
    await updateDoc(doc(db, ENTRIES_COLLECTION, params.entry.id), {
      reversed: true,
    });
  }

  return reversal;
}

export async function fetchEntriesForAccount(accountId: string): Promise<LedgerEntry[]> {
  const entries = await fetchEntries();
  return entries
    .filter((entry) => entry.accountId === accountId)
    .map(normalizeEntry)
    .sort((a, b) => b.date.localeCompare(a.date));
}
