import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, addDoc, runTransaction } from 'firebase/firestore';

const GDOM = 'guardians.al-noor-int-school.local';
let env;
const ctx = {};

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-an-noor',
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
after(async () => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'users/principalUid'), { role: 'principal', email: 'p@school.com' });
    await setDoc(doc(db, 'users/teacherUid'), { role: 'teacher', email: 't@school.com' });
    await setDoc(doc(db, 'staffAccess/acc@school.com'), { role: 'accounts', status: 'active', email: 'acc@school.com' });
    await setDoc(doc(db, 'staffAccess/revoked@school.com'), { role: 'accounts', status: 'revoked' });
    await setDoc(doc(db, 'guardians/grd-01711111111'), { mobile: '01711111111', authEmail: `g01711111111@${GDOM}`, studentIds: ['STU-1'] });
    await setDoc(doc(db, 'students/STU-1'), { studentId: 'STU-1', name: 'Own child' });
    await setDoc(doc(db, 'students/STU-2'), { studentId: 'STU-2', name: 'Other child' });
    await setDoc(doc(db, 'studentInvoices/inv-1'), { id: 'inv-1', studentId: 'STU-1', status: 'pending', paidAmount: 0 });
    await setDoc(doc(db, 'studentInvoices/inv-2'), { id: 'inv-2', studentId: 'STU-2', status: 'pending', paidAmount: 0 });
    await setDoc(doc(db, 'admissions/adm-1'), { status: 'pending_approval', approvals: [{ status: 'pending' }], grandTotal: 100 });
    await setDoc(doc(db, 'incomeEntries/inc-1'), { approvalStatus: 'pending', amount: 50 });
    await setDoc(doc(db, 'expenses/exp-1'), { approvalStatus: 'pending', amount: 50 });
    await setDoc(doc(db, 'ledgerEntries/le-1'), { amount: 50, type: 'credit' });
    await setDoc(doc(db, 'schoolStaff/stf-1'), { status: 'pending_approval', name: 'New Teacher' });
    await setDoc(doc(db, 'schoolStaff/teacherUid'), { status: 'active', name: 'Own Teacher', email: 't@school.com', track: 'teacher' });
    await setDoc(doc(db, 'schoolStaff/stf-other'), { status: 'active', name: 'Other Teacher', email: 'other@school.com', track: 'teacher' });
    await setDoc(doc(db, 'schoolStaff/legacy-t'), { status: 'active', name: 'Legacy Teacher', email: 't@school.com', track: 'teacher' });
    await setDoc(doc(db, 'schoolSettings/main'), { name: 'An-Noor' });
    await setDoc(doc(db, 'teacherAccess/t@school.com'), { keys: ['S:Play|Rawdah', 'C:Class 3'] });
    await setDoc(doc(db, 'studentRoster/R-1'), { studentId: 'R-1', name: 'a', class: 'Play', section: 'Rawdah', roll: '1', status: 'Active' });
    await setDoc(doc(db, 'studentRoster/R-2'), { studentId: 'R-2', name: 'b', class: 'Play', section: 'Nabat', roll: '1', status: 'Active' });
    await setDoc(doc(db, 'studentRoster/R-3'), { studentId: 'R-3', name: 'c', class: 'Class 3', section: '', roll: '1', status: 'Active' });
    await setDoc(doc(db, 'studentRoster/R-4'), { studentId: 'R-4', name: 'd', class: 'Class 4', section: '', roll: '1', status: 'Active' });
  });
  ctx.admin = env.authenticatedContext('adminUid', { email: 'chotan4480+admin@gmail.com' }).firestore();
  ctx.principal = env.authenticatedContext('principalUid', { email: 'p@school.com' }).firestore();
  ctx.accounts = env.authenticatedContext('accUid', { email: 'acc@school.com' }).firestore();
  ctx.revoked = env.authenticatedContext('revUid', { email: 'revoked@school.com' }).firestore();
  ctx.teacher = env.authenticatedContext('teacherUid', { email: 't@school.com' }).firestore();
  ctx.guardian = env.authenticatedContext('gUid', { email: `g01711111111@${GDOM}` }).firestore();
  ctx.stranger = env.authenticatedContext('xUid', { email: 'random@gmail.com' }).firestore();
  ctx.anon = env.unauthenticatedContext().firestore();
  ctx.mp = env.authenticatedContext('mpUid', { email: 'managingpartner@annoorinternationalschool.com' }).firestore();
  ctx.manager = env.authenticatedContext('mgrUid', { email: 'manager@annoorinternationalschool.com' }).firestore();
  ctx.director = env.authenticatedContext('dirUid', { email: 'director@annoorinternationalschool.com' }).firestore();
});

describe('login / role resolution', () => {
  it('user reads own users doc', () => assertSucceeds(getDoc(doc(ctx.teacher, 'users/teacherUid'))));
  it('accounts reads own staffAccess grant', () => assertSucceeds(getDoc(doc(ctx.accounts, 'staffAccess/acc@school.com'))));
  it('guardian finds own guardian doc by authEmail query', () =>
    assertSucceeds(getDocs(query(collection(ctx.guardian, 'guardians'), where('authEmail', '==', `g01711111111@${GDOM}`)))));
  it('guardian reads own guardian doc by id', () => assertSucceeds(getDoc(doc(ctx.guardian, 'guardians/grd-01711111111'))));
  it('stranger cannot write own users doc role (no self-escalation)', () =>
    assertFails(setDoc(doc(ctx.stranger, 'users/xUid'), { role: 'super_admin' })));
  it('accounts cannot grant access', () => assertFails(setDoc(doc(ctx.accounts, 'staffAccess/new@x.com'), { role: 'accounts', status: 'active' })));
  it('principal can grant access', () => assertSucceeds(setDoc(doc(ctx.principal, 'staffAccess/new@x.com'), { role: 'accounts', status: 'active' })));
});

