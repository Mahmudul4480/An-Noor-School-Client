import type { LedgerAccount, LedgerAccountType } from '../types';

/** Money accounts sit in Net Liquidity. Nominal accounts are revenue or discount only. */
export function isLiquidityAccount(account: Pick<LedgerAccount, 'type'>): boolean {
  return account.type !== 'nominal';
}

/**
 * "An noor Main - 1100440002000, Bank Asia".
 * Older accounts that have no number or bank keep their name alone.
 */
export function formatAccountLabel(account: Pick<LedgerAccount, 'name' | 'accountNumber' | 'bankName'>): string {
  const name = account.name?.trim() || 'অ্যাকাউন্ট';
  const number = account.accountNumber?.trim();
  const bank = account.bankName?.trim();
  if (number && bank) return `${name} - ${number}, ${bank}`;
  if (number) return `${name} - ${number}`;
  if (bank) return `${name}, ${bank}`;
  return name;
}

/** Sensible placeholders when the account is cash or bKash rather than a bank. */
export function accountFieldDefaults(type: LedgerAccountType): { accountNumber: string; bankName: string } {
  if (type === 'cash') return { accountNumber: 'CASH', bankName: 'Cash' };
  if (type === 'mobile') return { accountNumber: '', bankName: 'bKash' };
  if (type === 'nominal') return { accountNumber: 'DISCOUNT', bankName: 'ছাড়' };
  if (type === 'online') return { accountNumber: 'ONLINE', bankName: 'Online' };
  return { accountNumber: '', bankName: '' };
}

export function accountFieldError(input: {
  name: string;
  accountNumber: string;
  bankName: string;
}): string | null {
  if (!input.name.trim()) return 'অ্যাকাউন্টের নাম লিখুন';
  if (!input.accountNumber.trim()) return 'অ্যাকাউন্ট নম্বর লিখুন';
  if (!input.bankName.trim()) return 'ব্যাংকের নাম লিখুন (ক্যাশ হলে Cash, বিকাশ হলে bKash)';
  return null;
}
