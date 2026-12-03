// judge.test.mjs — the judge on MADE-UP records (they never leave this file): one where the cousins learn, one where
// they do not, and records that were changed after the run. Nothing here is evidence of anything about real models.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { problems, hash32, vote, anchored, want } from '../kernel/genesis.mjs';
import { measure, verdicts, CLAIMS, BARS, winsLosses, ensemble, mark, formed } from '../kernel/judge.mjs';

const G0 = JSON.parse(readFileSync(new URL('../genome.json', import.meta.url), 'utf8'));
const G = { ...G0, skill: { ...G0.skill, max: 19, labelled: 40, pool: 200, heldOut: 120 }, loop: { ...G0.loop, rounds: 3 } };
const ARMS = G.loop.arms;

// a made-up model: right on a problem when its hash falls under its skill (out of 100), else it writes a wrong sum
const wrongOf = (p, k) => want(G, [p[0], p[1] + 1 + k]);   // a well-formed answer to a nearby sum: wrong, and written the right way
const say = (who, round, p, skill) => (hash32(`${who}|${round}|${p[0]}+${p[1]}`) % 100 < skill ? `${want(G, p)}\n` : `${wrongOf(p, hash32(`w${who}${p}`) % 3)}\n`);
function madeUp({ learn = true, dot = G.dot } = {}) {
  const g = { ...G, dot }, P = problems(g), N = g.loop.cousins;
  const skill = (arm, m, r) => (arm === 'clones' ? 40 - 5 * r : arm === 'more steps, no new answers' ? 40 + r : learn ? 40 + 15 * r : 40) + (arm === 'clones' ? 0 : m);
  const grown = Array.from({ length: N }, (_, m) => ({ cousin: m, bitsPerChar: 0.95 + m / 100, heldOut: P.heldOut.map((p) => say(`c${m}`, 0, p, skill('cousins', m, 0))) }));
  const arms = {};
  for (const arm of ARMS) {
    const clones = arm === 'clones', fresh = arm !== 'more steps, no new answers';
    arms[arm] = [];
    for (let r = 1; r <= g.loop.rounds; r++) {
      const who = (m) => (clones ? 'k' : `${arm}${m}`);
      const rec = { round: r, heldOut: (clones ? [0] : [...Array(N).keys()]).map((m) => P.heldOut.map((p) => say(who(m), r, p, skill(arm, m, r)))) };
      if (fresh) {
        rec.pool = (clones ? [0] : [...Array(N).keys()]).map((m) => P.pool.map((p) => say(who(m), `p${r}`, p, skill(arm, m, r))));
        const lists = clones ? Array(N).fill(rec.pool[0]) : rec.pool;
        rec.kept = []; rec.droppedByAnchor = [];
        P.pool.forEach((p, i) => {
          const v = vote(lists.map((l) => l[i]), g.loop.quorum);
          if (!v.kept) return;
          if (arm === 'cousins+anchor' && anchored(g, i) && v.answer !== want(g, p)) { rec.droppedByAnchor.push(i); return; }
          rec.kept.push(i);
        });
      }
      arms[arm].push(rec);
    }
  }
  return { v: 'genesis-seed/record/1', dot, genome: G, grown, arms };
}

