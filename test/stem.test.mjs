// stem.test.mjs — spin, serve, dissolve; a refused role costs nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import S, { reserve, spin, serve, dissolve, clean } from '../kernel/stem.mjs';

const g = { dot: 7, skill: {}, loop: {} }, adder = { name: 'adder', diet: 'bootstrap', gate: 'sum-oracle' };
const check = (i, a) => (i === 3 ? null : a === 'r');

test('spin → serve → dissolve, back to the start', () => {
  const r0 = reserve(2);
  assert.deepEqual(r0, { capacity: 2, free: 2, live: {}, log: [] });
  const s = spin(r0, g, adder);
  assert.equal(s.ok, true); assert.equal(s.res.free, 1); assert.ok(s.res.live.adder); assert.equal(r0.free, 2);
  const v = serve(s.res, 'adder', ['r', 'w', 'r', 'r'], check);
  assert.deepEqual([v.ok, v.served, v.passed], [true, 3, 2]);
  const v2 = serve(v.res, 'adder', ['r'], check);
  assert.deepEqual([v2.res.live.adder.served, v2.res.live.adder.passed], [4, 3]);
  const d = dissolve(v2.res, 'adder');
  assert.deepEqual(d.ledger, { name: 'adder', served: 4, passed: 3 }); assert.equal(d.res.free, 2); assert.deepEqual(d.res.live, {});
  assert.equal(clean(r0, d.res), true); assert.equal(clean(r0, s.res), false);
  assert.deepEqual(d.res.log, ['spin adder', 'serve adder 3', 'serve adder 1', 'dissolve adder']);
  for (const k of ['reserve', 'spin', 'serve', 'dissolve', 'clean']) assert.ok(k in S, k);
});

test('a refused role, a full reserve, a name already live: nothing is spent', () => {
  const r0 = reserve(1);
  const bad = spin(r0, g, { name: 't', diet: 'stories', gate: 'sum-oracle' });
  assert.equal(bad.ok, false); assert.match(bad.why, /teratoma/); assert.equal(bad.res, r0);
  const one = spin(r0, g, adder).res;
  assert.equal(spin(one, g, { ...adder, name: 'second' }).why, 'no free capacity in the reserve');
  assert.match(spin(spin(reserve(2), g, adder).res, g, adder).why, /already live/);
  assert.equal(spin(null, g, adder).ok, false); assert.equal(spin(reserve(0), g, adder).ok, false);
  assert.equal(serve(one, 'nobody', ['r'], check).ok, false); assert.equal(serve(one, 'adder', 'r', check).ok, false); assert.equal(serve(one, 'adder', ['r'], null).ok, false);
  assert.deepEqual(dissolve(one, 'nobody'), { ok: false, why: 'no live role named nobody', res: one, ledger: null });
  assert.equal(clean(null, r0), false); assert.equal(clean(r0, null), false); assert.equal(clean(reserve(1), reserve(2)), false);
  assert.equal(clean({ capacity: 1, free: 0, live: { a: 1 } }, { capacity: 1, free: 0, live: { b: 1 } }), false);
  assert.equal(clean({ capacity: 1, free: 1, live: {} }, { capacity: 1, free: 0, live: {} }), false);
});