describe('admissions', () => {
  it('accounts creates pending admission', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'admissions/adm-2'), { status: 'pending_approval', approvals: [], grandTotal: 1 })));
  it('accounts cannot create approved admission', () =>
    assertFails(setDoc(doc(ctx.accounts, 'admissions/adm-3'), { status: 'approved' })));
  it('accounts cannot approve admission', () =>
    assertFails(updateDoc(doc(ctx.accounts, 'admissions/adm-1'), { status: 'approved', approvals: [{ status: 'approved' }] })));
  it('accounts can cancel admission', () =>
    assertSucceeds(updateDoc(doc(ctx.accounts, 'admissions/adm-1'), { status: 'cancelled', cancelReason: 'x' })));
  it('principal approves admission + creates student + ledger credit', async () => {
    await assertSucceeds(updateDoc(doc(ctx.principal, 'admissions/adm-1'), { status: 'approved', approvals: [{ status: 'approved' }], paymentRecorded: true }));
    await assertSucceeds(setDoc(doc(ctx.principal, 'students/STU-9'), { studentId: 'STU-9' }));
    await assertSucceeds(addDoc(collection(ctx.principal, 'ledgerEntries'), { amount: 100, type: 'credit' }));
    await assertSucceeds(setDoc(doc(ctx.principal, 'guardians/grd-0199'), { mobile: '0199', studentIds: ['STU-9'] }));
  });
  it('master admin approves admission', () =>
    assertSucceeds(updateDoc(doc(ctx.admin, 'admissions/adm-1'), { status: 'approved' })));
  it('accounts can create admission with partial payment + tuition reduction', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'admissions/adm-4'), { status: 'pending_approval', approvals: [], grandTotal: 1000, paidAmount: 600, dueAmount: 400,
      tuitionReduction: { standardAmount: 4500, reducedAmount: 4000, reason: 'x', reducedBy: 'y', reducedAt: 'z' } })));
  it('accounts cannot change paid/due/tuition reduction after submit', async () => {
    await assertFails(updateDoc(doc(ctx.accounts, 'admissions/adm-1'), { paidAmount: 1 }));
    await assertFails(updateDoc(doc(ctx.accounts, 'admissions/adm-1'), { dueAmount: 0 }));
    await assertFails(updateDoc(doc(ctx.accounts, 'admissions/adm-1'), { paymentStatus: 'paid' }));
    await assertFails(updateDoc(doc(ctx.accounts, 'admissions/adm-1'), { dueDate: '2026-12-31' }));
    await assertFails(updateDoc(doc(ctx.accounts, 'admissions/adm-1'), { tuitionReduction: { reducedAmount: 1 } }));
  });
  it('teacher cannot list full students', () => assertFails(getDocs(collection(ctx.teacher, 'students'))));
  it('teacher cannot read full student doc (guardian phone)', () => assertFails(getDoc(doc(ctx.teacher, 'students/STU-1'))));
  it('teacher cannot write students', () => assertFails(updateDoc(doc(ctx.teacher, 'students/STU-1'), { name: 'x' })));
  it('teacher cannot read invoices', () => assertFails(getDocs(collection(ctx.teacher, 'studentInvoices'))));
  it('teacher cannot read admissions', () => assertFails(getDoc(doc(ctx.teacher, 'admissions/adm-1'))));
});

describe('invoices', () => {
  it('accounts creates invoice', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'studentInvoices/inv-3'), { studentId: 'STU-1', status: 'pending', paidAmount: 0 })));
  it('accounts requests payment approval', () =>
    assertSucceeds(updateDoc(doc(ctx.accounts, 'studentInvoices/inv-1'), { paymentApprovalStatus: 'pending', pendingPaymentAmount: 10 })));
  it('accounts cannot mark invoice paid', () =>
    assertFails(updateDoc(doc(ctx.accounts, 'studentInvoices/inv-1'), { status: 'paid', paidAmount: 100, paymentApprovalStatus: 'approved' })));
  it('principal approves payment', () =>
    assertSucceeds(updateDoc(doc(ctx.principal, 'studentInvoices/inv-1'), { status: 'paid', paidAmount: 100, paymentApprovalStatus: 'approved' })));
  it('guardian lists own child invoices (studentId query)', () =>
    assertSucceeds(getDocs(query(collection(ctx.guardian, 'studentInvoices'), where('studentId', '==', 'STU-1')))));
  it('guardian cannot list other child invoices', () =>
    assertFails(getDocs(query(collection(ctx.guardian, 'studentInvoices'), where('studentId', '==', 'STU-2')))));
  it('guardian cannot list all invoices', () => assertFails(getDocs(collection(ctx.guardian, 'studentInvoices'))));
  it('guardian cannot mark own invoice paid', () =>
    assertFails(updateDoc(doc(ctx.guardian, 'studentInvoices/inv-1'), { status: 'paid' })));
  it('guardian reads own child', () => assertSucceeds(getDoc(doc(ctx.guardian, 'students/STU-1'))));
  it('guardian cannot read other child', () => assertFails(getDoc(doc(ctx.guardian, 'students/STU-2'))));
  it('guardian cannot list all students', () => assertFails(getDocs(collection(ctx.guardian, 'students'))));
});

describe('income / expense / ledger', () => {
  it('accounts creates pending income', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'incomeEntries/inc-2'), { approvalStatus: 'pending', amount: 1 })));
  it('accounts cannot create approved income', () =>
    assertFails(setDoc(doc(ctx.accounts, 'incomeEntries/inc-3'), { approvalStatus: 'approved', amount: 1 })));
  it('accounts credits an inventory sale immediately', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'incomeEntries/inc-sale'), { approvalStatus: 'approved', category: 'ইনভেন্টরি বিক্রয়', amount: 120 })));
  it('accounts cannot mark another category approved', () =>
    assertFails(setDoc(doc(ctx.accounts, 'incomeEntries/inc-other'), { approvalStatus: 'approved', category: 'Other Income', amount: 1 })));
  it('accounts cannot approve income', () =>
    assertFails(updateDoc(doc(ctx.accounts, 'incomeEntries/inc-1'), { approvalStatus: 'approved' })));
  it('principal approves income', () =>
    assertSucceeds(updateDoc(doc(ctx.principal, 'incomeEntries/inc-1'), { approvalStatus: 'approved' })));
  it('accounts creates pending expense', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'expenses/exp-2'), { approvalStatus: 'pending', amount: 1 })));
  it('accounts posts auto-approved transfer charge', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'expenses/exp-3'), { approvalStatus: 'approved', category: 'Bank / MFS Charge', amount: 1 })));
  it('accounts cannot approve expense', () =>
    assertFails(updateDoc(doc(ctx.accounts, 'expenses/exp-1'), { approvalStatus: 'approved' })));
  it('principal approves expense', () =>
    assertSucceeds(updateDoc(doc(ctx.principal, 'expenses/exp-1'), { approvalStatus: 'approved' })));
  it('accounts appends ledger entry', () => assertSucceeds(addDoc(collection(ctx.accounts, 'ledgerEntries'), { amount: 1 })));
  it('ledger entry amount cannot be edited', () =>
    assertFails(updateDoc(doc(ctx.admin, 'ledgerEntries/le-1'), { amount: 999 })));
  it('ledger entry cannot be deleted', () => assertFails(deleteDoc(doc(ctx.admin, 'ledgerEntries/le-1'))));
  it('principal marks entry reversed', () =>
    assertSucceeds(updateDoc(doc(ctx.principal, 'ledgerEntries/le-1'), { reversed: true })));
  it('guardian cannot write ledger', () => assertFails(addDoc(collection(ctx.guardian, 'ledgerEntries'), { amount: 1 })));
  it('guardian cannot read ledger accounts', () => assertFails(getDocs(collection(ctx.guardian, 'ledgerAccounts'))));
  it('revoked accounts user cannot read income', () => assertFails(getDocs(collection(ctx.revoked, 'incomeEntries'))));
});

