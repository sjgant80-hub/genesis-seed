// round4.mjs — read round 4's record: the differentiated arm against the undifferentiated cousins, the clones and plain
// training, with the Sovereign Mind's sameness; the slice rule audited; the role grid; the stem reserve run once on a
// differentiated mind's real replies, checked by the oracle on the grounding slice.
//   readRound4(record) → { integrity, same, right, grid, stem }
// Pure: the record in, the reading out.
import { problems, want, read, vote } from './genesis.mjs';
import { oracle } from './checker.mjs';
import { audit } from './divergence.mjs';
import { grid } from './differentiate.mjs';
import { reserve, spin, serve, dissolve, clean } from './stem.mjs';
import { sameness } from '../vendor/sovereign-mind/lockin.mjs';

export const ARMS = { agree: 'cousins', diff: 'differentiated', clones: 'clones', plain: 'more steps, no new answers' };
const readAll = (lists) => lists.map((l) => l.map(read));
const voteRight = (lists, truths) => lists[0].filter((_, k) => { const v = vote(lists.map((l) => l[k]), 1).answer; return v !== null && v === truths[k]; }).length;

export function readRound4(record) {
  const g = record.genome, n = g.loop.cousins, slots = (g.loop.differentiate || {}).memorySlots, o = oracle(g);
  const held = problems(g).heldOut.map((p) => want(g, p)), arm = (k) => record.arms[ARMS[k]], last = arm('diff').length - 1;
  const lastHeld = (k) => { const h = arm(k)[last].heldOut; return h.length === 1 ? Array.from({ length: n }, () => h[0]) : h; };
  const same = { grown: sameness(readAll(record.grown.map((c) => c.heldOut)), held), agree: sameness(readAll(lastHeld('agree')), held), diff: sameness(readAll(lastHeld('diff')), held), clones: sameness(readAll(lastHeld('clones')), held), plain: sameness(readAll(lastHeld('plain')), held) };
  const right = { minds: lastHeld('diff').map((l) => l.filter((x, k) => read(x) === held[k]).length), diff: voteRight(lastHeld('diff'), held), agree: voteRight(lastHeld('agree'), held), plain: voteRight(lastHeld('plain'), held), grown: voteRight(record.grown.map((c) => c.heldOut), held) };
  const start = reserve(1), adder = { name: 'adder', diet: 'bootstrap', gate: 'sum-oracle', hox: { memorySlots: slots } };
  const s1 = spin(start, g, adder), s2 = s1.ok ? serve(s1.res, 'adder', arm('diff')[0].pool[0], (i, a) => o.check('pool', i, a)) : { ok: false, res: start };
  const s3 = s2.ok ? dissolve(s2.res, 'adder') : { ok: false, res: start, ledger: null };
  const bad = spin(start, g, { name: 'teratoma', diet: 'stories', gate: 'sum-oracle' });
  return {
    v: 'genesis-seed/round4-reading/1', dot: record.dot,
    integrity: arm('diff').map((rec) => audit(rec, n, slots)),
    same, right, grid: grid(),
    stem: { spun: s1.ok, served: s2.ok ? s2.served : 0, passed: s2.ok ? s2.passed : 0, dissolved: s3.ok, clean: clean(start, s3.res), refused: !bad.ok, refusedWhy: bad.why || '', untouched: clean(start, bad.res) },
  };
}

export default { ARMS, readRound4 };
