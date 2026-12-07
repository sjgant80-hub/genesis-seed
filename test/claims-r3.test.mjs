// claims-r3.test.mjs — every round-3 bar at its edge, on hand-made readings. No real run is read here.
import test from 'node:test';
import assert from 'node:assert/strict';
import K, { BARS, CLAIMS, verdicts } from '../kernel/claims-r3.mjs';

const same = (rate) => ({ ok: true, wrong: 10, same: 5, rate });
const les = (whole, bestCount, p, best = 'b') => ({ ok: true, n: 1000, whole, best, bestCount, phi: whole - bestCount, wins: 9, losses: 2, p, counts: {} });
const filt = (wrongOff, wrongKept) => ({ ok: true, wrongOff, wrongKept, keptOut: wrongOff - wrongKept, share: wrongOff ? (wrongOff - wrongKept) / wrongOff : 0 });
function good() {
  return {
    integrity: [1, 2, 3, 4].map(() => ({ ok: true, kept: 3000, admitted: 3000, refused: 40, leaks: 0, misses: 0, wrongRefusals: 0 })),
    filters: { grounded: [1, 2, 3, 4].map(() => filt(100, 0)), agree: [filt(100, 30), filt(80, 50), filt(70, 60), filt(64, 52)] },
    same: { grown: same(0.25), grounded: same(0.3), agree: same(0.6), plain: same(0.2) },
    correction: { grounded: { wrong: 100, putRight: 40, share: 0.4 }, agree: { wrong: 100, putRight: 10, share: 0.1 } },
    lesion: les(995, 987, 0.01), versus: { agree: les(995, 990, 0.02), plain: les(995, 960, 1e-6) },
  };
}
const v = (r, id) => verdicts(r).find((x) => x.id === id);
const edit = (fn) => { const r = good(); fn(r); return r; };
const PENDING = 'the run has not been made';

test('the good reading passes all six; no reading is pending', () => {
  assert.deepEqual(verdicts(good()).map((x) => [x.id, x.pass]), [['G0', true], ['G1', true], ['G2', true], ['G3', true], ['G4', true], ['G5', true]]);
  for (const x of verdicts(null)) assert.deepEqual([x.pass, x.result], [null, PENDING]);
  for (const x of verdicts({})) assert.deepEqual([x.pass, x.result], [null, PENDING]);
  const broken = edit((r) => { r.lesion = { ok: true, get phi() { throw new Error('x'); } }; });
  assert.deepEqual([v(broken, 'G4').pass, v(broken, 'G4').result], [null, 'the run does not read']);
  assert.deepEqual(BARS, { sameRise: 0.1, fadeShare: 0.25, putRight: 0.25, putRightOver: 0.1, p: 0.05 });
  assert.equal(CLAIMS.length, 6); assert.ok('verdicts' in K);
});

test('G0: no leak, no miss, no refusal off the record', () => {
  assert.equal(v(good(), 'G0').result, '4 rounds: 0 leaks, 0 misses, 0 refusals off the record; the oracle refused 160 agreed sums');
  for (const k of ['leaks', 'misses', 'wrongRefusals']) assert.equal(v(edit((r) => { r.integrity[2][k] = 1; }), 'G0').pass, false, k);
  assert.equal(v(edit((r) => { r.integrity = []; }), 'G0').result, PENDING);
  assert.equal(v(edit((r) => { r.integrity[1] = { ok: false }; }), 'G0').result, PENDING);
});

test('G1: the rise is at most 0.1, and below the agreement-only gate', () => {
  assert.equal(v(good(), 'G1').result, 'grown 0.250 → grounded 0.300; agreement-only 0.600');
  assert.equal(v(edit((r) => { r.same.grown = same(0.25); r.same.grounded = same(0.375); }), 'G1').pass, false);
  assert.equal(v(edit((r) => { r.same.grown = same(0.5); r.same.grounded = same(0.5625); r.same.agree = same(0.6); }), 'G1').pass, true);
  assert.equal(v(edit((r) => { r.same.grown = same(0.1); r.same.grounded = same(0.2); }), 'G1').pass, true);
  assert.equal(v(edit((r) => { r.same.agree = same(0.3); }), 'G1').pass, false);
  for (const k of ['grown', 'grounded', 'agree']) assert.equal(v(edit((r) => { r.same[k] = { ok: false }; }), 'G1').result, PENDING, k);
});

