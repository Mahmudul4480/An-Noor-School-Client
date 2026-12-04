import type { UserRole } from '../types';

export const SCHOOL_DOMAIN = 'annoorinternationalschool.com';
export const TEACHER_AUTH_DOMAIN = `teacher.${SCHOOL_DOMAIN}`;
export const PUBLIC_CONTACT_EMAIL = `info@${SCHOOL_DOMAIN}`;

/** Mailboxes that already exist. Each one is its own ERP login. info@ is not a login. */
export const STAFF_MAILBOXES = [
  { email: `principle@${SCHOOL_DOMAIN}`, role: 'principal' as const, label: 'Principal' },
  { email: `managingpartner@${SCHOOL_DOMAIN}`, role: 'managing_partner' as const, label: 'Managing Partner' },
  { email: `manager@${SCHOOL_DOMAIN}`, role: 'manager' as const, label: 'Manager' },
  { email: `accounts@${SCHOOL_DOMAIN}`, role: 'accounts' as const, label: 'Accounts' },
  { email: `director@${SCHOOL_DOMAIN}`, role: 'director' as const, label: 'Director' },
] as const;

export type StaffMailboxRole = (typeof STAFF_MAILBOXES)[number]['role'];

const MAILBOX_ROLE = new Map<string, StaffMailboxRole>(
  STAFF_MAILBOXES.map((row) => [row.email, row.role]),
);

export function readStoredRole(): UserRole | '' {
  if (typeof localStorage === 'undefined') return '';
  return (localStorage.getItem('userRole') as UserRole) || '';
}

export function mailboxRole(email?: string | null): StaffMailboxRole | '' {
  if (!email) return '';
  return MAILBOX_ROLE.get(email.trim().toLowerCase()) ?? '';
}

export function isPublicContactEmail(email?: string | null): boolean {
  return (email ?? '').trim().toLowerCase() === PUBLIC_CONTACT_EMAIL;
}

/** Principal and Managing Partner are one permission level. Super admin keeps the same powers. */
export function isOwnerLevel(role?: string | null): boolean {
  return role === 'principal' || role === 'managing_partner' || role === 'super_admin';
}

/** Manager approves tuition and admission fees. Owners can approve those too. */
export function isFeeApprover(role?: string | null): boolean {
  return isOwnerLevel(role) || role === 'manager';
}

export function isDirectorRole(role?: string | null): boolean {
  return role === 'director';
}

export function canMutate(role?: string | null): boolean {
  return !!role && role !== 'director' && role !== 'guardian';
}

export const DIRECTOR_SESSION_LIMIT = 4;
export const DIRECTOR_SESSION_STALE_MS = 10 * 60 * 1000;
export const DIRECTOR_LOGIN_LIMIT_MESSAGE = 'একসাথে সর্বোচ্চ ৪ জন লগইন করতে পারবেন';
export const TEACHER_DISABLED_MESSAGE = 'আপনার অ্যাক্সেস বন্ধ করা হয়েছে';
export const TEACHER_PENDING_MESSAGE = 'আপনার অ্যাকাউন্ট অনুমোদনের অপেক্ষায়। প্রিন্সিপাল অনুমোদন না করা পর্যন্ত লগইন করা যাবে না।';
export const TEACHER_REJECTED_MESSAGE = 'আপনার শিক্ষক অ্যাকাউন্ট বাতিল করা হয়েছে। প্রিন্সিপাল অফিসে যোগাযোগ করুন।';
