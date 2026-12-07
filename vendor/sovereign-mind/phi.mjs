// phi.mjs — the lesion meter: a proxy for integration, named as a proxy. It is NOT Tononi's Phi.
// The question it answers: is the whole more than anything you can make from its parts with the binding cut? Cut the
// binding (here: the shared memory the minds teach each other from), run the same parts for the same time, and take
// the best that can be made of them: any part alone, or all of them voting as a plain ensemble. The reading is the
// whole's checked-right count minus that best. Only CHECKED answers count, so a mesh that agrees on nonsense reads
// zero however tightly it is bound: the filter the integration theories leave out, supplied.
//
//   rightOf(answers, truths)          per question: did this answer match the checked one
//   lesion(whole, severed)            whole: per question right or not; severed: [[name, per question right or not]]
//        → { ok, n, whole, best, bestCount, phi, wins, losses, p, counts }   ties for best go to the first named;
//          wins/losses: questions where the whole is right and the best alternative wrong, and the other way
//   signTest(w, l)                    one-sided exact binomial tail P(X >= w | w + l, 1/2)
// Pure and total: nothing here throws.

const isList = Array.isArray;

export function rightOf(answers, truths) {
  if (!isList(answers) || !isList(truths) || answers.length !== truths.length) return [];
  return answers.map((a, k) => a !== null && a === truths[k]);
}

const logFact = [0];
function lf(n) { for (let i = logFact.length; i <= n; i++) logFact[i] = logFact[i - 1] + Math.log(i); return logFact[n]; }
export function signTest(w, l) {
  if (!Number.isInteger(w) || !Number.isInteger(l) || w < 0 || l < 0) return NaN;
  const n = w + l;
  if (n === 0) return 1;
  let p = 0;
  for (let k = w; k <= n; k++) p += Math.exp(lf(n) - lf(k) - lf(n - k) - n * Math.LN2);
  return Math.min(1, p);
}

const count = (xs) => xs.filter((x) => x === true).length;

export function lesion(whole, severed) {
  if (!isList(whole) || whole.length === 0 || !isList(severed) || severed.length === 0) return { ok: false, why: 'a lesion needs the whole and at least one way of running its parts with the binding cut' };
  const n = whole.length;
  if (!severed.every((s) => isList(s) && typeof s[0] === 'string' && isList(s[1]) && s[1].length === n)) return { ok: false, why: 'every cut alternative needs a name and an answer for every question' };
  const counts = {};
  let best = severed[0];
  for (const s of severed) { counts[s[0]] = count(s[1]); if (count(s[1]) > count(best[1])) best = s; }
  let wins = 0, losses = 0;
  whole.forEach((x, k) => { const y = best[1][k] === true; if (x === true && !y) wins++; if (x !== true && y) losses++; });
  const w = count(whole), b = count(best[1]);
  return { ok: true, n, whole: w, best: best[0], bestCount: b, phi: w - b, wins, losses, p: signTest(wins, losses), counts };
}

export default { rightOf, lesion, signTest };
