// beacon.test.mjs — round 2's dot from the public beacon. The vectors are a real drand round (6694266, the one RSI
// round 3 used), so the hash check is tested against the beacon itself, not against our own guess.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BEACON, AHEAD, roundAt, roundDue, nameRound, randomnessOf, dotOf, beaconFault, fill } from '../kernel/beacon.mjs';

const REAL = {
  round: 6694266,
  randomness: '316d3a1f783ae54b1021081c30fdbe244b8595bb1ac96b97f9a5c70afb3a41f7',
  signature: 'b1fce887659cebc7c9056d6347c97455367b5eeee32e49a6bce9bd9b6551e2cc55a0d64e4cc6f0ee7c005fe6c6369ad60a4882e6977c803a0fed5cb76dd30ecce4c11a3587a5462ef7e793f98c98c1a36335fab009aee74bd582aa18046f00d4',
};
const SEAL = '8a04b8c62cba5c9d630d993adbba564777801595c5bf2c52aefde51aa61cc159';

test('the beacon: drand default chain, 30-second rounds, two relays, half an hour ahead', () => {
  assert.equal(BEACON.chain, '8990e7a9aaed2ffed73dbd7092123d6f289930540d7651336225dc172e51b2ce');
  assert.equal(BEACON.period, 30); assert.equal(BEACON.genesis, 1595431050); assert.equal(AHEAD, 60);
  assert.deepEqual(BEACON.relays, ['https://api.drand.sh', 'https://drand.cloudflare.com']);
  // round 1 is out at the chain's genesis; round n at genesis + (n - 1) x 30 s
  assert.equal(roundDue(1), new Date(1595431050 * 1000).toISOString());
  assert.equal(roundDue(REAL.round), '2026-12-03T00:50:00.000Z');
  assert.equal(roundAt(Date.parse('2026-12-03T00:50:00.000Z')), REAL.round, 'the round due at a time is current at that time');
  assert.equal(roundAt(Date.parse('2026-12-03T00:50:29.999Z')), REAL.round); assert.equal(roundAt(Date.parse('2026-12-03T00:50:30.000Z')), REAL.round + 1);
  assert.equal(nameRound(100, Date.parse(roundDue(90))), 160, 'the beacon ahead of the clock: its latest round counts');
  assert.equal(nameRound(80, Date.parse(roundDue(90))), 150, 'the clock ahead of the beacon: the clock counts');
});

test('a round\'s number is the hash of its signature: true of the real round, false of anything else', () => {
  assert.equal(randomnessOf(REAL.signature), REAL.randomness);
  assert.equal(randomnessOf(REAL.signature.slice(0, 190) + '00') === REAL.randomness, false);
  assert.equal(randomnessOf('xyz'), null); assert.equal(randomnessOf(REAL.signature.toUpperCase()), null); assert.equal(randomnessOf(null), null);
  assert.equal(randomnessOf(REAL.signature + '00'), null, 'a signature is 96 bytes exactly');
});

test('the dot: one hash of the seal and the number, as a whole number from 1 to 2^31', () => {
  const h = createHash('sha256').update(`${SEAL}:${REAL.randomness}`).digest('hex');
  assert.equal(dotOf(SEAL, REAL.randomness), (parseInt(h.slice(0, 8), 16) % 2 ** 31) + 1);
  assert.equal(dotOf(SEAL, REAL.randomness), 172307902);
  assert.notEqual(dotOf(SEAL.replace(/^8/, '9'), REAL.randomness), dotOf(SEAL, REAL.randomness), 'another seal, another dot');
  assert.equal(dotOf('a'.repeat(64), 'f'.repeat(64)) >= 1 && dotOf('a'.repeat(64), 'f'.repeat(64)) <= 2 ** 31, true);
  assert.equal(dotOf(SEAL, 'nope'), null); assert.equal(dotOf('nope', REAL.randomness), null); assert.equal(dotOf(SEAL.toUpperCase(), REAL.randomness), null);
  assert.deepEqual(fill({ a: 1, dot: null }, 5), { a: 1, dot: 5 });
});

test('a fetched round is kept only when it is due, named, from two relays that agree, and each is its signature\'s hash', () => {
  const named = { chain: BEACON.chain, round: REAL.round }, at = Date.parse(roundDue(REAL.round)), two = [REAL, { ...REAL }];
  assert.equal(beaconFault(named, two, at), '', 'exactly when it is due');
  assert.equal(beaconFault(named, two, at - 1), `round ${REAL.round} is not out until 2026-12-03T00:50:00.000Z`);
  assert.equal(beaconFault(named, two, NaN), `round ${REAL.round} is not out until 2026-12-03T00:50:00.000Z`);
  assert.equal(beaconFault({ ...named, chain: 'x' }, two, at), 'the seal does not name a round of the beacon');
  assert.equal(beaconFault({ ...named, round: 0 }, two, at), 'the seal does not name a round of the beacon');
  assert.equal(beaconFault({ ...named, round: 1.5 }, two, at), 'the seal does not name a round of the beacon');
  assert.equal(beaconFault(null, two, at), 'the seal does not name a round of the beacon');
  assert.equal(beaconFault(named, [REAL], at), 'the number must come from at least two relays');
  assert.equal(beaconFault(named, 'x', at), 'the number must come from at least two relays');
  assert.equal(beaconFault(named, [REAL, { ...REAL, round: REAL.round + 1 }], at), 'a relay did not give that round');
  assert.equal(beaconFault(named, [REAL, null], at), 'a relay did not give that round');
  assert.equal(beaconFault(named, [REAL, { ...REAL, randomness: 'f'.repeat(64) }], at), 'a relay gave a number that is not its signature\'s hash');
  assert.equal(beaconFault(named, [REAL, { ...REAL, randomness: 'nope' }], at), 'a relay gave a number that is not its signature\'s hash');
  const other = { round: REAL.round, signature: 'ab'.repeat(96) }; other.randomness = randomnessOf(other.signature);
  assert.equal(beaconFault(named, [REAL, other], at), 'the relays gave different numbers');
  // the chain's very first round is a round like any other
  const first = { round: 1, signature: 'cd'.repeat(96) }; first.randomness = randomnessOf(first.signature);
  assert.equal(beaconFault({ chain: BEACON.chain, round: 1 }, [first, { ...first }], Date.parse(roundDue(1))), '');
});
