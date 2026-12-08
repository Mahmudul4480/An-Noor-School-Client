import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, Loader2, Tag, FileWarning } from 'lucide-react';
import { cn } from '../../lib/utils';
import { MANUAL_ADMISSION_FEE_KEYS, admissionStockError, inventoryLineTotal } from '../../lib/admissionLines';
import { createAdmissionWithStock } from '../../lib/admissionCheckout';
import {
  DEFAULT_FEE_ITEMS,
  computeTotals,
  fetchFeeStructure,
  maxDiscountableAmount,
  uploadScannedForm,
  uploadStudentPhoto,
  uploadBirthRegDocument,
  validateDiscount,
} from '../../lib/admissions';
import { getFirebaseOperationErrorMessage, isDemoLoginEnabled } from '../../lib/auth';
import { db } from '../../lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { fetchInventoryItems, remainingStock } from '../../lib/inventory';
import { defaultSalePrice, liveSaleTotal, parseMoneyAmount, parseSaleQuantity } from '../../lib/inventoryQuantity';
import { toFriendlyError, userErrorMessage } from '../../lib/errorMessages';
import { showToast } from '../../lib/toast';
import { prepareStampPhoto, STAMP_PHOTO } from '../../lib/imageUtils';
import { fetchAccounts, ONLINE_PAYMENT_ACCOUNT_ID } from '../../lib/ledger';
import { getCurrentActorLabel } from '../../lib/actor';
import { dhakaToday } from '../../lib/utils';
import { useT } from '../../i18n';
import { CLASS_OPTIONS, GENDER_OPTIONS } from '../../lib/schoolConstants';
import { SHIFT_OPTIONS } from '../../lib/shifts';
import { DISCOUNT_REASONS, composeDiscountReason, discountReasonError } from '../../lib/discountReasons';
import { formatAccountLabel } from '../../lib/accountLabel';
import { FEE_DISCOUNT_ACCOUNT_ID } from '../../lib/feeRecognition';
import type { Admission, AdmissionDiscount, FeeStructureItem, InventoryItem, LedgerAccount } from '../../types';

type StockDraft = { id: string; itemId: string; quantity: string; unitPrice: string; accountId: string };

function readStockDoc(id: string, data: Record<string, unknown>): InventoryItem {
  const costRate = Number(data.costRate) || 0;
  return {
    id,
    name: String(data.name ?? ''),
    className: String(data.className ?? ''),
    unit: String(data.unit || 'pcs'),
    costRate,
    studentPrice: Number(data.studentPrice) || costRate,
    purchasedQty: Number(data.purchasedQty) || 0,
    soldQty: Number(data.soldQty) || 0,
    lowStockThreshold: Number(data.lowStockThreshold) || 0,
    archived: data.archived === true,
    purpose: data.purpose === 'school' ? 'school' : 'student',
    createdAt: '',
  };
}

interface NewAdmissionModalProps {
  onClose: () => void;
  onCreated: (admission: Admission) => void;
}

