import type { DayCloseSheet, SheetGroup } from './dayCloseSheet';
import { downloadHtmlPdf, printableDocument } from './printHtml';

function money(value: number): string {
  return value.toLocaleString('en-BD');
}

function groupTable(group: SheetGroup): string {
  const rows = group.lines.length
    ? group.lines.map((line) => `<tr><td>${line.label}${line.note ? `<div class="note">${line.note}</div>` : ''}</td><td class="right">${money(line.amount)}</td><td class="right">${line.groupTotal != null ? money(line.groupTotal) : ''}</td></tr>`).join('')
    : `<tr><td colspan="3">${group.title}</td></tr>`;
  return `<h2 style="font-size:12px;margin:8px 0 4px">${group.title}</h2>
    <table><thead><tr><th>Account / Item</th><th>Amount</th><th>Amount</th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><td>মোট</td><td></td><td class="right">${money(group.total)}</td></tr></tfoot></table>`;
}

export function dayCloseSheetHtml(sheet: DayCloseSheet): string {
  const body = `<p>তারিখ: ${sheet.date}</p>
    <div class="cols">
      <div><h2 style="font-size:13px">Credit / Income</h2>${sheet.left.map(groupTable).join('')}</div>
      <div><h2 style="font-size:13px">Debit / Expense</h2>${sheet.right.map(groupTable).join('')}</div>
    </div>
    <div class="cols" style="margin-top:8px">
      <table><tr><th>Total (TK)</th><td class="right">${money(sheet.leftTotal)}</td></tr></table>
      <table><tr><th>Total (TK)</th><td class="right">${money(sheet.rightTotal)}</td></tr></table>
    </div>
    <div class="sig"><div>Accountant</div><div>Principal</div></div>`;
  return printableDocument(`An-Noor International School — Day Close ${sheet.date}`, body);
}

export function downloadDayClosePdf(sheet: DayCloseSheet): Promise<void> {
  return downloadHtmlPdf(`day-close-${sheet.date}.pdf`, dayCloseSheetHtml(sheet));
}