describe('staff hiring / coordinators', () => {
  it('accounts submits hire', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'schoolStaff/stf-2'), { status: 'pending_approval', name: 'x' })));
  it('accounts cannot activate hire', () =>
    assertFails(updateDoc(doc(ctx.accounts, 'schoolStaff/stf-1'), { status: 'active' })));
  it('principal activates hire + writes teacher role', async () => {
    await assertSucceeds(updateDoc(doc(ctx.principal, 'schoolStaff/stf-1'), { status: 'active' }));
    await assertSucceeds(setDoc(doc(ctx.principal, 'users/newTeacher'), { role: 'teacher' }));
  });
  it('teacher writes evaluation', async () => {
    await assertSucceeds(setDoc(doc(ctx.teacher, 'coordinatorEvaluations/e1'), { score: 1 }));
  });
  it('teacher cannot write staff', () => assertFails(updateDoc(doc(ctx.teacher, 'schoolStaff/stf-1'), { status: 'active' })));
});

describe('teacher schoolStaff is own-doc only', () => {
  it('active teacher gets own schoolStaff/{uid}', () =>
    assertSucceeds(getDoc(doc(ctx.teacher, 'schoolStaff/teacherUid'))));
  it('active teacher gets own legacy staff doc when email matches', () =>
    assertSucceeds(getDoc(doc(ctx.teacher, 'schoolStaff/legacy-t'))));
  it('active teacher cannot list schoolStaff', () =>
    assertFails(getDocs(collection(ctx.teacher, 'schoolStaff'))));
  it('active teacher cannot get another staff member', () =>
    assertFails(getDoc(doc(ctx.teacher, 'schoolStaff/stf-other'))));
  it('active teacher cannot get a pending hire', () =>
    assertFails(getDoc(doc(ctx.teacher, 'schoolStaff/stf-1'))));
  it('active teacher reads own teacherAccess and assigned roster', async () => {
    await assertSucceeds(getDoc(doc(ctx.teacher, 'teacherAccess/t@school.com')));
    await assertSucceeds(getDoc(doc(ctx.teacher, 'studentRoster/R-1')));
    await assertSucceeds(getDocs(query(collection(ctx.teacher, 'studentRoster'), where('class', '==', 'Play'), where('section', '==', 'Rawdah'))));
  });
  it('principal, manager, director and accounts still list schoolStaff', async () => {
    await assertSucceeds(getDocs(collection(ctx.principal, 'schoolStaff')));
    await assertSucceeds(getDocs(collection(ctx.manager, 'schoolStaff')));
    await assertSucceeds(getDocs(collection(ctx.director, 'schoolStaff')));
    await assertSucceeds(getDocs(collection(ctx.accounts, 'schoolStaff')));
    await assertSucceeds(getDoc(doc(ctx.principal, 'schoolStaff/stf-other')));
  });
  it('active mobile-number teacher passes isTeacher and reads own staff + roster', async () => {
    const email = '01837212912@teacher.annoorinternationalschool.com';
    const mobile = env.authenticatedContext('mobileT', { email }).firestore();
    await env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore();
      await setDoc(doc(db, 'users/mobileT'), { role: 'teacher', status: 'active', email, staffId: 'mobileT' });
      await setDoc(doc(db, `staffAccess/${email}`), { role: 'teacher', status: 'active', email });
      await setDoc(doc(db, `teacherAccess/${email}`), { keys: ['S:Play|Rawdah'], staffId: 'mobileT' });
      await setDoc(doc(db, 'schoolStaff/mobileT'), { status: 'active', name: 'Mobile Teacher', email, track: 'teacher' });
    });
    await assertSucceeds(getDoc(doc(mobile, 'schoolStaff/mobileT')));
    await assertSucceeds(getDoc(doc(mobile, `teacherAccess/${email}`)));
    await assertSucceeds(getDoc(doc(mobile, 'studentRoster/R-1')));
    await assertFails(getDocs(collection(mobile, 'schoolStaff')));
    await assertFails(getDoc(doc(mobile, 'schoolStaff/stf-other')));
  });
  it('teacher grant with missing status still counts as active, matching login normalizeGrant', async () => {
    const email = 'legacygrant@teacher.annoorinternationalschool.com';
    const legacy = env.authenticatedContext('legacyGrantT', { email }).firestore();
    await env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore();
      await setDoc(doc(db, `staffAccess/${email}`), { role: 'teacher', email });
      await setDoc(doc(db, `schoolStaff/legacyGrantT`), { status: 'active', name: 'Legacy Grant', email, track: 'teacher' });
    });
    await assertSucceeds(getDoc(doc(legacy, 'schoolStaff/legacyGrantT')));
    await assertFails(getDocs(collection(legacy, 'schoolStaff')));
  });
});

describe('inventory / assets', () => {
  it('accounts writes inventory item + movement', async () => {
    await assertSucceeds(setDoc(doc(ctx.accounts, 'inventoryItems/i1'), { name: 'Khata' }));
    await assertSucceeds(setDoc(doc(ctx.accounts, 'inventoryMovements/m1'), { qty: 1 }));
  });
  it('inventory movement is append-only', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'inventoryMovements/m0'), { qty: 1 }));
    await assertFails(updateDoc(doc(ctx.accounts, 'inventoryMovements/m0'), { qty: 5 }));
  });
  it('accounts writes asset + location log', async () => {
    await assertSucceeds(setDoc(doc(ctx.accounts, 'schoolAssets/a1'), { name: 'Desk' }));
    await assertSucceeds(setDoc(doc(ctx.accounts, 'assetLocationLogs/l1'), { to: 'Room 1' }));
  });
  it('guardian cannot read inventory', () => assertFails(getDocs(collection(ctx.guardian, 'inventoryItems'))));
});