export function NewAdmissionModal({ onClose, onCreated }: NewAdmissionModalProps) {
  const { t, n } = useT();
  const [feeItems, setFeeItems] = React.useState<FeeStructureItem[]>(DEFAULT_FEE_ITEMS);
  const [concessionAmount, setConcessionAmount] = React.useState('');
  const [concessionReasonCode, setConcessionReasonCode] = React.useState('');
  const [concessionReasonNote, setConcessionReasonNote] = React.useState('');
  const [discountAccountId, setDiscountAccountId] = React.useState('');
  const [paidAmountInput, setPaidAmountInput] = React.useState('');
  const [paidTouched, setPaidTouched] = React.useState(false);
  const [dueDate, setDueDate] = React.useState('');
  const [dueNote, setDueNote] = React.useState('');
  const [reduceOpen, setReduceOpen] = React.useState(false);
  const [reducedTuition, setReducedTuition] = React.useState('');
  const [tuitionDiscount, setTuitionDiscount] = React.useState('');
  const [reduceReasonCode, setReduceReasonCode] = React.useState('');
  const [reduceReasonNote, setReduceReasonNote] = React.useState('');
  const [reduceBy, setReduceBy] = React.useState(() => getCurrentActorLabel(''));
  const [form, setForm] = React.useState({
    studentName: '',
    fatherName: '',
    motherName: '',
    dob: '',
    gender: '',
    classApplied: '',
    shift: '' as '' | 'day' | 'morning',
    birthRegNo: '',
    guardianName: '',
    guardianContact: '',
    guardianEmail: '',
    address: '',
    academicYear: String(new Date().getFullYear()),
  });
  const [file, setFile] = React.useState<File | null>(null);
  const [birthRegFile, setBirthRegFile] = React.useState<File | null>(null);
  const [photoFile, setPhotoFile] = React.useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
  const [photoProcessing, setPhotoProcessing] = React.useState(false);
  const [accounts, setAccounts] = React.useState<LedgerAccount[]>([]);
  const [feeAccounts, setFeeAccounts] = React.useState<Record<string, string>>({});
  const [manualAmounts, setManualAmounts] = React.useState<Record<string, string>>({ book: '0', copy: '0', stationery: '0' });
  const [stockItems, setStockItems] = React.useState<InventoryItem[]>([]);
  const [stockReady, setStockReady] = React.useState(false);
  const [stockError, setStockError] = React.useState('');
  const [stockDrafts, setStockDrafts] = React.useState<StockDraft[]>([]);
  const [error, setError] = React.useState('');
  const [warning, setWarning] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  React.useEffect(() => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(prev)) {
        const v = (form as Record<string, string>)[k];
        if (v && String(v).trim()) delete next[k];
      }
      return Object.keys(next).length === Object.keys(prev).length ? prev : next;
    });
  }, [form]);
  const [submitting, setSubmitting] = React.useState(false);
  const [loadingStructure, setLoadingStructure] = React.useState(true);

  React.useEffect(() => {
    fetchAccounts()
      .then((accountData) => {
        const usable = accountData.filter((account) => account.id !== ONLINE_PAYMENT_ACCOUNT_ID);
        setAccounts(usable);
      })
      .catch(() => setAccounts([]));
  }, []);

  React.useEffect(() => {
    if (isDemoLoginEnabled) {
      let stop = false;
      const load = () => fetchInventoryItems()
        .then((items) => {
          if (stop) return;
          setStockItems(items.filter((item) => !item.archived));
          setStockReady(true);
          setStockError('');
        })
        .catch(() => { if (!stop) { setStockReady(false); setStockError('স্টক এই মুহূর্তে দেখা যাচ্ছে না। এন্ট্রি নেওয়া যাবে না।'); } });
      void load();
      const timer = window.setInterval(load, 3000);
      return () => { stop = true; window.clearInterval(timer); };
    }
    const unsubscribe = onSnapshot(collection(db, 'inventoryItems'), (snap) => {
      setStockItems(snap.docs.map((document) => readStockDoc(document.id, document.data() as Record<string, unknown>)).filter((item) => !item.archived));
      setStockReady(true);
      setStockError('');
    }, () => {
      setStockReady(false);
      setStockError('স্টক এই মুহূর্তে দেখা যাচ্ছে না। এন্ট্রি নেওয়া যাবে না।');
    });
    return unsubscribe;
  }, []);

  React.useEffect(() => {
    if (!form.classApplied) {
      setFeeItems(DEFAULT_FEE_ITEMS);
      setLoadingStructure(false);
      return;
    }

    let cancelled = false;
    setLoadingStructure(true);
    fetchFeeStructure(form.classApplied)
      .then((structure) => {
        if (!cancelled) {
          setFeeItems(structure.items);
          setManualAmounts(Object.fromEntries(MANUAL_ADMISSION_FEE_KEYS.map((key) => {
            const found = structure.items.find((item) => item.key === key);
            return [key, found ? String(found.amount) : '0'];
          })));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStructure(false);
      });

    return () => {
      cancelled = true;
    };
  }, [form.classApplied]);

  const concessionAmountNum = parseFloat(concessionAmount) || 0;

  const concessionReason = composeDiscountReason(concessionReasonCode, concessionReasonNote);
  const activeDiscounts: AdmissionDiscount[] = concessionAmountNum > 0
    ? [{ itemKey: 'overall', amount: concessionAmountNum, reason: concessionReason, reasonCode: concessionReasonCode, accountId: discountAccountId || FEE_DISCOUNT_ACCOUNT_ID }]
    : [];

  const standardTuition = feeItems.find((item) => item.key === 'tuitionFee')?.amount ?? 0;
  const reducedTuitionNum = parseFloat(reducedTuition);
  const tuitionReduced = reduceOpen && reducedTuition.trim() !== '' && Number.isFinite(reducedTuitionNum)
    && reducedTuitionNum >= 0 && reducedTuitionNum < standardTuition;
  const pricedFeeItems: FeeStructureItem[] = feeItems.map((item) => {
    if (!(MANUAL_ADMISSION_FEE_KEYS as readonly string[]).includes(item.key)) return item;
    const parsed = parseMoneyAmount(manualAmounts[item.key] || '0', '');
    return { ...item, amount: parsed.ok ? parsed.value : 0 };
  });
  const effectiveFeeItems: FeeStructureItem[] = tuitionReduced
    ? pricedFeeItems.map((item) => (item.key === 'tuitionFee' ? { ...item, amount: reducedTuitionNum } : item))
    : pricedFeeItems;
  const collectionAccounts = accounts;
  const lineAccount = (key: string) => feeAccounts[key] || '';

  const totals = computeTotals(effectiveFeeItems, activeDiscounts);
  const stockGrand = stockDrafts.reduce((sum, draft) => sum + liveSaleTotal(draft.quantity, draft.unitPrice).total, 0);
  const maxConcession = maxDiscountableAmount(effectiveFeeItems);
  const paidNum = paidTouched ? (parseFloat(paidAmountInput) || 0) : totals.grandTotal;
  const dueNum = Math.max(0, totals.grandTotal - paidNum);

  const focusField = (key: string, message: string) => {
    setFieldErrors((prev) => ({ ...prev, [key]: message }));
    const el = document.getElementById(`field-${key}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => (el as HTMLElement | null)?.focus(), 300);
    setError(message);
    showToast('error', message, 'Please fix the field marked in red.');
  };

  const handlePhotoSelect = async (selected: File | null) => {
    if (!selected) {
      setPhotoFile(null);
      setPhotoPreview(null);
      return;
    }

    setPhotoProcessing(true);
    setError('');
    try {
      const stampFile = await prepareStampPhoto(selected);
      setPhotoFile(stampFile);
      setPhotoPreview(URL.createObjectURL(stampFile));
    } catch (err) {
      setError(userErrorMessage(err, 'Photo process করতে সমস্যা হয়েছে।'));
      setPhotoFile(null);
      setPhotoPreview(null);
    } finally {
      setPhotoProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setWarning('');

    const errs: Record<string, string> = {};
    if (!form.studentName.trim()) errs.studentName = 'শিক্ষার্থীর নাম লিখুন';
    if (!form.gender) errs.gender = 'লিঙ্গ নির্বাচন করুন';
    if (!form.classApplied) errs.classApplied = 'ক্লাস নির্বাচন করুন';
    if (!form.shift) errs.shift = 'শিফট নির্বাচন করুন';
    if (!form.academicYear.trim()) errs.academicYear = 'শিক্ষাবর্ষ লিখুন';
    if (birthRegFile && !form.birthRegNo.trim()) errs.birthRegNo = 'জন্ম নিবন্ধন নম্বর লিখুন';
    if (!form.guardianName.trim()) errs.guardianName = 'অভিভাবকের নাম লিখুন';
    if (!form.guardianContact.trim()) errs.guardianContact = 'অভিভাবকের মোবাইল নম্বর লিখুন';
    setFieldErrors(errs);
    const order = ['studentName', 'gender', 'classApplied', 'shift', 'academicYear', 'birthRegNo', 'guardianName', 'guardianContact'];
    const first = order.find((k) => errs[k]);
    if (first) {
      const el = document.getElementById(`field-${first}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => (el as HTMLElement | null)?.focus(), 300);
      setError('লাল দাগ দেওয়া ঘরগুলো পূরণ করুন');
      showToast('error', errs[first], 'Please fill in the field marked in red.');
      return;
    }

    if (reduceOpen) {
      if (reducedTuition.trim() === '' || !Number.isFinite(reducedTuitionNum) || reducedTuitionNum < 0) {
        focusField('reducedTuition', 'কমানো টিউশন ফি কত টাকা হবে লিখুন');
        return;
      }
      if (reducedTuitionNum >= standardTuition) {
        focusField('reducedTuition', `কমানো টিউশন ফি নিয়মিত ফি (৳ ${standardTuition.toLocaleString()}) থেকে কম হতে হবে`);
        return;
      }
      const tuitionReasonError = discountReasonError(reduceReasonCode, reduceReasonNote);
      if (tuitionReasonError) {
        focusField('reduceReason', tuitionReasonError);
        return;
      }
      if (!discountAccountId) {
        focusField('discountAccount', 'ছাড় কোন খাতে যাবে, অ্যাকাউন্ট বেছে নিন');
        return;
      }
      if (!reduceBy.trim()) {
        focusField('reduceBy', 'কে টিউশন ফি কমালেন, তাঁর নাম/পদবি লিখুন');
        return;
      }
    }

    if (concessionAmountNum > 0) {
      const validationError = validateDiscount('overall', concessionAmountNum, effectiveFeeItems);
      if (validationError) {
        focusField('concessionAmount', `ছাড়ের পরিমাণ বেশি হয়ে গেছে। সর্বোচ্চ ৳ ${maxConcession.toLocaleString()} ছাড় দেওয়া যাবে (টিউশন ফি বাদে)।`);
        return;
      }
      const concessionError = discountReasonError(concessionReasonCode, concessionReasonNote);
      if (concessionError) {
        focusField('concessionReason', concessionError);
        return;
      }
      if (!discountAccountId) {
        focusField('discountAccount', 'ছাড় কোন খাতে যাবে, অ্যাকাউন্ট বেছে নিন');
        return;
      }
    }

    if (paidTouched && (paidAmountInput.trim() === '' || !Number.isFinite(parseFloat(paidAmountInput)) || parseFloat(paidAmountInput) < 0)) {
      focusField('paidAmount', t('admit.paidInvalid'));
      return;
    }
    if (paidNum > totals.grandTotal) {
      focusField('paidAmount', t('admit.paidTooHigh', { total: n(totals.grandTotal) }));
      return;
    }
    if (dueNum > 0 && dueDate && dueDate < dhakaToday()) {
      focusField('dueDate', t('admit.dueDatePast'));
      return;
    }

    const feeItemsForSave = effectiveFeeItems.map((item) => ({
      ...item,
      accountId: item.amount > 0 ? (lineAccount(item.key) || undefined) : undefined,
    }));
    for (const item of feeItemsForSave) {
      if (item.amount > 0 && !item.accountId) {
        focusField(`account-${item.key}`, `${item.label} এর টাকা কোন অ্যাকাউন্টে জমা হবে, সেটি বেছে নিন`);
        return;
      }
    }

    const stockPayload: { itemId: string; quantity: number; unitPrice: number; accountId: string }[] = [];
    for (const draft of stockDrafts) {
      if (!draft.itemId && !draft.quantity.trim()) continue;
      if (!draft.itemId) {
        focusField(`inv-${draft.id}-item`, 'বই, খাতা বা স্টেশনারি আইটেম বেছে নিন');
        return;
      }
      if (!stockReady || stockError) {
        focusField(`inv-${draft.id}-qty`, stockError || 'স্টক এই মুহূর্তে দেখা যাচ্ছে না। এন্ট্রি নেওয়া যাবে না।');
        return;
      }
      const item = stockItems.find((entry) => entry.id === draft.itemId);
      if (!item) {
        focusField(`inv-${draft.id}-item`, 'এই আইটেম স্টকে আর নেই। এন্ট্রি নেওয়া যাবে না।');
        return;
      }
      const live = remainingStock(item);
      const qty = parseSaleQuantity(draft.quantity, item.unit, live);
      if (qty.ok === false) {
        focusField(`inv-${draft.id}-qty`, qty.message);
        return;
      }
      const blocked = admissionStockError(qty.value, live, item.unit);
      if (blocked) {
        focusField(`inv-${draft.id}-qty`, blocked);
        return;
      }
      const price = parseMoneyAmount(draft.unitPrice, 'বিক্রির দাম লিখুন।');
      if (price.ok === false) {
        focusField(`inv-${draft.id}-price`, price.message);
        return;
      }
      const lineTotal = inventoryLineTotal(qty.value, price.value);
      if (lineTotal > 0 && !draft.accountId) {
        focusField(`inv-${draft.id}-account`, 'এই স্টক আইটেমের টাকা কোন অ্যাকাউন্টে জমা হবে, সেটি বেছে নিন');
        return;
      }
      stockPayload.push({ itemId: item.id, quantity: qty.value, unitPrice: price.value, accountId: draft.accountId });
    }

    setSubmitting(true);
    try {
      let scannedFormUrl: string | undefined;
      let scannedFormName: string | undefined;
      let birthRegDocUrl: string | undefined;
      let birthRegDocName: string | undefined;

      let studentPhotoUrl: string | undefined;
      const tempId = `TEMP-${Date.now()}`;

      if (birthRegFile) {
        try {
          const uploaded = await uploadBirthRegDocument(birthRegFile, tempId);
          birthRegDocUrl = uploaded.url;
          birthRegDocName = uploaded.name;
        } catch (uploadErr) {
          setWarning(getFirebaseOperationErrorMessage(uploadErr) + ' Birth Reg document upload skipped.');
        }
      }

      if (photoFile) {
        try {
          studentPhotoUrl = await uploadStudentPhoto(photoFile, tempId);
        } catch (uploadErr) {
          setWarning(getFirebaseOperationErrorMessage(uploadErr) + ' Photo upload skipped.');
        }
      }

      if (file) {
        try {
          const uploaded = await uploadScannedForm(file, `TEMP-${Date.now()}`);
          scannedFormUrl = uploaded.url;
          scannedFormName = uploaded.name;
        } catch (uploadErr) {
          setWarning(
            getFirebaseOperationErrorMessage(uploadErr) +
              ' Admission will be saved without the scanned form.',
          );
        }
      }

      const admission = await createAdmissionWithStock({
        ...form,
        birthRegNo: form.birthRegNo || undefined,
        feeItems: feeItemsForSave,
        discounts: activeDiscounts,
        paidAmount: paidNum,
        dueDate: dueNum > 0 ? dueDate || undefined : undefined,
        dueNote: dueNum > 0 ? dueNote || undefined : undefined,
        tuitionReduction: tuitionReduced
          ? {
              standardAmount: standardTuition,
              reducedAmount: reducedTuitionNum,
              reason: composeDiscountReason(reduceReasonCode, reduceReasonNote),
              reasonCode: reduceReasonCode,
              discountAccountId: discountAccountId || FEE_DISCOUNT_ACCOUNT_ID,
              reducedBy: reduceBy.trim(),
              reducedAt: new Date().toISOString(),
            }
          : undefined,
        scannedFormUrl,
        scannedFormName,
        birthRegDocUrl,
        birthRegDocName,
        studentPhotoUrl,
      }, stockPayload);

      onCreated(admission);
      onClose();
    } catch (err) {
      if (err instanceof Error && /স্টক|অ্যাকাউন্ট|পরিমাণ|ইনভেন্টরি|দিন ক্লোজ/.test(err.message)) {
        setError(err.message);
        showToast('error', err.message, 'লাল দাগ দেওয়া ঘরটি ঠিক করুন');
        const draft = stockDrafts.find((line) => line.itemId);
        if (draft && /স্টক|পরিমাণ/.test(err.message)) focusField(`inv-${draft.id}-qty`, err.message);
        return;
      }
      const f = toFriendlyError(err);
      setError(`${f.bn}\n${f.en}`);
      showToast('error', f.bn, f.en);
    } finally {
      setSubmitting(false);
    }
  };

  const dialog = (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-admission-title"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="bg-white rounded-[2rem] border border-school-border shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          <div className="p-6 border-b border-school-border flex items-center justify-between">
            <div>
              <h3 id="new-admission-title" className="text-lg font-black text-school-blue uppercase tracking-tight">New Admission</h3>
              <p className="text-[10px] text-school-muted font-bold uppercase tracking-widest mt-1">
                Physical form data entry → Fee breakdown → Department approval
              </p>
            </div>
            <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-school-muted">
              <X size={18} />
            </button>
          </div>

          <form noValidate onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-8" style={{ fontFamily: "'Anek Bangla', sans-serif" }}>
            {/* Student Info */}
            <section className="space-y-4">
              <h4 className="text-xs font-black text-school-blue uppercase tracking-widest">Student Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormInput name="studentName" error={fieldErrors.studentName} label="Student Name *" value={form.studentName} onChange={(v) => setForm({ ...form, studentName: v })} />
                <FormInput label="Father's Name" value={form.fatherName} onChange={(v) => setForm({ ...form, fatherName: v })} />
                <FormInput label="Mother's Name" value={form.motherName} onChange={(v) => setForm({ ...form, motherName: v })} />
                <FormInput label="Date of Birth" type="date" value={form.dob} onChange={(v) => setForm({ ...form, dob: v })} />
                <FormSelect
                  name="gender"
                  error={fieldErrors.gender}
                  label="Gender *"
                  value={form.gender}
                  onChange={(v) => setForm({ ...form, gender: v })}
                  options={GENDER_OPTIONS}
                  placeholder="Select gender..."
                  required
                />
                <FormSelect
                  name="classApplied"
                  error={fieldErrors.classApplied}
                  label="Class Applied *"
                  value={form.classApplied}
                  onChange={(v) => setForm({ ...form, classApplied: v })}
                  options={CLASS_OPTIONS}
                  placeholder="Select class..."
                  required
                />
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">শিফট *</label>
                  <select
                    id="field-shift"
                    value={form.shift}
                    onChange={(event) => setForm({ ...form, shift: event.target.value as 'day' | 'morning' })}
                    className={cn('w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-xs font-bold outline-none', fieldErrors.shift ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'border-slate-100')}
                  >
                    <option value="">শিফট বেছে নিন</option>
                    {SHIFT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                  {fieldErrors.shift && <p className="text-[11px] font-bold text-red-600">{fieldErrors.shift}</p>}
                </div>
                <FormInput name="academicYear" error={fieldErrors.academicYear} label="Academic Year *" value={form.academicYear} onChange={(v) => setForm({ ...form, academicYear: v })} />
              </div>
            </section>

            {/* Birth Registration */}
            <section className="space-y-3">
              <h4 className="text-xs font-black text-school-blue uppercase tracking-widest">Birth Registration</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput
                  name="birthRegNo"
                  error={fieldErrors.birthRegNo}
                  label={birthRegFile ? 'Birth Reg. No. *' : 'Birth Reg. No.'}
                  value={form.birthRegNo}
                  onChange={(v) => setForm({ ...form, birthRegNo: v })}
                  placeholder="e.g. 19801234567890123"
                />
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">
                    Birth Reg. Certificate Upload
                  </label>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                    <Upload size={16} className="text-school-blue shrink-0" />
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setBirthRegFile(e.target.files?.[0] ?? null)}
                      className="text-xs font-medium text-school-blue w-full"
                    />
                  </div>
                  {birthRegFile && (
                    <p className="text-[9px] font-bold text-emerald-600 truncate">{birthRegFile.name}</p>
                  )}
                </div>
              </div>
            </section>

            {/* Guardian Info */}
            <section className="space-y-4">
              <h4 className="text-xs font-black text-school-blue uppercase tracking-widest">Guardian Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormInput name="guardianName" error={fieldErrors.guardianName} label="Guardian Name *" value={form.guardianName} onChange={(v) => setForm({ ...form, guardianName: v })} />
                <FormInput name="guardianContact" error={fieldErrors.guardianContact} label="Guardian Contact *" value={form.guardianContact} onChange={(v) => setForm({ ...form, guardianContact: v })} />
                <FormInput label="Guardian Email" value={form.guardianEmail} onChange={(v) => setForm({ ...form, guardianEmail: v })} />
                <div className="md:col-span-3">
                  <FormInput label="Address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
                </div>
              </div>
            </section>

            {/* Student photo — stamp size for ID card */}
            <section className="space-y-3">
              <h4 className="text-xs font-black text-school-blue uppercase tracking-widest">
                Student Photo (Stamp Size) *
              </h4>
              <div className="flex items-start gap-5 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div
                    className="relative bg-white border-2 border-dashed border-school-gold/60 overflow-hidden"
                    style={{ width: 64, height: 77 }}
                  >
                    {photoPreview ? (
                      <img src={photoPreview} alt="Stamp preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[8px] font-black text-school-muted uppercase text-center px-1">
                        25×30mm
                      </div>
                    )}
                    {photoProcessing && (
                      <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                        <Loader2 size={16} className="animate-spin text-school-blue" />
                      </div>
                    )}
                  </div>
                  <span className="text-[8px] font-black text-school-gold uppercase tracking-widest">
                    ID Card Preview
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={photoProcessing}
                    onChange={(e) => handlePhotoSelect(e.target.files?.[0] ?? null)}
                    className="text-xs font-medium text-school-blue w-full"
                  />
                  <p className="text-[10px] text-school-muted font-bold uppercase tracking-widest mt-2 leading-relaxed">
                    Stamp size photo ({STAMP_PHOTO.label}) — white background, face center, ID card-এর মতো ছোট
                  </p>
                  <p className="text-[9px] text-school-muted font-medium mt-1">
                    Upload করলে auto crop/resize হবে 25×30mm (5:6) ratio-তে
                  </p>
                </div>
              </div>
            </section>

            {/* Scanned form upload */}
            <section className="space-y-3">
              <h4 className="text-xs font-black text-school-blue uppercase tracking-widest">Scanned Physical Form</h4>
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="w-12 h-12 rounded-xl bg-white border border-school-border flex items-center justify-center text-school-blue">
                  <Upload size={20} />
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="text-xs font-medium text-school-blue"
                  />
                  <p className="text-[10px] text-school-muted font-bold uppercase tracking-widest mt-1">
                    Scan/photo of the filled physical admission form (optional but recommended)
                  </p>
                </div>
              </div>
            </section>

            {/* Fee Breakdown */}
            <section className="space-y-3">
              <h4 className="text-xs font-black text-school-blue uppercase tracking-widest">
                Fee Breakdown {form.classApplied ? `— ${form.classApplied}` : ''}
              </h4>
              {!form.classApplied && (
                <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">
                  Class select করুন — সেই class-এর Admission Fee ও Tuition Fee আসবে
                </p>
              )}
              <p className="text-[11px] font-bold text-school-muted" style={{ fontFamily: "'Anek Bangla', sans-serif" }}>
                যে লাইনে টাকা আছে, সেই লাইনের অ্যাকাউন্ট বেছে নিন। আজ ফি বাবদ ৳ {paidNum.toLocaleString()} জমা হবে।
              </p>
              {loadingStructure ? (
                <div className="py-8 text-center text-school-muted text-xs font-bold uppercase">
                  Loading fee structure...
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="text-school-muted font-black bg-slate-50 uppercase tracking-widest">
                        <th className="p-3">Fee Item</th>
                        <th className="p-3 text-right">Amount</th>
                        <th className="p-3">অ্যাকাউন্ট</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {feeItems.map((item) => {
                        const manual = (MANUAL_ADMISSION_FEE_KEYS as readonly string[]).includes(item.key);
                        const shown = effectiveFeeItems.find((entry) => entry.key === item.key);
                        return (
                        <tr key={item.key}>
                          <td className="p-3 font-black text-school-blue uppercase">
                            {item.label}
                            {!item.discountable && (
                              <span className="ml-2 text-[8px] font-black text-red-400 uppercase">Fixed</span>
                            )}
                            {item.key === 'tuitionFee' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReduceOpen((open) => !open);
                                  if (!reduceBy) setReduceBy(getCurrentActorLabel(''));
                                }}
                                className="ml-3 px-2 py-1 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-black normal-case hover:bg-amber-200"
                              >
                                {reduceOpen ? 'কমানো বাতিল' : 'কমান'}
                              </button>
                            )}
                          </td>
                          <td className="p-3 text-right font-bold text-school-blue">
                            {manual ? (
                              <input
                                id={`field-fee-${item.key}`}
                                type="text"
                                inputMode="decimal"
                                value={manualAmounts[item.key] ?? '0'}
                                onChange={(e) => setManualAmounts((prev) => ({ ...prev, [item.key]: e.target.value }))}
                                className="w-28 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-right outline-none"
                              />
                            ) : item.key === 'tuitionFee' && tuitionReduced ? (
                              <>
                                <span className="line-through text-school-muted mr-2">৳ {item.amount.toLocaleString()}</span>
                                <span className="text-amber-700">৳ {reducedTuitionNum.toLocaleString()}</span>
                              </>
                            ) : (
                              <>৳ {(shown?.amount ?? item.amount).toLocaleString()}</>
                            )}
                          </td>
                          <td className="p-3">
                            <select
                              id={`field-account-${item.key}`}
                              value={lineAccount(item.key)}
                              onChange={(e) => setFeeAccounts((prev) => ({ ...prev, [item.key]: e.target.value }))}
                              className={cn('w-full min-w-[140px] px-3 py-2 bg-white border rounded-xl text-xs font-bold outline-none', fieldErrors[`account-${item.key}`] ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'border-slate-200')}
                            >
                              <option value="">অ্যাকাউন্ট</option>
                              {collectionAccounts.map((account) => (
                                <option key={account.id} value={account.id}>{formatAccountLabel(account)}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="rounded-2xl border border-slate-100 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h5 className="text-xs font-black text-school-blue">বই / খাতা / স্টেশনারি — স্টক থেকে</h5>
                  <button
                    type="button"
                    onClick={() => setStockDrafts((prev) => [...prev, { id: `s-${Date.now()}`, itemId: '', quantity: '', unitPrice: '', accountId: '' }])}
                    className="px-3 py-2 rounded-xl bg-school-blue text-white text-[10px] font-black"
                  >
                    আইটেম যোগ করুন
                  </button>
                </div>
                <p className="text-[11px] font-medium text-school-muted">
                  অভিভাবক চাইলে ভর্তির সাথে স্টকের বই, খাতা বা স্টেশনারি নিতে পারেন। স্টক এখানে লাইভ দেখায়। স্টকের বেশি হলে এন্ট্রি হবে না। টাকা «ইনভেন্টরি বিক্রয়» ইনকামে যাবে।
                </p>
                {stockError && <p className="text-[11px] font-bold text-red-600">{stockError}</p>}
                {stockDrafts.map((draft) => {
                  const item = stockItems.find((entry) => entry.id === draft.itemId);
                  const live = item ? remainingStock(item) : null;
                  return (
                    <div key={draft.id} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
                      <label className="text-[10px] font-black text-school-blue md:col-span-2">আইটেম
                        <select
                          id={`field-inv-${draft.id}-item`}
                          value={draft.itemId}
                          onChange={(e) => {
                            const next = stockItems.find((entry) => entry.id === e.target.value);
                            setStockDrafts((prev) => prev.map((row) => row.id === draft.id ? {
                              ...row,
                              itemId: e.target.value,
                              unitPrice: next ? String(defaultSalePrice(next)) : row.unitPrice,
                            } : row));
                          }}
                          className={cn('mt-1 w-full px-3 py-2 border rounded-xl text-xs font-bold', fieldErrors[`inv-${draft.id}-item`] ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'border-slate-200 bg-white')}
                        >
                          <option value="">বেছে নিন</option>
                          {stockItems.map((entry) => (
                            <option key={entry.id} value={entry.id}>{entry.name} ({entry.unit})</option>
                          ))}
                        </select>
                        {item && (
                          <span className={cn('block mt-1 font-bold', (live ?? 0) <= 0 ? 'text-red-600' : 'text-emerald-700')}>
                            এখন স্টকে {live} {item.unit}
                          </span>
                        )}
                      </label>
                      <label className="text-[10px] font-black text-school-blue">পরিমাণ
                        <input
                          id={`field-inv-${draft.id}-qty`}
                          value={draft.quantity}
                          onChange={(e) => setStockDrafts((prev) => prev.map((row) => row.id === draft.id ? { ...row, quantity: e.target.value } : row))}
                          className={cn('mt-1 w-full px-3 py-2 border rounded-xl text-xs font-bold', fieldErrors[`inv-${draft.id}-qty`] ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'border-slate-200 bg-white')}
                        />
                      </label>
                      <label className="text-[10px] font-black text-school-blue">প্রতি পিসের দাম ৳
                        <input
                          id={`field-inv-${draft.id}-price`}
                          value={draft.unitPrice}
                          onChange={(e) => setStockDrafts((prev) => prev.map((row) => row.id === draft.id ? { ...row, unitPrice: e.target.value } : row))}
                          className={cn('mt-1 w-full px-3 py-2 border rounded-xl text-xs font-bold', fieldErrors[`inv-${draft.id}-price`] ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'border-slate-200 bg-white')}
                        />
                      </label>
                      <label className="text-[10px] font-black text-school-blue">অ্যাকাউন্ট
                        <select
                          id={`field-inv-${draft.id}-account`}
                          value={draft.accountId}
                          onChange={(e) => setStockDrafts((prev) => prev.map((row) => row.id === draft.id ? { ...row, accountId: e.target.value } : row))}
                          className={cn('mt-1 w-full px-3 py-2 border rounded-xl text-xs font-bold', fieldErrors[`inv-${draft.id}-account`] ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'border-slate-200 bg-white')}
                        >
                          <option value="">অ্যাকাউন্ট</option>
                          {collectionAccounts.map((account) => (
                            <option key={account.id} value={account.id}>{formatAccountLabel(account)}</option>
                          ))}
                        </select>
                        <span id={`inv-total-${draft.id}`} className="block mt-1 font-black text-school-blue">মোট দাম ৳ {liveSaleTotal(draft.quantity, draft.unitPrice).total.toLocaleString('en-BD')}</span>
                        <button type="button" onClick={() => setStockDrafts((prev) => prev.filter((row) => row.id !== draft.id))} className="text-red-600 font-black">বাদ দিন</button>
                      </label>
                    </div>
                  );
                })}
              </div>

              {reduceOpen && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <p className="text-xs font-black text-amber-800">
                    বিশেষ ক্ষেত্রে মাসিক টিউশন ফি কমানো (নিয়মিত ৳ {standardTuition.toLocaleString()}) — পরের মাসগুলোর টিউশন বিলও এই টাকায় হবে
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <FormInput name="reducedTuition" label="সম্মত মাসিক টিউশন (৳) *" type="number" value={reducedTuition}
                      onChange={(v) => {
                        setReducedTuition(v);
                        const next = parseFloat(v);
                        setTuitionDiscount(Number.isFinite(next) ? String(Math.max(0, standardTuition - next)) : '');
                        setFieldErrors((p) => { const n = { ...p }; delete n.reducedTuition; return n; });
                      }}
                      placeholder="যেমন 4500" error={fieldErrors.reducedTuition} />
                    <FormInput name="tuitionDiscount" label="ছাড় (৳)" type="number" value={tuitionDiscount}
                      onChange={(v) => {
                        setTuitionDiscount(v);
                        const next = parseFloat(v);
                        if (Number.isFinite(next)) setReducedTuition(String(Math.max(0, standardTuition - next)));
                      }}
                      placeholder="যেমন 500" />
                    <label className="text-[10px] font-black text-school-muted uppercase">কারণ *
                      <select id="field-reduceReason" value={reduceReasonCode} onChange={(event) => setReduceReasonCode(event.target.value)} className={cn('mt-1 w-full px-3 py-2 rounded-xl border text-xs font-bold', fieldErrors.reduceReason ? 'border-red-500 bg-red-50' : 'border-slate-200 bg-white')}>
                        <option value="">বেছে নিন</option>
                        {DISCOUNT_REASONS.map((reason) => <option key={reason.value} value={reason.value}>{reason.label}</option>)}
                      </select>
                    </label>
                    {reduceReasonCode === 'other' && (
                      <FormInput name="reduceReasonNote" label="অন্যান্য কারণ *" value={reduceReasonNote} onChange={setReduceReasonNote} />
                    )}
                    <FormInput name="reduceBy" label="কে কমালেন (নাম/পদবি) *" value={reduceBy}
                      onChange={(v) => { setReduceBy(v); setFieldErrors((p) => { const n = { ...p }; delete n.reduceBy; return n; }); }}
                      placeholder="যেমন: Principal" error={fieldErrors.reduceBy} />
                  </div>
                </div>
              )}

              {/* Gross Total */}
              <div className="flex flex-wrap gap-4 justify-end pt-2">
                <TotalCard label="Gross Total" value={totals.grossTotal} />
              </div>

              {/* Concession / Discount — applied after gross total */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <h5 className="text-xs font-black text-school-blue uppercase tracking-widest flex items-center gap-2">
                  <Tag size={14} className="text-school-gold" />
                  Concession / Discount
                  <span className="text-[9px] font-bold text-school-muted normal-case tracking-normal">
                    (Tuition Fee বাদে সর্বোচ্চ ৳ {maxConcession.toLocaleString()})
                  </span>
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">Discount Amount (৳)</label>
                    <input
                      type="number"
                      min={0}
                      max={maxConcession}
                      id="field-concessionAmount"
                      value={concessionAmount}
                      onChange={(e) => { setConcessionAmount(e.target.value); setFieldErrors((p) => { const n = { ...p }; delete n.concessionAmount; return n; }); }}
                      placeholder="0"
                      className={cn('w-full px-4 py-2.5 border rounded-xl text-xs font-bold outline-none focus:ring-2 ring-school-gold/20', fieldErrors.concessionAmount ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'bg-slate-50 border-slate-100')}

                    />
                  </div>
                  <div className="md:col-span-2 space-y-1.5">
                    <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">Reason / Note *</label>
                    <select
                      id="field-concessionReason"
                      value={concessionReasonCode}
                      onChange={(event) => { setConcessionReasonCode(event.target.value); setFieldErrors((prev) => { const next = { ...prev }; delete next.concessionReason; return next; }); }}
                      className={cn('w-full px-4 py-2.5 border rounded-xl text-xs font-bold outline-none', fieldErrors.concessionReason ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'bg-slate-50 border-slate-100')}
                    >
                      <option value="">কারণ বেছে নিন</option>
                      {DISCOUNT_REASONS.map((reason) => <option key={reason.value} value={reason.value}>{reason.label}</option>)}
                    </select>
                    {concessionReasonCode === 'other' && (
                      <input value={concessionReasonNote} onChange={(event) => setConcessionReasonNote(event.target.value)} placeholder="কারণ লিখুন" className="mt-2 w-full px-4 py-2.5 border rounded-xl text-xs font-bold" />
                    )}
                    <select
                      id="field-discountAccount"
                      value={discountAccountId}
                      onChange={(event) => setDiscountAccountId(event.target.value)}
                      className={cn('mt-2 w-full px-4 py-2.5 border rounded-xl text-xs font-bold', fieldErrors.discountAccount ? 'border-red-500 bg-red-50' : 'bg-white border-slate-200')}
                    >
                      <option value="">ছাড়ের খাত</option>
                      <option value={FEE_DISCOUNT_ACCOUNT_ID}>ছাড়</option>
                      {accounts.filter((account) => account.type === 'nominal' && account.id !== FEE_DISCOUNT_ACCOUNT_ID).map((account) => (
                        <option key={account.id} value={account.id}>{formatAccountLabel(account)}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Final Totals */}
              <div className="flex flex-wrap gap-4 justify-end pt-2">
                {concessionAmountNum > 0 && (
                  <TotalCard label="Concession" value={concessionAmountNum} accent="text-red-500" />
                )}
                <TotalCard label="Grand Total" value={totals.grandTotal + stockGrand} accent="text-emerald-600" emphasize />
                {stockGrand > 0 && (
                  <p className="w-full text-right text-[11px] font-bold text-school-blue">স্টক মোট দাম ৳ {stockGrand.toLocaleString('en-BD')} গ্র্যান্ড টোটালে যোগ হয়েছে</p>
                )}
              </div>

              {/* Partial payment */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2" style={{ fontFamily: "'Anek Bangla', sans-serif" }}>
                <FormInput
                  name="paidAmount"
                  label={t('admit.paidNow')}
                  type="number"
                  value={paidTouched ? paidAmountInput : String(totals.grandTotal)}
                  onChange={(v) => {
                    setPaidTouched(true);
                    setPaidAmountInput(v);
                    setFieldErrors((p) => { const next = { ...p }; delete next.paidAmount; return next; });
                  }}
                  error={fieldErrors.paidAmount}
                />
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">{t('admit.dueRemaining')}</label>
                  <div className={cn('w-full px-4 py-2.5 rounded-xl text-sm font-black border', dueNum > 0 ? 'bg-red-50 border-red-200 text-red-600' : 'bg-slate-50 border-slate-100 text-school-muted')}>
                    ৳ {n(dueNum)}
                    <span className="ml-2 text-[10px] font-black uppercase tracking-widest">{dueNum > 0 ? t('status.partial') : t('status.paid')}</span>
                  </div>
                  {dueNum > 0 && (
                    <p className="text-[10px] font-bold text-school-muted">{t('admit.dueHint')}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">{t('admit.dueDate')}</label>
                  <input
                    id="field-dueDate"
                    type="date"
                    value={dueDate}
                    disabled={dueNum <= 0}
                    onChange={(event) => {
                      setDueDate(event.target.value);
                      setFieldErrors((prev) => { const next = { ...prev }; delete next.dueDate; return next; });
                    }}
                    className={cn('w-full px-4 py-2.5 border rounded-xl text-xs font-bold outline-none focus:ring-2', fieldErrors.dueDate ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'bg-slate-50 border-slate-100 ring-school-gold/20')}
                  />
                  {fieldErrors.dueDate && <p className="text-[11px] font-bold text-red-600">{fieldErrors.dueDate}</p>}
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">{t('admit.dueNote')}</label>
                  <input
                    id="field-dueNote"
                    value={dueNote}
                    disabled={dueNum <= 0}
                    onChange={(event) => setDueNote(event.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold outline-none focus:ring-2 ring-school-gold/20"
                  />
                </div>
              </div>
            </section>

            {warning && (
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-2">
                <FileWarning size={16} className="text-amber-500 mt-0.5" />
                <p className="text-xs font-bold text-amber-700 whitespace-pre-line">{warning}</p>
              </div>
            )}

            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-2">
                <FileWarning size={16} className="text-red-500 mt-0.5" />
                <p className="text-xs font-bold text-red-600 whitespace-pre-line">{error}</p>
              </div>
            )}
          </form>

          <div className="p-6 border-t border-school-border flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 bg-slate-50 text-school-blue rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="px-6 py-3 bg-school-gold text-school-blue rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-school-blue hover:text-white transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  <Tag size={14} /> Submit for Approval
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return dialog;
  return createPortal(dialog, document.body);
}

function FormSelect({
  label,
  value,
  onChange,
  options,
  placeholder,
  required = false,
  name,
  error,
}: {
  name?: string;
  error?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">{label}</label>
      <select
        id={name ? `field-${name}` : undefined}
        aria-invalid={!!error}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={cn(
          'w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-xs font-bold outline-none focus:ring-2 text-school-blue',
          error ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'border-slate-100 ring-school-gold/20',
        )}
      >
        <option value="">{placeholder ?? 'Select...'}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {error && <p className="text-[11px] font-bold text-red-600">{error}</p>}
    </div>
  );
}

function FormInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  name,
  error,
}: {
  name?: string;
  error?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-black text-school-muted uppercase tracking-widest">{label}</label>
      <input
        id={name ? `field-${name}` : undefined}
        aria-invalid={!!error}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'w-full px-4 py-2.5 bg-slate-50 border rounded-xl text-xs font-bold outline-none focus:ring-2',
          error ? 'border-red-500 ring-2 ring-red-300 bg-red-50' : 'border-slate-100 ring-school-gold/20',
        )}
      />
      {error && <p className="text-[11px] font-bold text-red-600">{error}</p>}
    </div>
  );
}

function TotalCard({
  label,
  value,
  accent = 'text-school-blue',
  emphasize = false,
}: {
  label: string;
  value: number;
  accent?: string;
  emphasize?: boolean;
}) {
  return (
    <div
      className={cn(
        'px-6 py-4 rounded-2xl border text-right',
        emphasize ? 'bg-school-blue/5 border-school-blue/20' : 'bg-slate-50 border-slate-100',
      )}
    >
      <p className="text-[9px] font-black text-school-muted uppercase tracking-widest mb-1">{label}</p>
      <p className={cn('text-lg font-black', accent)}>৳ {value.toLocaleString()}</p>
    </div>
  );
}
