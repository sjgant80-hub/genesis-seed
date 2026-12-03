// state.mjs — everything the page says, worked out from what is on file, with no model: the judge's ruling on each
// record, how each cousin grew, the cell's own words, how far each round rewrote the weights, and one sum followed.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { problems, vote, want, plainly, form } from '../kernel/genesis.mjs';
import { measure, verdicts, CLAIMS, BARS } from '../kernel/judge.mjs';
import { check as sealCheck } from './seal.mjs';
import { after, tuning } from './after.mjs';

const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const short = (h) => (typeof h === 'string' ? h.slice(0, 12) : null);

// trace(rec, g) → one held-out sum the cousins got wrong together before the loop and right together after it, picked
// so that its mirror (b + a) is not among the marked sums, which would be a back door to the answer
function trace(rec, g) {
  const all = problems({ ...g, dot: rec.dot }), P = all.heldOut, arm = rec.arms && rec.arms.cousins, last = arm && arm[arm.length - 1];
  if (!last) return null;
  const marked = new Set(all.labelled.map(([a, b]) => `${a}+${b}`));
  for (let i = 0; i < P.length; i++) {
    const p = P[i], truth = want(g, p);
    if (marked.has(`${p[1]}+${p[0]}`)) continue;
    const before = vote(rec.grown.map((c) => c.heldOut[i]), 1).answer, after = vote(last.heldOut.map((l) => l[i]), 1).answer;
    if (before !== truth && after === truth) {
      // shown as a person reads them: a backwards answer turned round (what the model wrote stays in the record)
      const said = (x) => plainly(g, (x || '').split('\n')[0]);
      return { sum: `${p[0]} + ${p[1]}`, truth: plainly(g, truth), before: rec.grown.map((c) => said(c.heldOut[i])), rounds: arm.map((r) => r.heldOut.map((l) => said(l[i]))) };
    }
  }
  return null;
}

function summary(rec, g) {
  const m = measure(rec, g);
  return {
    dot: rec.dot, form: rec.genome && rec.genome.skill ? form(rec.genome) : null, machine: rec.machine || null, seconds: rec.seconds || null, vocab: Array.isArray(rec.vocab) ? rec.vocab.length : null, food: rec.food || null,
    grown: (rec.grown || []).map((c) => ({ cousin: c.cousin, params: c.params, bitsPerChar: c.bitsPerChar, first: c.curve && c.curve[0] ? c.curve[0][1] : null, last: c.curve && c.curve.length ? c.curve[c.curve.length - 1][1] : null, weights: short(c.weights), sample: (c.samples || [])[0] || '' })),
    rewrite: Object.fromEntries(Object.entries(rec.arms || {}).map(([a, rs]) => [a, rs.map((r) => ({ round: r.round, weights: short((r.weights || [])[0]), moved: typeof r.moved === 'number' ? r.moved : null }))])),
    measured: m, verdicts: verdicts(m), trace: m.ok ? trace(rec, g) : null,
  };
}

export function state(root = '.') {
  const g = json(join(root, 'genome.json'));
  const seal = existsSync(join(root, 'SEAL.json')) ? json(join(root, 'SEAL.json')) : null;
  const wrong = seal ? sealCheck(root) : [];
  const dir = join(root, 'data', 'practice');
  const practice = (existsSync(dir) ? readdirSync(dir) : []).filter((d) => existsSync(join(dir, d, 'record.json'))).sort().map((d) => { const r = json(join(dir, d, 'record.json')); return { ...summary(r, r.genome || g), sealedGenome: JSON.stringify(r.genome) === JSON.stringify(g) }; });   // a practice run is judged by the genome it grew from; never counted
  const sp = join(root, 'data', 'runs', String(g.dot), 'record.json');
  const sealedRec = existsSync(sp) ? json(sp) : null;
  const sealed = sealedRec ? summary(sealedRec, g) : null;
  if (sealed && sealed.measured.ok) sealed.after = after(sealedRec, g);   // the questions a careful reader asked; not claims
  // the published grown cousins (the release), and what asking them again gave, when those files are on file
  const wp = join(root, 'data', 'runs', String(g.dot), 'WEIGHTS.json'), ap = join(root, 'data', 'runs', String(g.dot), 'ask.json');
  if (sealed && existsSync(wp)) { const w = json(wp); sealed.weights = { release: w.release, match: w.cells.every((c, i) => c.fingerprint === (sealedRec.grown[i] || {}).weights), cells: w.cells.length }; }
  if (sealed && existsSync(ap)) sealed.asked = json(ap);
  return {
    v: 'genesis-seed/state/1', genome: g, claims: CLAIMS, bars: BARS,
    seal: seal ? { sha256: seal.sha256, sealed: seal.sealed, holds: wrong.length === 0, wrong, pushed: seal.pushed || null } : null,
    practice, sealed, tuning: tuning(root),
    verdicts: sealed ? sealed.verdicts : verdicts({ ok: false, why: seal ? 'the sealed run is not on file yet' : 'not sealed yet: the claims are written, the run that counts has not been made' }),
  };
}