describe('settings & defaults', () => {
  it('signed-in user reads settings', () => assertSucceeds(getDoc(doc(ctx.guardian, 'schoolSettings/main'))));
  it('accounts cannot change settings', () => assertFails(setDoc(doc(ctx.accounts, 'schoolSettings/main'), { name: 'X' })));
  it('master admin changes settings', () => assertSucceeds(setDoc(doc(ctx.admin, 'schoolSettings/main'), { name: 'X' })));
  it('unauthenticated cannot read anything', async () => {
    await assertFails(getDoc(doc(ctx.anon, 'schoolSettings/main')));
    await assertFails(getDoc(doc(ctx.anon, 'students/STU-1')));
    await assertFails(getDocs(collection(ctx.anon, 'ledgerEntries')));
  });
  it('signed-in stranger gets nothing', async () => {
    await assertFails(getDocs(collection(ctx.stranger, 'students')));
    await assertFails(getDocs(collection(ctx.stranger, 'incomeEntries')));
  });
  it('unknown collection denied even for admin', () => assertFails(setDoc(doc(ctx.admin, 'randomStuff/x'), { a: 1 })));
});

describe('day close needs principal approval', () => {
  const req = { date: '2026-10-29', status: 'pending_approval', requestedBy: 'acc', requestedAt: 'x', totalIncome: 1 };
  it('accounts submits a pending close request', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'dayCloseRecords/day-2026-10-29'), req)));
  it('accounts cannot create an approved close', () =>
    assertFails(setDoc(doc(ctx.accounts, 'dayCloseRecords/day-2026-10-30'), { ...req, status: 'approved' })));
  it('accounts cannot sneak approvedBy into a request', () =>
    assertFails(setDoc(doc(ctx.accounts, 'dayCloseRecords/day-2026-10-31'), { ...req, approvedBy: 'acc' })));
  it('accounts cannot self-approve a pending request', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'dayCloseRecords/d1'), req));
    await assertFails(updateDoc(doc(ctx.accounts, 'dayCloseRecords/d1'), { status: 'approved', approvedBy: 'acc', approvedAt: 'y' }));
  });
  it('accounts resubmits a rejected request', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'dayCloseRecords/d2'), { ...req, status: 'rejected', rejectReason: 'fix' }));
    await assertSucceeds(updateDoc(doc(ctx.accounts, 'dayCloseRecords/d2'), { status: 'pending_approval', requestedAt: 'z' }));
  });
  it('accounts cannot change an approved (legacy) close', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'dayCloseRecords/d3'), { date: '2026-10-01', closedBy: 'x' }));
    await assertFails(updateDoc(doc(ctx.accounts, 'dayCloseRecords/d3'), { status: 'pending_approval' }));
  });
  it('principal approves', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'dayCloseRecords/d4'), req));
    await assertSucceeds(updateDoc(doc(ctx.principal, 'dayCloseRecords/d4'), { status: 'approved', approvedBy: 'p', approvedAt: 'y', closedBy: 'p', closedAt: 'y' }));
  });
  it('master admin rejects', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'dayCloseRecords/d5'), req));
    await assertSucceeds(updateDoc(doc(ctx.admin, 'dayCloseRecords/d5'), { status: 'rejected', rejectReason: 'r' }));
  });
  it('teacher cannot read day close', () => assertFails(getDocs(collection(ctx.teacher, 'dayCloseRecords'))));
});

describe('principal live dashboard reads', () => {
  for (const col of ['students', 'studentInvoices', 'incomeEntries', 'expenses', 'ledgerAccounts', 'ledgerEntries', 'schoolAssets', 'admissions']) {
    it(`principal can list ${col}`, () => assertSucceeds(getDocs(collection(ctx.principal, col))));
    it(`super_admin can list ${col}`, () => assertSucceeds(getDocs(collection(ctx.admin, col))));
    it(`teacher cannot list ${col}`, () => assertFails(getDocs(collection(ctx.teacher, col))));
  }
});

describe('principal sidebar pages reads', () => {
  for (const col of ['users', 'schoolStaff', 'inventoryItems', 'inventoryMovements', 'inventoryLots', 'dayCloseRecords']) {
    it(`principal can list ${col}`, () => assertSucceeds(getDocs(collection(ctx.principal, col))));
    it(`super_admin can list ${col}`, () => assertSucceeds(getDocs(collection(ctx.admin, col))));
  }
});

describe('guardDeployments', () => {
  const rec = { staffId: 's1', post: 'main_gate', date: '2026-11-02', status: 'active' };
  it('principal can assign guard', () => assertSucceeds(setDoc(doc(ctx.principal, 'guardDeployments/g1'), rec)));
  it('admin can assign guard', () => assertSucceeds(setDoc(doc(ctx.admin, 'guardDeployments/g1'), rec)));
  it('accounts cannot assign guard', () => assertFails(setDoc(doc(ctx.accounts, 'guardDeployments/g1'), rec)));
  it('teacher cannot assign guard', () => assertFails(setDoc(doc(ctx.teacher, 'guardDeployments/g1'), rec)));
  it('accounts can read deployments', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'guardDeployments/g2'), rec));
    await assertSucceeds(getDoc(doc(ctx.accounts, 'guardDeployments/g2')));
  });
  it('teacher/guardian cannot read deployments', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'guardDeployments/g2'), rec));
    await assertFails(getDoc(doc(ctx.teacher, 'guardDeployments/g2')));
    await assertFails(getDoc(doc(ctx.guardian, 'guardDeployments/g2')));
  });
  it('principal can end, nobody deletes', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'guardDeployments/g2'), rec));
    await assertSucceeds(updateDoc(doc(ctx.principal, 'guardDeployments/g2'), { status: 'ended' }));
    await assertFails(deleteDoc(doc(ctx.principal, 'guardDeployments/g2')));
  });
});

