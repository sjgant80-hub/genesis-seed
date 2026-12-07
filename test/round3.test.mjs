// round3.test.mjs — round 3's reading on the small made-up record, worked again here from its parts.
import test from 'node:test';
import assert from 'node:assert/strict';
import R, { ARMS, correction, readRound3 } from '../kernel/round3.mjs';
import { problems, want, read, vote } from '../kernel/genesis.mjs';
import { oracle } from '../kernel/checker.mjs';
import { audit, filter } from '../kernel/grounded-gate.mjs';
import { sameness } from '../vendor/sovereign-mind/lockin.mjs';
import { lesion, rightOf } from '../vendor/sovereign-mind/phi.mjs';
import { G, make } from './fixtures/r3.mjs';

const held = problems(G).heldOut.map((p) => want(G, p)), poolT = problems(G).pool.map((p) => want(G, p));
const voted = (lists) => lists[0].map((_, k) => vote(lists.map((l) => l[k]), 1).answer);
const readAll = (ls) => ls.map((l) => l.map(read));

test('correction: of the sums wrong in the first round, how many are right in the last', () => {
  assert.deepEqual(correction([[['1', '2', '3', '4'], ['1', '2', '3', '4']], [['1', '9', '7', '5'], ['1', '9', '7', '5']]], ['1', '9', '8', '6']), { wrong: 3, putRight: 1, share: 1 / 3 });
  assert.deepEqual(correction([[['1']], [['5']]], ['1']), { wrong: 0, putRight: 0, share: 0 });
  assert.deepEqual(ARMS, { agree: 'cousins', grounded: 'cousins+anchor', clones: 'clones', plain: 'more steps, no new answers' });
  for (const k of ['ARMS', 'correction', 'readRound3']) assert.ok(k in R, k);
});

test('readRound3: every part, worked again from the record', () => {
  const rec = make(), r = readRound3(rec), o = oracle(G), arms = rec.arms;
  assert.equal(r.v, 'genesis-seed/round3-reading/1'); assert.equal(r.dot, 7);
  assert.deepEqual(r.integrity, arms['cousins+anchor'].map((x) => audit(x, 2, o, 3)));
  assert.deepEqual(r.filters.grounded, arms['cousins+anchor'].map((x) => filter(x, 2, o, 3)));
  assert.deepEqual(r.filters.agree, arms.cousins.map((x) => filter(x, 2, o, 3)));
  assert.deepEqual(r.same.grown, sameness(readAll(rec.grown.map((c) => c.heldOut)), held));
  assert.deepEqual(r.same.grounded, sameness(readAll(arms['cousins+anchor'][1].heldOut), held));
  assert.deepEqual(r.same.agree, sameness(readAll(arms.cousins[1].heldOut), held));
  assert.deepEqual(r.same.plain, sameness(readAll(arms['more steps, no new answers'][1].heldOut), held));
  assert.deepEqual(r.correction.grounded, correction([arms['cousins+anchor'][0].pool, arms['cousins+anchor'][1].pool], poolT));
  assert.deepEqual(r.correction.agree, correction([arms.cousins[0].pool, arms.cousins[1].pool], poolT));
  const whole = rightOf(voted(arms['cousins+anchor'][1].heldOut), held), plain = arms['more steps, no new answers'][1].heldOut;
  assert.deepEqual(r.lesion, lesion(whole, [['plain training, voting', rightOf(voted(plain), held)], ...plain.map((l, i) => [`plain training, mind ${i}`, rightOf(l.map(read), held)]), ['mind 0 taught only by itself', rightOf(arms.clones[1].heldOut[0].map(read), held)]]));
  assert.deepEqual(r.versus.agree, lesion(whole, [['agreement-only gate, voting', rightOf(voted(arms.cousins[1].heldOut), held)]]));
  assert.deepEqual(r.versus.plain, lesion(whole, [['plain training, voting', rightOf(voted(plain), held)]]));
  assert.equal(r.right.grounded, whole.filter(Boolean).length);
  assert.equal(r.right.grown, rightOf(voted(rec.grown.map((c) => c.heldOut)), held).filter(Boolean).length);
  assert.equal(r.right.agree, rightOf(voted(arms.cousins[1].heldOut), held).filter(Boolean).length);
  assert.equal(r.right.plain, rightOf(voted(plain), held).filter(Boolean).length);
  for (const x of r.integrity) assert.deepEqual([x.leaks, x.misses, x.wrongRefusals], [0, 0, 0]);
});

test('readRound3 reads the last round, however many, and the clones\' one list as every mind', () => {
  const three = make({ ...G, loop: { ...G.loop, rounds: 3 } }), r = readRound3(three);
  assert.equal(r.integrity.length, 3); assert.equal(r.filters.agree.length, 3);
  assert.deepEqual(r.same.grounded, sameness(readAll(three.arms['cousins+anchor'][2].heldOut), held));
  const one = make(); one.arms['cousins+anchor'][0].pool = [one.arms['cousins+anchor'][0].pool[0]];
  assert.deepEqual(readRound3(one).correction.grounded, correction([[0, 1, 2].map(() => one.arms['cousins+anchor'][0].pool[0]), one.arms['cousins+anchor'][1].pool], poolT));
});
