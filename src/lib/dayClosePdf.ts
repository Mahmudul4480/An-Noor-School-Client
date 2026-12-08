import type { DayCloseSheet, SheetGroup } from './dayCloseSheet';
import { downloadHtmlPdf, PRINT_FONT } from './printHtml';

/** School brand from src/index.css — navy --color-school-blue, gold --color-school-gold, cream --color-cream. */
const NAVY = '#1E3A8A';
const GOLD = '#FBBF24';
const CREAM = '#FFF7E3';
const INCOME = '#15803d';
const INCOME_TINT = '#f0fdf4';
const EXPENSE = '#b91c1c';
const EXPENSE_TINT = '#fef2f2';
const INK = '#14153F';

function money(value: number): string {
  return value.toLocaleString('en-BD');
}

function text(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

type Tone = 'income' | 'expense' | 'closing';

function groupBlock(group: SheetGroup, tone: Tone): string {
  const title = text(group.title);
  if (!group.lines.length) {
    return `<section class="group ${tone}"><h3><span>${title}</span><span class="num total">${money(group.total)}</span></h3></section>`;
  }
  const rows = group.lines.map((line) => {
    const note = line.note ? `<div class="note">${text(line.note)}</div>` : '';
    const groupTotal = line.groupTotal != null
      ? `<td class="num total">${money(line.groupTotal)}</td>`
      : '<td class="num"></td>';
    return `<tr><td>${text(line.label)}${note}</td><td class="num">${money(line.amount)}</td>${groupTotal}</tr>`;
  }).join('');
  return `<section class="group ${tone}"><h3>${title}</h3>
    <table><thead><tr><th>Account / Item</th><th>Amount</th><th>Amount</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td>মোট</td><td></td><td class="num total">${money(group.total)}</td></tr></tfoot></table></section>`;
}

function column(heading: string, groups: SheetGroup[], total: number, tone: 'income' | 'expense'): string {
  let closing = false;
  const blocks = groups.map((group) => {
    if (tone === 'expense' && (closing || group.title === 'Closing Balance')) {
      closing = true;
      return groupBlock(group, 'closing');
    }
    return groupBlock(group, tone);
  }).join('');
  return `<section class="col ${tone}"><h2>${heading}</h2><div class="groups">${blocks}</div>
    <div class="grand"><span>Total (TK)</span><span class="num total">${money(total)}</span></div></section>`;
}

const CSS = `
  @page { size: A4 portrait; margin: 0; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body {
    font-family: 'Anek Bangla', sans-serif;
    color: ${INK};
    width: 794px;
    box-sizing: border-box;
    padding: 22px 26px 16px;
  }
  .mast { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 2.5px solid ${NAVY}; padding-bottom: 3px; }
  h1 { margin: 0; font-size: 15px; line-height: 1.15; font-weight: 700; color: ${NAVY}; }
  .doc { margin: 1px 0 0; font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: ${NAVY}; }
  .when { margin: 0; font-size: 11px; font-weight: 700; color: ${NAVY}; text-align: right; }
  .rule { height: 3px; background: ${GOLD}; margin: 0 0 6px; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: stretch; }
  .col { display: flex; flex-direction: column; min-width: 0; }
  .groups { flex: 1 1 auto; }
  h2 { margin: 0 0 4px; padding: 3px 6px 3px 8px; font-size: 11px; line-height: 1.2; font-weight: 700; border-left: 4px solid; }
  .income > h2 { color: ${INCOME}; background: ${INCOME_TINT}; border-left-color: ${INCOME}; }
  .expense > h2 { color: ${EXPENSE}; background: ${EXPENSE_TINT}; border-left-color: ${EXPENSE}; }
  .group { margin: 0 0 3px; border-left: 3px solid; }
  .income .group { border-left-color: ${INCOME}; }
  .expense .group { border-left-color: ${EXPENSE}; }
  .expense .group.closing { border-left-color: ${GOLD}; }
  h3 { margin: 0; padding: 2px 6px; font-size: 9.5px; line-height: 1.25; font-weight: 700; display: flex; justify-content: space-between; gap: 8px; }
  .income h3 { color: ${INCOME}; background: ${INCOME_TINT}; }
  .expense h3 { color: ${EXPENSE}; background: ${EXPENSE_TINT}; }
  .group.closing h3 { color: ${NAVY}; background: ${CREAM}; }
  .group.closing h3 .num { font-size: 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 9.5px; line-height: 1.25; }
  th, td { border: 1px solid #64748b; padding: 2px 4px; vertical-align: top; }
  th { font-size: 8px; font-weight: 700; text-align: left; }
  .income th { color: ${INCOME}; background: ${INCOME_TINT}; }
  .expense th { color: ${EXPENSE}; background: ${EXPENSE_TINT}; }
  .group.closing th { color: ${NAVY}; background: ${CREAM}; }
  .num { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .income .num { color: ${INCOME}; background: ${INCOME_TINT}; }
  .expense .num { color: ${EXPENSE}; background: ${EXPENSE_TINT}; }
  .group.closing .num { color: ${NAVY}; background: ${CREAM}; }
  .total { font-weight: 700; }
  tfoot td { font-weight: 700; font-size: 10.5px; border-top: 1.5px solid; }
  .income tfoot td { color: ${INCOME}; border-top-color: ${INCOME}; background: ${INCOME_TINT}; }
  .expense tfoot td { color: ${EXPENSE}; border-top-color: ${EXPENSE}; background: ${EXPENSE_TINT}; }
  .group.closing tfoot td { color: ${NAVY}; border-top-color: ${NAVY}; background: ${CREAM}; font-size: 11px; }
  .note { color: #334155; font-size: 8px; font-weight: 400; line-height: 1.2; }
  .grand { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-top: 5px; padding: 4px 6px 3px; font-size: 12px; font-weight: 700; border-top: 2px solid; }
  .income .grand { color: ${INCOME}; background: ${INCOME_TINT}; border-top-color: ${INCOME}; border-left: 4px solid ${INCOME}; }
  .expense .grand { color: ${EXPENSE}; background: ${EXPENSE_TINT}; border-top-color: ${EXPENSE}; border-left: 4px solid ${EXPENSE}; }
  .grand .num { font-size: 13px; background: transparent; }
  .sig { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-top: 12px; padding-top: 8px; border-top: 3px solid ${GOLD}; page-break-inside: avoid; }
  .sig div { border-top: 1.5px solid ${NAVY}; margin-top: 16px; padding-top: 4px; text-align: center; font-size: 10px; font-weight: 700; color: ${NAVY}; }
`;

export function dayCloseSheetHtml(sheet: DayCloseSheet): string {
  const body = `<header class="mast"><div><h1>An-Noor International School</h1><p class="doc">Day Close</p></div><p class="when">তারিখ: ${text(sheet.date)}</p></header>
    <div class="rule"></div>
    <div class="cols">
      ${column('Credit / Income', sheet.left, sheet.leftTotal, 'income')}
      ${column('Debit / Expense', sheet.right, sheet.rightTotal, 'expense')}
    </div>
    <div class="sig"><div>Accountant</div><div>Principal</div></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${PRINT_FONT}"><style>${CSS}</style></head><body>${body}</body></html>`;
}

export function downloadDayClosePdf(sheet: DayCloseSheet): Promise<void> {
  return downloadHtmlPdf(`day-close-${sheet.date}.pdf`, dayCloseSheetHtml(sheet), { fit: 'single' });
}