describe('teacher roster scope', () => {
  const R = (c) => collection(c, 'studentRoster');
  it('teacher reads own section roster doc', () => assertSucceeds(getDoc(doc(ctx.teacher, 'studentRoster/R-1'))));
  it('teacher queries own section', () => assertSucceeds(getDocs(query(R(ctx.teacher), where('class', '==', 'Play'), where('section', '==', 'Rawdah')))));
  it('teacher queries own whole class', () => assertSucceeds(getDocs(query(R(ctx.teacher), where('class', '==', 'Class 3')))));
  it('teacher cannot read other section doc', () => assertFails(getDoc(doc(ctx.teacher, 'studentRoster/R-2'))));
  it('teacher cannot read other class doc', () => assertFails(getDoc(doc(ctx.teacher, 'studentRoster/R-4'))));
  it('teacher cannot query whole Play (only Rawdah allowed)', () => assertFails(getDocs(query(R(ctx.teacher), where('class', '==', 'Play')))));
  it('teacher cannot query other class', () => assertFails(getDocs(query(R(ctx.teacher), where('class', '==', 'Class 4')))));
  it('teacher cannot list all roster', () => assertFails(getDocs(R(ctx.teacher))));
  it('teacher reads own access doc', () => assertSucceeds(getDoc(doc(ctx.teacher, 'teacherAccess/t@school.com'))));
  it('teacher cannot grant self access', () => assertFails(setDoc(doc(ctx.teacher, 'teacherAccess/t@school.com'), { keys: ['C:Class 4'] })));
  it('accounts cannot grant teacher access', () => assertFails(setDoc(doc(ctx.accounts, 'teacherAccess/t@school.com'), { keys: ['C:Class 4'] })));
  it('principal writes teacher access', () => assertSucceeds(setDoc(doc(ctx.principal, 'teacherAccess/x@school.com'), { keys: [] })));
  it('teacher cannot write roster', () => assertFails(setDoc(doc(ctx.teacher, 'studentRoster/R-9'), { studentId: 'R-9', class: 'Class 3' })));
  it('accounts cannot put guardian phone in roster', () =>
    assertFails(setDoc(doc(ctx.accounts, 'studentRoster/R-9'), { studentId: 'R-9', class: 'Class 3', guardianContact: '017' })));
  it('accounts writes roster projection', () =>
    assertSucceeds(setDoc(doc(ctx.accounts, 'studentRoster/R-9'), { studentId: 'R-9', name: 'x', class: 'Class 3', section: '', roll: '', status: 'Active' })));
  it('teacher without access doc sees nothing', async () => {
    const other = env.authenticatedContext('t2', { email: 't2@school.com' }).firestore();
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users/t2'), { role: 'teacher' }));
    await assertFails(getDoc(doc(other, 'studentRoster/R-1')));
  });
});

describe('attendance & curriculum', () => {
  const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  const yday = new Date(Date.now() - 18 * 3600e3).toISOString().slice(0, 10);
  const att = (o = {}) => ({ date: today, className: 'Play', section: 'Rawdah', key: 'S:Play|Rawdah', records: { 'R-1': { status: 'present', name: 'a', roll: '1' } },
    counts: { present: 1 }, total: 1, teacherEmail: 't@school.com', teacherName: 'T', takenAt: 'x', updatedAtIso: 'x', ...o });
  const id = (d, k) => `${d}_${k}`;
  it('teacher takes attendance for own section today', () => assertSucceeds(setDoc(doc(ctx.teacher, 'attendance', id(today, 'a')), att())));
  it('teacher takes attendance for own whole class', () =>
    assertSucceeds(setDoc(doc(ctx.teacher, 'attendance', id(today, 'b')), att({ className: 'Class 3', section: '', key: 'C:Class 3' }))));
  it('teacher cannot take other section', () =>
    assertFails(setDoc(doc(ctx.teacher, 'attendance', id(today, 'c')), att({ section: 'Nabat', key: 'S:Play|Nabat' }))));
  it('teacher cannot fake key', () =>
    assertFails(setDoc(doc(ctx.teacher, 'attendance', id(today, 'd')), att({ section: 'Nabat' }))));
  it('teacher cannot write as another email', () =>
    assertFails(setDoc(doc(ctx.teacher, 'attendance', id(today, 'e')), att({ teacherEmail: 'x@school.com' }))));
  it('teacher cannot take a past date', () => assertFails(setDoc(doc(ctx.teacher, 'attendance', id(yday, 'f')), att({ date: yday }))));
  it('teacher cannot add guardian data', () =>
    assertFails(setDoc(doc(ctx.teacher, 'attendance', id(today, 'g')), att({ guardianContact: '017' }))));
  it('teacher edits same day; cannot edit past day', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'attendance/old'), att({ date: yday })));
    await assertSucceeds(setDoc(doc(ctx.teacher, 'attendance', id(today, 'a')), att()));
    await assertSucceeds(updateDoc(doc(ctx.teacher, 'attendance', id(today, 'a')), { counts: { absent: 1 } }));
    await assertFails(updateDoc(doc(ctx.teacher, 'attendance/old'), { counts: { absent: 1 } }));
    await assertSucceeds(getDoc(doc(ctx.teacher, 'attendance/old')));
  });
  it('teacher queries own key history', () =>
    assertSucceeds(getDocs(query(collection(ctx.teacher, 'attendance'), where('key', '==', 'S:Play|Rawdah')))));
  it('teacher cannot list all attendance', () => assertFails(getDocs(collection(ctx.teacher, 'attendance'))));
  it('principal & admin read all attendance', async () => {
    await assertSucceeds(getDocs(collection(ctx.principal, 'attendance')));
    await assertSucceeds(getDocs(collection(ctx.admin, 'attendance')));
  });
  it('accounts cannot read or write attendance', async () => {
    await assertFails(getDocs(collection(ctx.accounts, 'attendance')));
    await assertFails(setDoc(doc(ctx.accounts, 'attendance', id(today, 'h')), att({ teacherEmail: 'acc@school.com' })));
  });
  it('nobody deletes attendance', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'attendance/z'), att()));
    await assertFails(deleteDoc(doc(ctx.principal, 'attendance/z')));
  });

  const topic = (o = {}) => ({ className: 'Play', section: 'Rawdah', key: 'S:Play|Rawdah', subject: 'Bangla', title: 'স্বরবর্ণ', status: 'planned',
    teacherEmail: 't@school.com', teacherName: 'T', updatedAtIso: 'x', ...o });
  it('teacher adds topic for own section', () => assertSucceeds(setDoc(doc(ctx.teacher, 'curriculumTopics/t1'), topic())));
  it('teacher cannot add topic for other class', () =>
    assertFails(setDoc(doc(ctx.teacher, 'curriculumTopics/t2'), topic({ className: 'Class 4', section: '', key: 'C:Class 4' }))));
  it('teacher cannot set invalid status', () => assertFails(setDoc(doc(ctx.teacher, 'curriculumTopics/t3'), topic({ status: 'x' }))));
  it('teacher marks progress; cannot delete', async () => {
    await assertSucceeds(setDoc(doc(ctx.teacher, 'curriculumTopics/t1'), topic()));
    await assertSucceeds(updateDoc(doc(ctx.teacher, 'curriculumTopics/t1'), { status: 'done', doneDate: today }));
    await assertFails(updateDoc(doc(ctx.teacher, 'curriculumTopics/t1'), { key: 'C:Class 4', className: 'Class 4', section: '' }));
    await assertFails(deleteDoc(doc(ctx.teacher, 'curriculumTopics/t1')));
  });
  it('principal reads all topics; accounts cannot', async () => {
    await assertSucceeds(getDocs(collection(ctx.principal, 'curriculumTopics')));
    await assertFails(getDocs(collection(ctx.accounts, 'curriculumTopics')));
    await assertFails(setDoc(doc(ctx.accounts, 'curriculumTopics/t9'), topic({ teacherEmail: 'acc@school.com' })));
  });
  it('teacher queries own key topics only', async () => {
    await assertSucceeds(getDocs(query(collection(ctx.teacher, 'curriculumTopics'), where('key', '==', 'C:Class 3'))));
    await assertFails(getDocs(query(collection(ctx.teacher, 'curriculumTopics'), where('key', '==', 'C:Class 4'))));
  });
});

