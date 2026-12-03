// bars.test.mjs — the rule for the G2 bar, and that the judge and the page of claims say the same bars once set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { barFrom, BITS, RULE_DOTS } from '../tools/set-bars.mjs';
import { BARS, CLAIMS } from '../kernel/judge.mjs';

test('the G2 rule: 90% of the weakest grown cousin, down to a multiple of 25', () => {
  assert.equal(barFrom([500, 612]), 450, '90% of 500 is 450, already a multiple of 25');
  assert.equal(barFrom([733, 900]), 650, '90% of 733 is 659.7, down to 650');
  assert.equal(barFrom([1000]), 900); assert.equal(barFrom([24]), 0); assert.equal(barFrom([28]), 25, '90% of 28 is 25.2');
  assert.equal(barFrom([27]), 0, '90% of 27 is 24.3, down to 0');
  assert.equal(BITS, 1); assert.deepEqual(RULE_DOTS, [105, 106]);
});

test('once the bars are set, CLAIMS.md and the judge say the same numbers', () => {
  const claims = readFileSync(new URL('../CLAIMS.md', import.meta.url), 'utf8');
  if (/BAR_BITS|BAR_BASE/.test(claims)) { assert.ok(BARS.bitsPerChar > 0 && BARS.baseRight >= 0); return; }
  assert.ok(claims.includes(`at most ${BARS.bitsPerChar.toFixed(1)} bits a character`), 'G1 agrees');
  assert.ok(claims.includes(`at least ${BARS.baseRight} of the 1,000 held-out sums`), 'G2 agrees');
  assert.ok(CLAIMS[0].bar.includes(`${BARS.bitsPerChar.toFixed(1)} bits`) && CLAIMS[1].bar.includes(`at least ${BARS.baseRight} of`));
});
