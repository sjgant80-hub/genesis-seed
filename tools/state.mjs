// state.mjs — everything the page says, worked out from what is on file, with no model: the judge's ruling on each
// record, how each cousin grew, the cell's own words, how far each round rewrote the weights, and one sum followed.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { problems, vote, want, plainly, form, right } from '../kernel/genesis.mjs';
import { measure, verdicts, CLAIMS, BARS } from '../kernel/judge.mjs';
import { check as sealCheck } from './seal.mjs';
import { after, tuning } from './after.mjs';
import { rates, checking, gpu } from '../kernel/cost.mjs';
import { readRound3 } from '../kernel/round3.mjs';
import { verdicts as verdicts3 } from '../kernel/claims-r3.mjs';
import { readRound4 } from '../kernel/round4.mjs';
import { verdicts as verdicts4 } from '../kernel/claims-r4.mjs';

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

// brochure(root, sealedRec) → the buyer's costs of checking a claim made this way, by the cost kernel, from the price
// lock and facts on file and the times the records measured; with each figure's source, so the page can cite it
function brochure(root, sealedRec) {
  const lp = join(root, 'data', 'prices.lock.json'), fp = join(root, 'data', 'facts.json');
  if (!existsSync(lp) || !existsSync(fp)) return null;
  const lock = json(lp), facts = json(fp), r = rates(lock);
  const quota = (facts.entries || []).find((e) => e.id === 'kaggle-free-gpu-quota');
  const words = readFileSync(join(root, 'CLAIMS.md'), 'utf8').split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  const t = tuning(root), tuneSeconds = t.runs.reduce((a, x) => a + x.seconds, 0);
  const cite = (id) => { const e = (lock.entries || []).find((x) => x.id === id); return e ? { source: e.source, checked: e.checked || null, quote: e.quote || null } : null; };
  return {
    rates: r, claimsWords: words, check: r.ok ? checking(words, r) : null,
    gpu: quota && sealedRec ? gpu({ run: sealedRec.seconds, tuning: tuneSeconds }, quota.hours) : null,
    quota: quota ? { hours: quota.hours, seen: quota.seen } : null,
    sources: { wage: cite('uk-national-living-wage'), median: cite('ons-ashe-2025-median-hourly'), reading: cite('brysbaert-2019-reading-rate') },
  };
}

// round2(root) → round 2's seal, the drand round it names, and its dot once the number is out; null before its seal
function round2(root) {
  const sp = join(root, 'round2', 'SEAL.json'), bp = join(root, 'round2', 'BEACON.json');
  if (!existsSync(sp)) return null;
  const seal = json(sp), b = existsSync(bp) ? json(bp) : null;
  const out = { sealed: seal.sha256, sealedAt: seal.sealed, round: seal.beacon && seal.beacon.round, due: seal.beacon && seal.beacon.due, dot: b ? b.dot : null, randomness: b ? b.randomness : null, run: null };
  // the run, judged by round 2's own genome: the sealed genome with the beacon's dot
  const rp = join(root, 'data', 'round2', 'record.json'), gp = join(root, 'round2', 'run', 'genome.json');
  if (b && existsSync(rp) && existsSync(gp)) {
    const rec = json(rp), g2 = json(gp), sm = summary(rec, g2);
    out.run = { dot: rec.dot, machine: rec.machine || null, seconds: rec.seconds || null, measured: sm.measured, verdicts: sm.verdicts, after: sm.measured.ok ? after(rec, g2) : null };
  }
  return out;
}

// alone(rec, arm) → how many held-out sums each mind got right by itself in the arm's last round, so the page can say
// plainly when one mind beat its own arm's vote; null when the arm is not in the record
export function alone(rec, arm) {
  const rounds = rec && rec.arms && rec.arms[arm];
  if (!Array.isArray(rounds) || !rounds.length) return null;
  const g = { ...rec.genome, dot: rec.dot }, held = problems(g).heldOut;
  return rounds[rounds.length - 1].heldOut.map((m) => m.filter((x, i) => right(g, held[i], x)).length);
}
// round3(root) → round 3 (the grounded gate): its seal, the drand round, the dot, and its reading and verdicts once
// the record is on file; the claims, pending, before that; null before the claims exist
function round3(root) {
  if (!existsSync(join(root, 'round3', 'CLAIMS.md'))) return null;
  const sp = join(root, 'round3', 'SEAL.json'), bp = join(root, 'round3', 'BEACON.json'), rp = join(root, 'data', 'round3', 'record.json');
  const seal = existsSync(sp) ? json(sp) : null, b = existsSync(bp) ? json(bp) : null;
  const rec = b && existsSync(rp) ? json(rp) : null, reading = rec ? readRound3(rec) : null;
  return {
    sealed: seal ? seal.sha256 : null, sealedAt: seal ? seal.sealed : null, round: seal && seal.beacon ? seal.beacon.round : null, due: seal && seal.beacon ? seal.beacon.due : null,
    dot: b ? b.dot : null, verdicts: verdicts3(reading),
    reading: reading ? { right: reading.right, same: { grown: reading.same.grown.rate, grounded: reading.same.grounded.rate, agree: reading.same.agree.rate, plain: reading.same.plain.rate }, filters: { grounded: reading.filters.grounded.map((f) => f.share), agree: reading.filters.agree.map((f) => f.share) }, correction: reading.correction, lesion: { whole: reading.lesion.whole, best: reading.lesion.best, bestCount: reading.lesion.bestCount, p: reading.lesion.p }, alone: { grounded: alone(rec, 'cousins+anchor'), agree: alone(rec, 'cousins') } } : null,
  };
}

// round4(root) → round 4 (differentiated cousins): seal, drand round, dot, and the reading and verdicts once on file
function round4(root) {
  if (!existsSync(join(root, 'round4', 'CLAIMS.md'))) return null;
  const sp = join(root, 'round4', 'SEAL.json'), bp = join(root, 'round4', 'BEACON.json'), rp = join(root, 'data', 'round4', 'record.json');
  const seal = existsSync(sp) ? json(sp) : null, b = existsSync(bp) ? json(bp) : null;
  const reading = b && existsSync(rp) ? readRound4(json(rp)) : null;
  return {
    sealed: seal ? seal.sha256 : null, sealedAt: seal ? seal.sealed : null, round: seal && seal.beacon ? seal.beacon.round : null,
    dot: b ? b.dot : null, verdicts: verdicts4(reading),
    reading: reading ? { right: reading.right, same: { grown: reading.same.grown.rate, diff: reading.same.diff.rate, agree: reading.same.agree.rate, clones: reading.same.clones.rate, plain: reading.same.plain.rate }, stem: reading.stem } : null,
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
    practice, sealed, tuning: tuning(root), brochure: brochure(root, sealedRec), round2: round2(root), round3: round3(root), round4: round4(root),
    verdicts: sealed ? sealed.verdicts : verdicts({ ok: false, why: seal ? 'the sealed run is not on file yet' : 'not sealed yet: the claims are written, the run that counts has not been made' }),
  };
}
