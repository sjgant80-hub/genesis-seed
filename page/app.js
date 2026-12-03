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
  const proved = [`${pass} of the ${V.length} claims passed.${failed}`];
  if (ok(st.sealed)) {
    const m = st.sealed.measured, lo = Math.min(...m.base), hi = Math.max(...m.base);
    const twins = (st.practice || []).filter((r) => r.sealedGenome && ok(r) && r.verdicts.every((v) => v.pass === true)).map((r) => r.dot);
    const weak = weakStart();
    proved.push(`One sealed run, one skill code can check (adding numbers up to 99), and a strong start: each grown cousin already got ${lo} to ${hi} of ${m.n} unseen sums right.`);
    if (weak) proved.push(`From a weak start (practice dot ${weak.dot}, about ${weak.pct}% right) the cousins agreed mostly on wrong answers and never improved.`);
    if (twins.length) proved.push(`Practice ${twins.length === 1 ? 'run' : 'runs'} ${twins.join(' and ')}, same genome, never counted: every claim passed there too.`);
  }
  return [`Grown from one file on a free graphics card, then taught by itself. ${pass} of the ${V.length} claims passed.${failed}`, proved, ok(st.sealed) ? readingOf(st.sealed.measured, false) : st.sealed.measured.why];
}
function readingOf(m, practice) {
  const head = practice ? 'In practice (never counted): ' : 'What the numbers mean: ';
  const last = (arm) => m.arms[arm][m.rounds - 1].perModel[0];
  const all = `${head}before teaching itself, the five cousins together were right on ${m.round0} of ${m.n} unseen sums. After ${m.rounds} rounds on their own agreed answers, ${lastRight(m, 'cousins')}. Training as long on the marked sums alone gave ${lastRight(m, 'more steps, no new answers')}; clones gave ${lastRight(m, 'clones')}.`;
  // one cousin on its own is the plainest comparison: the same starting mind, taught three ways
  return [all, `Cousin 1 alone: ${m.base[0]} at the start; ${last('cousins')} taught beside four different cousins; ${last('clones')} taught by copies of itself; ${last('more steps, no new answers')} trained as long on the marked sums alone.`];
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
    [lastRight(m, 'clones'), lastRight(m, 'cousins'), 'after the last round: clones, then cousins'],
  ];
  return R.map(([a, b, lab]) => `<div class="stat reveal"><div class="n"><span class="was">${esc(a)}</span><span class="arrow">→</span><span class="now">${esc(b)}</span></div><div class="lab">${esc(lab)}</div><a class="src" href="${src}">receipt: every reply ↗</a></div>`).join('')
    + `<div class="stat reveal"><div class="n"><span class="now">${esc(pct(m.keptPrecision))}</span></div><div class="lab">of the answers the cousins kept were right (${m.keptRight} of ${m.keptAll}), checked by code after the run</div><a class="src" href="${src}">receipt: every reply ↗</a></div>`;
}