describe('guardian attendance projection & merge save', () => {
  const today = new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
  const yday = new Date(Date.now() - 18 * 3600e3).toISOString().slice(0, 10);
  const sa = (o = {}) => ({ studentId: 'R-1', date: today, month: today.slice(0, 7), className: 'Play', section: 'Rawdah', key: 'S:Play|Rawdah',
    status: 'present', teacherEmail: 't@school.com', teacherName: 'T', updatedAtIso: 'x', ...o });
  const seed = (id, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'studentAttendance', id), data));
  it('teacher writes own-class projection today', () => assertSucceeds(setDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-1`), sa())));
  it('teacher cannot write projection for other section', () =>
    assertFails(setDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-2`), sa({ studentId: 'R-2', section: 'Nabat', key: 'S:Play|Nabat' }))));
  it('teacher cannot write projection with wrong id', () => assertFails(setDoc(doc(ctx.teacher, 'studentAttendance', 'x'), sa())));
  it('teacher cannot write past-day projection', () =>
    assertFails(setDoc(doc(ctx.teacher, 'studentAttendance', `${yday}_R-1`), sa({ date: yday, month: yday.slice(0, 7) }))));
  it('teacher cannot set invalid status or extra fields', async () => {
    await assertFails(setDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-1`), sa({ status: 'x' })));
    await assertFails(setDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-1`), sa({ guardianPhone: '017' })));
  });
  it('guardian reads only own child attendance', async () => {
    await seed(`${today}_STU-1`, sa({ studentId: 'STU-1' }));
    await seed(`${today}_STU-2`, sa({ studentId: 'STU-2' }));
    await assertSucceeds(getDocs(query(collection(ctx.guardian, 'studentAttendance'), where('studentId', '==', 'STU-1'))));
    await assertSucceeds(getDoc(doc(ctx.guardian, 'studentAttendance', `${today}_STU-1`)));
    await assertFails(getDoc(doc(ctx.guardian, 'studentAttendance', `${today}_STU-2`)));
    await assertFails(getDocs(query(collection(ctx.guardian, 'studentAttendance'), where('studentId', '==', 'STU-2'))));
    await assertFails(getDocs(collection(ctx.guardian, 'studentAttendance')));
  });
  it('guardian cannot read class sheets or write', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'attendance/s1'), { key: 'S:Play|Rawdah', date: today }));
    await assertFails(getDoc(doc(ctx.guardian, 'attendance/s1')));
    await assertFails(setDoc(doc(ctx.guardian, 'studentAttendance', `${today}_STU-1`), sa({ studentId: 'STU-1', teacherEmail: `g01711111111@${GDOM}` })));
  });
  it('accounts and stranger cannot read projections', async () => {
    await seed(`${today}_STU-1`, sa({ studentId: 'STU-1' }));
    await assertFails(getDoc(doc(ctx.accounts, 'studentAttendance', `${today}_STU-1`)));
    await assertFails(getDoc(doc(ctx.stranger, 'studentAttendance', `${today}_STU-1`)));
  });
  it('teacher reads own-class projection only; principal reads all; nobody deletes', async () => {
    await seed(`${today}_R-1`, sa());
    await seed(`${today}_R-4`, sa({ studentId: 'R-4', className: 'Class 4', section: '', key: 'C:Class 4' }));
    await assertSucceeds(getDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-1`)));
    await assertFails(getDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-4`)));
    await assertSucceeds(getDocs(collection(ctx.principal, 'studentAttendance')));
    await assertFails(deleteDoc(doc(ctx.principal, 'studentAttendance', `${today}_R-1`)));
  });
  it('teacher cannot update another class projection / move student', async () => {
    await seed(`${today}_R-4`, sa({ studentId: 'R-4', className: 'Class 4', section: '', key: 'C:Class 4', teacherEmail: 'o@school.com' }));
    await assertFails(updateDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-4`), { status: 'absent' }));
    await seed(`${today}_R-1`, sa({ teacherEmail: 'o@school.com' }));
    await assertSucceeds(updateDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-1`), { status: 'absent', teacherEmail: 't@school.com' }));
    await assertFails(updateDoc(doc(ctx.teacher, 'studentAttendance', `${today}_R-1`), { studentId: 'STU-1' }));
  });
  it('teacher can probe a missing sheet but not read another class sheet', async () => {
    await assertSucceeds(getDoc(doc(ctx.teacher, 'attendance/none')));
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'attendance/c4'), { key: 'C:Class 4', date: today }));
    await assertFails(getDoc(doc(ctx.teacher, 'attendance/c4')));
  });
  it('sheet accepts updatedBy = self only', async () => {
    const att = (o = {}) => ({ date: today, className: 'Play', section: 'Rawdah', key: 'S:Play|Rawdah', records: {}, counts: {}, total: 0,
      teacherEmail: 't@school.com', teacherName: 'T', takenAt: 'x', updatedAtIso: 'x', updatedBy: 't@school.com', updatedByName: 'T', ...o });
    await assertSucceeds(setDoc(doc(ctx.teacher, 'attendance/m1'), att()));
    await assertFails(setDoc(doc(ctx.teacher, 'attendance/m2'), att({ updatedBy: 'x@school.com' })));
  });
  it('transaction: sheet + 30 projections in one commit', async () => {
    const recs = {}; for (let i = 0; i < 30; i++) recs[`P-${i}`] = { status: 'present', name: 'n', roll: String(i) };
    await assertSucceeds(runTransaction(ctx.teacher, async (tx) => {
      const ref = doc(ctx.teacher, 'attendance', `${today}_S-Play-Rawdah`);
      await tx.get(ref);
      tx.set(ref, { date: today, className: 'Play', section: 'Rawdah', key: 'S:Play|Rawdah', records: recs, counts: { present: 30 }, total: 30,
        teacherEmail: 't@school.com', teacherName: 'T', takenAt: 'x', updatedAtIso: 'x', updatedBy: 't@school.com', updatedByName: 'T' });
      Object.keys(recs).forEach((sid) => tx.set(doc(ctx.teacher, 'studentAttendance', `${today}_${sid}`), sa({ studentId: sid })));
    }));
  });
});

