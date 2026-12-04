import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { webmailUrl } from '../src/lib/webmail.ts';
import { examsForResultDuties, resultEntryBlock, tabsForDuties, tasksForDuties, teacherScopes } from '../src/lib/teacherTasks.ts';
import { bn } from '../src/i18n/bn.ts';
import type { DutyAssignment } from '../src/types.ts';

function duty(partial: Partial<DutyAssignment>): DutyAssignment {
  return {
    id: partial.id || 'd1',
    kind: partial.kind || 'class_teacher',
    title: partial.title || 'tag',
    className: partial.className,
    section: partial.section,
    status: partial.status || 'active',
    requestedBy: 'Principal',
    requestedAt: '2026-12-04T06:09:00.000Z',
  };
}

describe('teacher duty scopes', () => {
  it('keeps a class teacher inside one section and lets a coordinator read that class', () => {
    const scopes = teacherScopes([
      duty({ kind: 'class_teacher', className: 'Play', section: 'Rawdah' }),
      duty({ id: 'c', kind: 'coordinator', className: 'Class 3' }),
      duty({ id: 'p', kind: 'subject_teacher', className: 'Play', section: 'Nabat', status: 'pending' }),
    ]);
    assert.deepEqual(scopes.keys, ['C:Class 3', 'S:Play|Rawdah']);
    assert.deepEqual(scopes.resultKeys, ['S:Play|Rawdah']);
    assert.deepEqual(scopes.noticeKeys, ['S:Play|Rawdah']);
    assert.deepEqual(scopes.coordinatorKeys, ['C:Class 3']);
    assert.deepEqual(scopes.resultReadKeys, ['C:Class 3', 'S:Play|Rawdah']);
  });

  it('builds the class-teacher task list and the coordinator overview', () => {
    const tasks = tasksForDuties([
      duty({ kind: 'class_teacher', className: 'Play', section: 'Rawdah' }),
      duty({ id: 'c', kind: 'coordinator', className: 'Class 3', section: 'A' }),
    ]);
    assert.deepEqual(tasks.map((task) => task.tab), ['attendance', 'students', 'results', 'notices', 'coordinator']);
    assert.equal(tasks[0].scope.includes('Play'), true);
  });
});

describe('results tab', () => {
  it('always includes the results tab, including when the teacher has no result duty', () => {
    assert.equal(tabsForDuties([]).includes('results'), true);
    assert.equal(tabsForDuties([duty({ kind: 'coordinator', className: 'Class 3' })]).includes('results'), true);
    assert.equal(tabsForDuties([duty({ kind: 'sports_incharge', status: 'active' })]).includes('results'), true);
    const ready = tabsForDuties([duty({ kind: 'class_teacher', className: 'Play', section: 'Rawdah' })]);
    assert.equal(ready.includes('results'), true);
    assert.equal(ready.includes('attendance'), true);
  });

  it('names the blocker that stops mark entry, and does not loosen who can enter', () => {
    assert.equal(resultEntryBlock([]), 'no_duty');
    assert.equal(resultEntryBlock([duty({ kind: 'coordinator', className: 'Class 3' })]), 'no_duty');
    assert.equal(resultEntryBlock([duty({ kind: 'class_teacher', className: 'Play', status: 'ended' })]), 'no_duty');
    assert.equal(resultEntryBlock([duty({ kind: 'subject_teacher', status: 'rejected' })]), 'no_duty');
    assert.equal(resultEntryBlock([duty({ kind: 'exam_incharge', status: 'pending' })]), 'pending');
    assert.equal(resultEntryBlock([
      duty({ kind: 'class_teacher', status: 'pending', className: 'Play' }),
      duty({ id: 'ended', kind: 'subject_teacher', status: 'ended', className: 'Class 1' }),
    ]), 'pending');
    assert.equal(resultEntryBlock([
      duty({ kind: 'subject_teacher', status: 'active' }),
      duty({ id: 'wait', kind: 'class_teacher', status: 'pending', className: 'Play' }),
    ]), 'missing_class');
    assert.equal(resultEntryBlock([duty({ kind: 'exam_incharge', status: 'active', className: '   ' })]), 'missing_class');
    assert.equal(resultEntryBlock([
      duty({ kind: 'class_teacher', status: 'active', className: 'Play', section: 'Rawdah' }),
      duty({ id: 'wait', kind: 'subject_teacher', status: 'pending' }),
    ]), 'ready');
    assert.equal(resultEntryBlock([duty({ kind: 'exam_incharge', status: 'active', className: 'Class 2' })]), 'ready');

    const exams = [
      { id: 'play', className: 'Play', section: 'Nabat' },
      { id: 'three', className: 'Class 3', section: '' },
    ];
    const play = duty({ kind: 'class_teacher', className: 'Play', section: 'Rawdah' });
    assert.deepEqual(examsForResultDuties([play], exams).map((exam) => exam.id), ['play']);
    assert.deepEqual(examsForResultDuties([duty({ kind: 'subject_teacher', status: 'pending', className: 'Play' })], exams), []);
    assert.deepEqual(examsForResultDuties([duty({ kind: 'class_teacher', className: 'Class 4' })], exams), []);
    assert.equal(bn['results.needDuty'], 'ফলাফল এন্ট্রির জন্য আপনাকে ক্লাস টিচার / বিষয় শিক্ষক / পরীক্ষা কমিটির দায়িত্ব (ক্লাসসহ) দিতে হবে — ম্যানেজার বা প্রিন্সিপালের সাথে যোগাযোগ করুন।');
  });
});

describe('webmail url', () => {
  it('uses Titan unless an override is passed', () => {
    assert.equal(webmailUrl(''), 'https://app.titan.email/');
    assert.equal(webmailUrl('https://example.test/mail'), 'https://example.test/mail');
  });
});
