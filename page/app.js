// app.js — the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// Every number it writes comes from data/state.json, which tools/state.mjs works out from the records with no model.
// "Judge it again" does not read that file: it fetches the raw record and rules on it here, in the tab.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// no-cache: the browser asks the server again each time, so a page fresh from a deploy never reads yesterday's numbers
const getJSON = async (p) => { try { const r = await fetch(p, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch { return null; } };
const PENDING = '<span class="tag gd">run to come</span>';
const S = { state: null, crystal: null };
const pct = (x) => `${(x * 100).toFixed(1)}%`;

// the run the page shows: the sealed run when it is on file, else the latest practice run, said as practice
const shown = () => { const st = S.state; if (!st) return null; if (st.sealed) return { run: st.sealed, practice: false }; const p = st.practice || []; return p.length ? { run: p[p.length - 1], practice: true } : null; };
const ok = (r) => r && r.measured && r.measured.ok;
const lastRight = (m, arm) => m.arms[arm][m.rounds - 1].right;

function lines() {
  const st = S.state, sh = shown();
  if (!st || !st.sealed) {
    const pr = st ? st.practice.length : 0;
    const p = pr ? ` ${pr} practice ${pr === 1 ? 'run is' : 'runs are'} on file, never counted.` : '';
    return [`The claims are written down. The run that counts has not been made.${p}`, `Nothing yet. The rules, the judge and the claims are built and tested. The run that counts has not been made.${p} A claim that fails will stay here, in red.`, sh && ok(sh.run) ? readingOf(sh.run.measured, true) : 'When the run that counts is on file, this line says what its numbers mean.'];
  }
  const V = st.sealed.verdicts, pass = V.filter((v) => v.pass === true).length, fail = V.filter((v) => v.pass === false).map((v) => v.id);
  const failed = fail.length ? ` Failed, and kept here in red: ${fail.join(', ')}.` : '';
  // what the result leans on, said in its first lines, one short paragraph each: one sealed run, one skill, the start
  const idea = V.filter((v) => /^S[1-4]$/.test(v.id)), tests = idea.filter((v) => v.pass === true).length;
  const proved = [`${pass} of the ${V.length} claims passed: ${tests} of the ${idea.length} tests of the idea (S1 to S4), and ${pass - tests} of the ${V.length - idea.length} checks.${failed}`];
  if (ok(st.sealed)) {
    const m = st.sealed.measured, lo = Math.min(...m.base), hi = Math.max(...m.base), a = st.sealed.after;
    const weak = weakStart();
    proved.push(`One sealed run, one skill code can check (adding numbers up to 99), and a strong start: each grown cousin already got ${lo} to ${hi} of ${m.n} unseen sums right.`);
    if (a) proved.push(`One mind taught by copies of itself ended about where it started (${a.cousin1.start} → ${a.cousin1.clones}); beside four different cousins, the same mind reached ${a.cousin1.cousins}.`);
    if (weak) proved.push(`With ${weak.labelled} marked sums instead of ${st.genome.skill.labelled} (practice ${weak.dot}, about ${weak.pct}% right), they agreed mostly on wrong answers and never improved.`);
  }
  return [`Grown from one file on a free graphics card, then taught by each other. ${pass} of the ${V.length} claims passed.${failed}`, proved, ok(st.sealed) ? readingOf(st.sealed.measured, false) : st.sealed.measured.why];
}
function readingOf(m, practice) {
  const head = practice ? 'In practice (never counted): ' : 'What the numbers mean: ';
  const last = (arm) => m.arms[arm][m.rounds - 1].perModel[0];
  const all = `${head}before teaching itself, the five cousins together were right on ${m.round0} of ${m.n} unseen sums. After ${m.rounds} rounds on their own agreed answers, ${lastRight(m, 'cousins')}. Training as long on the marked sums alone gave ${lastRight(m, 'more steps, no new answers')}; clones gave ${lastRight(m, 'clones')}.`;
  const a = !practice && S.state && S.state.sealed ? S.state.sealed.after : null;
  if (!a) return [all, `Cousin 1 alone: ${m.base[0]} at the start; ${last('cousins')} taught beside four different cousins; ${last('clones')} taught by copies of itself; ${last('more steps, no new answers')} trained as long on the marked sums alone.`];
  const f = a.gainByRound.firstRound, l = a.gainByRound.laterRounds;
  return [all, `Nearly all of it came in round 1 (${f.w} won, ${f.l} lost). Rounds 2 to ${m.rounds} added ${l.w} and lost ${l.l}: luck ${l.p.toFixed(3)}, not under 1 in 32.`];
}

function growHTML() {
  const sh = shown();
  if (!sh) return 'Not grown yet.';
  const r = sh.run, m = r.measured, label = sh.practice ? `Practice run, dot ${r.dot}, never counted.` : `The run that counts, dot ${r.dot}.`;
  return `<div class="srow"><div class="d">·</div><div class="nm"><b>${esc(label)}</b><span>${esc(r.machine ? r.machine.device : '')}${r.seconds ? ` · ${Math.round(r.seconds / 60)} minutes in all` : ''}${r.vocab ? ` · ${r.vocab} characters` : ''}</span></div></div>`
    + r.grown.map((c, i) => `<div class="srow"><div class="d">${String(i + 1).padStart(2, '0')}</div><div class="nm"><b>Cousin ${i + 1}</b><span>${esc(c.params != null ? c.params.toLocaleString('en-GB') : '?')} weights · the miss fell from ${esc(c.first)} to ${esc(c.last)} · ${esc(c.bitsPerChar)} bits a character on unseen stories${ok(r) ? ` · ${m.base[i]} of ${m.n} unseen sums right before teaching itself${m.formedBase ? ` (an answer at all on ${m.formedBase[i]})` : ''}` : ''}</span></div></div>`).join('');
}
const samplesHTML = () => { const sh = shown(); return sh ? sh.run.grown.map((c, i) => `<p><b>Cousin ${i + 1}</b></p><div class="voice">${esc(c.sample)}</div>`).join('') : 'When a run is on file, each cousin\'s first story is shown here, as it wrote it.'; };

function receipts() {
  const st = S.state;
  if (!st || !st.sealed || !ok(st.sealed)) return `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The run that counts. Not made yet. <span class="tag gd">sealing now</span></div></div>`;
  const m = st.sealed.measured, src = `data/runs/${st.sealed.dot}/record.json`;
  const R = [
    [m.round0, lastRight(m, 'cousins'), `unseen sums right, of ${m.n}: the cousins together before teaching themselves, then after`],
    [lastRight(m, 'more steps, no new answers'), lastRight(m, 'cousins'), 'after the last round: more steps on the marked sums alone, then the cousins on their own answers'],
    st.sealed.after ? [st.sealed.after.cousin1.clones, st.sealed.after.cousin1.cousins, 'cousin 1 after the last round: taught by copies of itself, then beside four different cousins'] : [lastRight(m, 'clones'), lastRight(m, 'cousins'), 'after the last round: clones, then cousins'],
  ];
  return R.map(([a, b, lab]) => `<div class="stat reveal"><div class="n"><span class="was">${esc(a)}</span><span class="arrow">→</span><span class="now">${esc(b)}</span></div><div class="lab">${esc(lab)}</div><a class="src" href="${src}">the raw record: every reply ↗</a></div>`).join('')
    + `<div class="stat reveal"><div class="n"><span class="now">${esc(pct(m.keptPrecision))}</span></div><div class="lab">of the answers the cousins kept were right (${m.keptRight} of ${m.keptAll}), checked by code after the run</div><a class="src" href="${src}">the raw record: every reply ↗</a></div>`;
}

function rewriteHTML() {
  const sh = shown();
  if (!sh) return 'When a run is on file, each round\'s weights are shown here: their fingerprint, and how far they moved.';
  const m = sh.run.measured;
  return (sh.practice ? '<p>Practice run, never counted.</p>' : '') + Object.entries(sh.run.rewrite).map(([arm, rs]) => `<p><b>${esc(arm)}</b></p>` + rs.map((r, k) => `<div class="srow"><div class="d">R${r.round}</div><div class="nm"><b>${esc(r.weights || '—')}</b><span>${r.moved != null ? `the first mind's weights changed by ${esc(pct(r.moved))} (a change, not a gain)` : ''}${ok(sh.run) ? ` · together right on ${m.arms[arm][k].right} of ${m.n} unseen sums` : ''}</span></div></div>`).join('')).join('');
}

// what each practice run showed, worked out from its record: never counted, kept because each one changed the next
const span = (xs) => { const a = Math.min(...xs), b = Math.max(...xs); return a === b ? `${a}` : `${a} to ${b}`; };
function practiceHTML() {
  const pr = (S.state && S.state.practice) || [];
  if (!pr.length) return 'No practice run is on file yet.';
  return pr.map((r) => {
    const m = r.measured, how = r.form === 'backwards' ? 'sums written backwards' : 'sums written plainly';
    const tr = ((S.state && S.state.tuning && S.state.tuning.runs) || []).find((x) => x.kind === 'practice' && x.dot === r.dot);
    const set = tr ? `${tr.labelled} marked sums · ` : '', fault = tr && tr.fault ? ` · ${tr.fault}` : (r.sealedGenome ? ' · the same genome as the run that counts' : '');
    const body = ok(r)
      ? `each grown cousin right on ${span(m.base)} of ${m.n} unseen sums${m.formedBase ? `, and wrote an answer at all on ${span(m.formedBase)}` : ''} · of the answers the cousins kept, ${m.keptRight} of ${m.keptAll} ${m.keptRight === 1 ? 'was' : 'were'} right (${pct(m.keptPrecision)}) · together ${m.round0} → ${lastRight(m, 'cousins')} after ${m.rounds} rounds; training as long on the marked sums alone ${lastRight(m, 'more steps, no new answers')}; clones ${lastRight(m, 'clones')}`
      : esc(m ? m.why : 'does not read');
    // the self-teaching claims (S1 to S4) this practice run would have failed, in red: practice failures stay in view
    const red = ok(r) ? r.verdicts.filter((v) => /^S[1-4]$/.test(v.id) && v.pass === false).map((v) => `<span class="tag rd">${esc(v.id)} fail</span>`).join(' ') : '';
    return `<div class="srow${red ? ' red' : ''}"><div class="d">${esc(r.dot)}</div><div class="nm"><b>Practice dot ${esc(r.dot)} · ${esc(set + how + fault)}</b><span>${body}</span>${red}</div></div>`;
  }).join('') + '<p>What each one changed, and why, is written down with its date in <a href="CLAIMS.md">the page of claims</a>, before the next run started.</p>';
}

function traceHTML() {
  const sh = shown(), t = sh && sh.run.trace;
  if (!t) return 'When a run is on file, one sum the cousins got wrong before the loop and right after it is followed here, answer by answer.';
  return `<p><b>${esc(t.sum)}</b> (the answer is ${esc(t.truth)}).${sh.practice ? ' Practice run, never counted.' : ''}</p><p>Before teaching themselves, the five cousins wrote: ${t.before.map((x) => `<code>${esc(x || '·')}</code>`).join(' ')}.</p>`
    + t.rounds.map((r, k) => `<p>After round ${k + 1}: ${r.map((x) => `<code>${esc(x || '·')}</code>`).join(' ')}.</p>`).join('') + '<p>Picked because the cousins had it wrong together before and right after; its mirror is not one of the marked sums. Nobody marked this sum. Each round they trained on the 800 marked sums again, plus every sum at least four of them agreed on.</p>';
}

// the weakest start practice found among runs whose cousins wrote answers at all, when agreement there was mostly wrong
function weakStart() {
  const answered = (r) => Array.isArray(r.measured.formedBase) && r.measured.formedBase.every((f) => f >= 0.9 * r.measured.n);
  const pr = ((S.state && S.state.practice) || []).filter((r) => r.form === 'backwards' && ok(r) && answered(r));
  const start = (r) => r.measured.base.reduce((a, b) => a + b, 0) / r.measured.base.length / r.measured.n;
  const w = pr.filter((r) => start(r) < 0.5 && r.measured.keptPrecision < 0.5).sort((a, b) => start(a) - start(b))[0];
  const tr = ((S.state && S.state.tuning && S.state.tuning.runs) || []).find((x) => x.kind === 'practice' && x.dot === (w && w.dot));
  return w ? { dot: w.dot, pct: Math.round(start(w) * 100), labelled: tr ? tr.labelled : '?' } : null;
}

// the line practice found, from the records: the weakest and the strongest start among the practice runs that wrote
// sums backwards, and how often what their cousins agreed on was right
function lineOf() {
  // only runs whose grown cousins nearly always wrote an answer at all (102 and 103, made before the packing fix, did not)
  const answered = (r) => Array.isArray(r.measured.formedBase) && r.measured.formedBase.every((f) => f >= 0.9 * r.measured.n);
  const pr = ((S.state && S.state.practice) || []).filter((r) => r.form === 'backwards' && ok(r) && r.measured.keptAll > 0 && answered(r));
  if (pr.length < 2) return '';
  const start = (r) => r.measured.base.reduce((a, b) => a + b, 0) / r.measured.base.length / r.measured.n;
  const by = [...pr].sort((a, b) => start(a) - start(b)), lo = by[0], hi = by[by.length - 1];
  if (start(hi) - start(lo) < 0.3) return '';
  return ` In practice, cousins that started weak (about ${Math.round(start(lo) * 100)}% right, dot ${lo.dot}) agreed mostly on wrong answers: ${pct(lo.measured.keptPrecision)} of what they kept was right, and teaching themselves helped nothing. From a strong start (about ${Math.round(start(hi) * 100)}%, dot ${hi.dot}), ${pct(hi.measured.keptPrecision)} was right.`;
}

// read this before you cite it: what the run shows and does not, worked out from its record after it was made
function beforeCiteHTML() {
  const st = S.state, r = st && st.sealed, a = r && r.after;
  if (!a || !ok(r)) return 'When the run that counts is on file, what it does and does not show is worked out here from its record.';
  const m = r.measured, P = (b, t) => `<p><b>${b}</b> ${t}</p>`, k = a.kept, c1 = a.cousin1;
  const sz = ((st.tuning && st.tuning.runs) || []).filter((x) => x.kind === 'sizing' && !x.fault && x.labelled === 1000);
  const twins = (st.practice || []).filter((x) => x.sealedGenome && ok(x) && x.verdicts.filter((v) => /^S[1-5]$/.test(v.id)).every((v) => v.pass === true)).map((x) => x.dot);
  const cl = st.tuning && st.tuning.clocks;
  return [
    P('Luck is about these sums, not about running it again.', `"Luck" asks how often chance would give these wins over these ${m.n} unseen sums, in this one run. It says nothing about another dot or another machine. There is one sealed run.${twins.length ? ` Practice runs ${twins.join(' and ')}, on the same genome, went the same way on S1 to S5; the G1 and G2 bars were set from them.` : ''}`),
    P('Nearly all the gain came in the first round.', `Together: ${a.gainByRound.together.join(' → ')}. Round 1 against the start: ${a.gainByRound.firstRound.w} won, ${a.gainByRound.firstRound.l} lost. Round ${m.rounds} against round 1: ${a.gainByRound.laterRounds.w} won, ${a.gainByRound.laterRounds.l} lost (luck ${a.gainByRound.laterRounds.p.toFixed(3)}). The loop did not keep climbing.`),
    P('Wrong agreed answers stay wrong.', `Each round they answer the same ${k.pool} unmarked sums. They kept ${k.wrongPerRound.join(', ')} wrong answers in rounds 1 to ${m.rounds}; all ${k.firstWrong} wrong in round 1 were kept wrong in every round after, and none of the ${k.everWrong} sums ever kept wrong was put right. The ${m.keptAll.toLocaleString('en-GB')} kept answers count the same sums up to four times (${k.distinct.toLocaleString('en-GB')} different sums).`),
    P('Like for like.', `Cousin 1 started at ${c1.start}. Beside four different cousins it reached ${c1.cousins}; taught by copies of itself, ${c1.clones} (${c1.vsClones.w} won, ${c1.vsClones.l} lost); trained as long on the marked sums alone, ${c1.steps} (${c1.vsSteps.w} won, ${c1.vsSteps.l} lost). The clones are copies of cousin 1, the weakest grown cousin, and keep every answer: no diversity and no filter, together.`),
    P('Extra training alone got worse.', `More passes over the same marked sums took the five together from ${a.stepsTogether.start} to ${a.stepsTogether.after}, so part of S2's margin is that control slipping. Against their own start the cousins won ${m.compare.selfVsStart.w} and lost ${m.compare.selfVsStart.l}.`),
    P('More marked sums would have done about as much.', sz.length ? `Grown from 1,000 marked sums with no loop at all (sizing, never counted), cousins got ${sz.flatMap((x) => x.right).join(' and ')} of ${m.n} right; after the loop, the cousins in the run that counts got ${Math.min(...a.singles.after)} to ${Math.max(...a.singles.after)}. Here the loop was worth about 200 more marked sums, and for adding numbers, marks cost nothing.` : 'No sizing run on file to compare with.'),
    P('The anchor made no difference.', `Code checking a kept answer on 15% of the sums gave ${lastRight(m, 'cousins+anchor')} against ${lastRight(m, 'cousins')} (${m.compare.anchorVsNone.w} won, ${m.compare.anchorVsNone.l} lost).`),
    P('One model is enough.', `At the start the best single cousin (${Math.max(...a.singles.start)}) was as good as the five together (${m.round0}). After the loop each single cousin got ${Math.min(...a.singles.after)} to ${Math.max(...a.singles.after)}, so you would run one, not five.`),
    P('What "Anyone can check it" checks.', s5Line(r)),
    P('Two of the seven are checks, not tests.', 'G1 (bits a character) sits above every cousin ever grown here, so it shows the grow worked, nothing more; G2\'s bar was set from practice at these settings. S5 is bookkeeping. S1 to S4 are the tests of the idea.'),
    P('Whose clocks.', `${cl ? [cl.githubGate, cl.kaggleList].filter(Boolean).map(esc).join('. ') + '.' : ''}${cl && cl.kaggleJob ? ` The job, its script and its log are public: <a href="${esc(cl.kaggleJob)}">the run on Kaggle</a>.` : ''} The dot has been public since the first commit, so nothing here can prove that no run was made on it before the seal; a next round would draw its dot from a public random number after the seal.`),
    P('The weight count.', 'The page of claims, written before the alphabet was known, says 10,721,664 weights per cousin, from 65 expected characters. The stories came out at 78 characters, so each cousin has 10,726,656.'),
  ].join('');
}

// S5 and the published weights: what the bookkeeping check shows, and how to tie the replies to the models yourself
function s5Line(r) {
  const base = 'S5 checks the bookkeeping: that every kept set follows from the replies on record.';
  const w = r.weights, q = r.asked;
  if (!w || !w.match) return `${base} It cannot show that these models wrote those replies; to check that, grow it yourself.`;
  const where = (d) => (d === 'cpu' ? "a CPU (Kaggle's, not the graphics card that made the record)" : esc(d));
  const again = Array.isArray(q) && q.length ? ` Downloaded from the release and asked the ${r.measured.n} unseen sums again on ${where(q[0].device)}, they gave the record's reply on ${q.map((x) => x.sameAsRecord).join(', ')} of ${r.measured.n}, and got ${q.map((x) => x.right).join(', ')} right, as the record says.` : '';
  return `${base} To tie the replies to the models, the ${w.cells} grown cousins are published (<a href="${esc(w.release)}">the release</a>): each file's fingerprint is the one in the record (tools/fingerprint.py), and py/ask.py asks them the sums.${again} The weights after the rounds were not saved, only their fingerprints.`;
}

// what was tuned before the seal: every practice and sizing run, its settings and its known fault, from the records
function tunedHTML() {
  const t = S.state && S.state.tuning;
  if (!t || !t.runs.length) return 'Every run made before the seal is listed here, with its settings.';
  const row = (r) => `<div class="srow${r.fault ? ' red' : ''}"><div class="d">${esc(r.dot)}</div><div class="nm"><b>${r.kind === 'practice' ? 'Practice' : 'Sizing'} · ${esc(r.labelled)} marked sums · ${esc(r.write === 'backwards' ? 'written backwards' : 'written plainly')}</b><span>${r.right ? `grown cousins right on ${r.right.join(' and ')} of 1,000 · ` : ''}${Math.round(r.seconds / 60)} minutes${r.fault ? ` · ${esc(r.fault)}` : ''}</span>${r.fault ? '<span class="tag rd">fault</span>' : ''}</div></div>`;
  const prac = t.runs.filter((r) => r.kind === 'practice').length, sizes = t.runs.filter((r) => r.kind === 'sizing'), jobs = new Set(sizes.map((r) => r.dot)).size;
  return `<p>Before the seal: ${prac} practice runs and ${jobs} sizing runs (${sizes.length} sizes), ${t.gpuHours} graphics-card hours. Along the way the sums were turned to be written backwards, a fault in how the trainer packed sums was found and fixed, the marked sums went from 400 to 800 because 400 failed and 1,000 left nothing to learn, and the two growth bars were set from practice. Each change was written down, dated by its commit, before the next run: <a href="CLAIMS.md">the page of claims</a>. Where the loop stops working between about 12% and 82% right was never found.</p>` + t.runs.map(row).join('');
}

// THE BROCHURE: what a firm would buy is the method this page shows, done on its own AI claim. Every number below comes
// from data/state.json (the cost kernel, kernel/cost.mjs, on the price lock and the records); our price is nowhere.
function forWhom() {
  const st = S.state, P = (b, t) => `<p><b>${b}</b> ${esc(t)}</p>`;
  const r = st && st.sealed, done = r && ok(r), n = done ? r.verdicts.length : 7;
  return [
    P('In one breath.', 'A vendor, or your own team, says a model, an agent or an upgrade does something. We write that down with you as pass-or-fail claims before any run, seal the files, run it once, and publish every reply with a judge anyone can run.'),
    P('This page is the worked example.', `${n} claims written first, one sealed run, every reply public, the judge in your browser, the grown models released, the job public on Kaggle, and the failures of practice kept in red.`),
    P('For the chief executive.', 'You stop buying AI on a demo. Each claim a supplier or your own team makes arrives as a written test with a public verdict, and a claim that fails stays in view, in red.'),
    P('For the finance director.', 'A decision to spend, renew or stop can rest on a written verdict: every claim has a pass mark set before the run. Whether any fee depends on the verdict is agreed per deployment. The next box prices each level of checking.'),
    P('For operations.', 'An upgrade becomes a decision with evidence: the new version against the old on the same sealed questions, with the run log and the times kept by GitHub and Kaggle, not by the supplier.'),
    P('For the technology lead.', 'Small parts you can read: a pure judge, tested by planting bugs in it on every change; one trainer; the record. Your engineers can re-run everything, or only re-judge it in seconds.'),
    P('For security and data protection.', 'Nothing has to leave your building. The run can be made on your own machines and the judge runs in a browser against files you hold. Public Kaggle is for public data only.'),
    P('For the teams.', 'People check results instead of re-doing them. The judge says in plain words what passed, what failed and why, and the page shows where a number came from.'),
  ].join('');
}

// a first engagement: what you provide, what the supplier does, and the worked example's own timeline from git
const GH = 'https://github.com/sjgant80-hub/genesis-seed';
function buyEngage() {
  const st = S.state, t = st && st.tuning, P = (h, x) => `<p><b>${h}</b> ${x}</p>`;
  return [
    P('What you provide.', 'The claim, from a supplier or your own team; one person who can say what it must mean; and, when code cannot mark the answers, past cases with agreed answers, such as records your staff already decided.'),
    P('What the supplier does.', 'Writes the claims and pass marks with you, before any run; writes the law, the judge and the runner for your claim, each gated by planted bugs; practises on throwaway seeds, listing every change; seals; draws the start from a public random number after the seal; runs once; saves every model it scores.'),
    P('What you receive.', 'The page of claims, the seal, the record of every reply, the judge your staff can run, the saved models, and a page like this one that says what passed, what failed and why.'),
    P('How long.', `This page's worked example took about 11 hours from its first commit to its sealed result, two of them in Kaggle's queue${t ? `, with ${t.runs.filter((x) => x.kind === 'practice').length} practice runs and ${new Set(t.runs.filter((x) => x.kind === 'sizing').map((x) => x.dot)).size} sizing runs on the way` : ''}. A firm's first claim takes longer: agreeing what the claim means is the real work.`),
    P('After the verdict.', 'On a fail, the record shows which claim failed and by how much. Each upgrade is tested on fresh questions the supplier has not seen, held by you. A result that matters can be set to need a pass on, say, 3 of 3 sealed runs, decided before the seal.'),
  ].join('');
}

// what checking costs, level by level, from the cost kernel's numbers in the state (floors, and their sources)
function buyCost() {
  const st = S.state, b = st && st.brochure;
  if (!b || !b.check || !b.gpu) return 'When the figures are on file, the cost of checking a claim is worked out here.';
  const url = (x) => (x && typeof x.source === 'string' ? (x.source.match(/https?:\/\/\S+/) || [null])[0] : null);
  const c = b.check, g = b.gpu, src = b.sources || {}, a = (x, label) => (url(x) ? `<a href="${esc(url(x))}">${label}</a>` : label);
  const t = st.tuning, spoilt = t ? t.runs.filter((r) => r.fault).reduce((x, r) => x + r.seconds, 0) / 3600 : 0;
  const q = st.sealed && st.sealed.asked, P = (h, x) => `<p><b>${h}</b> ${x}</p>`;
  return [
    P('1 · Read the verdict.', `The page of claims (CLAIMS.md) runs to ${c.words.toLocaleString('en-GB')} words, counting each run of letters or digits: about ${c.minutes} minutes at ${b.rates.wpm} words a minute (${a(src.reading, 'Brysbaert, 2019')}). That is £${c.atFloor.toFixed(2)} at the ${a(src.wage, 'National Living Wage')} (£${b.rates.wage.toFixed(2)} an hour, the legal floor) and £${c.atMedian.toFixed(2)} at the ${a(src.median, 'ONS median')} (£${b.rates.median.toFixed(2)}). A qualified reviewer costs more; these are floors, before employer costs.`),
    P('2 · Re-judge it.', 'Seconds of your browser, timed on your own machine when you press the button above. This checks the marking and the bookkeeping, not where the replies came from.'),
    P('3 · Tie the replies to the models.', `Download the released models and ask them the sums (py/ask.py), on one graphics card${q && q.length ? `: asked again, they gave the record's reply on ${q.map((x) => x.sameAsRecord).join(', ')} of 1,000` : ''}. The models after the rounds were not saved here, so this level reaches the grown cousins only.`),
    P('4 · Re-make it.', `The run that counts took ${g.minutes.run} minutes of one graphics card (Kaggle's free Tesla T4).`),
    P('What making a claim this way cost here.', `Before the seal, practice and sizing took ${(g.minutes.tuning / 60).toFixed(1)} graphics-card hours, ${(g.minutes.tuning / g.minutes.run).toFixed(1)} times the run that counts, and ${spoilt.toFixed(1)} of them went on runs a trainer fault spoiled. All ${g.hours} hours (${g.minutes.run} + ${g.minutes.tuning} minutes) fell on 2 and 3 December, inside the account's free ${g.quotaHours} hours a week (its settings page showed 13 h 51 min used that week, other jobs included).`),
    P('Against what you do now.', 'A benchmark you cannot re-run leaves two choices: trust it, or rebuild the test yourself. Here the test, the run and the judge are already published, so checking starts at level 1 and goes as deep as the decision needs.'),
    P('Our price.', 'Not on this page. How it is priced, and the terms, are agreed per deployment, in each deployment\'s agreement.'),
  ].join('');
}

// round 2: the same run on a dot drawn after its seal from a public random number; its verdicts when on file
function round3HTML() {
  const r3 = S.state && S.state.round3;
  if (!r3) return 'Round 3 is not written yet.';
  const head = `<p>The first organ of the fixing layer: the same loop with code's check on every answer, not 15%. An answer enters memory only if four of five minds wrote it AND it is right. Controls in the same run: agreement only, and plain training. ${r3.sealed ? `Sealed ${esc(String(r3.sealedAt).slice(0, 16).replace('T', ' '))} UTC (seal ${esc(r3.sealed.slice(0, 12))}), naming drand round ${esc(r3.round)}${r3.dot ? `; its dot: <b>${esc(r3.dot)}</b>` : ', not out yet'}.` : 'Its claims are written; the seal comes next.'} <a href="round3/CLAIMS.md">Round 3's claims</a>, written before its seal.</p>`;
  const rows = r3.verdicts.map((v) => `<p class="${v.pass === false ? 'bad' : v.pass === true ? 'pass' : 'wait'}"><b>${esc(v.id)} · ${esc(v.name)}.</b> ${v.pass === true ? 'Pass.' : v.pass === false ? 'FAIL, kept.' : 'Sealing now.'} ${esc(v.result)}</p>`).join('');
  const rd = r3.reading, own = rd && rd.alone && Array.isArray(rd.alone.grounded) ? Math.max(...rd.alone.grounded) : null;
  const limits = rd ? `<p><b>What this does not show.</b> Sums have a perfect check, so this gate is only as good as its checker; most work has no such check.${own !== null && own > rd.right.grounded ? ` Inside the grounded arm one mind alone got ${esc(own.toLocaleString('en-GB'))} of 1,000, the vote ${esc(rd.right.grounded)}: the keystone, as sealed, compares the vote with minds trained without the shared memory, and that is the comparison it wins.` : ''}</p>` : '';
  return head + rows + limits;
}
function round4HTML() {
  const r4 = S.state && S.state.round4;
  if (!r4) return 'Round 4 is not written yet.';
  const head = `<p>The third organ of the fixing layer: each cousin eats its own diet (its own resample of the same marked sums) and its own two-in-five slice of the shared memory, so the five stay cousins, not clones. Controls in the same run: the undifferentiated cousins, the clones, plain training. ${r4.sealed ? `Sealed ${esc(String(r4.sealedAt).slice(0, 16).replace('T', ' '))} UTC (seal ${esc(r4.sealed.slice(0, 12))}), naming drand round ${esc(r4.round)}${r4.dot ? `; its dot: <b>${esc(r4.dot)}</b>` : ', not out yet'}.` : 'Its claims are written; the seal comes next.'} <a href="round4/CLAIMS.md">Round 4's claims</a>.</p>`;
  const rows = r4.verdicts.map((v) => `<p class="${v.pass === false ? 'bad' : v.pass === true ? 'pass' : 'wait'}"><b>${esc(v.id)} · ${esc(v.name)}.</b> ${v.pass === true ? 'Pass.' : v.pass === false ? 'FAIL, kept.' : 'Sealing now.'} ${esc(v.result)}</p>`).join('');
  const rd = r4.reading;
  if (!rd) return head + rows;
  const r3s = S.state.round3 && S.state.round3.reading && S.state.round3.reading.same, g3 = r3s && typeof r3s.grounded === 'number' ? r3s.grounded : null;
  const f3 = (x) => esc(Number(x).toFixed(3)), V = r4.verdicts, pass = V.filter((v) => v.pass === true).length;
  const read = `<p><b>${pass} of ${V.length} claims passed.</b> The number that matters is how often one mind's mistake is a mistake another mind made too: near 0, each mind errs its own way and a vote among them catches the slip; at 1, all five make the same mistake and no vote can. That share was ${f3(rd.same.grown)} for the five grown minds before any shared memory; at the last round ${f3(rd.same.diff)} for the differentiated cousins, ${f3(rd.same.agree)} for the undifferentiated cousins, ${f3(rd.same.clones)} for the clones and ${f3(rd.same.plain)} for plain training. Voting, the differentiated cousins got ${esc(rd.right.diff)} of 1,000 held-out sums, the undifferentiated cousins ${esc(rd.right.agree)}, plain training ${esc(rd.right.plain)}.</p>`;
  const limits = `<p><b>What this does not show.</b> Differentiation slowed the five minds' mistakes becoming one mistake (${f3(rd.same.agree)} down to ${f3(rd.same.diff)}) but did not stop it: the share still rose by ${f3(rd.same.diff - rd.same.grown)}, past the sealed bar of 0.1, so D1 stays red. ${g3 !== null ? `Round 3's grounded gate held the same share at ${f3(g3)}, so on these runs a check against reality did more than a different diet. ` : ''}It is one run on one dot; sums have a perfect check, which D3's oracle leans on, and most work has none. D2's role grid and D3's reserve hold by the kernels' construction once they run, as the claims said before the seal. Kaggle's free queue held the first copy of the run for 7 hours without starting it, so a second copy of the same sealed commit was sent; that copy is the only one that ran, and nothing was run again after a result.</p>`;
  return head + read + rows + limits;
}
function round2HTML() {
  const r2 = S.state && S.state.round2;
  if (!r2) return 'Round 2 is not sealed yet.';
  const head = `<p>Sealed ${esc(String(r2.sealedAt).slice(0, 16).replace('T', ' '))} UTC (seal ${esc(r2.sealed.slice(0, 12))}), naming drand round ${esc(r2.round)}, due ${esc(String(r2.due).slice(11, 16))} UTC.${r2.dot ? ` Its number came out after the seal; two relays agreed, and it is the hash of the round's signature. With the seal it sets the dot: <b>${esc(r2.dot)}</b>.` : ' Its number is not out yet.'} Same genome, trainer, law, judge and pass marks as round 1. <a href="round2/CLAIMS.md">Round 2's claims</a>, written before its seal.</p>`;
  const run = r2.run;
  if (!run) return head + `<p>${r2.dot ? "The run on Kaggle's free Tesla T4 is made once, from the commit that records the number. Its result will be here, pass or fail." : ''}</p>`;
  if (!run.measured || !run.measured.ok) return head + `<p class="fail">The record does not read: ${esc(run.measured ? run.measured.why : 'missing')}</p>`;
  const m = run.measured, V = run.verdicts, pass = V.filter((v) => v.pass === true).length, a = run.after;
  return head + `<p><b>${pass} of ${V.length} claims passed.</b> Together ${m.round0} → ${lastRight(m, 'cousins')} of ${m.n}; more steps on the marked sums alone ${lastRight(m, 'more steps, no new answers')}; clones ${lastRight(m, 'clones')}; of what the cousins kept, ${pct(m.keptPrecision)} was right; ${m.mismatches} mismatches.${a ? ` Cousin 1 alone: ${a.cousin1.start} at the start, ${a.cousin1.cousins} beside four different cousins, ${a.cousin1.clones} taught by copies of itself.` : ''}</p>`
    + V.map((v) => `<div class="srow ${v.pass === false ? 'red' : v.pass === null ? 'gold' : ''}"><div class="d">${v.id}</div><div class="nm"><b>${esc(v.name)}</b><span>${esc(v.result)}</span>${v.pass === true ? '<span class="tag cy">pass</span>' : v.pass === false ? '<span class="tag rd">fail · kept</span>' : PENDING}</div></div>`).join('');
}

// the risks, answered straight, and the case for the board, with the evidence for each thing the method caught
function buyRisk() {
  const st = S.state, r = st && st.sealed, a = r && r.after, P = (h, x) => `<p><b>${h}</b> ${x}</p>`;
  const r2 = st && st.round2;
  return [
    P('It proves only what is written down.', 'A narrow claim gives a narrow proof. Here: one skill, adding numbers up to 99.'),
    P('Passing is not the same as worth buying.', a ? `Here every claim passed, yet about 200 more marked sums would have done about as much. So a claim against the cheapest alternative belongs among the claims, written first.` : 'A claim against the cheapest alternative belongs among the claims, written first.'),
    P('A claim can pass for the wrong reason.', a ? `S3, as written, would have passed before any loop: the five together against cousin 1 alone won ${a.s3AtStart.w} and lost ${a.s3AtStart.l}. The like-for-like comparison is cousin 1 taught two ways (${a.cousin1.cousins} against ${a.cousin1.clones}). Each claim should be checked against a do-nothing start before the seal.` : 'Each claim should be checked against a do-nothing start before the seal.'),
    P('Practice can steer a result.', 'Writing changes down shows tuning; it does not stop it. Here the sealed run repeated settings practice already knew to pass. A firm can set limits: pass marks it approves before any practice, a cap on practice runs, and every practice run listed in the verdict.'),
    P('Luck, and several claims at once.', 'Each comparison passes at luck of 1 in 32: five wins with no loss is the smallest result that can. S1, S2 and S3 are each tested at that bar with no correction for testing three; a firm testing many claims should set a stricter one.'),
    P('Run once.', r2 && r2.sealed ? `Round 1's dot was public from the first commit, so nothing proves it was not tried first. Round 2 is sealed (seal ${esc(r2.sealed.slice(0, 12))}) and its dot comes from drand round ${esc(r2.round)}, published after the seal${r2.dot ? `: dot ${esc(r2.dot)}` : ', not out yet'}.` : 'Round 1\'s dot was public from the first commit, so nothing proves it was not tried first; a next round draws its dot from a public random number after the seal.'),
    P('The case for the board.', `On this page the method caught its own builder, before anyone relied on the result: a fault in the trainer, found by a sizing run (<a href="${GH}/commit/9bf2ea4">9bf2ea4</a>); a false sentence, "each round they trained only on sums at least four of them agreed on", when they also re-trained on the 800 marked sums; and a headline, "a mind grows from it, then teaches itself", when one mind on its own answers did not improve (both fixed in <a href="${GH}/commit/e0b40fe">e0b40fe</a>). Ask for the next AI claim you buy to come this way.`),
  ].join('');
}

function render() {
  const st = S.state, V = st ? st.verdicts : [];
  const L = lines(), paras = (x) => (Array.isArray(x) ? x : [x]).map((p) => `<p>${esc(p)}</p>`).join('');
  $('subLine').textContent = L[0]; $('provedLine').innerHTML = paras(L[1]); $('readLine').innerHTML = paras(L[2]);
  $('growStack').innerHTML = growHTML();
  $('samples').innerHTML = samplesHTML();
  $('receipts').innerHTML = receipts();
  $('rewriteStack').innerHTML = rewriteHTML();
  $('claimStack').innerHTML = V.map((v) => `<div class="srow ${v.pass === false ? 'red' : v.pass === null ? 'gold' : ''}"><div class="d">${v.id}</div><div class="nm"><b>${esc(v.name)}</b><span>${esc(v.result)}</span>${v.pass === true ? '<span class="tag cy">pass</span>' : v.pass === false ? '<span class="tag rd">fail · kept</span>' : PENDING}</div></div>`).join('');
  $('bars').innerHTML = (st ? st.claims : []).map((c) => `<p><b>${c.id} · ${esc(c.name)}.</b> ${esc(c.bar[0].toUpperCase() + c.bar.slice(1))}.</p>`).join('') + '<p>Written down in <a href="CLAIMS.md">the page of claims</a> before the run that counts.</p>';
  const sl = st && st.seal;
  $('sealLine').textContent = !sl ? 'Not sealed yet: the claims are on file, the seal comes before the run that counts.' : `Sealed on ${String(sl.sealed).slice(0, 10)} at ${String(sl.sealed).slice(11, 16)} UTC (seal ${sl.sha256.slice(0, 12)}).${sl.holds ? ' Every sealed file matched when this page was built.' : ' THE SEAL DOES NOT HOLD: ' + sl.wrong.join('; ') + '.'}${sl.pushed ? ` GitHub's own clock has the sealed commit at ${String(sl.pushed.gateCreated).slice(11, 16)} UTC (gate run ${sl.pushed.gateRun}); the run that counts was sent to Kaggle after it, at ${String(sl.pushed.sentToKaggle).slice(11, 16)}.` : ''}`;
  $('trace').innerHTML = traceHTML();
  $('practiceStack').innerHTML = practiceHTML();
  $('round2Stack').innerHTML = round2HTML();
  $('round3Stack').innerHTML = round3HTML();
  $('round4Stack').innerHTML = round4HTML();
  $('beforeCite').innerHTML = beforeCiteHTML();
  $('tuned').innerHTML = tunedHTML();
  const pr = st ? st.practice : [];
  $('practiceLine').textContent = pr.length ? `Practice runs on file, never counted: ${pr.map((r) => `dot ${r.dot}${ok(r) ? ` (together ${r.measured.round0} → ${lastRight(r.measured, 'cousins')} of ${r.measured.n})` : ''}`).join('; ')}.` : 'No practice run is on file yet.';
  $('forWhom').innerHTML = forWhom();
  $('buyEngage').innerHTML = buyEngage();
  $('buyCost').innerHTML = buyCost();
  $('buyRisk').innerHTML = buyRisk();
  $('runAgain').textContent = ['git clone https://github.com/sjgant80-hub/genesis-seed', 'cd genesis-seed', 'node --test', `python py/genesis_seed.py --dot ${st ? st.genome.dot : 20261202} --out grown`].join('\n');
  const n = (p) => V.filter((v) => v.pass === p).length;
  $('facet').innerHTML = st && st.sealed ? `${n(true)} of ${V.length} claims passed · ${n(false)} failed · hover or tap a face to read its claim` : 'The claims are written. The run that counts is still to come.';
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (V[i] ? (V[i].pass === true ? 1 : V[i].pass === false ? 3 : 2) : 0)));
}

// Judge it again: fetch the genome and the raw record, and rule on them here with the judge inlined above.
async function rejudge() {
  const out = $('rejudgeOut'), st = S.state, sh = shown();
  if (!st || !sh) { out.innerHTML = 'There is no run on file yet, so there is nothing to judge.'; return; }
  out.innerHTML = 'Fetching every reply…';
  const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
  const path = sh.practice ? `data/practice/${sh.run.dot}/record.json` : `data/runs/${sh.run.dot}/record.json`;
  const [g, rec] = await Promise.all([getJSON('genome.json'), getJSON(path)]);
  if (!g || !rec) { out.innerHTML = '<span class="fail">Could not fetch the record.</span>'; return; }
  // a practice run is judged by the genome it was grown from (the record carries it); the run that counts, only by genome.json
  const again = JUDGE.verdicts(JUDGE.measure(rec, sh.practice && rec.genome ? rec.genome : g)), page = sh.run.verdicts;
  const same = again.every((v, i) => page[i] && page[i].id === v.id && page[i].pass === v.pass && page[i].result === v.result);
  out.innerHTML = `<span class="pass">Judged again here.</span> ${sh.practice ? 'Practice run (never counted). ' : ''}${again.map((v) => `${v.id} ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL' : 'not ruled on'}`).join(', ')}. ` + (same ? 'That is what this page says.' : '<span class="fail">That is NOT what this page says.</span>') + ` It took ${(((typeof performance !== 'undefined' ? performance : Date).now() - t0) / 1000).toFixed(1)} seconds here.`;
}

// Try the vote: the seed's own vote on what you type.
const VOTE = ['v0', 'v1', 'v2', 'v3', 'v4'];
function tryVote() {
  const v = GENESIS.vote(VOTE.map((id) => $(id).value), 4);
  $('voteOut').innerHTML = v.kept ? `<span class="pass">Kept:</span> ${esc(v.answer)}, written by ${v.count} of 5. ${v.answer === '95' ? 'It is right; all five train on it.' : '<span class="fail">It is wrong, and all five train on it anyway.</span> Agreement is not truth: in the first practice run, cousins that had not yet learned to add agreed mostly on wrong sums. That is why the judge checks every kept answer, and why clones, who always agree, are an arm of their own.'}` : `<span class="fail">Not kept.</span> ${v.answer === null ? 'No well-formed answer.' : `The most-written answer, ${esc(v.answer)}, has ${v.count} of 5; it needs 4.`} Nothing is learned from this sum.`;
}
function clones() { for (const id of VOTE) $(id).value = $('v0').value === '95' ? '96' : $('v0').value; tryVote(); }

const ready = (async () => {
  S.state = await getJSON('data/state.json');
  render();
  $('rejudge').addEventListener('click', rejudge);
  $('tryVote').addEventListener('click', tryVote);
  $('clones').addEventListener('click', clones);
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = S.state && S.state.verdicts[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'run to come'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge, tryVote, clones };
