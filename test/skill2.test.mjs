// skill2.test.mjs — the second skill's law and its judge on MADE-UP records (they never leave this file): one where
// the cousins learn the distance, one where they do not, and records changed after the run. Nothing here is evidence
// of anything about real models; it proves the judge recounts a record exactly and rules red when it should.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { problems, hash32, vote, anchored, want, distance, readGenome, tasks, line, prompt, plainly } from '../skill2/kernel/skill2.mjs';
import { measure, verdicts, CLAIMS, BARS, winsLosses, ensemble, mark, formed } from '../skill2/kernel/judge2.mjs';

const G0 = JSON.parse(readFileSync(new URL('../skill2/genome.json', import.meta.url), 'utf8'));
const G = { ...G0, dot: 123, skill: { ...G0.skill, max: 19, labelled: 40, pool: 200, heldOut: 120 }, loop: { ...G0.loop, rounds: 3 } };
const ARMS = G.loop.arms;
const fmt = (v) => want(G, [v, 0]);   // write a raw value 0..max in the genome's form (its distance from 0 is itself)

// a made-up model: right on a problem when its hash falls under its skill (out of 100), else a well-formed WRONG answer
const wrongOf = (p, k) => fmt((distance(p[0], p[1]) + 1 + k) % (G.skill.max + 1));   // never the true distance (k in 0..2)
const say = (who, round, p, skill) => (hash32(`${who}|${round}|${p[0]}-${p[1]}`) % 100 < skill ? `${want(G, p)}\n` : `${wrongOf(p, hash32(`w${who}${p}`) % 3)}\n`);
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

test('the distance law: counts, the backwards form, and three sets that never meet', () => {
  const g = { ...G0, dot: 7 };
  assert.deepEqual(readGenome(g), { ok: true, wrong: [] });
  const P = problems(g);
  assert.deepEqual([P.labelled.length, P.pool.length, P.heldOut.length], [g.skill.labelled, g.skill.pool, g.skill.heldOut]);
  const key = (p) => p[0] * 1000 + p[1];
  assert.equal(new Set([...P.labelled, ...P.pool, ...P.heldOut].map(key)).size, g.skill.labelled + g.skill.pool + g.skill.heldOut);
  // backwards, padded to the width of max (99 → two digits): |7-4|=3 → '03' → '30'; |12-90|=78 → '78' → '87'
  assert.equal(line(g, [7, 4]), '07-04=30\n'); assert.equal(plainly(g, want(g, [7, 4])), '3');
  assert.equal(want(g, [12, 90]), '87'); assert.equal(prompt(g, [3, 88]), '03-88=');
  assert.equal(readGenome({ ...g, skill: { ...g.skill, kind: 'add' } }).wrong[0], 'the only skill here is distance');
  assert.equal(tasks(g).anchored.length, g.skill.pool);
});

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
});