describe('super admin guardian dashboard preview (read-only)', () => {
  const seedAtt = () => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'studentAttendance', '2026-11-01_STU-2'), { studentId: 'STU-2', date: '2026-11-01' }));
  it('master admin reads any student', () => assertSucceeds(getDoc(doc(ctx.admin, 'students/STU-2'))));
  it('master admin reads that student invoices', () => assertSucceeds(getDocs(query(collection(ctx.admin, 'studentInvoices'), where('studentId', '==', 'STU-2')))));
  it('master admin reads that student attendance', async () => { await seedAtt(); await assertSucceeds(getDoc(doc(ctx.admin, 'studentAttendance/2026-11-01_STU-2'))); });
  it('master admin missing student read succeeds (not-found handled in UI)', () => assertSucceeds(getDoc(doc(ctx.admin, 'students/ANS-2026-001'))));
  it('guardian still cannot read another child', () => assertFails(getDoc(doc(ctx.guardian, 'students/STU-2'))));
  it('guardian cannot read another child attendance', async () => { await seedAtt(); await assertFails(getDoc(doc(ctx.guardian, 'studentAttendance/2026-11-01_STU-2'))); });
  it('teacher cannot read full student doc', () => assertFails(getDoc(doc(ctx.teacher, 'students/STU-1'))));
  it('stranger cannot read student', () => assertFails(getDoc(doc(ctx.stranger, 'students/STU-1'))));
});

describe('owner, manager and director access', () => {
  it('managing partner approves income the same way the principal does', () =>
    assertSucceeds(updateDoc(doc(ctx.mp, 'incomeEntries/inc-1'), { approvalStatus: 'approved' })));
  it('manager approves a tuition fee income', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'incomeEntries/fee-1'), { approvalStatus: 'pending', feeKind: 'tuition', amount: 4500, hasConcession: false }));
    await assertSucceeds(updateDoc(doc(ctx.manager, 'incomeEntries/fee-1'), { approvalStatus: 'approved', feeKind: 'tuition', hasConcession: false }));
  });
  it('manager approves a sports fee and cannot approve a general income', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'incomeEntries/fee-sports'), { approvalStatus: 'pending', feeKind: 'other', category: 'Sports Fee', amount: 800, hasConcession: false }));
    await assertSucceeds(updateDoc(doc(ctx.manager, 'incomeEntries/fee-sports'), { approvalStatus: 'approved', feeKind: 'other', hasConcession: false }));
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'incomeEntries/fee-rent'), { approvalStatus: 'pending', feeKind: 'general', category: 'Hall Rent', amount: 500 }));
    await assertFails(updateDoc(doc(ctx.manager, 'incomeEntries/fee-rent'), { approvalStatus: 'approved', feeKind: 'general' }));
  });
  it('manager cannot approve a concession or a below-price sale', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'incomeEntries/fee-2'), { approvalStatus: 'pending', feeKind: 'admission', amount: 1000, hasConcession: true }));
    await assertFails(updateDoc(doc(ctx.manager, 'incomeEntries/fee-2'), { approvalStatus: 'approved', feeKind: 'admission', hasConcession: true }));
    await assertFails(setDoc(doc(ctx.accounts, 'incomeEntries/cheap-sale'), { approvalStatus: 'approved', category: 'ইনভেন্টরি বিক্রয়', belowSetPrice: true, amount: 10 }));
  });
  it('manager approves an admission with no discount and cannot approve one with a discount', async () => {
    await assertSucceeds(updateDoc(doc(ctx.manager, 'admissions/adm-1'), { status: 'approved' }));
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'admissions/adm-off'), { status: 'pending_approval', totalDiscount: 500 }));
    await assertFails(updateDoc(doc(ctx.manager, 'admissions/adm-off'), { status: 'approved', totalDiscount: 500 }));
  });
  it('director can read office data and cannot write it', async () => {
    await assertSucceeds(getDoc(doc(ctx.director, 'students/STU-1')));
    await assertSucceeds(getDocs(collection(ctx.director, 'incomeEntries')));
    await assertSucceeds(getDocs(collection(ctx.director, 'schoolAssets')));
    await assertFails(updateDoc(doc(ctx.director, 'students/STU-1'), { name: 'x' }));
    await assertFails(setDoc(doc(ctx.director, 'incomeEntries/inc-x'), { approvalStatus: 'pending', amount: 1 }));
    await assertFails(updateDoc(doc(ctx.director, 'admissions/adm-1'), { status: 'approved' }));
  });
  it('accounts cannot mark an asset or stock item approved', async () => {
    await assertFails(setDoc(doc(ctx.accounts, 'schoolAssets/a-ok'), { name: 'Desk', approvalStatus: 'approved' }));
    await assertFails(setDoc(doc(ctx.accounts, 'inventoryItems/i-ok'), { name: 'Khata', approvalStatus: 'approved' }));
    await assertSucceeds(setDoc(doc(ctx.principal, 'inventoryItems/i-ok'), { name: 'Khata', approvalStatus: 'approved' }));
  });
  it('a teacher who is not approved yet cannot read the roster', async () => {
    const pending = env.authenticatedContext('pendT', { email: '01700000000@teacher.annoorinternationalschool.com' }).firestore();
    await env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore();
      await setDoc(doc(db, 'staffAccess/01700000000@teacher.annoorinternationalschool.com'), { role: 'teacher', status: 'pending' });
      await setDoc(doc(db, 'teacherAccess/01700000000@teacher.annoorinternationalschool.com'), { keys: ['S:Play|Rawdah'] });
    });
    await assertFails(getDoc(doc(pending, 'studentRoster/R-1')));
  });
  it('a disabled teacher is blocked even when the user doc still says teacher', async () => {
    const blocked = env.authenticatedContext('offT', { email: 'off@school.com' }).firestore();
    await env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore();
      await setDoc(doc(db, 'users/offT'), { role: 'teacher', status: 'active', email: 'off@school.com' });
      await setDoc(doc(db, 'staffAccess/off@school.com'), { role: 'teacher', status: 'disabled' });
      await setDoc(doc(db, 'teacherAccess/off@school.com'), { keys: ['S:Play|Rawdah'], resultKeys: ['S:Play|Rawdah'], noticeKeys: ['S:Play|Rawdah'], resultReadKeys: ['S:Play|Rawdah'] });
    });
    await assertFails(getDoc(doc(blocked, 'studentRoster/R-1')));
  });
  it('manager can disable and re-enable a teacher, and cannot approve a pending one that way', async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'users/liveT'), { role: 'teacher', status: 'active' });
      await setDoc(doc(c.firestore(), 'staffAccess/live@school.com'), { role: 'teacher', status: 'active' });
    });
    await assertSucceeds(updateDoc(doc(ctx.manager, 'users/liveT'), { role: 'teacher', status: 'disabled' }));
    await assertSucceeds(updateDoc(doc(ctx.manager, 'staffAccess/live@school.com'), { role: 'teacher', status: 'disabled' }));
    await assertSucceeds(updateDoc(doc(ctx.principal, 'users/liveT'), { role: 'teacher', status: 'active' }));
  });
  it('a class teacher can enter results and a notice only for a tagged class', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'teacherAccess/t@school.com'), {
      keys: ['S:Play|Rawdah', 'C:Class 3'],
      resultKeys: ['S:Play|Rawdah'],
      noticeKeys: ['S:Play|Rawdah'],
      coordinatorKeys: ['C:Class 3'],
      resultReadKeys: ['S:Play|Rawdah', 'C:Class 3'],
    }, { merge: true }));
    const result = {
      studentId: 'R-1', studentName: 'a', className: 'Play', section: 'Rawdah', key: 'S:Play|Rawdah',
      subject: 'Bangla', term: 'চলতি', score: 80, maxScore: 100, status: 'submitted',
      teacherEmail: 't@school.com', teacherName: 'T', updatedAtIso: 'x',
    };
    await assertSucceeds(setDoc(doc(ctx.teacher, 'classResults/r1'), result));
    await assertFails(setDoc(doc(ctx.teacher, 'classResults/r2'), { ...result, className: 'Class 4', section: '', key: 'C:Class 4', studentId: 'R-4' }));
    const notice = {
      className: 'Play', section: 'Rawdah', key: 'S:Play|Rawdah', title: 'ছুটি', body: 'আগামীকাল',
      studentIds: ['STU-1'], teacherEmail: 't@school.com', teacherName: 'T', createdAtIso: 'x',
    };
    await assertSucceeds(setDoc(doc(ctx.teacher, 'guardianNotices/n1'), notice));
    await assertFails(setDoc(doc(ctx.teacher, 'guardianNotices/n2'), { ...notice, className: 'Class 3', section: '', key: 'C:Class 3' }));
    await assertSucceeds(getDoc(doc(ctx.guardian, 'guardianNotices/n1')));
    await assertFails(deleteDoc(doc(ctx.teacher, 'guardianNotices/n1')));
  });
  it('manager can create a pending teacher and cannot activate that teacher', async () => {
    await assertSucceeds(setDoc(doc(ctx.manager, 'users/newT'), { role: 'teacher', status: 'pending' }));
    await assertSucceeds(setDoc(doc(ctx.manager, 'staffAccess/01700000000@teacher.annoorinternationalschool.com'), { role: 'teacher', status: 'pending' }));
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users/newT'), { role: 'teacher', status: 'pending' }));
    await assertFails(updateDoc(doc(ctx.manager, 'users/newT'), { role: 'teacher', status: 'active' }));
    await assertSucceeds(updateDoc(doc(ctx.principal, 'users/newT'), { role: 'teacher', status: 'active' }));
  });
});

