import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as genesis from '../kernel/genesis.mjs';
import { alone } from '../tools/state.mjs';
import { G, make } from './fixtures/r3.mjs';

test('alone counts each mind by itself, last round, held-out sums', () => {
  assert.deepEqual(alone(make(G, () => false), 'cousins+anchor'), [8, 8, 8], 'nothing wrong: every mind gets all 8');
  assert.deepEqual(alone(make(G, () => true), 'cousins'), [0, 0, 0], 'everything wrong: none right');
  const rec = make(), last = rec.arms['cousins+anchor'][G.loop.rounds - 1], held = genesis.problems(G).heldOut;
  const byHand = last.heldOut.map((m) => m.filter((x, i) => genesis.right(G, held[i], x)).length);
  assert.deepEqual(alone(rec, 'cousins+anchor'), byHand);
  assert.ok(byHand.some((n) => n !== byHand[0]) || byHand[0] !== 8, 'the fixture has mistakes to count');
  assert.equal(alone(rec, 'clones').length, 1, 'the clones are one mind');
});
test('alone refuses what is not there', () => {
  assert.equal(alone(null, 'cousins'), null);
  assert.equal(alone({ arms: {} }, 'cousins'), null);
  assert.equal(alone({ arms: { cousins: [] } }, 'cousins'), null);
});