test('an estate that learns the distance passes the self-teaching claims; one that does not fails them, in red', () => {
  const up = verdicts(measure(madeUp(), G)), flat = verdicts(measure(madeUp({ learn: false }), G));
  const by = (vs) => Object.fromEntries(vs.map((v) => [v.id, v.pass]));
  assert.deepEqual(up.map((v) => v.id), CLAIMS.map((c) => c.id));
  assert.equal(by(up).S1, true); assert.equal(by(up).S2, true); assert.equal(by(up).S3, true); assert.equal(by(up).S5, true); assert.equal(by(up).G1, true);
  assert.equal(by(flat).S1, false); assert.equal(by(flat).S2, false);
  assert.match(up.find((v) => v.id === 'S3').result, /^cousins right on \d+ of 120, clones on \d+; it won \d+ and lost \d+ of the problems where they differed \(luck: /);
  assert.equal(up.find((v) => v.id === 'S5').result, '0 mismatches');
  assert.match(up.find((v) => v.id === 'G2').result, /^held-out distances right before teaching itself, by cousin: \d+, \d+, \d+, \d+, \d+ of 120$/);
});

test('a kept set changed after the run is a mismatch, and S5 fails', () => {
  const rec = madeUp(); rec.arms.cousins[1].kept = rec.arms.cousins[1].kept.slice(1);
  const m = measure(rec, G); assert.equal(m.mismatches, 1);
  assert.equal(verdicts(m).find((v) => v.id === 'S5').pass, false);
  const r2 = madeUp(); r2.arms['cousins+anchor'][0].droppedByAnchor = [...r2.arms['cousins+anchor'][0].droppedByAnchor, 0];
  assert.equal(measure(r2, G).mismatches, 1, 'a changed anchor list is a mismatch too');
});

test('a record that does not read is never a result: every claim says why', () => {
  const cases = [[null, 'the record is not for this genome'], [{ ...madeUp(), dot: 999 }, 'practice dot'], [{ ...madeUp(), grown: [] }, 'holds 0 grown cousins, not 5'], [{ ...madeUp(), arms: {} }, 'does not hold 3 rounds'], [{ ...madeUp(), genome: undefined }, 'grown from another genome'],
    [{ ...madeUp(), genome: { ...G, skill: { ...G.skill, write: 'plain' } } }, 'grown from another genome']];
  for (const [rec, why] of cases) { const m = measure(rec, G); assert.equal(m.ok, false); assert.ok(m.why.includes(why), m.why); assert.ok(verdicts(m).every((v) => v.pass === null && v.result === m.why)); }
  const bad = madeUp(); bad.arms.cousins[0].heldOut = 'garbage';
  assert.equal(measure(bad, G).why, '"cousins" round 1: the held-out replies are not 5 list(s) of 120');
  const shortPool = madeUp(); shortPool.arms.clones[1].pool = [shortPool.arms.clones[1].pool[0].slice(1)];
  assert.equal(measure(shortPool, G).why, '"clones" round 2: the pool replies are not 1 list(s) of 200');
  const worse = madeUp(); worse.grown[0] = null;
  assert.equal(measure(worse, G).why, 'a grown cousin\'s held-out replies are not one per problem');
  const junk = madeUp(); junk.arms.cousins[0].heldOut[2] = junk.arms.cousins[0].heldOut[2].map(() => 'xx');
  const mj = measure(junk, G);
  assert.equal(mj.ok, true, 'garbage inside a well-formed list is wrong answers, not a broken record');
  assert.equal(mj.arms.cousins[0].perModel[2], 0);
  const control = madeUp(); delete control.arms['more steps, no new answers'][0].pool;
  assert.equal(measure(control, G).ok, true, 'the control has no pool replies and needs none');
  assert.ok(verdicts(undefined).every((v) => v.pass === null && v.result === 'no record'));
});

test('every pass mark is pinned at its edge', () => {
  const base = { ok: true, n: 1000, rounds: 1, base: [750, 750, 750, 750, 750], round0: 100, bitsPerChar: [1, 1, 1, 1, 1], keptAll: 10, keptRight: 9, keptPrecision: 0.9, mismatches: 0,
    arms: { cousins: [{ right: 105 }], clones: [{ right: 100 }], 'cousins+anchor': [{ right: 105 }], 'more steps, no new answers': [{ right: 100 }] },
    compare: { selfVsStart: { w: 5, l: 0, p: 1 / 32 }, selfVsSteps: { w: 5, l: 0, p: 1 / 32 }, cousinsVsClones: { w: 6, l: 1, p: 0.0001 }, anchorVsNone: { w: 0, l: 0, p: 1 } } };
  const pass = (m) => Object.fromEntries(verdicts(m).map((v) => [v.id, v.pass]));
  assert.deepEqual(pass(base), { G1: true, G2: true, S1: true, S2: true, S3: true, S4: true, S5: true }, 'exactly at every bar passes');
  assert.equal(pass({ ...base, bitsPerChar: [1.0001, 0.9, 0.9, 0.9, 0.9] }).G1, false);
  assert.equal(pass({ ...base, base: [749, 800, 800, 800, 800] }).G2, false);
  assert.equal(pass({ ...base, compare: { ...base.compare, selfVsStart: { w: 4, l: 0, p: 1 / 16 } } }).S1, false);
  assert.equal(pass({ ...base, keptPrecision: 0.8999 }).S4, false);
  assert.equal(pass({ ...base, keptAll: 0, keptRight: 0, keptPrecision: 0.95 }).S4, false, 'keeping nothing is not keeping right answers');
  assert.equal(pass({ ...base, mismatches: 1 }).S5, false);
  assert.equal(verdicts(base).find((v) => v.id === 'G2').result, 'held-out distances right before teaching itself, by cousin: 750, 750, 750, 750, 750 of 1000');
  assert.equal(BARS.alpha, 1 / 32);
});

test('the sealed skill-2 genome has no dot until the beacon draws one, then it reads, and its claims are the seven', () => {
  assert.equal(G0.dot, null, 'no run can be made before the seal: the dot is drawn after it');
  assert.ok(!readGenome(G0).ok, 'with no dot it does not read');
  assert.deepEqual(readGenome({ ...G0, dot: 123 }), { ok: true, wrong: [] }, 'with a dot it reads');
  assert.deepEqual(CLAIMS.map((c) => c.id), ['G1', 'G2', 'S1', 'S2', 'S3', 'S4', 'S5']);
  assert.deepEqual(BARS, { bitsPerChar: 1, baseRight: 750, keptPrecision: 0.9, alpha: 1 / 32 });
  assert.ok(existsSync(new URL('../skill2/genome.json', import.meta.url)));
});
