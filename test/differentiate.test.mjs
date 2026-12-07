// differentiate.test.mjs — roles from one genome, and the teratoma guard.
import test from 'node:test';
import assert from 'node:assert/strict';
import D, { DIETS, GATES, HOX, differentiate, grid } from '../kernel/differentiate.mjs';

const g = { dot: 7, skill: { write: 'backwards', max: 9 }, loop: { cousins: 5 } };

test('a role: the genome with its diet, gate and switches; the genome given is never changed', () => {
  const r = differentiate(g, { name: 'adder', diet: 'bootstrap', gate: 'sum-oracle', hox: { memorySlots: 3, write: 'plain' } });
  assert.equal(r.ok, true); assert.equal(r.role.name, 'adder');
  assert.deepEqual(r.role.genome.loop.differentiate, { diet: 'bootstrap', gate: 'sum-oracle', memorySlots: 3 });
  assert.equal(r.role.genome.skill.write, 'plain'); assert.equal(g.skill.write, 'backwards'); assert.equal(g.loop.differentiate, undefined);
  const d = differentiate(g, { diet: 'marked', gate: 'agreement' });
  assert.equal(d.role.name, 'marked+agreement'); assert.equal(d.role.genome.loop.differentiate.memorySlots, 2); assert.equal(d.role.genome.skill, g.skill);
  assert.equal(differentiate(g, { diet: 'stories', gate: 'open' }).ok, true);
  assert.equal(differentiate({}, { diet: 'marked', gate: 'open', hox: { memorySlots: 0 } }).role.genome.loop.differentiate.memorySlots, 0);
  for (const k of ['DIETS', 'GATES', 'HOX', 'differentiate', 'grid']) assert.ok(k in D, k);
  assert.deepEqual(Object.keys(DIETS), ['marked', 'bootstrap', 'stories']); assert.deepEqual(Object.keys(GATES), ['sum-oracle', 'agreement', 'open']); assert.deepEqual(HOX.memorySlots, [0, 1, 2, 3, 4, 5]);
});

test('the teratoma guard: a gate that checks what the diet never feeds is refused', () => {
  assert.deepEqual(differentiate(g, { diet: 'stories', gate: 'sum-oracle' }), { ok: false, why: 'teratoma: the sum-oracle gate checks add, and a stories diet never feeds it' });
  assert.equal(differentiate(g, { diet: 'stories', gate: 'agreement' }).ok, false);
  for (const [spec, why] of [[{ diet: 'soup', gate: 'open' }, /unknown diet/], [{ diet: 'marked', gate: 'vibes' }, /unknown gate/], [{ diet: 'toString', gate: 'open' }, /unknown diet/], [{ diet: 'marked', gate: 'hasOwnProperty' }, /unknown gate/], [{ diet: 'marked', gate: 'open', hox: { write: 'sideways' } }, /write form/], [{ diet: 'marked', gate: 'open', hox: { memorySlots: 6 } }, /memorySlots/]]) assert.match(differentiate(g, spec).why, why);
  assert.equal(differentiate(null, { diet: 'marked', gate: 'open' }).ok, false); assert.equal(differentiate(g, null).ok, false);
  assert.equal(differentiate(g, { diet: 'marked', gate: 'open', hox: 'x' }).ok, true);
  assert.deepEqual(differentiate({}, { diet: 'marked', gate: 'open', hox: { write: 'plain' } }).role.genome.skill, { write: 'plain' });
  assert.deepEqual(differentiate({}, { diet: 'marked', gate: 'open' }).role.genome.loop, { differentiate: { diet: 'marked', gate: 'open', memorySlots: 2 } });
});

test('grid: every diet and gate pair, admitted or refused', () => {
  const gr = grid();
  assert.equal(gr.length, 9);
  assert.deepEqual(gr.filter((x) => !x.admitted).map((x) => `${x.diet}+${x.gate}`), ['stories+sum-oracle', 'stories+agreement']);
});
