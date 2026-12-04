import { CLASS_OPTIONS, sectionsForClass } from './schoolConstants';

export type ReEnrollAction = 'promote' | 'repeat' | 'leave';
export type ReEnrollPlan = 'promote_now' | 'await_fee' | 'request_tc';

/** Next class in the school sequence. Class 6 and tracks outside the list have no automatic next class. */
export function nextClassName(className: string): string | null {
  const index = CLASS_OPTIONS.indexOf(className as (typeof CLASS_OPTIONS)[number]);
  if (index < 0 || index >= CLASS_OPTIONS.length - 1) return null;
  return CLASS_OPTIONS[index + 1];
}

export function nextAcademicYear(current: string): string {
  const ranged = current.trim().match(/^(\d{4})-(\d{2})$/);
  if (ranged) {
    const start = Number(ranged[1]) + 1;
    const end = (Number(ranged[2]) + 1) % 100;
    return `${start}-${String(end).padStart(2, '0')}`;
  }
  const year = current.match(/\d{4}/);
  if (year) return String(Number(year[0]) + 1);
  return current.trim();
}

export function sectionForClass(className: string, currentSection?: string): string {
  const allowed = sectionsForClass(className);
  if (!allowed.length) return '';
  if (currentSection && (allowed as readonly string[]).includes(currentSection)) return currentSection;
  return '';
}

export function planReEnroll(action: ReEnrollAction, feeAmount: number): ReEnrollPlan {
  if (action === 'leave') return 'request_tc';
  return feeAmount > 0 ? 'await_fee' : 'promote_now';
}

export function defaultReEnrollAction(className: string): { action: ReEnrollAction; nextClass: string } {
  const next = nextClassName(className);
  if (!next) return { action: 'repeat', nextClass: className };
  return { action: 'promote', nextClass: next };
}
