// judge2.mjs — rule on a second-skill run from its record alone: no model, no clock, no I/O. The pairs are made again
// from the genome's dot (skill2.mjs), every reply is marked by code, every kept set is worked out again from the raw
// votes, and a record that does not say what its own replies say is a broken record, never a result. The marking law
// is word for word the add judge's; only the skill it reads (the distance, not the sum) and the claims' wording differ.
import { problems, right, want, read, form, vote, anchored, signTest, readGenome } from './skill2.mjs';

const isList = Array.isArray;
const ALPHA = 1 / 32;

// mark(g, replies, set) → for each problem, did the reply write the distance the genome's form writes
const mark = (g, replies, set) => set.map((p, i) => right(g, p, isList(replies) ? replies[i] : null));

// formed(g, replies, set) → how many replies are an answer at all, right or wrong: digits up to a newline, and in the
// backwards form exactly as wide as the answer. A loop can lift the score by teaching the form alone; this watches for it.
const formed = (g, replies, set) => set.filter((p, i) => {
  const x = read(isList(replies) ? replies[i] : null);
  return x !== null && (form(g) === 'plain' || x.length === want(g, p).length);
}).length;

// ensemble(g, replyLists, set) → each problem's majority answer over the models (any count), marked
function ensemble(g, lists, set) {
  return set.map((p, i) => { const v = vote(lists.map((l) => (isList(l) ? l[i] : null)), 1); return v.answer !== null && v.answer === want(g, p); });
}

// canon(x) → one text for a value whatever order its keys were written in, so two genomes compare by what they say
const canon = (x) => (isList(x) ? `[${x.map(canon).join(',')}]` : x && typeof x === 'object' ? `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canon(x[k])}`).join(',')}}` : JSON.stringify(x));

// winsLosses(a, b) → where the two differ: a right and b wrong, and the other way
function winsLosses(a, b) {
  let w = 0, l = 0;
  a.forEach((x, i) => { if (x && !b[i]) w++; if (!x && b[i]) l++; });
  return { w, l, p: signTest(w, l) };
}
const sum = (xs) => xs.filter(Boolean).length;

/** measure(record, genome) → everything the claims are judged on, or { ok:false, why } when the record does not read */
export function measure(record, genome) {
  try {
    const gr = readGenome(genome);
    if (!gr.ok) return { ok: false, why: 'the genome does not read: ' + gr.wrong.join('; ') };
    if (!record || record.dot !== genome.dot && !(isList(genome.practiceDots) && genome.practiceDots.includes(record.dot))) return { ok: false, why: 'the record is not for this genome\'s dot or a practice dot' };
    // the record carries the genome it was grown from; a record grown from any other genome is not judged by this one
    if (canon(record.genome) !== canon(genome)) return { ok: false, why: 'the record was grown from another genome' };
    const g = { ...genome, dot: record.dot }, P = problems(g), Q = g.loop.quorum, N = g.loop.cousins, R = g.loop.rounds;
    if (!isList(record.grown) || record.grown.length !== N) return { ok: false, why: `the record holds ${isList(record.grown) ? record.grown.length : 0} grown cousins, not ${N}` };
    const arms = record.arms || {};
    for (const a of g.loop.arms) if (!isList(arms[a]) || arms[a].length !== R) return { ok: false, why: `the arm "${a}" does not hold ${R} rounds` };
    const held = P.heldOut, pool = P.pool;
    // the record's shape: every list of replies is a list, one per model, one reply per problem (a wrong reply is fine; a missing list is not)
    const lists = (x, k, len) => isList(x) && x.length === k && x.every((l) => isList(l) && l.length === len);
    if (!lists(record.grown.map((c) => c && c.heldOut), N, held.length)) return { ok: false, why: 'a grown cousin\'s held-out replies are not one per problem' };
    for (const a of g.loop.arms) {
      const k = a === 'clones' ? 1 : N;
      for (let r = 0; r < R; r++) {
        const rec = arms[a][r];
        if (!lists(rec && rec.heldOut, k, held.length)) return { ok: false, why: `"${a}" round ${r + 1}: the held-out replies are not ${k} list(s) of ${held.length}` };
        if (a !== 'more steps, no new answers' && !lists(rec.pool, k, pool.length)) return { ok: false, why: `"${a}" round ${r + 1}: the pool replies are not ${k} list(s) of ${pool.length}` };
      }
    }
    const base = record.grown.map((c) => mark(g, c.heldOut, held));
    const round0 = ensemble(g, record.grown.map((c) => c.heldOut), held);
    let mismatches = 0, keptRight = 0, keptAll = 0, dropped = 0;
    const out = { ok: true, dot: record.dot, n: held.length, cousins: N, rounds: R, base: base.map(sum), round0: sum(round0),
      formedBase: record.grown.map((c) => formed(g, c.heldOut, held)), arms: {} };
    for (const a of g.loop.arms) {
      const clones = a === 'clones', anchor = a === 'cousins+anchor', fresh = a !== 'more steps, no new answers';
      const per = [];
      for (const rec of arms[a]) {
        const lists = clones ? Array.from({ length: N }, () => (rec.heldOut || [])[0]) : rec.heldOut || [];
        const mine = lists.slice(0, clones ? 1 : N);
        const row = { round: rec.round, perModel: mine.map((l) => sum(mark(g, l, held))), formed: mine.map((l) => formed(g, l, held)), ensemble: ensemble(g, lists, held) };
        if (fresh) {
          const poolLists = clones ? Array.from({ length: N }, () => (rec.pool || [])[0]) : rec.pool || [];
          const kept = [], drop = [];
          pool.forEach((p, i) => {
            const v = vote(poolLists.map((l) => (isList(l) ? l[i] : null)), Q);
            if (!v.kept) return;
            if (anchor && anchored(g, i) && v.answer !== want(g, p)) { drop.push(i); return; }
            kept.push(i);
            if (a === 'cousins') { keptAll++; if (v.answer === want(g, p)) keptRight++; }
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
    return { ok: false, why: 'the record does not read: ' + String(e instanceof Error ? e.message : e) };
  }
}

// ── the claims for skill 2, written before the run that counts. The marking and the sign test are the add judge's,
//    unchanged. The bars are pre-registered here (see skill2/CLAIMS.md for how they were set and why). ──
export const BARS = { bitsPerChar: 1, baseRight: 750, keptPrecision: 0.9, alpha: ALPHA };
export const CLAIMS = [
  { id: 'G1', name: 'It grows from a dot', bar: `every cousin's held-out story text costs at most ${BARS.bitsPerChar.toFixed(1)} bits a character (guessing at random over its characters costs about 6)` },
  { id: 'G2', name: 'It learns the distance from 800 marked problems', bar: `before any teaching itself, every cousin gets at least ${BARS.baseRight} of the 1,000 held-out distances right` },
  { id: 'S1', name: 'It teaches itself', bar: 'after the last round, the cousins together are right on more held-out distances than before the first round, and luck would do that at most 1 time in 32' },
  { id: 'S2', name: 'It is the answers, not the extra training', bar: 'after the last round, the cousins that trained on their own agreed answers beat the cousins that trained just as long on the 800 marked problems alone, and luck would do that at most 1 time in 32' },
  { id: 'S3', name: 'Cousins, not clones', bar: 'after the last round, the cousins beat the clones, and luck would do that at most 1 time in 32' },
  { id: 'S4', name: 'What it keeps is mostly right', bar: `at least ${BARS.keptPrecision * 100}% of the answers the cousins kept, over all rounds, are right` },
  { id: 'S5', name: 'Anyone can check it', bar: 'every kept set, worked out again from the raw replies, is the set the record says: no mismatch' },
];
const fmtP = (p) => (p < 0.0001 ? 'under 1 in 10,000' : `${p.toFixed(4)}`);

