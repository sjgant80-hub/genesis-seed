// grounded-gate.test.mjs — agreement is necessary, not sufficient; the record's arm audited against the gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import GG, { admit, audit, filter } from '../kernel/grounded-gate.mjs';
import { oracle } from '../kernel/checker.mjs';
import { vote } from '../kernel/genesis.mjs';
import { G, make } from './fixtures/r3.mjs';

const o = oracle(G);

test('admit: in memory only when quorum agrees AND the oracle says right', () => {
  const a = o.answer('pool', 0), w = a === '11' ? '12' : '11';
  assert.deepEqual(admit([`${a}\n`, `${a}\n`, `${w}\n`], 2, 0, o.check), { answer: a, count: 2, agreed: true, grounded: true, admitted: true });
  assert.deepEqual(admit([`${w}\n`, `${w}\n`, `${a}\n`], 2, 0, o.check), { answer: w, count: 2, agreed: true, grounded: false, admitted: false });
  assert.deepEqual(admit([`${a}\n`, `${w}\n`, 'x'], 2, 0, o.check), { answer: a, count: 1, agreed: false, grounded: true, admitted: false });
  assert.deepEqual(admit(['x', 'y'], 1, 0, o.check), { answer: null, count: 0, agreed: false, grounded: false, admitted: false });
  assert.equal(admit([`${a}\n`, `${a}\n`], 2, 0, 'check').admitted, false);
  assert.equal(admit([`${a}\n`, `${a}\n`], 2, 0, () => 'yes').grounded, false);
  for (const k of ['admit', 'audit', 'filter']) assert.ok(k in GG, k);
});

test('audit: the grounded arm\'s memory is exactly what the grounded gate admits', () => {
  const rec = make(), arm = rec.arms['cousins+anchor'];
  for (const r of arm) {
    const x = audit(r, 2, o, 3);
    assert.deepEqual([x.ok, x.leaks, x.misses, x.wrongRefusals, x.kept], [true, 0, 0, 0, r.kept.length]);
    assert.equal(x.admitted, r.kept.length); assert.equal(x.refused, r.droppedByAnchor.length);
  }
  assert.ok(arm.some((r) => r.droppedByAnchor.length > 0), 'the fixture has agreed wrong answers to refuse');
});

test('audit: a leak, a miss and a refusal off the record are each caught', () => {
  const leak = make(), r1 = leak.arms['cousins+anchor'][0];
  r1.kept.push(r1.droppedByAnchor[0]);
  assert.equal(audit(r1, 2, o, 3).leaks, 1);
  const miss = make(), r2 = miss.arms['cousins+anchor'][0];
  r2.kept.shift();
  assert.equal(audit(r2, 2, o, 3).misses, 1);
  const off = make(), r3 = off.arms['cousins+anchor'][0];
  r3.droppedByAnchor = [...r3.droppedByAnchor, r3.kept[0]];
  assert.equal(audit(r3, 2, o, 3).wrongRefusals, 1);
  const lost = make(), r4 = lost.arms['cousins+anchor'][0];
  r4.droppedByAnchor = r4.droppedByAnchor.slice(1);
  assert.equal(audit(r4, 2, o, 3).wrongRefusals, 1);
  delete lost.arms['cousins+anchor'][1].droppedByAnchor;
  assert.equal(audit(lost.arms['cousins+anchor'][1], 2, o, 3).wrongRefusals, make().arms['cousins+anchor'][1].droppedByAnchor.length);
  // the agreement-only arm, audited as if grounded, shows the wrong answers it let in as leaks
  const agree = make().arms.cousins[0];
  assert.equal(audit(agree, 2, o, 3).leaks, make().arms['cousins+anchor'][0].droppedByAnchor.length === 0 ? 0 : audit(agree, 2, o, 3).leaks);
  assert.ok(audit(agree, 2, o, 3).leaks > 0);
  // the clones' one list stands for every mind
  const cl = make().arms.clones[0];
  assert.equal(audit(cl, 2, o, 3).admitted, cl.pool[0].filter((x, i) => o.check('pool', i, x) === true).length);
});

test('audit and filter refuse what they cannot read', () => {
  const why = 'a round of an arm and the oracle are needed';
  for (const bad of [null, {}, { pool: [], kept: [] }, { pool: [['1']], kept: 'x' }, { pool: 'x', kept: [] }]) { assert.deepEqual(audit(bad, 2, o, 3), { ok: false, why }); assert.deepEqual(filter(bad, 2, o, 3), { ok: false, why }); }
  const r = make().arms.cousins[0];
  assert.deepEqual(audit(r, 2, null, 3), { ok: false, why }); assert.deepEqual(filter(r, 2, null, 3), { ok: false, why });
});

test('filter: of the wrong most-written answers, how many stayed out of memory', () => {
  const rec = make();
  for (const name of ['cousins', 'cousins+anchor']) for (const r of rec.arms[name]) {
    const f = filter(r, 2, o, 3), col = (i) => r.pool.map((l) => l[i]);
    let wrongOff = 0, wrongKept = 0;
    for (let i = 0; i < 12; i++) { const v = vote(col(i), 1); const right = v.answer !== null && v.answer === o.answer('pool', i); if (!right) wrongOff++; if (r.kept.includes(i) && !right) wrongKept++; }
    assert.deepEqual(f, { ok: true, wrongOff, wrongKept, keptOut: wrongOff - wrongKept, share: wrongOff ? (wrongOff - wrongKept) / wrongOff : 0 });
    if (name === 'cousins+anchor') assert.equal(f.wrongKept, 0);
  }
  assert.ok(rec.arms.cousins.some((r) => filter(r, 2, o, 3).wrongKept > 0));
  const allRight = make(G, () => false).arms.cousins[0];
  assert.deepEqual(filter(allRight, 2, o, 3), { ok: true, wrongOff: 0, wrongKept: 0, keptOut: 0, share: 0 });
  const cl = make().arms.clones[0];
  assert.equal(filter(cl, 2, o, 3).wrongOff, cl.pool[0].filter((x, i) => o.check('pool', i, x) !== true).length);
});