test('the judge recounts a made-up record exactly as a plain recount does', () => {
  const rec = madeUp(), m = measure(rec, G), P = problems(G);
  assert.equal(m.ok, true, m.why);
  assert.deepEqual([m.n, m.cousins, m.rounds, m.mismatches], [120, 5, 3, 0]);
  const plain = (l) => P.heldOut.filter((p, i) => l[i] === `${want(G, p)}\n`).length;
  assert.deepEqual(m.base, rec.grown.map((c) => plain(c.heldOut)));
  assert.deepEqual(m.arms.cousins[2].perModel, rec.arms.cousins[2].heldOut.map(plain));
  assert.deepEqual(m.arms.clones[0].perModel, [plain(rec.arms.clones[0].heldOut[0])], 'clones are one mind');
  assert.equal(m.arms.cousins[0].kept, rec.arms.cousins[0].kept.length);
  assert.equal(m.arms['cousins+anchor'][1].dropped, rec.arms['cousins+anchor'][1].droppedByAnchor.length);
  assert.equal(m.arms['more steps, no new answers'][0].kept, undefined, 'the control writes no answers of its own');
  const kr = rec.arms.cousins.reduce((t, r) => t + r.kept.filter((i) => { const p = P.pool[i]; return vote(r.pool.map((l) => l[i]), 4).answer === want(G, p); }).length, 0);
  assert.equal(m.keptRight, kr); assert.equal(m.keptAll, rec.arms.cousins.reduce((t, r) => t + r.kept.length, 0));
  assert.deepEqual(m.bitsPerChar, [0.95, 0.96, 0.97, 0.98, 0.99]);
  assert.deepEqual(m.formedBase, [120, 120, 120, 120, 120], 'every made-up reply is an answer');
  // break the form of some replies: cousin 1 runs on into words on every third sum; the clones' last round, every second
  const rough = madeUp();
  rough.grown[1].heldOut = rough.grown[1].heldOut.map((r, i) => (i % 3 === 0 ? 'was a' : r));
  rough.arms.clones[2].heldOut[0] = rough.arms.clones[2].heldOut[0].map((r, i) => (i % 2 === 0 ? r.slice(0, 1) + '\n' : r));
  const mr = measure(rough, G);
  assert.deepEqual(mr.formedBase, [120, 80, 120, 120, 120]);
  assert.deepEqual(mr.arms.clones[2].formed, [60]); assert.deepEqual(mr.arms.cousins[0].formed, [120, 120, 120, 120, 120]);
});

