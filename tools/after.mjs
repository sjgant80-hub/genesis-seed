// after.mjs — what the run that counts shows beyond its claims, worked out from the record after it was made.
// Not claims: nothing here was written down before the run, and nothing here passes or fails. It answers the questions
// a careful reader asked of the result (the buyer walk of 3 Dec): where the gain came from, what the loop kept wrong,
// how one cousin did against its own clone, what more marked sums alone would have given, and what was tuned first.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { problems, vote, want, right, signTest } from '../kernel/genesis.mjs';

const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const count = (xs) => xs.filter(Boolean).length;
// wl(a, b) → where two lists of right/wrong differ: a right and b wrong, and the other way, with the sign test
const wl = (a, b) => { let w = 0, l = 0; a.forEach((x, i) => { if (x && !b[i]) w++; if (!x && b[i]) l++; }); return { w, l, p: signTest(w, l) }; };

/** after(rec, g) → the answers to the careful reader's questions, from one record */
export function after(rec, g) {
  const P = problems({ ...g, dot: rec.dot }), H = P.heldOut, Q = g.loop.quorum, R = g.loop.rounds;
  const together = (lists) => H.map((p, i) => vote(lists.map((l) => l[i]), 1).answer === want(g, p));
  const alone = (list) => H.map((p, i) => right(g, p, list[i]));
  const c = rec.arms.cousins, start = together(rec.grown.map((x) => x.heldOut)), rounds = c.map((r) => together(r.heldOut));
  const lastOf = (arm) => rec.arms[arm][R - 1];
  // the kept answers, round by round: how many were wrong, and whether a wrong one was ever put right
  const wrongIn = c.map((r) => new Set(r.kept.filter((i) => vote(r.pool.map((l) => l[i]), Q).answer !== want(g, P.pool[i]))));
  const first = [...wrongIn[0]], everWrong = new Set(wrongIn.flatMap((s) => [...s]));
  const keptRightLast = new Set(c[R - 1].kept.filter((i) => !wrongIn[R - 1].has(i)));
  return {
    gainByRound: { firstRound: wl(rounds[0], start), laterRounds: wl(rounds[R - 1], rounds[0]), together: [count(start), ...rounds.map(count)] },
    cousin1: {
      start: count(alone(rec.grown[0].heldOut)), cousins: count(alone(lastOf('cousins').heldOut[0])), clones: count(alone(lastOf('clones').heldOut[0])), steps: count(alone(lastOf('more steps, no new answers').heldOut[0])),
      vsClones: wl(alone(lastOf('cousins').heldOut[0]), alone(lastOf('clones').heldOut[0])), vsSteps: wl(alone(lastOf('cousins').heldOut[0]), alone(lastOf('more steps, no new answers').heldOut[0])),
    },
    kept: { perRound: c.map((r) => r.kept.length), wrongPerRound: wrongIn.map((s) => s.size), firstWrongKeptEveryRound: first.filter((i) => wrongIn.every((s) => s.has(i))).length, firstWrong: first.length, everWrong: everWrong.size, everPutRight: [...everWrong].filter((i) => keptRightLast.has(i)).length, distinct: new Set(c.flatMap((r) => r.kept)).size, pool: P.pool.length },
    singles: { start: rec.grown.map((x) => count(alone(x.heldOut))), after: lastOf('cousins').heldOut.map((l) => count(alone(l))) },
    stepsTogether: { start: count(start), after: count(together(lastOf('more steps, no new answers').heldOut)), vsStart: wl(together(lastOf('more steps, no new answers').heldOut), start) },
    // the clone arm against its own start: cousin 1 taught by copies of itself, then as grown
    clonesVsOwnStart: wl(alone(lastOf('clones').heldOut[0]), alone(rec.grown[0].heldOut)),
    // S3 as written, before any loop: the five together at the start against cousin 1 alone at the start
    s3AtStart: wl(start, alone(rec.grown[0].heldOut)),
  };
}

/** tuning(root) → every run made before the seal (practice and sizing), with its settings and GPU time */
export function tuning(root = '.') {
  const notes = existsSync(join(root, 'data', 'tuning-notes.json')) ? json(join(root, 'data', 'tuning-notes.json')) : { faults: {} };
  const runs = [];
  const pd = join(root, 'data', 'practice');
  for (const d of existsSync(pd) ? readdirSync(pd).sort() : []) {
    const p = join(pd, d, 'record.json'); if (!existsSync(p)) continue;
    const r = json(p);
    runs.push({ kind: 'practice', dot: r.dot, labelled: r.genome.skill.labelled, write: r.genome.skill.write || 'plain', cousins: r.grown.length, seconds: r.seconds || 0, fault: notes.faults[String(r.dot)] || null });
  }
  const sd = join(root, 'data', 'sizing');
  for (const d of existsSync(sd) ? readdirSync(sd).sort() : []) for (const n of readdirSync(join(sd, d)).sort((a, b) => a - b)) {
    const p = join(sd, d, n, 'sizing.json'); if (!existsSync(p)) continue;
    const r = json(p), H = problems(r.genome).heldOut;
    runs.push({ kind: 'sizing', dot: r.dot, labelled: r.genome.skill.labelled, write: r.genome.skill.write || 'plain', cousins: r.grown.length, seconds: r.seconds || 0, fault: notes.faults[String(r.dot)] || null, right: r.grown.map((c) => count(H.map((q, i) => right(r.genome, q, c.heldOut[i])))) });
  }
  return { runs, gpuHours: Math.round(runs.reduce((t, r) => t + r.seconds, 0) / 360) / 10, clocks: notes.clocks || null };
}