/** verdicts(measured) → one verdict per claim; when the record does not read, every claim is not ruled on, with why */
export function verdicts(m) {
  if (!m || m.ok !== true) return CLAIMS.map((c) => ({ ...c, pass: null, result: m && m.why ? m.why : 'no record' }));
  const vs = (x, a, b) => `${a} right on ${x.a} of ${m.n}, ${b} on ${x.b}; it won ${x.w} and lost ${x.l} of the problems where they differed (luck: ${fmtP(x.p)})`;
  const last = (a) => m.arms[a][m.rounds - 1].right;
  const c = m.compare;
  const sv = { ...c.selfVsStart, a: last('cousins'), b: m.round0 }, ss = { ...c.selfVsSteps, a: last('cousins'), b: last('more steps, no new answers') };
  const sc = { ...c.cousinsVsClones, a: last('cousins'), b: last('clones') };
  const won = (x) => x.p <= ALPHA;           // luck at most 1 in 32 already means more wins than losses
  return [
    { ...CLAIMS[0], pass: m.bitsPerChar.every((b) => typeof b === 'number' && b <= BARS.bitsPerChar), result: `bits a character, by cousin: ${m.bitsPerChar.join(', ')}` },
    { ...CLAIMS[1], pass: m.base.every((r) => r >= BARS.baseRight), result: `held-out distances right before teaching itself, by cousin: ${m.base.join(', ')} of ${m.n}` },
    { ...CLAIMS[2], pass: won(sv), result: vs(sv, 'after the last round', 'before the first') },
    { ...CLAIMS[3], pass: won(ss), result: vs(ss, 'on their own agreed answers', 'more steps, no new answers') },
    { ...CLAIMS[4], pass: won(sc), result: vs(sc, 'cousins', 'clones') },
    { ...CLAIMS[5], pass: m.keptAll > 0 && m.keptPrecision >= BARS.keptPrecision, result: `${m.keptRight} of ${m.keptAll} kept answers right (${(m.keptPrecision * 100).toFixed(1)}%)` },
    { ...CLAIMS[6], pass: m.mismatches === 0, result: `${m.mismatches} mismatches` },
  ];
}

export { mark, ensemble, formed, winsLosses, ALPHA };
