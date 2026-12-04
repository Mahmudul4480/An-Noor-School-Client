export const SHIFT_OPTIONS = [
  { value: 'day', label: 'ডে শিফট' },
  { value: 'morning', label: 'মর্নিং শিফট' },
] as const;

export type StudentShift = (typeof SHIFT_OPTIONS)[number]['value'];

export function isStudentShift(value: unknown): value is StudentShift {
  return value === 'day' || value === 'morning';
}

/** Bangla label. Old records with no shift return an empty string so the UI can fall back. */
export function shiftLabel(shift?: string | null): string {
  return SHIFT_OPTIONS.find((option) => option.value === shift)?.label ?? '';
}

/** Class + shift for lists. A legacy section is shown only when no shift was stored. */
export function classShiftLabel(className?: string, shift?: string | null, legacySection?: string | null): string {
  const shiftText = shiftLabel(shift);
  if (!className) return shiftText || legacySection || '';
  if (shiftText) return `${className} · ${shiftText}`;
  return legacySection ? `${className} · ${legacySection}` : className;
}
