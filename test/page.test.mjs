// page.test.mjs — the page is exactly its build; it meets the house standard; nothing on it is dead; and it says no
// more than the records on file. The last part is rehearsed on MADE-UP records in a scratch folder, which never leave it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { page, stateNow, KERNELS, BAKED, body } from '../scripts/make-page.mjs';
import STANDARD from '../vendor/house/standard.mjs';
import { problems, hash32, vote, anchored, want } from '../kernel/genesis.mjs';
import { now } from '../tools/seal.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').split('\r\n').join('\n');
const seen = (h) => h.slice(h.indexOf('<body>'), h.indexOf('<script type="module">'));
const shown = (h) => seen(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const gate = (h) => { const r = STANDARD.check(h); assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join(' | ')); };

test('index.html is exactly the build of page/ and the kernels, baked from the records on file', async () => {
  assert.equal(read('data/state.json'), stateNow(ROOT), 'run node scripts/make-page.mjs');
  assert.equal(read('index.html'), await page(ROOT), 'run node scripts/make-page.mjs');
  for (const [ns, file] of KERNELS) assert.ok(read('index.html').includes(`const ${ns} = (() => {\n${body(read(file), file).code}\n`), `${file} is inlined as built`);
});

test('the page meets the house standard, and nothing on it is dead', () => {
  const html = read('index.html'); gate(html);
  const template = read('page/template.html'), app = read('page/app.js'), ids = [...template.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const m of template.matchAll(/<button[^>]*\sid="([^"]+)"/g)) assert.ok(app.includes(`$('${m[1]}').addEventListener('click'`), `the button #${m[1]} does nothing`);
  for (const m of template.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), `a link goes to #${m[1]}`);
  for (const id of BAKED) assert.ok(ids.includes(id), `the build bakes #${id}, which is not on the page`);
  for (const m of app.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(m[1]) || /^v[0-4]$/.test(m[1]), `the script asks for #${m[1]}`);
  for (const m of seen(html).matchAll(/href="([^"#][^"]*)"/g)) if (!/^https?:/.test(m[1]) && !/^data\/(runs|practice)\//.test(m[1])) assert.ok(existsSync(join(ROOT, m[1])), `a link goes to ${m[1]}, which is not in the repository`);
  assert.ok(!/[κφ◊]|torus|\bkar-mind\b|si-didy/i.test(shown(html)), 'no private shorthand on the page');
});

test('the page as it stands says no more than the records on file', () => {
  const s = JSON.parse(read('data/state.json')), text = shown(read('index.html'));
  for (const v of s.verdicts) assert.ok(text.includes(v.name) && text.includes(v.result), `${v.id} is on the page with its result`);
  if (!s.sealed) assert.ok(!/claims passed/.test(text) && text.includes('The run that counts. Not made yet.'));
});

// ── rehearsals on made-up records (a model that always answers by a hash; nothing here is about real models) ──
const G = JSON.parse(read('genome.json'));
const reply = (who, r, p, skill) => (hash32(`${who}|${r}|${p}`) % 100 < skill ? `${want(G, p)}\n` : `${want(G, [p[0], p[1] + 1])}\n`);
function madeUp(dot) {
  const g = { ...G, dot }, P = problems(g), N = g.loop.cousins, R = g.loop.rounds;
  const sk = (arm, m, r) => (arm === 'clones' ? 30 - 3 * r : arm === 'more steps, no new answers' ? 30 + r : 30 + 12 * r) + m;
  const arms = {};
  for (const arm of g.loop.arms) {
    arms[arm] = [];
    for (let r = 1; r <= R; r++) {
      const ms = arm === 'clones' ? [0] : [...Array(N).keys()], who = (m) => `${arm}${m}`;
      const rec = { round: r, weights: ms.map((m) => `w${arm}${m}${r}`.padEnd(64, '0')), moved: 0.0123 * r, heldOut: ms.map((m) => P.heldOut.map((p) => reply(who(m), r, p, sk(arm, m, r)))) };
      if (arm !== 'more steps, no new answers') {
        rec.pool = ms.map((m) => P.pool.map((p) => reply(who(m), `p${r}`, p, sk(arm, m, r))));
        const lists = arm === 'clones' ? Array(N).fill(rec.pool[0]) : rec.pool;
        rec.kept = []; rec.droppedByAnchor = [];
        P.pool.forEach((p, i) => { const v = vote(lists.map((l) => l[i]), g.loop.quorum); if (!v.kept) return; if (arm === 'cousins+anchor' && anchored(g, i) && v.answer !== want(g, p)) rec.droppedByAnchor.push(i); else rec.kept.push(i); });
      }
      arms[arm].push(rec);
    }
  }
  const grown = Array.from({ length: N }, (_, m) => ({ cousin: m, params: 10721664, bitsPerChar: 1.8 + m / 50, curve: [[0, 4.2], [5999, 1.3]], weights: `g${m}`.padEnd(64, '0'), samples: [`Once upon a time there was a made-up story ${m}.`], heldOut: P.heldOut.map((p) => reply(`base${m}`, 0, p, 30 + m)) }));
  return { v: 'genesis-seed/record/1', dot, genome: G, vocab: Array(66).fill('x'), machine: { device: 'Tesla T4' }, seconds: 3600, grown, arms };
}
function rehearse({ practice = false, sealed = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'genesis-page-'));
  for (const d of ['kernel', 'py', 'tasks', 'tools', 'page', 'vendor', 'scripts']) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
  for (const f of ['genome.json', 'CLAIMS.md', 'icon.svg']) cpSync(join(ROOT, f), join(dir, f));
  if (practice) { mkdirSync(join(dir, 'data/practice/101'), { recursive: true }); writeFileSync(join(dir, 'data/practice/101/record.json'), JSON.stringify(madeUp(101))); }
  if (sealed) {
    writeFileSync(join(dir, 'SEAL.json'), JSON.stringify({ ...now(dir), sealed: '2026-01-02T03:04:05.000Z' }));
    mkdirSync(join(dir, `data/runs/${G.dot}`), { recursive: true }); writeFileSync(join(dir, `data/runs/${G.dot}/record.json`), JSON.stringify(madeUp(G.dot)));
  }
  mkdirSync(join(dir, 'data'), { recursive: true });
  writeFileSync(join(dir, 'data/state.json'), stateNow(dir));
  return dir;
}

