// claims-r4.test.mjs — every round-4 bar at its edge, on hand-made readings.
import test from 'node:test';
import assert from 'node:assert/strict';
import K, { BARS, CLAIMS, verdicts } from '../kernel/claims-r4.mjs';
import { grid } from '../kernel/differentiate.mjs';

const same = (rate) => ({ ok: true, wrong: 10, same: 5, rate });
function good() {
  return {
    integrity: [1, 2, 3, 4].map(() => ({ ok: true, sizes: [1], recorded: [1], matches: true })),
    same: { grown: same(0.25), agree: same(0.6), diff: same(0.3), clones: same(1), plain: same(0.2) },
    right: { minds: [800, 760, 750, 900, 955], diff: 960, agree: 970, plain: 950, grown: 950 },
    grid: grid(),
    stem: { spun: true, served: 4000, passed: 3800, dissolved: true, clean: true, refused: true, refusedWhy: 'x', untouched: true },
  };
}
const v = (r, id) => verdicts(r).find((x) => x.id === id);
const edit = (fn) => { const r = good(); fn(r); return r; };
const PENDING = 'the run has not been made';

test('the good reading passes all five; no reading is pending', () => {
  assert.deepEqual(verdicts(good()).map((x) => [x.id, x.pass]), [['D0', true], ['D1', true], ['D2', true], ['D3', true], ['D4', true]]);
  for (const x of verdicts(null)) assert.deepEqual([x.pass, x.result], [null, PENDING]);
  for (const x of verdicts({})) assert.deepEqual([x.pass, x.result], [null, PENDING]);
  const broken = edit((r) => { r.same = { grown: same(0.2), diff: same(0.3), agree: { ok: true, get rate() { throw new Error('x'); } } }; });
  assert.deepEqual([v(broken, 'D1').pass, v(broken, 'D1').result], [null, 'the run does not read']);
  assert.deepEqual(BARS, { sameRise: 0.1, roleRight: 750, collapse: 0.9 }); assert.equal(CLAIMS.length, 5); assert.ok('verdicts' in K);
});

test('D0 and D1', () => {
  assert.equal(v(good(), 'D0').result, '4 of 4 rounds match the rule');
  assert.equal(v(edit((r) => { r.integrity[2].matches = false; }), 'D0').pass, false);
  assert.equal(v(edit((r) => { r.integrity = []; }), 'D0').result, PENDING);
  assert.equal(v(edit((r) => { r.integrity[0] = { ok: false }; }), 'D0').result, PENDING);
  assert.equal(v(good(), 'D1').result, 'grown 0.250 → differentiated 0.300; undifferentiated 0.600');
  assert.equal(v(edit((r) => { r.same.grown = same(0.1); r.same.diff = same(0.2); }), 'D1').pass, true);
  assert.equal(v(edit((r) => { r.same.grown = same(0.25); r.same.diff = same(0.375); }), 'D1').pass, false);
  assert.equal(v(edit((r) => { r.same.agree = same(0.3); }), 'D1').pass, false);
  for (const k of ['grown', 'diff', 'agree']) assert.equal(v(edit((r) => { r.same[k] = { ok: 0 }; }), 'D1').result, PENDING, k);
});

test('D2: every role passes its check, and the guard refuses exactly the mismatched pairs', () => {
  assert.equal(v(good(), 'D2').result, 'minds right 800, 760, 750, 900, 955; refused stories+agreement, stories+sum-oracle');
  assert.equal(v(edit((r) => { r.right.minds[2] = 749; }), 'D2').pass, false);
  assert.equal(v(edit((r) => { r.grid = r.grid.map((x) => ({ ...x, admitted: true })); }), 'D2').pass, false);
  assert.match(v(edit((r) => { r.grid = r.grid.map((x) => ({ ...x, admitted: true })); }), 'D2').result, /refused none$/);
  assert.equal(v(edit((r) => { r.grid = r.grid.slice(1); }), 'D2').pass, false);
  assert.equal(v(edit((r) => { r.grid[0].admitted = false; }), 'D2').pass, false);
  assert.equal(v(edit((r) => { r.right.minds = []; }), 'D2').result, PENDING);
  assert.equal(v(edit((r) => { r.grid = 'x'; }), 'D2').result, PENDING);
});

test('D3: spin, serve, dissolve cleanly; the mismatched role refused and nothing spent', () => {
  assert.equal(v(good(), 'D3').result, 'spun yes, served 4000 (3800 right), dissolved cleanly; mismatched role refused');
  for (const k of ['spun', 'dissolved', 'clean', 'refused', 'untouched']) assert.equal(v(edit((r) => { r.stem[k] = false; }), 'D3').pass, false, k);
  assert.equal(v(edit((r) => { r.stem.served = 0; }), 'D3').pass, false);
  assert.equal(v(edit((r) => { r.stem.served = 1; }), 'D3').pass, true);
  const bad = edit((r) => { Object.assign(r.stem, { spun: false, dissolved: false, clean: false, refused: false, untouched: false }); });
  assert.equal(v(bad, 'D3').result, 'spun no, served 4000 (3800 right), dissolved no (NOT clean); mismatched role ACCEPTED (reserve changed)');
  assert.equal(v(edit((r) => { r.stem = { spun: 'yes' }; }), 'D3').result, PENDING);
});

test('D4: clones collapse, differentiated hold', () => {
  assert.equal(v(good(), 'D4').result, 'clones 1.000 · differentiated 0.300');
  assert.equal(v(edit((r) => { r.same.clones = same(0.9); }), 'D4').pass, true);
  assert.equal(v(edit((r) => { r.same.clones = same(0.89); }), 'D4').pass, false);
  assert.equal(v(edit((r) => { r.same.diff = same(1); }), 'D4').pass, false);
  assert.equal(v(edit((r) => { r.same.clones = { ok: false }; }), 'D4').result, PENDING);
});
