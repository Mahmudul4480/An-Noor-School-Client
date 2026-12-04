export const DISCOUNT_REASONS = [
  { value: 'sibling', label: 'ভাই-বোন' },
  { value: 'teacher-child', label: 'শিক্ষকের সন্তান' },
  { value: 'hardship', label: 'আর্থিক অস্বচ্ছলতা' },
  { value: 'merit', label: 'মেধাবৃত্তি' },
  { value: 'other', label: 'অন্যান্য' },
] as const;

export type DiscountReasonCode = (typeof DISCOUNT_REASONS)[number]['value'];

export function discountReasonLabel(code?: string | null): string {
  return DISCOUNT_REASONS.find((reason) => reason.value === code)?.label ?? '';
}

/** Stored reason: the Bangla label, plus free text when the choice is অন্যান্য. */
export function composeDiscountReason(code: string, note: string): string {
  const label = discountReasonLabel(code);
  const extra = note.trim();
  if (code === 'other') return extra || label;
  if (!label) return extra;
  return extra ? `${label} — ${extra}` : label;
}

export function discountReasonError(code: string, note: string): string | null {
  if (!code) return 'ছাড়ের কারণ বেছে নিন';
  if (code === 'other' && !note.trim()) return 'অন্যান্য কারণটি লিখুন';
  return null;
}