test('with only a practice run on file, the page says practice, never counted, and rules on nothing', async () => {
  const dir = rehearse({ practice: true });
  try {
    const html = await page(dir), text = shown(html), s = JSON.parse(stateNow(dir));
    gate(html);
    assert.ok(text.includes('Practice run, dot 101, never counted.') && text.includes('In practice (never counted): before teaching itself'));
    assert.ok(text.includes('1 practice run is on file, never counted.') && text.includes('Practice runs on file, never counted: dot 101'));
    assert.ok(text.includes('The run that counts. Not made yet.') && !/claims passed/.test(text));
    assert.ok(s.verdicts.every((v) => v.pass === null) && (seen(html).match(/run to come/g) || []).length >= 7);
    assert.ok(text.includes('Once upon a time there was a made-up story 0.'), 'the cell\'s own words are shown');
    assert.ok(text.includes('10,721,664 weights'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('with the sealed run on file, the page rules on every claim from it, with receipts and one sum followed', async () => {
  const dir = rehearse({ practice: true, sealed: true });
  try {
    const html = await page(dir), text = shown(html), s = JSON.parse(stateNow(dir)), m = s.sealed.measured;
    gate(html);
    assert.equal(s.seal.holds, true);
    assert.ok(s.verdicts.every((v) => v.pass !== null), JSON.stringify(s.verdicts.map((v) => [v.id, v.result])));
    const pass = s.verdicts.filter((v) => v.pass).length;
    assert.ok(text.includes(`${pass} of the 7 claims passed`));
    assert.ok(text.includes(`together were right on ${m.round0} of ${m.n} unseen sums`));
    assert.ok(seen(html).includes(`href="data/runs/${G.dot}/record.json"`), 'each receipt links every reply');
    assert.ok(text.includes('The run that counts, dot 20261202.'));
    assert.ok(text.includes('Sealed on 2026-01-02 at 03:04 UTC') && text.includes('Every sealed file matched when this page was built.'));
    assert.ok(s.sealed.trace === null || text.includes(`(the answer is ${s.sealed.trace.truth})`));
    if (s.verdicts.some((v) => v.pass === false)) assert.ok(text.includes('fail · kept') && text.includes('Failed, and kept here in red'));
    assert.ok(text.includes("the first mind's weights changed by 1.2% (a change, not a gain)"), 'the rewrite is shown round by round');
    assert.ok(text.includes('tests of the idea (S1 to S4)') && text.includes('Read this before you cite it') && text.includes('What was tuned before the seal'), 'the result says what it leans on, and what was tuned');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