test('G2: the grounded gate keeps out every wrong answer; the agreement-only gate fades below a quarter', () => {
  assert.equal(v(good(), 'G2').result, 'grounded kept out 100.0%, 100.0%, 100.0%, 100.0% · agreement-only 70.0%, 37.5%, 14.3%, 18.8%');
  assert.equal(v(edit((r) => { r.filters.grounded[3] = filt(100, 1); }), 'G2').pass, false);
  assert.equal(v(edit((r) => { r.filters.agree[3] = filt(100, 75); }), 'G2').pass, false);
  assert.equal(v(edit((r) => { r.filters.agree[3] = filt(100, 76); }), 'G2').pass, true);
  assert.equal(v(edit((r) => { r.filters.agree = []; }), 'G2').result, PENDING);
  assert.equal(v(edit((r) => { r.filters.grounded = []; }), 'G2').result, PENDING);
  assert.equal(v(edit((r) => { r.filters.agree[0] = { ok: false }; }), 'G2').result, PENDING);
});

test('G3: at least a quarter put right, ten points over the agreement-only gate', () => {
  assert.equal(v(good(), 'G3').result, 'grounded 40 of 100 (40.0%) · agreement-only 10 of 100 (10.0%)');
  assert.equal(v(edit((r) => { r.correction.grounded = { wrong: 4, putRight: 1, share: 0.25 }; r.correction.agree = { wrong: 8, putRight: 1, share: 0.125 }; }), 'G3').pass, true);
  assert.equal(v(edit((r) => { r.correction.grounded = { wrong: 100, putRight: 24, share: 0.24 }; r.correction.agree.share = 0; }), 'G3').pass, false);
  assert.equal(v(edit((r) => { r.correction.grounded = { wrong: 2, putRight: 1, share: 0.5 }; r.correction.agree = { wrong: 4, putRight: 2, share: 0.5 }; }), 'G3').pass, false);
  assert.equal(v(edit((r) => { r.correction.grounded = { wrong: 0, putRight: 0, share: 0.5 }; }), 'G3').pass, false);
  assert.equal(v(edit((r) => { r.correction.grounded = { wrong: 20, putRight: 7, share: 0.35 }; r.correction.agree = { wrong: 4, putRight: 1, share: 0.25 }; }), 'G3').pass, true);
  assert.equal(v(edit((r) => { r.correction.grounded = { wrong: 20, putRight: 7, share: 0.35 }; r.correction.agree = { wrong: 100, putRight: 26, share: 0.26 }; }), 'G3').pass, false);
  assert.equal(v(edit((r) => { r.correction.agree = {}; }), 'G3').result, PENDING);
  assert.equal(v(edit((r) => { r.correction.grounded = { wrong: '1' }; }), 'G3').result, PENDING);
});

test('G4 and G5: ahead, and significant at 0.05', () => {
  assert.equal(v(good(), 'G4').result, '995 vs 987 (b): +8, won 9 lost 2, p 1.0e-2');
  assert.equal(v(edit((r) => { r.lesion = les(990, 990, 0.01); }), 'G4').pass, false);
  assert.match(v(edit((r) => { r.lesion = les(990, 990, 0.01); }), 'G4').result, /\(b\): 0, won/);
  assert.equal(v(edit((r) => { r.lesion = les(991, 990, 0.05); }), 'G4').pass, false);
  assert.equal(v(edit((r) => { r.lesion = les(991, 990, 0.0499); }), 'G4').pass, true);
  assert.equal(v(edit((r) => { r.lesion = { ok: false }; }), 'G4').result, PENDING);
  assert.equal(v(good(), 'G5').result, 'vs agreement-only 995 vs 990 (p 2.0e-2) · vs plain 995 vs 960 (p 1.0e-6)');
  assert.equal(v(edit((r) => { r.versus.agree = les(990, 990, 0.01); }), 'G5').pass, false);
  assert.equal(v(edit((r) => { r.versus.plain = les(991, 990, 0.05); }), 'G5').pass, false);
  assert.equal(v(edit((r) => { r.versus.plain = les(991, 990, 0.0499); }), 'G5').pass, true);
  assert.equal(v(edit((r) => { r.versus.agree = { ok: 1 }; }), 'G5').result, PENDING);
  assert.equal(v(edit((r) => { delete r.versus.plain; }), 'G5').result, PENDING);
});
