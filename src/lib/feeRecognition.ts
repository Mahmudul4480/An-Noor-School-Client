import type { LedgerEntry } from '../types';

export const FEE_REVENUE_ACCOUNT_ID = 'fee-revenue';
export const FEE_DISCOUNT_ACCOUNT_ID = 'fee-discount';

export interface RecognitionLegs {
  gross: number;
  discount: number;
  net: number;
}

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/**
 * Revenue (gross) − Discount = Net cash.
 * A partial payment recognizes the same fraction of the gross and the discount,
 * so the identity still holds for the money received today.
 */
export function recognitionLegs(input: {
  gross: number;
  discount: number;
  net: number;
}): RecognitionLegs {
  const net = roundMoney(Math.max(0, input.net));
  const discount = roundMoney(Math.max(0, input.discount));
  const gross = roundMoney(Math.max(0, input.gross));
  if (discount <= 0 || gross <= 0 || net <= 0) {
    return { gross: net, discount: 0, net };
  }
  const fullNet = roundMoney(Math.max(0, gross - discount));
  if (fullNet <= 0) return { gross: net, discount: 0, net };
  if (net >= fullNet - 0.001) return { gross, discount, net: fullNet };
  const scale = net / fullNet;
  const partDiscount = roundMoney(discount * scale);
  return { gross: roundMoney(net + partDiscount), discount: partDiscount, net };
}

export interface IncomeExpenseSplit {
  /** Gross fee revenue, or cash collected when no discount was recognized. */
  income: number;
  /** Discount contra-revenue plus every other debit. */
  expense: number;
  discount: number;
}

/**
 * Cash credits that belong to a gross revenue entry are the net and are not
 * counted again. Discount debits are expenses. Net income stays equal to
 * cash collected minus real expenses.
 */
export function splitIncomeExpense(entries: LedgerEntry[]): IncomeExpenseSplit {
  const revenueIds = new Set(
    entries.filter((entry) => entry.relatedType === 'revenue' && entry.relatedId).map((entry) => entry.relatedId as string),
  );
  let income = 0;
  let expense = 0;
  let discount = 0;
  for (const entry of entries) {
    if (entry.relatedType === 'revenue' && entry.type === 'credit') {
      income += entry.amount;
      continue;
    }
    if (entry.relatedType === 'discount' && entry.type === 'debit') {
      discount += entry.amount;
      expense += entry.amount;
      continue;
    }
    if (entry.type === 'credit') {
      if (entry.relatedId && revenueIds.has(entry.relatedId)) continue;
      income += entry.amount;
    } else if (entry.type === 'debit') {
      expense += entry.amount;
    }
  }
  return {
    income: roundMoney(income),
    expense: roundMoney(expense),
    discount: roundMoney(discount),
  };
}