test('an estate that learns passes the self-teaching claims; one that does not fails them, in red', () => {
  const up = verdicts(measure(madeUp(), G)), flat = verdicts(measure(madeUp({ learn: false }), G));
  const by = (vs) => Object.fromEntries(vs.map((v) => [v.id, v.pass]));
  assert.deepEqual(up.map((v) => v.id), CLAIMS.map((c) => c.id));
  assert.equal(by(up).S1, true); assert.equal(by(up).S2, true); assert.equal(by(up).S3, true); assert.equal(by(up).S5, true); assert.equal(by(up).G1, true);
  assert.equal(by(flat).S1, false); assert.equal(by(flat).S2, false);
  assert.match(up.find((v) => v.id === 'S3').result, /^cousins right on \d+ of 120, clones on \d+; it won \d+ and lost \d+ of the sums where they differed \(luck: /);
  assert.equal(up.find((v) => v.id === 'S5').result, '0 mismatches');
  assert.match(up.find((v) => v.id === 'G2').result, /^held-out sums right before teaching itself, by cousin: \d+, \d+, \d+, \d+, \d+ of 120$/);
});

test('a kept set changed after the run is a mismatch, and S5 fails', () => {
  const rec = madeUp(); rec.arms.cousins[1].kept = rec.arms.cousins[1].kept.slice(1);
  const m = measure(rec, G); assert.equal(m.mismatches, 1);
  assert.equal(verdicts(m).find((v) => v.id === 'S5').pass, false);
  const r2 = madeUp(); r2.arms['cousins+anchor'][0].droppedByAnchor = [...r2.arms['cousins+anchor'][0].droppedByAnchor, 0];
  assert.equal(measure(r2, G).mismatches, 1, 'a changed anchor list is a mismatch too');
  const r3 = madeUp(); r3.arms['cousins+anchor'][0].kept = [];
  assert.equal(measure(r3, G).mismatches, r3.arms['cousins+anchor'][0].kept.length === 0 && madeUp().arms['cousins+anchor'][0].kept.length > 0 ? 1 : 0);
});

test('a record that does not read is never a result: every claim says why', () => {
  const cases = [[null, 'the record is not for this genome'], [{ ...madeUp(), dot: 999 }, 'practice dot'], [{ ...madeUp(), grown: [] }, 'holds 0 grown cousins, not 5'], [{ ...madeUp(), arms: {} }, 'does not hold 3 rounds'], [{ ...madeUp(), genome: undefined }, 'grown from another genome'],
    [{ ...madeUp(), genome: { ...G, skill: { ...G.skill, write: 'plain' } } }, 'grown from another genome'], [{ ...madeUp(), genome: { ...G, loop: { ...G.loop, arms: [...G.loop.arms].reverse() } } }, 'grown from another genome']];
  for (const [rec, why] of cases) { const m = measure(rec, G); assert.equal(m.ok, false); assert.ok(m.why.includes(why), m.why); assert.ok(verdicts(m).every((v) => v.pass === null && v.result === m.why)); }
  assert.equal(measure(madeUp(), { ...G, loop: { ...G.loop, quorum: 9 } }).ok, false, 'a genome that does not read');
  const turned = Object.fromEntries(Object.entries(G).reverse().map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse()) : v]));
  assert.equal(measure({ ...madeUp(), genome: turned }, G).ok, true, 'the same genome with its keys in another order is the same genome');
  const bad = madeUp(); bad.arms.cousins[0].heldOut = 'garbage';
  assert.equal(measure(bad, G).why, '"cousins" round 1: the held-out replies are not 5 list(s) of 120');
  const shortPool = madeUp(); shortPool.arms.clones[1].pool = [shortPool.arms.clones[1].pool[0].slice(1)];
  assert.equal(measure(shortPool, G).why, '"clones" round 2: the pool replies are not 1 list(s) of 200');
  const noRound = madeUp(); noRound.arms['cousins+anchor'][0] = null;
  assert.equal(measure(noRound, G).why, '"cousins+anchor" round 1: the held-out replies are not 5 list(s) of 120');
  const worse = madeUp(); worse.grown[0] = null;
  assert.equal(measure(worse, G).why, 'a grown cousin\'s held-out replies are not one per sum');
  const junk = madeUp(); junk.arms.cousins[0].heldOut[2] = junk.arms.cousins[0].heldOut[2].map(() => 'xx');
  const mj = measure(junk, G);
  assert.equal(mj.ok, true, 'garbage inside a well-formed list is wrong answers, not a broken record');
  assert.equal(mj.arms.cousins[0].perModel[2], 0);
  const control = madeUp(); delete control.arms['more steps, no new answers'][0].pool;
  assert.equal(measure(control, G).ok, true, 'the control has no pool replies and needs none');
  const brk = madeUp(); brk.grown = { length: 5 };
  assert.match(measure(brk, G).why, /holds 0 grown cousins|does not read/);
  assert.ok(verdicts(undefined).every((v) => v.pass === null && v.result === 'no record'));
  assert.equal(measure(madeUp({ dot: 101 }), G).ok, true, 'a practice dot reads');
});

