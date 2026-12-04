import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { compileClassResults, gradeForMark, gradeForPercent, overallFromSubjects } from '../src/lib/grades.ts';
import { defaultReEnrollAction, nextAcademicYear, nextClassName, planReEnroll } from '../src/lib/academicProgress.ts';
import { subjectsTeacherMayEnter } from '../src/lib/examAccess.ts';
import { bn } from '../src/i18n/bn.ts';
import { en } from '../src/i18n/en.ts';
import { localizeDigits } from '../src/i18n/lang.ts';

describe('Bangladesh GPA', () => {
  it('maps the percentage bands', () => {
    assert.deepEqual(gradeForPercent(80), { grade: 'A+', point: 5 });
    assert.deepEqual(gradeForPercent(79), { grade: 'A', point: 4 });
    assert.deepEqual(gradeForPercent(60), { grade: 'A-', point: 3.5 });
    assert.deepEqual(gradeForPercent(50), { grade: 'B', point: 3 });
    assert.deepEqual(gradeForPercent(40), { grade: 'C', point: 2 });
    assert.deepEqual(gradeForPercent(33), { grade: 'D', point: 1 });
    assert.deepEqual(gradeForPercent(32), { grade: 'F', point: 0 });
  });

  it('fails a subject under its pass mark and fails the whole result if any subject is F', () => {
    assert.equal(gradeForMark(35, 100, 40).grade, 'F');
    const overall = overallFromSubjects([
      { subject: 'Bangla', score: 90, fullMarks: 100, passMarks: 33, grade: 'A+', point: 5 },
      { subject: 'Math', score: 20, fullMarks: 100, passMarks: 33, grade: 'F', point: 0 },
    ]);
    assert.equal(overall.grade, 'F');
    assert.equal(overall.gpa, 0);
    assert.equal(overall.failed, true);
  });

  it('averages grade points and ranks ties together', () => {
    const compiled = compileClassResults({
      students: [
        { studentId: 'a', name: 'A' },
        { studentId: 'b', name: 'B' },
        { studentId: 'c', name: 'C' },
      ],
      subjects: [{ name: 'Bangla', fullMarks: 100, passMarks: 33 }],
      marks: [
        { studentId: 'a', subject: 'Bangla', score: 85 },
        { studentId: 'b', subject: 'Bangla', score: 85 },
        { studentId: 'c', subject: 'Bangla', score: 20 },
      ],
    });
    assert.equal(compiled.ok, true);
    if (!compiled.ok) return;
    const byId = Object.fromEntries(compiled.rows.map((row) => [row.studentId, row]));
    assert.equal(byId.a.overall.grade, 'A+');
    assert.equal(byId.a.position, 1);
    assert.equal(byId.b.position, 1);
    assert.equal(byId.c.overall.grade, 'F');
    assert.equal(byId.c.position, 3);
  });
});

describe('re-enrollment planning', () => {
  it('walks the class sequence and the session label', () => {
    assert.equal(nextClassName('Play'), 'Nursery');
    assert.equal(nextClassName('Class 5'), 'Class 6');
    assert.equal(nextClassName('Class 6'), null);
    assert.equal(nextAcademicYear('2025-26'), '2026-27');
    assert.deepEqual(defaultReEnrollAction('KG'), { action: 'promote', nextClass: 'Class 1' });
    assert.equal(planReEnroll('promote', 500), 'await_fee');
    assert.equal(planReEnroll('repeat', 0), 'promote_now');
    assert.equal(planReEnroll('leave', 500), 'request_tc');
  });
});

describe('exam duty access', () => {
  it('lets a class teacher enter every subject and a subject teacher only their own', () => {
    const catalog = ['Bangla', 'Mathematics'];
    const classTeacher = subjectsTeacherMayEnter({
      duties: [{ kind: 'class_teacher', status: 'active', className: 'Class 1', section: '', title: 'Class teacher' }],
      className: 'Class 1',
      section: '',
      catalog,
    });
    assert.equal(classTeacher.canFinalize, true);
    assert.deepEqual(classTeacher.subjects, catalog);
    const subjectTeacher = subjectsTeacherMayEnter({
      duties: [{ kind: 'subject_teacher', status: 'active', className: 'Class 1', title: 'Subject teacher • Mathematics' }],
      className: 'Class 1',
      section: '',
      catalog,
    });
    assert.equal(subjectTeacher.canFinalize, false);
    assert.deepEqual(subjectTeacher.subjects, ['Mathematics']);
  });
});

describe('language dictionary', () => {
  it('has the same keys in English and Bangla and Bangla digits', () => {
    assert.deepEqual(Object.keys(en).sort(), Object.keys(bn).sort());
    assert.equal(localizeDigits('12:09 PM', 'bn'), '১২:০৯ PM');
    assert.equal(localizeDigits('12:09 PM', 'en'), '12:09 PM');
    assert.equal(en['nav.tuitionReduction'], 'Running Student Tuition Reduction');
    assert.equal(bn['nav.tuitionReduction'], 'চলমান শিক্ষার্থীর টিউশন কমানো');
  });
});
