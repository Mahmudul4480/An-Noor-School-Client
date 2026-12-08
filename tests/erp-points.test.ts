import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatAccountLabel, accountFieldError, isLiquidityAccount } from '../src/lib/accountLabel.ts';
import { buildAccountStatement, periodRange, statementToCsv } from '../src/lib/accountStatement.ts';
import { headForCategoryName, headIdForCategory } from '../src/lib/assetHeads.ts';
import { buildDayCloseSheet } from '../src/lib/dayCloseSheet.ts';
import { dayCloseSheetHtml } from '../src/lib/dayClosePdf.ts';
import { composeDiscountReason, discountReasonError } from '../src/lib/discountReasons.ts';
import { recognitionLegs, splitIncomeExpense } from '../src/lib/feeRecognition.ts';
import { classShiftLabel, shiftLabel } from '../src/lib/shifts.ts';
import { countStaffGroups, staffGroupOf } from '../src/lib/staffGroups.ts';
import { remainingTuitionMonths } from '../src/lib/tuitionMonths.ts';
import type { LedgerAccount, LedgerEntry } from '../src/types.ts';

const account = (partial: Partial<LedgerAccount> & Pick<LedgerAccount, 'id' | 'name' | 'type'>): LedgerAccount => ({
  openingBalance: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...partial,
});

const entry = (partial: Partial<LedgerEntry> & Pick<LedgerEntry, 'id' | 'accountId' | 'type' | 'amount'>): LedgerEntry => ({
  reference: partial.reference ?? partial.id,
  date: partial.date ?? '2026-12-04T06:09:00.000Z',
  createdAt: '2026-12-04T06:09:00.000Z',
  ...partial,
});

describe('shift replaces section for admission display', () => {
  it('uses the Bangla shift labels and keeps a legacy section when no shift is stored', () => {
    assert.equal(shiftLabel('day'), 'ডে শিফট');
    assert.equal(shiftLabel('morning'), 'মর্নিং শিফট');
    assert.equal(classShiftLabel('Play', 'day'), 'Play · ডে শিফট');
    assert.equal(classShiftLabel('Play', undefined, 'Rawdah'), 'Play · Rawdah');
  });
});

describe('discount accounting identity', () => {
  it('keeps gross − discount = net, including a partial payment', () => {
    assert.deepEqual(recognitionLegs({ gross: 5000, discount: 500, net: 4500 }), { gross: 5000, discount: 500, net: 4500 });
    const part = recognitionLegs({ gross: 5000, discount: 500, net: 2250 });
    assert.equal(part.gross - part.discount, part.net);
    assert.equal(recognitionLegs({ gross: 4500, discount: 0, net: 4500 }).discount, 0);
  });

  it('counts gross revenue once and leaves net income equal to the cash received', () => {
    const entries = [
      entry({ id: 'cash', accountId: 'cash', type: 'credit', amount: 4500, relatedType: 'admission', relatedId: 'adm-1' }),
      entry({ id: 'rev', accountId: 'fee-revenue', type: 'credit', amount: 5000, relatedType: 'revenue', relatedId: 'adm-1' }),
      entry({ id: 'disc', accountId: 'fee-discount', type: 'debit', amount: 500, relatedType: 'discount', relatedId: 'adm-1' }),
      entry({ id: 'rent', accountId: 'cash', type: 'debit', amount: 1000, relatedType: 'expense', relatedId: 'exp-1' }),
    ];
    const split = splitIncomeExpense(entries);
    assert.equal(split.income, 5000);
    assert.equal(split.discount, 500);
    assert.equal(split.income - split.expense, 3500);
  });
});

describe('accounts and staff', () => {
  it('formats the dropdown and still shows a name-only legacy account', () => {
    assert.equal(formatAccountLabel({ name: 'An noor Main', accountNumber: '1100440002000', bankName: 'Bank Asia' }), 'An noor Main - 1100440002000, Bank Asia');
    assert.equal(formatAccountLabel({ name: 'Main Cash' }), 'Main Cash');
    assert.equal(accountFieldError({ name: '', accountNumber: '1', bankName: 'Cash' }), 'অ্যাকাউন্টের নাম লিখুন');
    assert.equal(isLiquidityAccount(account({ id: 'a', name: 'Cash', type: 'cash' })), true);
    assert.equal(isLiquidityAccount(account({ id: 'b', name: 'ছাড়', type: 'nominal' })), false);
  });

  it('counts the three staff groups and infers office admin from an old category', () => {
    assert.equal(staffGroupOf({ track: 'teacher', category: 'Senior Teacher' }), 'teacher');
    assert.equal(staffGroupOf({ track: 'staff', category: 'Office Admin' }), 'office_admin');
    assert.equal(staffGroupOf({ staffGroup: 'staff', track: 'teacher' }), 'staff');
    assert.deepEqual(countStaffGroups([
      { status: 'active', track: 'teacher' },
      { status: 'active', track: 'staff', category: 'Accounts' },
      { status: 'inactive', track: 'teacher' },
    ]), { teacher: 1, staff: 0, office_admin: 1 });
  });
});