test('every pass mark is pinned at its edge', () => {
  const base = { ok: true, n: 1000, rounds: 1, base: [750, 750, 750, 750, 750], round0: 100, bitsPerChar: [1, 1, 1, 1, 1], keptAll: 10, keptRight: 9, keptPrecision: 0.9, mismatches: 0,
    arms: { cousins: [{ right: 105 }], clones: [{ right: 100 }], 'cousins+anchor': [{ right: 105 }], 'more steps, no new answers': [{ right: 100 }] },
    compare: { selfVsStart: { w: 5, l: 0, p: 1 / 32 }, selfVsSteps: { w: 5, l: 0, p: 1 / 32 }, cousinsVsClones: { w: 6, l: 1, p: 0.0001 }, anchorVsNone: { w: 0, l: 0, p: 1 } } };
  const pass = (m) => Object.fromEntries(verdicts(m).map((v) => [v.id, v.pass]));
  assert.deepEqual(pass(base), { G1: true, G2: true, S1: true, S2: true, S3: true, S4: true, S5: true }, 'exactly at every bar passes');
  assert.equal(pass({ ...base, bitsPerChar: [1.0001, 0.9, 0.9, 0.9, 0.9] }).G1, false);
  assert.equal(pass({ ...base, bitsPerChar: [null, 0.9, 0.9, 0.9, 0.9] }).G1, false, 'a missing number is not under the bar');
  assert.equal(pass({ ...base, base: [749, 800, 800, 800, 800] }).G2, false);
  assert.equal(pass({ ...base, compare: { ...base.compare, selfVsStart: { w: 4, l: 0, p: 1 / 16 } } }).S1, false);
  assert.equal(pass({ ...base, keptPrecision: 0.8999 }).S4, false);
  assert.equal(pass({ ...base, keptAll: 0, keptRight: 0, keptPrecision: 0.95 }).S4, false, 'keeping nothing is not keeping right answers');
  assert.equal(pass({ ...base, mismatches: 1 }).S5, false);
  assert.match(verdicts(base).find((v) => v.id === 'S3').result, /\(luck: 0\.0001\)$/, '1 in 10,000 exactly is written as a number');
  assert.match(verdicts({ ...base, compare: { ...base.compare, cousinsVsClones: { w: 20, l: 0, p: 0.00009 } } }).find((v) => v.id === 'S3').result, /\(luck: under 1 in 10,000\)$/);
  assert.equal(verdicts(base).find((v) => v.id === 'S1').result, 'after the last round right on 105 of 1000, before the first on 100; it won 5 and lost 0 of the sums where they differed (luck: 0.0313)');
  assert.equal(verdicts(base).find((v) => v.id === 'G1').result, 'bits a character, by cousin: 1, 1, 1, 1, 1');
  assert.equal(verdicts(base).find((v) => v.id === 'S4').result, '9 of 10 kept answers right (90.0%)');
  assert.match(measure({ dot: G.dot, genome: G, grown: Array(5).fill({ heldOut: [] }), arms: { cousins: [], clones: [], 'cousins+anchor': [], 'more steps, no new answers': [] } }, G).why, /does not hold 3 rounds/);
  const thrower = { dot: G.dot, genome: G, get grown() { throw 'plain'; } };
  assert.equal(measure(thrower, G).why, 'the record does not read: plain', 'a thrown non-error is still said');
});

test('the helpers: marking, the combined answer, wins and losses', () => {
  const P = [[1, 2], [3, 4], [5, 5]];
  const PL = { ...G, skill: { ...G.skill, write: 'plain' } };
  assert.deepEqual(mark(PL, ['3', '8\n', 'x'], P), [true, false, false]);
  assert.deepEqual(mark(PL, 'nope', P), [false, false, false]);
  assert.deepEqual(ensemble(PL, [['3', '7', '9'], ['3', '6', '10'], ['4', '6', '10']], P), [true, false, true]);
  assert.deepEqual(ensemble(PL, [['3'], 'x'], [[1, 2]]), [true]);
  assert.deepEqual(mark(G, ['30', '70\n', '3'], P), [true, true, false], 'backwards, padded to the widest sum (38: two digits)');
  assert.deepEqual(ensemble(G, [['30', '3'], ['30', '01']], [[1, 2], [5, 5]]), [true, false], 'the combined answer is marked in the genome\'s form (a 1-1 tie goes to the first model\'s "3")');
  assert.deepEqual(ensemble(G, [['30', '01'], ['3', '01']], [[1, 2], [5, 5]]), [true, true]);
  // formed: an answer at all, right or wrong. Backwards (max 19, answers two wide): '30' and '99' are answers, '3',
  // '123', '4a' and a missing reply are not. Plain: any digits up to a newline are an answer, whatever their width.
  assert.equal(formed(G, ['30', '99\n', '3', '123', '4a', null], [[1, 2], [3, 4], [5, 5], [1, 1], [2, 2], [0, 0]]), 2);
  assert.equal(formed(PL, ['3', '123', '4a', '07\n'], [[1, 2], [3, 4], [5, 5], [1, 1]]), 3);
  assert.equal(formed(G, 'nope', [[1, 2]]), 0);
  assert.deepEqual(winsLosses([true, true, false, false], [false, true, true, false]), { w: 1, l: 1, p: 0.75 });
  assert.equal(BARS.alpha, 1 / 32);
});
