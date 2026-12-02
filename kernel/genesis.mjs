// genesis.mjs — the seed's own law: what the genome says, the skill and its checker, the vote, the anchor, and the
// judge. Pure and total: no clock, no I/O, no model. The trainer (py/genesis_seed.py) reads the problems this file
// makes (tasks.json); the judge re-reads every reply the models gave and works out every number again, here, in CI
// and in a visitor's browser.

// ── one deterministic random stream from a seed (xmur3 → mulberry32) ──
export function hash32(s) {
  let h = 1779033703 ^ String(s).length;
  for (const ch of String(s)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
export function stream(seed) {
  let a = hash32(seed);
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── the genome: read it, or say exactly what is wrong with it ──
const ARMS = ['cousins', 'clones', 'cousins+anchor', 'more steps, no new answers'];
export function readGenome(g) {
  const wrong = [];
  const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  if (!g || typeof g !== 'object') return { ok: false, wrong: ['the genome is not an object'] };
  if (!int(g.dot, 1, 2 ** 31)) wrong.push('dot must be a whole number from 1');
  const s = g.skill || {}, l = g.loop || {};
  if (s.kind !== 'add') wrong.push('the only skill is add');
  if (!int(s.max, 9, 999)) wrong.push('skill.max must be 9..999');
  for (const k of ['labelled', 'pool', 'heldOut']) if (!int(s[k], 1, 1e6)) wrong.push(`skill.${k} must be a whole number from 1`);
  if (wrong.length === 0 && s.labelled + s.pool + s.heldOut > (s.max + 1) ** 2) wrong.push('more problems asked for than there are sums');
  if (!int(l.cousins, 2, 16)) wrong.push('loop.cousins must be 2..16');
  if (!int(l.quorum, 1, 16) || l.quorum > l.cousins) wrong.push('loop.quorum must be 1..cousins');
  if (!int(l.rounds, 1, 32)) wrong.push('loop.rounds must be 1..32');
  if (typeof l.anchor !== 'number' || !(l.anchor >= 0 && l.anchor <= 1)) wrong.push('loop.anchor must be a share from 0 to 1');
  if (!Array.isArray(l.arms) || l.arms.join('|') !== ARMS.join('|')) wrong.push('loop.arms must be the four arms, in order');
  return wrong.length ? { ok: false, wrong } : { ok: true, wrong: [] };
}

// ── the skill: every sum a+b with a, b in 0..max, dealt once into three sets that never meet ──
export function problems(g) {
  const max = g.skill.max, all = [];
  for (let a = 0; a <= max; a++) for (let b = 0; b <= max; b++) all.push([a, b]);
  const r = stream(`${g.dot}:skill`);
  for (let i = all.length - 1; i; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const { labelled, pool, heldOut } = g.skill;
  return { labelled: all.slice(0, labelled), pool: all.slice(labelled, labelled + pool), heldOut: all.slice(labelled + pool, labelled + pool + heldOut) };
}
export const prompt = ([a, b]) => `${a}+${b}=`;
export const line = ([a, b]) => `${a}+${b}=${a + b}\n`;

// read(reply) → the answer a model wrote after "=": the digits up to the first newline, or null if it wrote anything else
export function read(reply) {
  if (typeof reply !== 'string') return null;
  const first = reply.split('\n')[0];
  return /^[0-9]{1,4}$/.test(first) ? first : null;
}
// right(p, reply) → the model's answer is the sum, written plainly (no leading zero)
export const right = ([a, b], reply) => read(reply) === String(a + b);

// ── the vote: an answer is kept when at least `quorum` of the models wrote that same well-formed answer.
//    The most-written answer wins; on a tie, the one the earliest model wrote. ──
export function vote(replies, quorum) {
  const n = new Map();
  for (const r of Array.isArray(replies) ? replies : []) { const x = read(r); if (x !== null) n.set(x, (n.get(x) || 0) + 1); }
  let answer = null, count = 0;
  for (const [x, c] of n) if (c > count) { answer = x; count = c; }
  return { answer, count, kept: answer !== null && count >= quorum };
}

// ── the anchor: on a share of the pool, picked by the dot and nobody else, code checks a kept answer and drops it if
//    wrong. The share is counted in ten-thousandths: sum i is picked when its hash, mod 10,000, is under share·10,000. ──
export const anchored = (g, i) => hash32(`${g.dot}:anchor:${i}`) % 10000 < Math.round(g.loop.anchor * 10000);

// the seeds of the cousins: one per cousin, from the dot
export const cousinSeeds = (g) => Array.from({ length: g.loop.cousins }, (_, i) => hash32(`${g.dot}:cousin:${i}`));

// tasks(g) → what the trainer reads: the problems as prompts and lines, the anchor's picks, the cousins' seeds
export function tasks(g) {
  const p = problems(g);
  return {
    v: 'genesis-seed/tasks/1', dot: g.dot,
    labelled: p.labelled.map(line), pool: p.pool.map(prompt), heldOut: p.heldOut.map(prompt),
    anchored: p.pool.map((_, i) => anchored(g, i)), cousinSeeds: cousinSeeds(g),
  };
}

// ── the sign test: luck alone gives at least `wins` of `wins + losses` this often (one-sided) ──
export function signTest(wins, losses) {
  const n = wins + losses;
  if (!Number.isInteger(wins) || !Number.isInteger(losses) || Math.min(wins, losses) < 0) return 1;
  let t = 0, c = 1;
  for (let k = 0; k <= n; k++) { if (k >= wins) t += c; c = (c * (n - k)) / (k + 1); }
  return t / 2 ** n;
}