describe('tuition months and statements', () => {
  it('lists the rest of a session without touching earlier months', () => {
    assert.deepEqual(remainingTuitionMonths('2026', '2026-11-04'), ['2026-11', '2026-12']);
    assert.equal(remainingTuitionMonths('2025-26', '2026-06-01')[0], '2026-06');
    assert.equal(remainingTuitionMonths('2025-26', '2026-06-01').at(-1), '2026-12');
  });

  it('builds a running balance and a day/month range', () => {
    const cash = account({ id: 'cash', name: 'Cash', type: 'cash', openingBalance: 100 });
    const statement = buildAccountStatement(cash, [
      entry({ id: 'in', accountId: 'cash', type: 'credit', amount: 50, date: '2026-12-04T06:00:00.000Z', reference: 'Tuition' }),
      entry({ id: 'out', accountId: 'cash', type: 'debit', amount: 20, date: '2026-12-04T08:00:00.000Z', reference: 'Snack' }),
    ], '2026-12-04', '2026-12-04');
    assert.equal(statement.opening, 100);
    assert.equal(statement.rows.at(-1)?.balance, 130);
    assert.equal(statement.closing, 130);
    assert.equal(periodRange('month', '2026-12-04').from, '2026-12-01');
    assert.match(statementToCsv([statement]), /Tuition/);
  });
});

describe('day close sheet', () => {
  it('balances both columns when a fee is discounted and cash moves to the bank', () => {
    const accounts = [
      account({ id: 'cash', name: 'Cash In Hand', type: 'cash', openingBalance: 1000 }),
      account({ id: 'bank', name: 'SIBL', type: 'bank', openingBalance: 5000 }),
    ];
    const entries = [
      entry({ id: 'fee', accountId: 'cash', type: 'credit', amount: 4500, relatedType: 'admission', relatedId: 'a1', reference: 'Admission Fee' }),
      entry({ id: 'rev', accountId: 'fee-revenue', type: 'credit', amount: 5000, relatedType: 'revenue', relatedId: 'a1' }),
      entry({ id: 'disc', accountId: 'fee-discount', type: 'debit', amount: 500, relatedType: 'discount', relatedId: 'a1' }),
      entry({ id: 'dep-out', accountId: 'cash', type: 'debit', amount: 2000, relatedType: 'transfer', relatedId: 't1', reference: 'Deposit to SIBL' }),
      entry({ id: 'dep-in', accountId: 'bank', type: 'credit', amount: 2000, relatedType: 'transfer', relatedId: 't1', reference: 'Deposit from Cash' }),
    ];
    const sheet = buildDayCloseSheet({
      date: '2026-12-04',
      accounts,
      entries,
      categoryOf: (item) => item.reference || 'Other',
    });
    assert.equal(sheet.leftTotal, sheet.rightTotal);
    assert.ok(sheet.left.some((group) => group.title === 'Cash Receipt'));
    assert.ok(sheet.right.some((group) => group.lines.some((line) => line.label.includes('ছাড়'))));

    const html = dayCloseSheetHtml(sheet);
    assert.match(html, /Anek Bangla/);
    assert.match(html, /print-color-adjust:\s*exact/);
    assert.match(html, /#15803d/);
    assert.match(html, /#f0fdf4/);
    assert.match(html, /#b91c1c/);
    assert.match(html, /#fef2f2/);
    assert.match(html, /#1E3A8A/);
    assert.match(html, /#FBBF24/);
    assert.match(html, /#FFF7E3/);
    assert.match(html, /font-weight:\s*700/);
    assert.match(html, /Credit \/ Income/);
    assert.match(html, /Debit \/ Expense/);
    assert.match(html, /Accountant/);
    assert.match(html, /Principal/);
    assert.ok(html.indexOf('Credit / Income') < html.indexOf('Debit / Expense'));
    assert.ok(html.indexOf('Debit / Expense') < html.indexOf('Accountant'));
    assert.match(html, /class="group closing"/);
    const formatted = sheet.leftTotal.toLocaleString('en-BD');
    assert.ok(html.split(formatted).length - 1 >= 2);
    const totalAmounts = html.match(/class="num total"/g) ?? [];
    assert.ok(totalAmounts.length >= 2);
  });
});

describe('asset heads', () => {
  it('groups the old flat categories under fewer heads', () => {
    assert.equal(headForCategoryName('ANIS Furniture').id, 'furniture');
    assert.equal(headForCategoryName('ANIS Vehicles').id, 'property');
    assert.equal(headIdForCategory({ name: 'ল্যাব', headId: 'lab' }), 'lab');
  });

  it('asks for a free-text reason only when the choice is অন্যান্য', () => {
    assert.equal(composeDiscountReason('sibling', ''), 'ভাই-বোন');
    assert.equal(discountReasonError('other', ''), 'অন্যান্য কারণটি লিখুন');
    assert.equal(discountReasonError('merit', ''), null);
  });
});
