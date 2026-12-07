// round3.mjs — read round 3's record: the grounded gate (the cousins+anchor arm with the anchor on every sum) against
// its two controls, the agreement-only gate (the cousins arm) and plain training (the more-steps arm, no new answers).
// The measures are the Sovereign Mind's own instruments (vendored byte for byte): sameness of mistakes, the lesion.
//   readRound3(record) → {
//     integrity  the grounded arm, round by round: every kept sum admitted, every admitted sum kept, every refusal on file
//     filters    for the grounded and agreement-only arms, round by round: of the wrong most-written answers, how many
//                the gate kept out of memory
//     same       the share of one mind's held-out mistakes another made too: grown, and each arm's last round
//     correction for the grounded and agreement-only arms: of the pool sums the minds got wrong in round 1, how many
//                they get right in the last round
//     lesion     the grounded minds voting against the best made without the shared memory: plain training's minds,
//                alone or voting, and mind 0 taught only by itself
//     versus     the grounded minds voting against each control's minds voting, question by question
//     right      held-out sums right, voting: grown, and each arm's last round }
// Pure: the record in, the reading out.
import { problems, want, read, vote } from './genesis.mjs';
import { oracle } from './checker.mjs';
import { audit, filter } from './grounded-gate.mjs';
import { lesion, rightOf } from '../vendor/sovereign-mind/phi.mjs';
import { sameness } from '../vendor/sovereign-mind/lockin.mjs';

export const ARMS = { agree: 'cousins', grounded: 'cousins+anchor', clones: 'clones', plain: 'more steps, no new answers' };
const readAll = (lists) => lists.map((l) => l.map(read));
const voted = (lists) => lists[0].map((_, k) => vote(lists.map((l) => l[k]), 1).answer);
const count = (xs) => xs.filter((x) => x === true).length;

export function correction(pools, truths) {
  const [first, last] = [voted(pools[0]), voted(pools[1])];
  let wrong = 0, putRight = 0;
  first.forEach((a, i) => { if (a === truths[i]) return; wrong++; if (last[i] === truths[i]) putRight++; });
  return { wrong, putRight, share: wrong ? putRight / wrong : 0 };
}

export function readRound3(record) {
  const g = record.genome, q = g.loop.quorum, n = g.loop.cousins, o = oracle(g), P = problems(g);
  const held = P.heldOut.map((p) => want(g, p)), pool = P.pool.map((p) => want(g, p));
  const arm = (k) => record.arms[ARMS[k]], last = arm('grounded').length - 1;
  const lastHeld = (k) => arm(k)[last].heldOut;
  const fullPool = (rec) => (rec.pool.length === 1 ? Array.from({ length: n }, () => rec.pool[0]) : rec.pool);
  const whole = rightOf(voted(lastHeld('grounded')), held);
  const plain = lastHeld('plain');
  const cut = [['plain training, voting', rightOf(voted(plain), held)], ...plain.map((l, i) => [`plain training, mind ${i}`, rightOf(l.map(read), held)]), ['mind 0 taught only by itself', rightOf(lastHeld('clones')[0].map(read), held)]];
  return {
    v: 'genesis-seed/round3-reading/1', dot: record.dot,
    integrity: arm('grounded').map((rec) => audit(rec, q, o, n)),
    filters: { grounded: arm('grounded').map((rec) => filter(rec, q, o, n)), agree: arm('agree').map((rec) => filter(rec, q, o, n)) },
    same: { grown: sameness(readAll(record.grown.map((c) => c.heldOut)), held), grounded: sameness(readAll(lastHeld('grounded')), held), agree: sameness(readAll(lastHeld('agree')), held), plain: sameness(readAll(plain), held) },
    correction: { grounded: correction([fullPool(arm('grounded')[0]), fullPool(arm('grounded')[last])], pool), agree: correction([fullPool(arm('agree')[0]), fullPool(arm('agree')[last])], pool) },
    lesion: lesion(whole, cut),
    versus: { agree: lesion(whole, [['agreement-only gate, voting', rightOf(voted(lastHeld('agree')), held)]]), plain: lesion(whole, [['plain training, voting', rightOf(voted(plain), held)]]) },
    right: { grown: count(rightOf(voted(record.grown.map((c) => c.heldOut)), held)), grounded: count(whole), agree: count(rightOf(voted(lastHeld('agree')), held)), plain: count(rightOf(voted(plain), held)) },
  };
}

export default { ARMS, correction, readRound3 };
