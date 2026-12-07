// lockin.mjs — the instrument the spec did not name: does the mesh ever let go of a wrong belief?
// Every theory in the suite asks how a mind binds, settles, broadcasts or builds. None asks whether it can UNLEARN.
// A gate that keeps what minds agree on, and then teaches them from it, can lock its own errors in. Two readings:
//
//   dissolve(first, last, truths)   first, last: the gate's events for the same questions in two rounds, each
//        { winner, ignited }. Of the questions whose answer ignited WRONG in the first: how many ignite the right
//        answer in the last (dissolved), the same wrong answer (stuck), another wrong one (drifted), or nothing
//        (dropped); share = dissolved / wrong-first.
//   sameness(lists, truths)         over every ordered pair of minds (i, j): of the questions mind i got wrong, the
//        share where mind j wrote the very same wrong answer ("no answer" counts as an answer). Pooled over pairs.
//        High sameness means the minds' errors are no longer independent: the diversity a vote relies on is gone.
// Pure and total: nothing here throws.

const isList = Array.isArray;

export function dissolve(first, last, truths) {
  if (!isList(first) || !isList(last) || !isList(truths) || first.length !== truths.length || last.length !== truths.length) return { ok: false, why: 'two rounds of events and the checked answers, all over the same questions, are needed' };
  let wrongFirst = 0, dissolved = 0, stuck = 0, drifted = 0, dropped = 0;
  first.forEach((a, k) => {
    const b = last[k] || {};
    if (!(a && a.ignited === true && a.winner !== truths[k])) return;
    wrongFirst++;
    if (b.ignited !== true) dropped++;
    else if (b.winner === truths[k]) dissolved++;
    else if (b.winner === a.winner) stuck++;
    else drifted++;
  });
  return { ok: true, wrongFirst, dissolved, stuck, drifted, dropped, share: wrongFirst ? dissolved / wrongFirst : 0 };
}

export function sameness(lists, truths) {
  const n = isList(lists) ? lists.length : 0;
  if (n < 2 || !isList(truths) || !lists.every((l) => isList(l) && l.length === truths.length)) return { ok: false, why: 'two or more minds, each with an answer to every checked question, are needed' };
  let wrong = 0, same = 0;
  lists.forEach((mine, i) => mine.forEach((a, k) => {
    if (a === truths[k]) return;
    lists.forEach((other, j) => { if (j === i) return; wrong++; if (other[k] === a) same++; });
  }));
  return { ok: true, wrong, same, rate: wrong ? same / wrong : 0 };
}

export default { dissolve, sameness };
