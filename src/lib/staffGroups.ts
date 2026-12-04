export const STAFF_GROUPS = [
  { id: 'teacher', label: 'শিক্ষক' },
  { id: 'staff', label: 'স্টাফ' },
  { id: 'office_admin', label: 'অফিস অ্যাডমিন' },
] as const;

export type StaffGroupId = (typeof STAFF_GROUPS)[number]['id'];

export function staffGroupLabel(id?: string | null): string {
  return STAFF_GROUPS.find((group) => group.id === id)?.label ?? 'স্টাফ';
}

/** Old records only have track + an English category. Office admin is inferred, never rewritten. */
export function staffGroupOf(member: { staffGroup?: string | null; track?: string | null; category?: string | null }): StaffGroupId {
  if (member.staffGroup === 'teacher' || member.staffGroup === 'staff' || member.staffGroup === 'office_admin') {
    return member.staffGroup;
  }
  const category = (member.category ?? '').toLowerCase();
  if (/admin|office|অফিস|accounts|manager|director|principal/.test(category)) return 'office_admin';
  if (member.track === 'teacher' || /teacher|শিক্ষক/.test(category)) return 'teacher';
  return 'staff';
}

export function countStaffGroups<T extends { staffGroup?: string | null; track?: string | null; category?: string | null; status?: string | null }>(
  people: T[],
): Record<StaffGroupId, number> {
  const counts: Record<StaffGroupId, number> = { teacher: 0, staff: 0, office_admin: 0 };
  for (const person of people) {
    if (person.status && person.status !== 'active') continue;
    counts[staffGroupOf(person)] += 1;
  }
  return counts;
}
