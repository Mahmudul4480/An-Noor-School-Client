import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { teachers } from '../src/site/content.ts';

describe('public teachers directory', () => {
  it('lists the published faculty instead of inventing placeholder names', () => {
    assert.ok(teachers.length > 0);
    assert.equal(new Set(teachers.map((teacher) => teacher.name)).size, teachers.length);
  });

  it('only accepts a name, a subject, and an optional portrait under /site/teachers/', () => {
    for (const teacher of teachers) {
      assert.equal(typeof teacher.name, 'string');
      assert.equal(typeof teacher.subject, 'string');
      assert.ok(teacher.name.trim().length > 0);
      assert.ok(teacher.subject.trim().length > 0);
      if (teacher.photo !== undefined) {
        assert.match(teacher.photo, /^\/site\/teachers\/[a-z0-9-]+\.webp$/);
      }
    }
  });
});
