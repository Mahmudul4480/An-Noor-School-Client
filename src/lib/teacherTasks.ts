import { classSectionLabel } from './schoolConstants';
import type { DutyAssignment, DutyKind } from '../types';

export const DUTY_TAG_LABELS: Record<DutyKind, string> = {
  class_teacher: 'ক্লাস টিচার',
  subject_teacher: 'বিষয় শিক্ষক',
  coordinator: 'কোঅর্ডিনেটর',
  exam_incharge: 'পরীক্ষা কমিটি',
  sports_incharge: 'ক্রীড়া দায়িত্ব',
  cultural_incharge: 'সাংস্কৃতিক দায়িত্ব',
  discipline_incharge: 'শৃঙ্খলা দায়িত্ব',
  library_incharge: 'গ্রন্থাগার দায়িত্ব',
  transport_incharge: 'পরিবহন দায়িত্ব',
  office_duty: 'অফিস দায়িত্ব',
  maintenance: 'রক্ষণাবেক্ষণ',
  other: 'অন্যান্য ট্যাগ',
};

const RESULT_KINDS = new Set<DutyKind>(['class_teacher', 'subject_teacher', 'exam_incharge']);
const NOTICE_KINDS = new Set<DutyKind>(['class_teacher']);
const ATTENDANCE_KINDS = new Set<DutyKind>(['class_teacher']);

export interface TeacherScopes {
  keys: string[];
  resultKeys: string[];
  noticeKeys: string[];
  coordinatorKeys: string[];
  resultReadKeys: string[];
}

export function scopeKey(className: string, section?: string): string {
  const name = className.trim();
  const part = (section ?? '').trim();
  return part ? `S:${name}|${part}` : `C:${name}`;
}

export function teacherScopes(duties: DutyAssignment[]): TeacherScopes {
  const keys = new Set<string>();
  const resultKeys = new Set<string>();
  const noticeKeys = new Set<string>();
  const coordinatorKeys = new Set<string>();
  for (const duty of duties) {
    if (duty.status !== 'active' || !duty.className) continue;
    const key = scopeKey(duty.className, duty.section);
    keys.add(key);
    if (RESULT_KINDS.has(duty.kind)) resultKeys.add(key);
    if (NOTICE_KINDS.has(duty.kind)) noticeKeys.add(key);
    if (duty.kind === 'coordinator') coordinatorKeys.add(key);
  }
  return {
    keys: [...keys].sort(),
    resultKeys: [...resultKeys].sort(),
    noticeKeys: [...noticeKeys].sort(),
    coordinatorKeys: [...coordinatorKeys].sort(),
    resultReadKeys: [...new Set([...resultKeys, ...coordinatorKeys])].sort(),
  };
}

export interface TeacherTask {
  id: string;
  label: string;
  tab: 'attendance' | 'students' | 'results' | 'notices' | 'coordinator';
  scope: string;
}

export function tasksForDuties(duties: DutyAssignment[]): TeacherTask[] {
  const seen = new Set<string>();
  const tasks: TeacherTask[] = [];
  const add = (duty: DutyAssignment, tab: TeacherTask['tab'], label: string) => {
    const scope = duty.className ? classSectionLabel(duty.className, duty.section) : '';
    const id = `${tab}:${scope || duty.id}`;
    if (seen.has(id)) return;
    seen.add(id);
    tasks.push({ id, label, tab, scope });
  };
  for (const duty of duties) {
    if (duty.status !== 'active') continue;
    if (ATTENDANCE_KINDS.has(duty.kind) && duty.className) add(duty, 'attendance', 'উপস্থিতি নেওয়া');
    if ((duty.kind === 'class_teacher' || duty.kind === 'subject_teacher') && duty.className) add(duty, 'students', 'ছাত্র তালিকা');
    if (RESULT_KINDS.has(duty.kind) && duty.className) add(duty, 'results', 'ফলাফল এন্ট্রি');
    if (NOTICE_KINDS.has(duty.kind) && duty.className) add(duty, 'notices', 'অভিভাবক নোটিশ');
    if (duty.kind === 'coordinator' && duty.className) add(duty, 'coordinator', 'ক্লাসের সারাংশ');
  }
  return tasks;
}

/** Why a teacher cannot enter marks yet. `ready` means a result duty is active and has a class. */
export type ResultEntryBlock = 'ready' | 'no_duty' | 'pending' | 'missing_class';

export function resultEntryBlock(duties: DutyAssignment[]): ResultEntryBlock {
  const related = duties.filter((duty) => RESULT_KINDS.has(duty.kind));
  if (related.some((duty) => duty.status === 'active' && Boolean(duty.className?.trim()))) return 'ready';
  if (related.some((duty) => duty.status === 'active')) return 'missing_class';
  if (related.some((duty) => duty.status === 'pending')) return 'pending';
  return 'no_duty';
}

/** Exams a teacher may open: same class as an active class teacher, subject teacher, or exam committee duty. */
export function examsForResultDuties<T extends { className: string }>(duties: DutyAssignment[], exams: T[]): T[] {
  const classes = new Set(
    duties
      .filter((duty) => duty.status === 'active' && RESULT_KINDS.has(duty.kind) && duty.className?.trim())
      .map((duty) => duty.className!.trim()),
  );
  return exams.filter((exam) => classes.has(exam.className.trim()));
}

export function tabsForDuties(duties: DutyAssignment[]): string[] {
  const tabs = new Set<string>(['overview', 'duties', 'feedback', 'results']);
  for (const task of tasksForDuties(duties)) tabs.add(task.tab);
  if (duties.some((duty) => duty.status === 'active' && duty.className && (duty.kind === 'class_teacher' || duty.kind === 'subject_teacher'))) {
    tabs.add('curriculum');
    tabs.add('students');
  }
  return [...tabs];
}
