import { SCHOOL_LOGO_URL, getSchoolAddress, getSchoolName } from './receipts';
import type { Lang } from '../i18n/lang';
import { localizeDigits } from '../i18n/lang';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function num(value: number, lang: Lang): string {
  return localizeDigits(String(value), lang);
}

const FONT = 'https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@400;600;700;800&display=swap';

function wrapSheets(sheets: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${FONT}">
<style>
  @page { size: A4 portrait; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font-family: 'Anek Bangla', sans-serif; color: #1e3a8a; }
  .sheet { width: 794px; height: 1123px; box-sizing: border-box; padding: 36px 40px; display: flex; flex-direction: column; }
  h1 { font-size: 22px; margin: 4px 0 0; letter-spacing: 0.04em; text-transform: uppercase; }
  .addr { margin: 2px 0 0; color: #64748b; font-size: 12px; }
  .doc { margin: 8px 0 0; font-size: 13px; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase; color: #b45309; }
  .head { display: flex; gap: 16px; align-items: center; border-bottom: 3px solid #FBBF24; padding-bottom: 12px; }
  .head img { width: 72px; height: 72px; object-fit: cover; border-radius: 50%; border: 3px solid #FBBF24; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; margin: 16px 0; font-size: 13px; }
  .meta span { color: #64748b; font-size: 10px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; display: block; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; }
  th { background: #1e3a8a; color: white; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; }
  td.right, th.right { text-align: right; }
  .totals { margin-top: 12px; display: flex; justify-content: space-between; gap: 12px; background: #fff7e3; border: 2px solid #FBBF24; border-radius: 12px; padding: 12px 14px; font-weight: 800; }
  .sig { margin-top: auto; display: flex; justify-content: space-between; gap: 24px; padding-top: 28px; }
  .sig div { width: 42%; border-top: 1px solid #1e3a8a; text-align: center; padding-top: 6px; font-size: 12px; font-weight: 700; }
  .foot { margin-top: 16px; background: #1e3a8a; color: white; text-align: center; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; padding: 8px; border-radius: 8px; }
</style></head><body>${sheets}</body></html>`;
}

export interface ResultCardPrint {
  examName: string;
  academicYear: string;
  studentName: string;
  studentId: string;
  className: string;
  section?: string;
  roll?: string;
  subjects: { subject: string; score: number; fullMarks: number; passMarks: number; grade: string; point: number }[];
  total: number;
  fullTotal: number;
  gpa: number;
  grade: string;
  position: number;
  attendanceText: string;
  labels: {
    title: string;
    student: string;
    class: string;
    roll: string;
    session: string;
    subject: string;
    marks: string;
    full: string;
    pass: string;
    grade: string;
    point: string;
    total: string;
    gpa: string;
    position: string;
    attendance: string;
    classTeacher: string;
    principal: string;
  };
}

export function buildResultCardsHtml(cards: ResultCardPrint[], lang: Lang): string {
  const school = esc(getSchoolName());
  const address = esc(getSchoolAddress());
  const sheets = cards.map((card) => {
    const rows = card.subjects.map((row) => `<tr>
      <td>${esc(row.subject)}</td>
      <td class="right">${num(row.score, lang)}</td>
      <td class="right">${num(row.fullMarks, lang)}</td>
      <td class="right">${num(row.passMarks, lang)}</td>
      <td class="right">${esc(row.grade)}</td>
      <td class="right">${num(row.point, lang)}</td>
    </tr>`).join('');
    const L = card.labels;
    return `<section class="sheet">
      <div class="head">
        <img src="${SCHOOL_LOGO_URL}" alt="" />
        <div>
          <h1>${school}</h1>
          <p class="addr">${address}</p>
          <p class="doc">${esc(L.title)} · ${esc(card.examName)}</p>
        </div>
      </div>
      <div class="meta">
        <div><span>${esc(L.student)}</span><strong>${esc(card.studentName)}</strong> · ${esc(card.studentId)}</div>
        <div><span>${esc(L.class)}</span><strong>${esc(card.className)}${card.section ? ` · ${esc(card.section)}` : ''}</strong></div>
        <div><span>${esc(L.roll)}</span><strong>${esc(card.roll || '—')}</strong></div>
        <div><span>${esc(L.session)}</span><strong>${esc(card.academicYear)}</strong></div>
      </div>
      <table>
        <thead><tr>
          <th>${esc(L.subject)}</th>
          <th class="right">${esc(L.marks)}</th>
          <th class="right">${esc(L.full)}</th>
          <th class="right">${esc(L.pass)}</th>
          <th class="right">${esc(L.grade)}</th>
          <th class="right">${esc(L.point)}</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="totals">
        <div>${esc(L.total)}: ${num(card.total, lang)} / ${num(card.fullTotal, lang)}</div>
        <div>${esc(L.gpa)}: ${num(card.gpa, lang)} · ${esc(card.grade)}</div>
        <div>${esc(L.position)}: ${num(card.position, lang)}</div>
        <div>${esc(L.attendance)}: ${esc(card.attendanceText)}</div>
      </div>
      <div class="sig"><div>${esc(L.classTeacher)}</div><div>${esc(L.principal)}</div></div>
      <div class="foot">${school}</div>
    </section>`;
  }).join('');
  return wrapSheets(sheets);
}

export interface TransferPrint {
  serial: string;
  studentName: string;
  studentId: string;
  fatherName?: string;
  guardianName?: string;
  className: string;
  section?: string;
  academicYear: string;
  duesText: string;
  reason: string;
  issueDate: string;
  labels: {
    title: string;
    serial: string;
    student: string;
    father: string;
    guardian: string;
    lastClass: string;
    session: string;
    dues: string;
    reason: string;
    issueDate: string;
    principal: string;
  };
}

export function buildTransferHtml(cards: TransferPrint[], lang: Lang): string {
  const school = esc(getSchoolName());
  const address = esc(getSchoolAddress());
  const sheets = cards.map((card) => {
    const L = card.labels;
    const line = (label: string, value: string) => `<div><span>${esc(label)}</span><strong>${esc(value || '—')}</strong></div>`;
    return `<section class="sheet">
      <div class="head">
        <img src="${SCHOOL_LOGO_URL}" alt="" />
        <div>
          <h1>${school}</h1>
          <p class="addr">${address}</p>
          <p class="doc">${esc(L.title)}</p>
        </div>
      </div>
      <div class="meta">
        ${line(L.serial, localizeDigits(card.serial, lang))}
        ${line(L.issueDate, localizeDigits(card.issueDate, lang))}
        ${line(L.student, `${card.studentName} · ${card.studentId}`)}
        ${line(L.father, card.fatherName || '—')}
        ${line(L.guardian, card.guardianName || '—')}
        ${line(L.lastClass, `${card.className}${card.section ? ` · ${card.section}` : ''}`)}
        ${line(L.session, card.academicYear)}
        ${line(L.dues, card.duesText)}
        ${line(L.reason, card.reason)}
      </div>
      <div class="sig"><div></div><div>${esc(L.principal)}</div></div>
      <div class="foot">${school}</div>
    </section>`;
  }).join('');
  return wrapSheets(sheets);
}
