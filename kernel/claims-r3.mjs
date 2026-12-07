// claims-r3.mjs — round 3's claims: does an external ground on every answer fix what the Sovereign Mind measured on the
// agreement-only gate? Each claim names the control it must beat. Written and sealed before the run.
//   CLAIMS, verdicts(reading)   reading = readRound3(record); no reading → every claim PENDING. Pure and total.
const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
const list = (x) => (Array.isArray(x) ? x : []);
export const BARS = { sameRise: 0.1, fadeShare: 0.25, putRight: 0.25, putRightOver: 0.1, p: 0.05 };
const f3 = (x) => Number(x).toFixed(3);
const pct = (x) => `${(100 * x).toFixed(1)}%`;

export const CLAIMS = [
  {
    id: 'G0', name: 'The grounded gate is the gate that ran',
    bar: 'in every round of the grounded arm, every sum in memory had quorum agreement AND the oracle\'s yes, every such sum is in memory, and every agreed sum the oracle refused is on the record\'s refused list, and nothing else',
    test(r) {
      const it = list(get(r, 'integrity'));
      if (!it.length || it.some((x) => !get(x, 'ok'))) return { pass: null, result: 'the run has not been made' };
      const bad = it.reduce((s, x) => s + x.leaks + x.misses + x.wrongRefusals, 0);
      return { pass: bad === 0, result: `${it.length} rounds: ${it.reduce((s, x) => s + x.leaks, 0)} leaks, ${it.reduce((s, x) => s + x.misses, 0)} misses, ${it.reduce((s, x) => s + x.wrongRefusals, 0)} refusals off the record; the oracle refused ${it.reduce((s, x) => s + x.refused, 0)} agreed sums` };
    },
  },
  {
    id: 'G1', name: 'Diversity holds: the grounded minds\' mistakes stay their own',
    bar: `the share of one mind's held-out mistakes another made too rises by at most ${BARS.sameRise} from the grown minds to the grounded arm's last round, and ends below the agreement-only arm's`,
    test(r) {
      const s = get(r, 'same');
      if (!['grown', 'grounded', 'agree'].every((k) => get(s, k, 'ok') === true)) return { pass: null, result: 'the run has not been made' };
      return { pass: s.grounded.rate - s.grown.rate <= BARS.sameRise && s.grounded.rate < s.agree.rate, result: `grown ${f3(s.grown.rate)} → grounded ${f3(s.grounded.rate)}; agreement-only ${f3(s.agree.rate)}` };
    },
  },
  {
    id: 'G2', name: 'The gate does not fade',
    bar: `in every round the grounded gate keeps out every wrong answer the minds agree on (by construction of the oracle: this half checks the plumbing), and the agreement-only gate in the same run keeps out less than ${BARS.fadeShare * 100}% of wrong answers by the last round (the fade, on a fresh dot)`,
    test(r) {
      const gr = list(get(r, 'filters', 'grounded')), ag = list(get(r, 'filters', 'agree'));
      if (!gr.length || !ag.length || [...gr, ...ag].some((x) => !get(x, 'ok'))) return { pass: null, result: 'the run has not been made' };
      const held = gr.every((x) => x.wrongKept === 0), faded = ag[ag.length - 1].share < BARS.fadeShare;
      return { pass: held && faded, result: `grounded kept out ${gr.map((x) => pct(x.share)).join(', ')} · agreement-only ${ag.map((x) => pct(x.share)).join(', ')}` };
    },
  },
  {
    id: 'G3', name: 'Lock-in breaks: wrong answers get put right',
    bar: `of the pool sums the minds got wrong in round 1, the grounded arm gets at least ${BARS.putRight * 100}% right in the last round, at least ${BARS.putRightOver * 100} points more than the agreement-only arm`,
    test(r) {
      const c = get(r, 'correction');
      if (!Number.isInteger(get(c, 'grounded', 'wrong')) || !Number.isInteger(get(c, 'agree', 'wrong'))) return { pass: null, result: 'the run has not been made' };
      return { pass: c.grounded.wrong > 0 && c.grounded.share >= BARS.putRight && c.grounded.share >= c.agree.share + BARS.putRightOver, result: `grounded ${c.grounded.putRight} of ${c.grounded.wrong} (${pct(c.grounded.share)}) · agreement-only ${c.agree.putRight} of ${c.agree.wrong} (${pct(c.agree.share)})` };
    },
  },
  {
    id: 'G4', name: 'The keystone turns significant: the grounded mesh beats its best member',
    bar: `held-out sums, last round: the grounded minds voting get more right than the best made without the shared memory (plain training's minds alone or voting, mind 0 taught only by itself), one-sided sign test p under ${BARS.p}`,
    test(r) {
      const l = get(r, 'lesion');
      if (get(l, 'ok') !== true) return { pass: null, result: 'the run has not been made' };
      return { pass: l.phi > 0 && l.p < BARS.p, result: `${l.whole} vs ${l.bestCount} (${l.best}): ${l.phi > 0 ? '+' : ''}${l.phi}, won ${l.wins} lost ${l.losses}, p ${l.p.toExponential(1)}` };
    },
  },
  {
    id: 'G5', name: 'It beats both controls',
    bar: `held-out sums, last round, voting: the grounded minds get more right than the agreement-only minds and more than plain training's minds, each one-sided sign test p under ${BARS.p}`,
    test(r) {
      const a = get(r, 'versus', 'agree'), b = get(r, 'versus', 'plain');
      if (get(a, 'ok') !== true || get(b, 'ok') !== true) return { pass: null, result: 'the run has not been made' };
      return { pass: [a, b].every((x) => x.phi > 0 && x.p < BARS.p), result: `vs agreement-only ${a.whole} vs ${a.bestCount} (p ${a.p.toExponential(1)}) · vs plain ${b.whole} vs ${b.bestCount} (p ${b.p.toExponential(1)})` };
    },
  },
];

export function verdicts(reading) {
  return CLAIMS.map((c) => {
    let r;
    try { r = reading ? c.test(reading) : { pass: null, result: 'the run has not been made' }; } catch { r = { pass: null, result: 'the run does not read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass, result: r.result };
  });
}

export default { BARS, CLAIMS, verdicts };
