import test from 'node:test';
import assert from 'node:assert';
import { safeNext } from '../src/services/nav.js';

test('safeNext keeps in-app paths and refuses anything that could leave the site', () => {
  assert.strictEqual(safeNext('/book?type=car&to=Patna'), '/book?type=car&to=Patna');
  for (const bad of ['//evil.com', '/\\evil.com', '\\\\evil.com', 'https://evil.com', 'javascript:alert(1)', '', null, undefined, 5, '/login', '/register?next=/x']) {
    assert.strictEqual(safeNext(bad), null, String(bad));
  }
});
