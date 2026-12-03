// beacon.mjs — round 2's dot, drawn from a public random number nobody had when the seal was made. Pure: no clock,
// no network (the tool that fetches the number is tools/seal2.mjs). drand is a public randomness service run by a
// group of independent organisations (the League of Entropy); every round's number is published and the same for
// everyone. The seal names a round still to come; the dot is one hash of the seal's own hash and that round's number,
// so the builder, sealing again and again, still could not choose it.
import { createHash } from 'node:crypto';

export const BEACON = { name: 'drand, default chain (the League of Entropy)', chain: '8990e7a9aaed2ffed73dbd7092123d6f289930540d7651336225dc172e51b2ce', genesis: 1595431050, period: 30, relays: ['https://api.drand.sh', 'https://drand.cloudflare.com'] };
export const AHEAD = 60;         // the seal names the round this many after the latest one: half an hour ahead

const sha = (s) => createHash('sha256').update(s).digest('hex');
const isHex = (s, n) => typeof s === 'string' && new RegExp(`^[0-9a-f]{${n}}$`).test(s);

/** roundAt(ms) → the round current at that time · roundDue(round) → when that round comes out (ISO) */
export const roundAt = (ms) => Math.floor((ms / 1000 - BEACON.genesis) / BEACON.period) + 1;
export const roundDue = (round) => new Date((BEACON.genesis + (round - 1) * BEACON.period) * 1000).toISOString();
/** nameRound(latest, nowMs) → the round a seal made now names: AHEAD after the later of the beacon's latest and the clock's */
export const nameRound = (latest, nowMs) => Math.max(latest, roundAt(nowMs)) + AHEAD;

/** randomnessOf(signature) → drand's random number for a round: the SHA-256 of its signature's bytes */
export function randomnessOf(signature) {
  if (!isHex(signature, 192)) return null;
  return createHash('sha256').update(Buffer.from(signature, 'hex')).digest('hex');
}

/** dotOf(sealSha, randomness) → round 2's dot: the first eight hex digits of SHA-256(seal + ':' + number), as a whole
 *  number from 1 to 2^31 (the genome's own range for a dot) */
export function dotOf(sealSha, randomness) {
  if (!isHex(sealSha, 64) || !isHex(randomness, 64)) return null;
  return (parseInt(sha(`${sealSha}:${randomness}`).slice(0, 8), 16) % 2 ** 31) + 1;
}

/** beaconFault(named, got, nowMs) → why a fetched round cannot be kept as the seal's number, or '' when it can.
 *  got = [{ round, randomness, signature }, ...] from each relay; all must agree, and each number must be its
 *  signature's hash. */
export function beaconFault(named, got, nowMs) {
  if (!named || named.chain !== BEACON.chain || !Number.isInteger(named.round) || named.round < 1) return 'the seal does not name a round of the beacon';
  if (!(nowMs >= Date.parse(roundDue(named.round)))) return `round ${named.round} is not out until ${roundDue(named.round)}`;
  if (!Array.isArray(got) || got.length < 2) return 'the number must come from at least two relays';
  for (const g of got) {
    if (!g || g.round !== named.round) return 'a relay did not give that round';
    if (!isHex(g.randomness, 64) || randomnessOf(g.signature) !== g.randomness) return 'a relay gave a number that is not its signature\'s hash';
  }
  if (new Set(got.map((g) => g.randomness)).size !== 1) return 'the relays gave different numbers';
  return '';
}

/** fill(genome, dot) → round 2's genome with its dot: the sealed genome, plus the dot the beacon gave */
export const fill = (genome, dot) => ({ ...genome, dot });
