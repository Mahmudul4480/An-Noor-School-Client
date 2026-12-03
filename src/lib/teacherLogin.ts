import { toWesternDigits } from './inventoryQuantity';
import { TEACHER_AUTH_DOMAIN } from './roles';

/** Bangladesh mobile: 01XXXXXXXXX. Bangla digits are accepted. */
export function normalizeBdMobile(raw: string): string {
  let digits = toWesternDigits(raw).replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith('88') && digits.length === 13) digits = `0${digits.slice(2)}`;
  return digits;
}

export function isTeacherMobile(raw: string): boolean {
  return /^01\d{9}$/.test(normalizeBdMobile(raw));
}

/** Synthetic Auth email. Never shown on the teacher login form. */
export function teacherAuthEmail(raw: string): string {
  const mobile = normalizeBdMobile(raw);
  if (!isTeacherMobile(mobile)) {
    throw new Error('মোবাইল নম্বর ০১ দিয়ে ১১ সংখ্যার হতে হবে।');
  }
  return `${mobile}@${TEACHER_AUTH_DOMAIN}`;
}

export function isTeacherAuthEmail(email?: string | null): boolean {
  return (email ?? '').trim().toLowerCase().endsWith(`@${TEACHER_AUTH_DOMAIN}`);
}
