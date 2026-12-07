// divergence.mjs — the operator that keeps offspring cousins, not clones: each takes its own slice of the shared memory
// (the same rule py/differentiate.py trains with), so no two eat the same meal, and every sum is eaten by someone.
//   eats(i, k, n, slots)        cousin i eats pool sum k when (k - i) mod n is under slots
//   slice(kept, i, n, slots)    the kept sums cousin i eats
//   overlap(n, slots)           the share of one cousin's slots another shares at most: (slots - 1) / slots, under 1
//                               whenever slots is under n (cousins, not clones)
//   audit(rec, n, slots)        one round of the differentiated arm: does each cousin's recorded memory size match its
//                               slice of the record's kept list → { ok, sizes, recorded, matches }
// Pure and total.
const mod = (a, n) => ((a % n) + n) % n;
export const eats = (i, k, n, slots) => Number.isInteger(n) && n >= 1 && mod(k - i, n) < slots;
export const slice = (kept, i, n, slots) => (Array.isArray(kept) ? kept.filter((k) => eats(i, k, n, slots)) : []);
export function overlap(n, slots) {
  if (!Number.isInteger(n) || !Number.isInteger(slots) || slots < 1 || slots > n) return null;
  return slots === n ? 1 : (slots - 1) / slots;
}
export function audit(rec, n, slots) {
  if (!rec || !Array.isArray(rec.kept) || !Array.isArray(rec.memory)) return { ok: false, why: 'a round with its kept list and recorded memory sizes is needed' };
  const sizes = Array.from({ length: n }, (_, i) => slice(rec.kept, i, n, slots).length);
  return { ok: true, sizes, recorded: rec.memory, matches: sizes.length === rec.memory.length && sizes.every((s, i) => s === rec.memory[i]) };
}

export default { eats, slice, overlap, audit };
