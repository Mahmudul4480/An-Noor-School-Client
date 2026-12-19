/** Candidate schoolStaff ids a signed-in teacher may get without listing the collection. */
export function ownStaffLookupIds(input: { uid?: string; email?: string; staffIds?: Array<string | undefined> }): string[] {
  const ids: string[] = [];
  const add = (value?: string) => {
    const id = value?.trim();
    if (id && !ids.includes(id)) ids.push(id);
  };
  add(input.uid);
  for (const staffId of input.staffIds ?? []) add(staffId);
  add(input.email?.trim().toLowerCase());
  return ids;
}
