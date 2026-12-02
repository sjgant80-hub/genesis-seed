// judge.mjs — rule on a genesis run from its record alone: no model, no clock, no I/O. The sums are made again from
// the genome's dot (genesis.mjs), every reply is marked by code, every kept set is worked out again from the raw
// votes, and a record that does not say what its own replies say is a broken record, never a result.
import { problems, right, vote, anchored, signTest, readGenome } from './genesis.mjs';

const isList = Array.isArray;
const ALPHA = 1 / 32;

// mark(replies, set) → for each problem, did the reply write the sum
const mark = (replies, set) => set.map((p, i) => right(p, isList(replies) ? replies[i] : null));

// ensemble(replyLists, set, quorum1) → each problem's majority answer over the models (any count), marked
function ensemble(lists, set) {
  return set.map((p, i) => { const v = vote(lists.map((l) => (isList(l) ? l[i] : null)), 1); return v.answer !== null && v.answer === String(p[0] + p[1]); });
}

// winsLosses(a, b) → where the two differ: a right and b wrong, and the other way
function winsLosses(a, b) {
  let w = 0, l = 0;
  for (let i = 0; i < a.length; i++) { if (a[i] && !b[i]) w++; if (!a[i] && b[i]) l++; }
  return { w, l, p: signTest(w, l) };
}
const sum = (xs) => xs.filter(Boolean).length;

/** measure(record, genome) → everything the claims are judged on, or { ok:false, why } when the record does not read */
export function measure(record, genome) {
  try {
    const gr = readGenome(genome);
    if (!gr.ok) return { ok: false, why: 'the genome does not read: ' + gr.wrong.join('; ') };
    if (!record || record.dot !== genome.dot && !(isList(genome.practiceDots) && genome.practiceDots.includes(record.dot))) return { ok: false, why: 'the record is not for this genome\'s dot or a practice dot' };
    const g = { ...genome, dot: record.dot }, P = problems(g), Q = g.loop.quorum, N = g.loop.cousins, R = g.loop.rounds;
    if (!isList(record.grown) || record.grown.length !== N) return { ok: false, why: `the record holds ${isList(record.grown) ? record.grown.length : 0} grown cousins, not ${N}` };
    const arms = record.arms || {};
    for (const a of g.loop.arms) if (!isList(arms[a]) || arms[a].length !== R) return { ok: false, why: `the arm "${a}" does not hold ${R} rounds` };
    const held = P.heldOut, pool = P.pool;
    const base = record.grown.map((c) => mark(c.heldOut, held));
    const round0 = ensemble(record.grown.map((c) => c.heldOut), held);
    let mismatches = 0, keptRight = 0, keptAll = 0, dropped = 0;
    const out = { ok: true, dot: record.dot, n: held.length, cousins: N, rounds: R, base: base.map(sum), round0: sum(round0), arms: {} };
    for (const a of g.loop.arms) {
      const clones = a === 'clones', anchor = a === 'cousins+anchor', fresh = a !== 'more steps, no new answers';
      const per = [];
      for (const rec of arms[a]) {
        const lists = clones ? Array.from({ length: N }, () => (rec.heldOut || [])[0]) : rec.heldOut || [];
        const row = { round: rec.round, perModel: lists.slice(0, clones ? 1 : N).map((l) => sum(mark(l, held))), ensemble: ensemble(lists, held) };
        if (fresh) {
          const poolLists = clones ? Array.from({ length: N }, () => (rec.pool || [])[0]) : rec.pool || [];
          const kept = [], drop = [];
          pool.forEach((p, i) => {
            const v = vote(poolLists.map((l) => (isList(l) ? l[i] : null)), Q);
            if (!v.kept) return;
            if (anchor && anchored(g, i) && v.answer !== String(p[0] + p[1])) { drop.push(i); return; }
            kept.push(i);
            if (a === 'cousins') { keptAll++; if (v.answer === String(p[0] + p[1])) keptRight++; }
          });
          const same = (x, y) => isList(y) && x.length === y.length && x.every((v, k) => v === y[k]);
          if (!same(kept, rec.kept)) mismatches++;
          if (anchor && !same(drop, rec.droppedByAnchor)) mismatches++;
          if (anchor) dropped += drop.length;
          row.kept = kept.length; row.dropped = drop.length;
        }
        row.right = sum(row.ensemble);
        per.push(row);
      }
      out.arms[a] = per;
    }
    const last = (a) => out.arms[a][R - 1].ensemble;
    out.compare = {
      selfVsStart: winsLosses(last('cousins'), round0),
      selfVsSteps: winsLosses(last('cousins'), last('more steps, no new answers')),
      cousinsVsClones: winsLosses(last('cousins'), last('clones')),
      anchorVsNone: winsLosses(last('cousins+anchor'), last('cousins')),
    };
    out.keptPrecision = keptAll ? keptRight / keptAll : 0; out.keptAll = keptAll; out.keptRight = keptRight;
    out.dropped = dropped; out.mismatches = mismatches;
    out.bitsPerChar = record.grown.map((c) => c.bitsPerChar);
    for (const a of g.loop.arms) for (const r of out.arms[a]) delete r.ensemble;
    return out;
  } catch (e) {
    return { ok: false, why: 'the record does not read: ' + String(e && e.message ? e.message : e) };
  }
}

export { mark, ensemble, winsLosses, ALPHA };
