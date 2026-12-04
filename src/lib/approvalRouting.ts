import type { Admission, ApprovalDepartment } from '../types';

export type FeeKind = 'tuition' | 'admission' | 'other' | 'general';
export type ApproverScope = 'manager' | 'principal';

/** School fee heads the Manager collects. Asset sales, inventory and other income stay `general`. */
export function isCollectionFeeCategory(category?: string | null): boolean {
  const value = (category ?? '').trim().toLowerCase();
  if (!value) return false;
  if (/asset sale|inventory|ইনভেন্টরি|other income/.test(value)) return false;
  return /tuition|টিউশন|admission|ভর্তি|form|ফরম|sport|খেলা|develop|উন্নয়ন|welfare|কল্যাণ|event|programme|অনুষ্ঠান|picnic|excursion|ভ্রমণ|সফর|library|laboratory|ল্যাব|গ্রন্থাগার|exam|পরীক্ষা|digital|transport|পরিবহন|book|stationery|photocopy|extra|ফি|fee/.test(value);
}

export function feeKindForCategory(category?: string | null): FeeKind {
  const value = (category ?? '').trim().toLowerCase();
  if (!value) return 'general';
  if (value.includes('tuition') || value.includes('টিউশন')) return 'tuition';
  if (value.includes('admission') || value.includes('ভর্তি')) return 'admission';
  if (isCollectionFeeCategory(value)) return 'other';
  return 'general';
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
  if (input.feeKind === 'tuition' || input.feeKind === 'admission' || input.feeKind === 'other') return 'manager';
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
