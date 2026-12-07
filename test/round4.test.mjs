// round4.test.mjs — round 4's reading on the small made-up record, worked again here from its parts.
import test from 'node:test';
import assert from 'node:assert/strict';
import R, { ARMS, readRound4 } from '../kernel/round4.mjs';
import { problems, want, read } from '../kernel/genesis.mjs';
import { oracle } from '../kernel/checker.mjs';
import { audit } from '../kernel/divergence.mjs';
import { grid } from '../kernel/differentiate.mjs';
import { sameness } from '../vendor/sovereign-mind/lockin.mjs';
import { G, make } from './fixtures/r4.mjs';

const held = problems(G).heldOut.map((p) => want(G, p));
const readAll = (ls) => ls.map((l) => l.map(read));

test('readRound4: every part, worked again', () => {
  const rec = make(), r = readRound4(rec), o = oracle(G);
  assert.deepEqual(ARMS, { agree: 'cousins', diff: 'differentiated', clones: 'clones', plain: 'more steps, no new answers' });
  assert.ok('readRound4' in R);
  assert.equal(r.v, 'genesis-seed/round4-reading/1'); assert.equal(r.dot, 7);
  assert.deepEqual(r.integrity, rec.arms.differentiated.map((x) => audit(x, 3, 2)));
  for (const x of r.integrity) assert.equal(x.matches, true);
  assert.deepEqual(r.same.grown, sameness(readAll(rec.grown.map((c) => c.heldOut)), held));
  assert.deepEqual(r.same.diff, sameness(readAll(rec.arms.differentiated[1].heldOut), held));
  assert.deepEqual(r.same.agree, sameness(readAll(rec.arms.cousins[1].heldOut), held));
  assert.deepEqual(r.same.clones, sameness(readAll([0, 1, 2].map(() => rec.arms.clones[1].heldOut[0])), held));
  assert.deepEqual(r.same.plain, sameness(readAll(rec.arms['more steps, no new answers'][1].heldOut), held));
  assert.deepEqual(r.right.minds, rec.arms.differentiated[1].heldOut.map((l) => l.filter((x, k) => read(x) === held[k]).length));
  assert.deepEqual(r.grid, grid());
  const pool = rec.arms.differentiated[0].pool[0], served = pool.filter((x, i) => o.check('pool', i, x) !== null).length, passed = pool.filter((x, i) => o.check('pool', i, x) === true).length;
  assert.deepEqual(r.stem, { spun: true, served, passed, dissolved: true, clean: true, refused: true, refusedWhy: 'teratoma: the sum-oracle gate checks add, and a stories diet never feeds it', untouched: true });
  const vr = (lists) => lists[0].filter((_, k) => { const n = new Map(); for (const l of lists) { const x = read(l[k]); if (x !== null) n.set(x, (n.get(x) || 0) + 1); } let a = null, c = 0; for (const [x, m] of n) if (m > c) { a = x; c = m; } return a !== null && a === held[k]; }).length;
  assert.equal(r.right.diff, vr(rec.arms.differentiated[1].heldOut)); assert.equal(r.right.agree, vr(rec.arms.cousins[1].heldOut));
  assert.equal(r.right.plain, vr(rec.arms['more steps, no new answers'][1].heldOut)); assert.equal(r.right.grown, vr(rec.grown.map((c) => c.heldOut)));
  const silent = make(); silent.arms.cousins[1].heldOut = silent.arms.cousins[1].heldOut.map((l) => l.map(() => 'x'));
  assert.equal(readRound4(silent).right.agree, 0);
});

test('readRound4 reads the last round, however many', () => {
  const g3 = { ...G, loop: { ...G.loop, rounds: 3 } }, rec = make(g3), r = readRound4(rec);
  assert.equal(r.integrity.length, 3);
  assert.deepEqual(r.same.diff, sameness(readAll(rec.arms.differentiated[2].heldOut), held));
  const noSlots = make({ ...G, loop: { ...G.loop, differentiate: { diet: 'bootstrap', memorySlots: 7 } } });
  assert.equal(readRound4(noSlots).stem.spun, false);
  assert.equal(readRound4(noSlots).stem.served, 0);
  assert.equal(readRound4(noSlots).stem.dissolved, false);
});
