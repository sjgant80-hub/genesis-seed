// r3.mjs — a small made-up record shaped like a round-3 run (grounded anchor arm), built with the real law. Not a real run.
import * as genesis from '../../kernel/genesis.mjs';

export const G = { v: 'genesis-seed/1', dot: 7, practiceDots: [], skill: { kind: 'add', max: 9, write: 'backwards', labelled: 10, pool: 12, heldOut: 8 }, loop: { cousins: 3, quorum: 2, rounds: 2, steps: 1, anchor: 1, arms: ['cousins', 'clones', 'cousins+anchor', 'more steps, no new answers'] } };

// mind i is wrong on question k in round r when wrong(i, k, r); on every third question a wrong mind writes the
// SAME wrong answer as the others (a shared mistake the agreement gate lets in and the grounded gate refuses)
export function make(g = G, wrong = (i, k, r) => (k % 3 === 0 ? i !== 2 && (k + r) % 2 === 0 : (i + k + r) % 4 === 0)) {
  const p = genesis.problems(g), want = (x) => genesis.want(g, x);
  const bad = (i, k, x) => String((Number(want(x)) + 1 + (k % 3 === 0 ? 0 : i)) % 100).padStart(2, '0');
  const reply = (i, k, r, x) => `${wrong(i, k, r) ? bad(i, k, x) : want(x)}\n`;
  const n = g.loop.cousins, q = g.loop.quorum;
  const grown = Array.from({ length: n }, (_, i) => ({ cousin: i, heldOut: p.heldOut.map((x, k) => reply(i, k, 0, x)) }));
  const arm = (minds, grounded, shift) => Array.from({ length: g.loop.rounds }, (_, j) => {
    const r = j + 1, pool = Array.from({ length: minds }, (_, i) => p.pool.map((x, k) => reply(i, k, r + shift, x)));
    const full = minds === 1 ? Array.from({ length: n }, () => pool[0]) : pool;
    const kept = [], dropped = [];
    p.pool.forEach((x, k) => { const v = genesis.vote(full.map((l) => l[k]), q); if (!v.kept) return; if (grounded && v.answer !== want(x)) { dropped.push(k); return; } kept.push(k); });
    return { round: r, pool, kept, droppedByAnchor: dropped, heldOut: Array.from({ length: minds }, (_, i) => p.heldOut.map((x, k) => reply(i, k, r + shift + 10, x))) };
  });
  const more = Array.from({ length: g.loop.rounds }, (_, j) => ({ round: j + 1, heldOut: Array.from({ length: n }, (_, i) => p.heldOut.map((x, k) => reply(i, k, j + 30, x))) }));
  return { dot: g.dot, genome: g, grown, arms: { cousins: arm(n, false, 0), clones: arm(1, false, 0), 'cousins+anchor': arm(n, true, 5), 'more steps, no new answers': more } };
}
