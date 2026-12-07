// claims-r4.mjs — round 4's claims (organ 3, differentiation), each naming its control. Written and sealed before the
// run. CLAIMS, verdicts(reading); no reading → every claim PENDING. Pure and total.
const get = (o, ...ks) => { let x = o; for (const k of ks) { try { x = x == null ? undefined : x[k]; } catch { return undefined; } } return x; };
const list = (x) => (Array.isArray(x) ? x : []);
export const BARS = { sameRise: 0.1, roleRight: 750, collapse: 0.9 };
const f3 = (x) => Number(x).toFixed(3);

export const CLAIMS = [
  {
    id: 'D0', name: 'Each cousin ate its own slice',
    bar: 'in every round of the differentiated arm, each cousin\'s recorded memory size is exactly its slice of the kept sums by the slot rule (sum k to cousin i when (k - i) mod 5 is under 2)',
    test(r) {
      const it = list(get(r, 'integrity'));
      if (!it.length || it.some((x) => !get(x, 'ok'))) return { pass: null, result: 'the run has not been made' };
      return { pass: it.every((x) => x.matches === true), result: `${it.filter((x) => x.matches === true).length} of ${it.length} rounds match the rule` };
    },
  },
  {
    id: 'D1', name: 'Differentiated cousins keep their mistakes their own',
    bar: `the share of one mind's held-out mistakes another made too rises by at most ${BARS.sameRise} from the grown minds to the differentiated arm's last round, and ends below the undifferentiated cousins' last round`,
    test(r) {
      const s = get(r, 'same');
      if (!['grown', 'diff', 'agree'].every((k) => get(s, k, 'ok') === true)) return { pass: null, result: 'the run has not been made' };
      return { pass: s.diff.rate - s.grown.rate <= BARS.sameRise && s.diff.rate < s.agree.rate, result: `grown ${f3(s.grown.rate)} → differentiated ${f3(s.diff.rate)}; undifferentiated ${f3(s.agree.rate)}` };
    },
  },
  {
    id: 'D2', name: 'A role grown under its gate passes its check; a mismatched one is never grown',
    bar: `every differentiated cousin gets at least ${BARS.roleRight} of the 1,000 held-out sums right at the last round, and the teratoma guard admits exactly the diet and gate pairs whose diet feeds what the gate checks (refusing stories with either sum gate)`,
    test(r) {
      const m = list(get(r, 'right', 'minds')), gr = list(get(r, 'grid'));
      if (!m.length || !gr.length) return { pass: null, result: 'the run has not been made' };
      const refused = gr.filter((x) => !x.admitted).map((x) => `${x.diet}+${x.gate}`).sort();
      const rightGrid = JSON.stringify(refused) === JSON.stringify(['stories+agreement', 'stories+sum-oracle']) && gr.length === 9;
      return { pass: m.every((x) => x >= BARS.roleRight) && rightGrid, result: `minds right ${m.join(', ')}; refused ${refused.join(', ') || 'none'}` };
    },
  },
  {
    id: 'D3', name: 'The stem reserve makes a role on demand and dissolves it cleanly',
    bar: 'the reserve spins the adder role, serves every pool sum of round 1 with a differentiated mind\'s real replies (checked by the oracle), dissolves it back to exactly its starting state, and refuses a mismatched role without spending anything',
    test(r) {
      const s = get(r, 'stem');
      if (!s || typeof s.spun !== 'boolean') return { pass: null, result: 'the run has not been made' };
      return { pass: s.spun && s.served > 0 && s.dissolved && s.clean && s.refused && s.untouched, result: `spun ${s.spun ? 'yes' : 'no'}, served ${s.served} (${s.passed} right), dissolved ${s.dissolved ? 'cleanly' : 'no'}${s.clean ? '' : ' (NOT clean)'}; mismatched role ${s.refused ? 'refused' : 'ACCEPTED'}${s.untouched ? '' : ' (reserve changed)'}` };
    },
  },
  {
    id: 'D4', name: 'Control: clones collapse, differentiated siblings hold',
    bar: `the clones' last-round share of shared mistakes is at least ${BARS.collapse}, and the differentiated arm's is below it`,
    test(r) {
      const s = get(r, 'same');
      if (!['clones', 'diff'].every((k) => get(s, k, 'ok') === true)) return { pass: null, result: 'the run has not been made' };
      return { pass: s.clones.rate >= BARS.collapse && s.diff.rate < s.clones.rate, result: `clones ${f3(s.clones.rate)} · differentiated ${f3(s.diff.rate)}` };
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
