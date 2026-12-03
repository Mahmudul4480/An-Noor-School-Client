import type { Admission, ApprovalDepartment } from '../types';

export type FeeKind = 'tuition' | 'admission' | 'other';
export type ApproverScope = 'manager' | 'principal';

export function feeKindForCategory(category?: string | null): FeeKind {
  const value = (category ?? '').trim().toLowerCase();
  if (!value) return 'other';
  if (value.includes('tuition') || value.includes('টিউশন')) return 'tuition';
  if (value.includes('admission') || value.includes('ভর্তি')) return 'admission';
  return 'other';
}

export function feeKindForLineKeys(keys: string[]): FeeKind {
  if (keys.includes('tuitionFee')) return 'tuition';
  if (keys.some((key) => key === 'admissionFee' || key === 'admissionDue' || key === 'admissionForm')) {
    return 'admission';
  }
  return 'other';
}

export function admissionHasConcession(admission: Pick<Admission, 'totalDiscount' | 'discounts' | 'tuitionReduction'> & { hasConcession?: boolean }): boolean {
  if (admission.hasConcession) return true;
  if ((admission.totalDiscount ?? 0) > 0) return true;
  if ((admission.discounts ?? []).some((discount) => (discount.amount ?? 0) > 0)) return true;
  const tuition = admission.tuitionReduction;
  if (tuition && tuition.standardAmount > 0 && tuition.reducedAmount < tuition.standardAmount) return true;
  return false;
}

/** A discounted admission is decided by Principal / Managing Partner. A plain one by Manager. */
export function admissionApprover(admission: Pick<Admission, 'totalDiscount' | 'discounts' | 'tuitionReduction'> & { hasConcession?: boolean }): ApproverScope {
  return admissionHasConcession(admission) ? 'principal' : 'manager';
}

export function feeRecordApprover(input: { feeKind?: string | null; hasConcession?: boolean; belowSetPrice?: boolean }): ApproverScope {
  if (input.hasConcession || input.belowSetPrice) return 'principal';
  if (input.feeKind === 'tuition' || input.feeKind === 'admission') return 'manager';
  return 'principal';
}

export function approverMayAct(scope: ApproverScope, viewer: ApprovalDepartment | ApproverScope): boolean {
  if (viewer === 'accounts') return false;
  if (viewer === 'principal') return true;
  return viewer === 'manager' && scope === 'manager';
}

export const SCOPE_BADGE: Record<ApproverScope, string> = {
  manager: 'ম্যানেজার অনুমোদন',
  principal: 'প্রিন্সিপাল অনুমোদন',
};

export const PENDING_BADGE = 'অপেক্ষমাণ';
