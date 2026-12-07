// differentiate.mjs — one genome, many roles. A role is the genome plus { diet, gate, hox }: what the mind eats, what
// checks what it keeps, and the switches that set its form. The teratoma guard refuses a role whose gate checks a skill
// its diet never feeds (a mind grown to be judged on sums it was never fed would be a malformed growth, not a role).
//   DIETS, GATES, HOX           the spec space: what each diet feeds, what each gate checks, the allowed switches
//   differentiate(genome, spec) → { ok, role: { name, diet, gate, hox, genome } } or { ok: false, why }
//   grid()                      every diet × gate pair, each with whether the guard admits it
// Pure and total.
export const DIETS = { marked: ['add'], bootstrap: ['add'], stories: [] };
export const GATES = { 'sum-oracle': 'add', agreement: 'add', open: null };
export const HOX = { write: ['backwards', 'plain'], memorySlots: [0, 1, 2, 3, 4, 5] };

export function differentiate(genome, spec) {
  const { name, diet, gate, hox } = spec || {};
  if (!genome || typeof genome !== 'object') return { ok: false, why: 'a genome is needed' };
  if (!Object.hasOwn(DIETS, String(diet))) return { ok: false, why: `unknown diet: ${diet}` };
  if (!Object.hasOwn(GATES, String(gate))) return { ok: false, why: `unknown gate: ${gate}` };
  const h = Object.assign({}, hox);
  if (h.write !== undefined && !HOX.write.includes(h.write)) return { ok: false, why: 'unknown write form' };
  if (h.memorySlots !== undefined && !HOX.memorySlots.includes(h.memorySlots)) return { ok: false, why: 'memorySlots must be 0 to 5' };
  const checks = GATES[gate];
  if (checks !== null && !DIETS[diet].includes(checks)) return { ok: false, why: `teratoma: the ${gate} gate checks ${checks}, and a ${diet} diet never feeds it` };
  const loop = { ...genome.loop, differentiate: { diet, gate, memorySlots: h.memorySlots ?? 2 } };
  const skill = h.write ? { ...genome.skill, write: h.write } : genome.skill;
  return { ok: true, role: { name: String(name || `${diet}+${gate}`), diet, gate, hox: h, genome: { ...genome, skill, loop } } };
}

export function grid() {
  const out = [];
  for (const diet of Object.keys(DIETS)) for (const gate of Object.keys(GATES)) out.push({ diet, gate, admitted: differentiate({}, { diet, gate }).ok });
  return out;
}

export default { DIETS, GATES, HOX, differentiate, grid };
