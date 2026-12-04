import React from 'react';
import { Printer } from 'lucide-react';
import { fetchCardsForStudent, type ResultCardRecord } from '../../lib/exams';
import { buildResultCardsHtml } from '../../lib/resultPrint';
import { downloadHtmlPdf } from '../../lib/printHtml';
import { showToast } from '../../lib/toast';
import { userErrorMessage } from '../../lib/errorMessages';
import { useT } from '../../i18n';

export function GuardianResultCards({ studentId }: { studentId?: string }) {
  const { t, n, lang } = useT();
  const [cards, setCards] = React.useState<ResultCardRecord[]>([]);

  React.useEffect(() => {
    if (!studentId) { setCards([]); return; }
    fetchCardsForStudent(studentId)
      .then(setCards)
      .catch((error) => showToast('error', t('results.guardianTitle'), userErrorMessage(error)));
  }, [studentId, t]);

  const printCard = async (card: ResultCardRecord) => {
    const html = buildResultCardsHtml([{
      examName: card.examName,
      academicYear: card.academicYear,
      studentName: card.studentName,
      studentId: card.studentId,
      className: card.className,
      section: card.section,
      roll: card.roll,
      subjects: card.subjects,
      total: card.total,
      fullTotal: card.fullTotal,
      gpa: card.gpa,
      grade: card.grade,
      position: card.position,
      attendanceText: card.attendanceTracked ? t('results.attendanceLine', { present: n(card.attendancePresent), total: n(card.attendanceTotal) }) : t('common.notTracked'),
      labels: {
        title: t('results.guardianTitle'),
        student: t('field.student'),
        class: t('field.class'),
        roll: t('field.roll'),
        session: t('field.session'),
        subject: t('field.subject'),
        marks: t('field.amount'),
        full: t('field.fullMarks'),
        pass: t('field.passMarks'),
        grade: t('field.grade'),
        point: 'GP',
        total: t('field.total'),
        gpa: t('field.gpa'),
        position: t('results.positionLine'),
        attendance: t('field.attendance'),
        classTeacher: t('results.classTeacherSign'),
        principal: t('results.principalSign'),
      },
    }], lang);
    await downloadHtmlPdf(`${card.examName}-${card.studentId}.pdf`, html);
  };

  return (
    <div className="bg-white rounded-[2.5rem] p-8 border border-school-border shadow-sm">
      <h3 className="text-xs font-black text-school-blue uppercase tracking-widest mb-6">{t('results.guardianTitle')}</h3>
      {cards.length === 0 ? (
        <p className="text-sm text-school-muted text-center py-6">{t('empty.noResults')}</p>
      ) : (
        <div className="space-y-3">
          {cards.map((card) => (
            <div key={card.id} className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl">
              <div>
                <p className="text-sm font-black text-school-blue">{card.examName} · {card.academicYear}</p>
                <p className="text-[11px] font-bold text-school-muted mt-1">{t('field.gpa')} {n(card.gpa)} · {card.grade} · {t('field.position')} {n(card.position)}</p>
              </div>
              <button type="button" onClick={() => { void printCard(card); }} className="px-4 py-2.5 bg-school-gold text-school-blue rounded-xl text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-2">
                <Printer size={14} /> {t('action.print')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
