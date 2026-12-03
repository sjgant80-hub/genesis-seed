// cost.test.mjs — the brochure's sums: what checking costs, from sourced figures. Values worked by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rates, checking, gpu } from '../kernel/cost.mjs';

const LOCK = JSON.parse(readFileSync(new URL('../data/prices.lock.json', import.meta.url), 'utf8'));
const lock = (over = {}) => ({ entries: [{ id: 'uk-national-living-wage', value: 12.71 }, { id: 'ons-ashe-2025-median-hourly', value: 19.67 }, { id: 'brysbaert-2019-reading-rate', wpm: 238 }].map((e) => ({ ...e, ...(over[e.id] || {}) })) });

test('the rates come from the price lock, and a missing or broken one is named', () => {
  assert.deepEqual(rates(LOCK), { ok: true, wage: 12.71, median: 19.67, wpm: 238 }, 'the lock on file');
  assert.deepEqual(rates(null), { ok: false, why: 'the price lock lacks the National Living Wage, the ONS median hourly pay, the reading rate' });
  assert.deepEqual(rates({ entries: 'x' }).ok, false);
  assert.equal(rates(lock({ 'uk-national-living-wage': { value: 0 } })).why, 'the price lock lacks the National Living Wage');
  assert.equal(rates(lock({ 'uk-national-living-wage': { value: -1 } })).ok, false);
  assert.equal(rates(lock({ 'ons-ashe-2025-median-hourly': { value: '19.67' } })).why, 'the price lock lacks the ONS median hourly pay');
  assert.equal(rates(lock({ 'ons-ashe-2025-median-hourly': { value: 0 } })).ok, false);
  assert.equal(rates(lock({ 'brysbaert-2019-reading-rate': { wpm: 0 } })).why, 'the price lock lacks the reading rate');
  assert.equal(rates(lock({ 'brysbaert-2019-reading-rate': { wpm: NaN } })).ok, false);
  assert.equal(rates({ entries: [null, { id: 'uk-national-living-wage', value: 12.71 }] }).ok, false);
});

test('reading the claims: 2,380 words at 238 a minute is 10 minutes, £2.12 at the floor and £3.28 at the median', () => {
  const r = rates(lock());
  assert.deepEqual(checking(2380, r), { words: 2380, minutes: 10, atFloor: 2.12, atMedian: 3.28 });
  // 2,121 words: 8.912 minutes; 8.912 / 60 x 12.71 = 1.8878 -> 1.89; x 19.67 = 2.9216 -> 2.92
  assert.deepEqual(checking(2121, r), { words: 2121, minutes: 8.9, atFloor: 1.89, atMedian: 2.92 });
  assert.deepEqual(checking(0, r), { words: 0, minutes: 0, atFloor: 0, atMedian: 0 });
  assert.equal(checking(-1, r), null); assert.equal(checking('9', r), null); assert.equal(checking(10, { ok: false }), null); assert.equal(checking(10, null), null);
});

test('the graphics-card time: each job in minutes, the total in hours, and whether it fits the free quota', () => {
  assert.deepEqual(gpu({ run: 4797, ask: 600 }, 30), { minutes: { run: 80, ask: 10 }, hours: 1.5, quotaHours: 30, fits: true });
  assert.deepEqual(gpu({ run: 108000 }, 30), { minutes: { run: 1800 }, hours: 30, quotaHours: 30, fits: true }, 'exactly the quota fits');
  assert.equal(gpu({ run: 108001 }, 30).fits, false);
  assert.deepEqual(gpu({ run: 60, bad: 'x', neg: -5 }, 30).minutes, { run: 1 }, 'only real times are counted');
  assert.deepEqual(gpu({ run: 0 }, 30), { minutes: { run: 0 }, hours: 0, quotaHours: 30, fits: true }, 'a job that took no time is still a job');
  assert.equal(gpu(null, 30), null); assert.equal(gpu({ run: 1 }, 0), null); assert.equal(gpu({ run: 1 }, '30'), null);
});
