import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { webmailUrl } from '../src/lib/webmail.ts';
import { tasksForDuties, teacherScopes } from '../src/lib/teacherTasks.ts';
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

describe('webmail url', () => {
  it('uses Titan unless an override is passed', () => {
    assert.equal(webmailUrl(''), 'https://app.titan.email/');
    assert.equal(webmailUrl('https://example.test/mail'), 'https://example.test/mail');
  });
});