function rewriteHTML() {
  const sh = shown();
  if (!sh) return 'When a run is on file, each round\'s weights are shown here: their fingerprint, and how far they moved.';
  const m = sh.run.measured;
  return (sh.practice ? '<p>Practice run, never counted.</p>' : '') + Object.entries(sh.run.rewrite).map(([arm, rs]) => `<p><b>${esc(arm)}</b></p>` + rs.map((r, k) => `<div class="srow"><div class="d">R${r.round}</div><div class="nm"><b>${esc(r.weights || '—')}</b><span>${r.moved != null ? `the first mind's weights moved ${esc(pct(r.moved))} from the round before` : ''}${ok(sh.run) ? ` · together right on ${m.arms[arm][k].right} of ${m.n} unseen sums` : ''}</span></div></div>`).join('')).join('');
}

// what each practice run showed, worked out from its record: never counted, kept because each one changed the next
const span = (xs) => { const a = Math.min(...xs), b = Math.max(...xs); return a === b ? `${a}` : `${a} to ${b}`; };
function practiceHTML() {
  const pr = (S.state && S.state.practice) || [];
  if (!pr.length) return 'No practice run is on file yet.';
  return pr.map((r) => {
    const m = r.measured, how = r.form === 'backwards' ? 'sums written backwards, units first' : 'sums written plainly';
    const body = ok(r)
      ? `each grown cousin right on ${span(m.base)} of ${m.n} unseen sums${m.formedBase ? `, and wrote an answer at all on ${span(m.formedBase)}` : ''} · of the answers the cousins kept, ${m.keptRight} of ${m.keptAll} ${m.keptRight === 1 ? 'was' : 'were'} right (${pct(m.keptPrecision)}) · together ${m.round0} → ${lastRight(m, 'cousins')} after ${m.rounds} rounds; training as long on the marked sums alone ${lastRight(m, 'more steps, no new answers')}; clones ${lastRight(m, 'clones')}`
      : esc(m ? m.why : 'does not read');
    // the self-teaching claims (S1 to S4) this practice run would have failed, in red: practice failures stay in view
    const red = ok(r) ? r.verdicts.filter((v) => /^S[1-4]$/.test(v.id) && v.pass === false).map((v) => `<span class="tag rd">${esc(v.id)} fail</span>`).join(' ') : '';
    return `<div class="srow${red ? ' red' : ''}"><div class="d">${esc(r.dot)}</div><div class="nm"><b>Practice dot ${esc(r.dot)} · ${esc(how)}</b><span>${body}</span>${red}</div></div>`;
  }).join('') + '<p>What each one changed, and why, is written down with its date in <a href="CLAIMS.md">the page of claims</a>, before the next run started.</p>';
}

function traceHTML() {
  const sh = shown(), t = sh && sh.run.trace;
  if (!t) return 'When a run is on file, one sum the cousins got wrong before the loop and right after it is followed here, answer by answer.';
  return `<p><b>${esc(t.sum)}</b> (the answer is ${esc(t.truth)}).${sh.practice ? ' Practice run, never counted.' : ''}</p><p>Before teaching themselves, the five cousins wrote: ${t.before.map((x) => `<code>${esc(x || '·')}</code>`).join(' ')}.</p>`
    + t.rounds.map((r, k) => `<p>After round ${k + 1}: ${r.map((x) => `<code>${esc(x || '·')}</code>`).join(' ')}.</p>`).join('') + '<p>Nobody told them the answer. Each round they trained only on sums at least four of them agreed on.</p>';
}

// the weakest start practice found among runs whose cousins wrote answers at all, when agreement there was mostly wrong
function weakStart() {
  const answered = (r) => Array.isArray(r.measured.formedBase) && r.measured.formedBase.every((f) => f >= 0.9 * r.measured.n);
  const pr = ((S.state && S.state.practice) || []).filter((r) => r.form === 'backwards' && ok(r) && answered(r));
  const start = (r) => r.measured.base.reduce((a, b) => a + b, 0) / r.measured.base.length / r.measured.n;
  const w = pr.filter((r) => start(r) < 0.5 && r.measured.keptPrecision < 0.5).sort((a, b) => start(a) - start(b))[0];
  return w ? { dot: w.dot, pct: Math.round(start(w) * 100) } : null;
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

function forWhom() {
  const st = S.state, P = (b, t) => `<p><b>${b}</b> ${esc(t)}</p>`;
  const done = st && st.sealed && ok(st.sealed);
  const passed = (id) => done && (st.sealed.verdicts.find((v) => v.id === id) || {}).pass === true;
  return [
    P('For whoever runs the work.', 'A model you grow from a file you hold, on a free graphics card, in under two hours. No account, no vendor, no per-seat fee.'),
    P('For the money person.', 'The cost is graphics-card time, and this ran on Kaggle\'s free tier. The self-teaching rounds need no labelled data beyond the first 800 sums.'),
    P('For the technology lead.', 'Two short checked files (the law and the judge) and one trainer. Every reply is published; your browser re-marks them with the same code.'),
    P('For whoever carries the risk.', `Agreement can still be wrong.${lineOf()} The judge counts how many kept answers were right, and the clone arm shows what happens when there is no diversity.`),
    P('The case for the board.', done ? (passed('S1') && passed('S2') ? 'On a checkable skill, small models you grow yourself taught themselves from their own agreed answers, beyond what extra training gives.' : 'On this run the claims that say it teaches itself did not all pass. Do not build on the ones in red.') : 'When the run that counts is on file, this says what it showed, pass or fail.'),
    P('How to roll it out.', 'Pick a job where code can check the answer. Grow several cousins from different dots, and first make sure each one is already mostly right on its own: below that line, what they agree on is mostly wrong. Keep only what most agree on, and test on sums they never saw, as this page does.'),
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
  $('sealLine').textContent = !sl ? 'Not sealed yet: the claims are on file, the seal comes before the run that counts.' : `Sealed on ${String(sl.sealed).slice(0, 10)} at ${String(sl.sealed).slice(11, 16)} UTC (seal ${sl.sha256.slice(0, 12)}).${sl.holds ? ' Every sealed file still matches.' : ' THE SEAL DOES NOT HOLD: ' + sl.wrong.join('; ') + '.'}${sl.pushed ? ` GitHub's own clock has the sealed commit at ${String(sl.pushed.gateCreated).slice(11, 16)} UTC (gate run ${sl.pushed.gateRun}); the run that counts was sent to Kaggle after it, at ${String(sl.pushed.sentToKaggle).slice(11, 16)}.` : ''}`;
  $('trace').innerHTML = traceHTML();
  $('practiceStack').innerHTML = practiceHTML();
  const pr = st ? st.practice : [];
  $('practiceLine').textContent = pr.length ? `Practice runs on file, never counted: ${pr.map((r) => `dot ${r.dot}${ok(r) ? ` (together ${r.measured.round0} → ${lastRight(r.measured, 'cousins')} of ${r.measured.n})` : ''}`).join('; ')}.` : 'No practice run is on file yet.';
  $('forWhom').innerHTML = forWhom();
  $('runAgain').textContent = ['git clone https://github.com/sjgant80-hub/genesis-seed', 'cd genesis-seed', 'node --test', `python py/genesis_seed.py --dot ${st ? st.genome.dot : 20261202} --out grown`].join('\n');
  const n = (p) => V.filter((v) => v.pass === p).length;
  $('facet').innerHTML = st && st.sealed ? `${n(true)} claims passed · ${n(false)} failed and kept · point at a face` : 'The claims are written. The run that counts is still to come.';
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (V[i] ? (V[i].pass === true ? 1 : V[i].pass === false ? 3 : 2) : 0)));
}

// Judge it again: fetch the genome and the raw record, and rule on them here with the judge inlined above.
async function rejudge() {
  const out = $('rejudgeOut'), st = S.state, sh = shown();
  if (!st || !sh) { out.innerHTML = 'There is no run on file yet, so there is nothing to judge.'; return; }
  out.innerHTML = 'Fetching every reply…';
  const path = sh.practice ? `data/practice/${sh.run.dot}/record.json` : `data/runs/${sh.run.dot}/record.json`;
  const [g, rec] = await Promise.all([getJSON('genome.json'), getJSON(path)]);
  if (!g || !rec) { out.innerHTML = '<span class="fail">Could not fetch the record.</span>'; return; }
  // a practice run is judged by the genome it was grown from (the record carries it); the run that counts, only by genome.json
  const again = JUDGE.verdicts(JUDGE.measure(rec, sh.practice && rec.genome ? rec.genome : g)), page = sh.run.verdicts;
  const same = again.every((v, i) => page[i] && page[i].id === v.id && page[i].pass === v.pass && page[i].result === v.result);
  out.innerHTML = `<span class="pass">Judged again here.</span> ${sh.practice ? 'Practice run (never counted). ' : ''}${again.map((v) => `${v.id} ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL' : 'not ruled on'}`).join(', ')}. ` + (same ? 'That is what this page says.' : '<span class="fail">That is NOT what this page says.</span>');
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
