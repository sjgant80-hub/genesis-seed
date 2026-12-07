// stem.mjs — the stem reserve: undifferentiated capacity that becomes a role on demand, serves, and dissolves back.
// Spin → differentiate → serve → dissolve. A role the teratoma guard refuses is never spun and costs the reserve nothing.
//   reserve(capacity)                 → { capacity, free, live: {}, log: [] }
//   spin(res, genome, spec)           → { ok, res } with the role live (a slot taken), or { ok: false, why, res } unchanged
//   serve(res, name, answers, check)  → { ok, res, served, passed }: the role answers; the oracle checks (null = not allowed)
//   dissolve(res, name)               → { ok, res, ledger }: the slot back, the role gone, what it did
//   clean(a, b)                       the two reserves hold the same capacity, free slots and live roles
// Pure: a reserve is never changed in place.
import { differentiate } from './differentiate.mjs';

export const reserve = (capacity) => ({ capacity, free: capacity, live: {}, log: [] });

export function spin(res, genome, spec) {
  if (!res || !(res.free > 0)) return { ok: false, why: 'no free capacity in the reserve', res };
  const d = differentiate(genome, spec);
  if (!d.ok) return { ok: false, why: d.why, res };
  if (Object.hasOwn(res.live, d.role.name)) return { ok: false, why: `a role named ${d.role.name} is already live`, res };
  return { ok: true, res: { ...res, free: res.free - 1, live: { ...res.live, [d.role.name]: { role: d.role, served: 0, passed: 0 } }, log: [...res.log, `spin ${d.role.name}`] } };
}

export function serve(res, name, answers, check) {
  const r = res && res.live && res.live[name];
  if (!r || !Array.isArray(answers) || typeof check !== 'function') return { ok: false, why: 'a live role, its answers and the oracle are needed', res, served: 0, passed: 0 };
  let passed = 0, served = 0;
  answers.forEach((a, i) => { const c = check(i, a); if (c === null) return; served++; if (c === true) passed++; });
  return { ok: true, served, passed, res: { ...res, live: { ...res.live, [name]: { ...r, served: r.served + served, passed: r.passed + passed } }, log: [...res.log, `serve ${name} ${served}`] } };
}

export function dissolve(res, name) {
  const r = res && res.live && res.live[name];
  if (!r) return { ok: false, why: `no live role named ${name}`, res, ledger: null };
  const live = { ...res.live };
  delete live[name];
  return { ok: true, ledger: { name, served: r.served, passed: r.passed }, res: { ...res, free: res.free + 1, live, log: [...res.log, `dissolve ${name}`] } };
}

export const clean = (a, b) => !!a && !!b && a.capacity === b.capacity && a.free === b.free && JSON.stringify(Object.keys(a.live).sort()) === JSON.stringify(Object.keys(b.live).sort());

export default { reserve, spin, serve, dissolve, clean };
