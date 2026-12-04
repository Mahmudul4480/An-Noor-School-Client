import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { admissionApprover, feeKindForCategory, feeRecordApprover } from '../src/lib/approvalRouting.ts';
import { classifyHost, hostRedirect, loginHostMessage, passwordResetMode } from '../src/lib/hosts.ts';
import { isBelowSetPrice } from '../src/lib/inventoryQuantity.ts';
import { canClaimDevice, pruneDevices } from '../src/lib/sessionSlots.ts';
import { isTeacherMobile, normalizeBdMobile, teacherAuthEmail } from '../src/lib/teacherLogin.ts';
import { isOwnerLevel } from '../src/lib/roles.ts';

describe('teacher mobile login', () => {
  it('accepts Bangla digits and hides the synthetic email domain from the form value', () => {
    assert.equal(normalizeBdMobile('০১৭১২৩৪৫৬৭৮'), '01712345678');
    assert.equal(isTeacherMobile('০১৭১২৩৪৫৬৭৮'), true);
    assert.equal(teacherAuthEmail('01712345678'), '01712345678@teacher.annoorinternationalschool.com');
    assert.equal(isTeacherMobile('0171234567'), false);
  });
});

describe('hosts', () => {
  const env = { publicHost: 'annoorinternationalschool.com', adminHost: 'admin.annoorinternationalschool.com' };
  it('keeps localhost and vercel previews open', () => {
    assert.equal(classifyHost('localhost', env), 'open');
    assert.equal(classifyHost('my-app.vercel.app', env), 'open');
    assert.equal(hostRedirect('localhost', '/dashboard', 'accounts', env), null);
  });
  it('sends staff dashboards on the public host to admin, and guardians on admin back', () => {
    assert.equal(classifyHost('www.annoorinternationalschool.com', env), 'public');
    assert.equal(classifyHost('admin.annoorinternationalschool.com', env), 'admin');
    assert.equal(hostRedirect('annoorinternationalschool.com', '/dashboard', 'accounts', env), 'https://admin.annoorinternationalschool.com/dashboard');
    assert.equal(hostRedirect('admin.annoorinternationalschool.com', '/dashboard', 'guardian', env), 'https://annoorinternationalschool.com/dashboard');
    assert.match(loginHostMessage('annoorinternationalschool.com', 'teacher', env) || '', /admin/);
    assert.equal(loginHostMessage('localhost', 'teacher', env), null);
  });
  it('keeps the admin host on the staff login, including case, port, and www', () => {
    assert.equal(classifyHost('ADMIN.annoorinternationalschool.com:443', env), 'admin');
    assert.equal(classifyHost('www.admin.annoorinternationalschool.com.', env), 'admin');
    assert.equal(classifyHost('https://admin.annoorinternationalschool.com/login', env), 'admin');
    assert.equal(classifyHost('www.annoorinternationalschool.com:443', env), 'public');
    assert.equal(hostRedirect('admin.annoorinternationalschool.com', '/', null, env), null);
    assert.equal(hostRedirect('ADMIN.annoorinternationalschool.com:443', '/login', null, env), null);
    assert.equal(hostRedirect('www.admin.annoorinternationalschool.com', '/about', null, env), 'https://annoorinternationalschool.com/about');
    assert.equal(hostRedirect('annoorinternationalschool.com', '/login', null, env), null);
    assert.equal(hostRedirect('www.annoorinternationalschool.com', '/', 'guardian', env), null);
  });
  it('still treats the admin name as admin when the env value has a scheme or points at the public host', () => {
    const messy = {
      publicHost: 'https://www.annoorinternationalschool.com/',
      adminHost: 'https://annoorinternationalschool.com',
    };
    assert.equal(classifyHost('admin.annoorinternationalschool.com', messy), 'admin');
    assert.equal(classifyHost('annoorinternationalschool.com', messy), 'public');
    assert.equal(classifyHost('www.annoorinternationalschool.com', messy), 'public');
  });
});