describe('activity log is append-only', () => {
  const row = { actorUid: 'accUid', actorEmail: 'acc@school.com', actorRole: 'accounts', action: 'create', entity: 'income', entityId: 'inc-2', at: '2026-12-03T12:09:00.000Z' };
  it('accounts writes a log for their own uid', () => assertSucceeds(setDoc(doc(ctx.accounts, 'activityLogs/l1'), row)));
  it('a log cannot name someone else', () => assertFails(setDoc(doc(ctx.accounts, 'activityLogs/l2'), { ...row, actorUid: 'other' })));
  it('a log cannot be edited or deleted', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'activityLogs/l3'), row));
    await assertFails(updateDoc(doc(ctx.accounts, 'activityLogs/l3'), { action: 'delete' }));
    await assertFails(deleteDoc(doc(ctx.principal, 'activityLogs/l3')));
    await assertFails(deleteDoc(doc(ctx.admin, 'activityLogs/l3')));
  });
  it('principal and director can read logs; accounts cannot list them', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'activityLogs/l4'), row));
    await assertSucceeds(getDocs(collection(ctx.principal, 'activityLogs')));
    await assertSucceeds(getDocs(collection(ctx.mp, 'activityLogs')));
    await assertSucceeds(getDoc(doc(ctx.director, 'activityLogs/l4')));
    await assertFails(getDocs(collection(ctx.accounts, 'activityLogs')));
    await assertFails(setDoc(doc(ctx.guardian, 'activityLogs/l5'), { ...row, actorUid: 'gUid', actorEmail: `g01711111111@${GDOM}` }));
  });
});

describe('director session cap', () => {
  const devices = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`d${i}`, { heartbeatMs: 1 }]));
  const body = (n) => ({ uid: 'dirUid', email: 'director@annoorinternationalschool.com', role: 'director', devices: devices(n), activeCount: n });
  it('four director devices are allowed and a fifth is rejected', async () => {
    await assertSucceeds(setDoc(doc(ctx.director, 'sessions/dirUid'), body(4)));
    await assertFails(setDoc(doc(ctx.director, 'sessions/dirUid'), body(5)));
  });
  it('other roles have no device cap', () =>
    assertSucceeds(setDoc(doc(ctx.manager, 'sessions/mgrUid'), { uid: 'mgrUid', email: 'manager@annoorinternationalschool.com', devices: devices(5), activeCount: 5 })));
});
