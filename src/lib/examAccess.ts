export interface DutySlice {
  kind: string;
  status: string;
  className?: string;
  section?: string;
  title?: string;
  note?: string;
}

/** Class teacher and exam committee enter every subject and may finalize. A subject teacher only enters subjects named on their duty. */
export function subjectsTeacherMayEnter(input: {
  duties: DutySlice[];
  className: string;
  section: string;
  catalog: string[];
}): { subjects: string[]; canFinalize: boolean; canEnter: boolean } {
  const mine = input.duties.filter((duty) => {
    if (duty.status !== 'active' || duty.className !== input.className) return false;
    if (input.section && duty.section && duty.section !== input.section) return false;
    return true;
  });
  const canFinalize = mine.some((duty) => duty.kind === 'class_teacher' || duty.kind === 'exam_incharge');
  if (canFinalize) return { subjects: input.catalog, canFinalize: true, canEnter: true };
  const blob = mine
    .filter((duty) => duty.kind === 'subject_teacher')
    .map((duty) => `${duty.title ?? ''} ${duty.note ?? ''}`.toLowerCase())
    .join(' | ');
  const subjects = input.catalog.filter((name) => blob.includes(name.toLowerCase()));
  return { subjects, canFinalize: false, canEnter: subjects.length > 0 };
}
