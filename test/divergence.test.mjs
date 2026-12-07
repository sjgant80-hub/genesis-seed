// divergence.test.mjs — the slice rule, its overlap, and the audit of a record's slice sizes.
import test from 'node:test';
import assert from 'node:assert/strict';
import V, { eats, slice, overlap, audit } from '../kernel/divergence.mjs';

test('eats and slice: sum k to cousin i when (k - i) mod n is under the slots', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((k) => eats(0, k, 5, 2)), [true, true, false, false, false]);
  assert.deepEqual([0, 1, 2, 3, 4].map((k) => eats(3, k, 5, 2)), [false, false, false, true, true]);
  assert.equal(eats(0, 0, 0, 2), false); assert.equal(eats(0, 0, 2.5, 2), false); assert.equal(eats(0, 0, -5, 2), false); assert.equal(eats(0, 0, 1, 1), true);
  assert.deepEqual(slice([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 1, 5, 2), [1, 2, 6, 7]);
  assert.deepEqual(slice('x', 1, 5, 2), []);
  // every sum is eaten by exactly `slots` cousins
  for (let k = 0; k < 10; k++) assert.equal([0, 1, 2, 3, 4].filter((i) => eats(i, k, 5, 2)).length, 2);
  for (const x of ['eats', 'slice', 'overlap', 'audit']) assert.ok(x in V, x);
});

test('overlap: under one whenever the slots are fewer than the cousins', () => {
  assert.equal(overlap(5, 2), 0.5); assert.equal(overlap(5, 1), 0); assert.equal(overlap(5, 5), 1); assert.equal(overlap(5, 4), 0.75);
  for (const [n, s] of [[5, 0], [5, 6], [5.5, 2], [5, 1.5]]) assert.equal(overlap(n, s), null);
});

test('audit: the recorded sizes against the rule', () => {
  const rec = { kept: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], memory: [4, 4, 4, 4, 4] };
  assert.deepEqual(audit(rec, 5, 2), { ok: true, sizes: [4, 4, 4, 4, 4], recorded: [4, 4, 4, 4, 4], matches: true });
  assert.equal(audit({ ...rec, memory: [4, 4, 4, 4, 3] }, 5, 2).matches, false);
  assert.equal(audit({ ...rec, memory: [4, 4, 4, 4] }, 5, 2).matches, false);
  assert.equal(audit({ kept: [0, 5, 6], memory: [3, 1, 0, 0, 2] }, 5, 2).matches, true);
  for (const bad of [null, { kept: [] }, { memory: [] }, { kept: 'x', memory: [] }]) assert.equal(audit(bad, 5, 2).ok, false);
});

test('the rule here is the rule py/differentiate.py trained with: its smoke run\'s recorded slices, audited', async () => {
  const { readFileSync } = await import('node:fs');
  const r = JSON.parse(readFileSync(new URL('./fixtures/r4-smoke-record.json', import.meta.url), 'utf8'));
  for (const rec of r.arms.differentiated) assert.equal(audit(rec, 5, 2).matches, true);
  assert.ok(r.arms.differentiated[0].memory.reduce((a, b) => a + b, 0) === 2 * r.arms.differentiated[0].kept.length);
});