describe('password reset', () => {
  it('emails a reset for staff and sends guardians and teachers to the office', () => {
    assert.equal(passwordResetMode('admin', 'staff'), 'email');
    assert.equal(passwordResetMode('open', 'staff'), 'email');
    assert.equal(passwordResetMode('admin', 'teacher'), 'office');
    assert.equal(passwordResetMode('public', 'guardian'), 'office');
    assert.equal(passwordResetMode('public', 'staff'), 'office');
  });
});

describe('approval routing', () => {
  it('sends a plain admission to the manager and a discount to the principal', () => {
    assert.equal(admissionApprover({ totalDiscount: 0, discounts: [], tuitionReduction: undefined }), 'manager');
    assert.equal(admissionApprover({ totalDiscount: 500, discounts: [{ itemKey: 'admissionFee', amount: 500, reason: 'x' }] }), 'principal');
    assert.equal(admissionApprover({
      totalDiscount: 0,
      discounts: [],
      tuitionReduction: { standardAmount: 4500, reducedAmount: 4000, reason: 'x', reducedBy: 'a', reducedAt: 't' },
    }), 'principal');
  });
  it('lets the manager approve every collection fee, and keeps discounts with the principal', () => {
    assert.equal(feeKindForCategory('Monthly Tuition'), 'tuition');
    assert.equal(feeKindForCategory('Admission Fee'), 'admission');
    assert.equal(feeKindForCategory('Sports Fee'), 'other');
    assert.equal(feeKindForCategory('Development Fee'), 'other');
    assert.equal(feeKindForCategory('Students Welfare Fee'), 'other');
    assert.equal(feeKindForCategory('Educational Excursions Fee'), 'other');
    assert.equal(feeKindForCategory('Library & Laboratory Fee'), 'other');
    assert.equal(feeKindForCategory('Admission Form'), 'admission');
    assert.equal(feeKindForCategory('Asset Sale'), 'general');
    assert.equal(feeKindForCategory('ইনভেন্টরি বিক্রয়'), 'general');
    assert.equal(feeRecordApprover({ feeKind: 'tuition' }), 'manager');
    assert.equal(feeRecordApprover({ feeKind: 'other' }), 'manager');
    assert.equal(feeRecordApprover({ feeKind: 'admission', hasConcession: true }), 'principal');
    assert.equal(feeRecordApprover({ feeKind: 'other', hasConcession: true }), 'principal');
    assert.equal(feeRecordApprover({ feeKind: 'general' }), 'principal');
    assert.equal(feeRecordApprover({ feeKind: 'other', belowSetPrice: true }), 'principal');
  });
  it('treats principal and managing partner as one level', () => {
    assert.equal(isOwnerLevel('principal'), true);
    assert.equal(isOwnerLevel('managing_partner'), true);
    assert.equal(isOwnerLevel('manager'), false);
    assert.equal(isOwnerLevel('director'), false);
  });
});

describe('sale price and director slots', () => {
  it('treats a price under the set price as a discount', () => {
    assert.equal(isBelowSetPrice(50, 60), true);
    assert.equal(isBelowSetPrice(60, 60), false);
    assert.equal(isBelowSetPrice(70, 60), false);
  });
  it('drops a stale heartbeat and refuses a fifth fresh device', () => {
    const now = 1_000_000;
    const fresh = { a: { heartbeatMs: now - 1000 }, b: { heartbeatMs: now - 60_000 } };
    const stale = { ...fresh, c: { heartbeatMs: now - 11 * 60 * 1000 } };
    const pruned = pruneDevices(stale, now);
    assert.equal('c' in pruned, false);
    assert.equal(canClaimDevice(pruned, 'new', 4), true);
    const full = { a: { heartbeatMs: now }, b: { heartbeatMs: now }, c: { heartbeatMs: now }, d: { heartbeatMs: now } };
    assert.equal(canClaimDevice(full, 'e', 4), false);
    assert.equal(canClaimDevice(full, 'a', 4), true);
  });
});
