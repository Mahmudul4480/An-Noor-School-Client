import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ownStaffLookupIds } from '../src/lib/staffLookup.ts';

describe('teacher own staff lookup', () => {
  it('prefers uid, then linked staff ids, then login email, without duplicates', () => {
    assert.deepEqual(
      ownStaffLookupIds({
        uid: 'uid-1',
        email: '01837212912@teacher.annoorinternationalschool.com',
        staffIds: ['emp-9', 'uid-1', undefined, '  '],
      }),
      ['uid-1', 'emp-9', '01837212912@teacher.annoorinternationalschool.com'],
    );
  });

  it('still returns uid when no linked staff id exists', () => {
    assert.deepEqual(ownStaffLookupIds({ uid: 'abc' }), ['abc']);
  });
});
