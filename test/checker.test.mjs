// checker.test.mjs — the oracle answers the grounding slice and refuses the test slice.
import test from 'node:test';
import assert from 'node:assert/strict';
import C, { GROUNDING, oracle } from '../kernel/checker.mjs';
import { problems, want } from '../kernel/genesis.mjs';
import { G } from './fixtures/r3.mjs';

test('oracle: code\'s answer for every pool sum, and nothing for the held-out test', () => {
  const o = oracle(G), pool = problems(G).pool;
  assert.equal(o.size, 12); assert.equal(GROUNDING, 'pool'); assert.ok('oracle' in C && 'GROUNDING' in C);
  pool.forEach((p, i) => assert.equal(o.answer('pool', i), want(G, p)));
  for (const [s, i] of [['heldOut', 0], ['labelled', 0], ['pool', -1], ['pool', 12], ['pool', 1.5], ['pool', '1']]) assert.equal(o.answer(s, i), null, `${s} ${i}`);
  assert.equal(o.answer('pool', 11), want(G, pool[11]));
});

test('check: right, wrong, or not allowed to say', () => {
  const o = oracle(G), a = o.answer('pool', 3);
  assert.equal(o.check('pool', 3, `${a}\n`), true);
  assert.equal(o.check('pool', 3, `${a}`), true);
  assert.equal(o.check('pool', 3, '99\n'), a === '99' ? true : false);
  assert.equal(o.check('pool', 3, 'x'), false);
  assert.equal(o.check('heldOut', 3, `${a}\n`), null);
  assert.equal(o.check('pool', 99, `${a}\n`), null);
});
