// round2.test.mjs — round 2's check, rehearsed in a temporary folder with a real drand round, then broken link by link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, now, SEALED } from '../tools/seal2.mjs';
import { BEACON, roundDue, dotOf, fill } from '../kernel/beacon.mjs';
import { tasks } from '../kernel/genesis.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REAL = {
  round: 6694266,
  randomness: '316d3a1f783ae54b1021081c30fdbe244b8595bb1ac96b97f9a5c70afb3a41f7',
  signature: 'b1fce887659cebc7c9056d6347c97455367b5eeee32e49a6bce9bd9b6551e2cc55a0d64e4cc6f0ee7c005fe6c6369ad60a4882e6977c803a0fed5cb76dd30ecce4c11a3587a5462ef7e793f98c98c1a36335fab009aee74bd582aa18046f00d4',
};

function rehearse({ sealedAt = '2026-12-03T00:20:00.000Z' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'genesis-r2-'));
  for (const f of SEALED) { mkdirSync(dirname(join(dir, f)), { recursive: true }); cpSync(join(ROOT, f), join(dir, f)); }
  const seal = { ...now(dir), sealed: sealedAt, beacon: { chain: BEACON.chain, round: REAL.round, due: roundDue(REAL.round) } };
  writeFileSync(join(dir, 'round2/SEAL.json'), JSON.stringify(seal));
  const dot = dotOf(seal.sha256, REAL.randomness), filled = fill(JSON.parse(readFileSync(join(dir, 'round2/genome.json'), 'utf8')), dot);
  writeFileSync(join(dir, 'round2/BEACON.json'), JSON.stringify({ ...REAL, dot }));
  mkdirSync(join(dir, 'round2/run/tasks'), { recursive: true });
  writeFileSync(join(dir, 'round2/run/genome.json'), JSON.stringify(filled, null, 1) + '\n');
  writeFileSync(join(dir, `round2/run/tasks/${dot}.json`), JSON.stringify(tasks(filled)) + '\n');
  return { dir, seal, dot, filled };
}
const edit = (dir, f, fn) => writeFileSync(join(dir, f), fn(readFileSync(join(dir, f), 'utf8')));

test('the repository as it is: round 2 holds, or is not sealed yet', () => {
  assert.deepEqual(check(ROOT), []);
});

test('a whole round 2 in a folder holds; each broken link is named', () => {
  const r = rehearse();
  try {
    assert.deepEqual(check(r.dir), []);
    assert.ok(r.dot >= 1 && r.dot <= 2 ** 31);
    edit(r.dir, 'round2/CLAIMS.md', (t) => t + '\nchanged after the seal\n');
    assert.deepEqual(check(r.dir), ['round2/CLAIMS.md has changed since round 2\'s seal', 'round 2\'s seal hash is not the hash of its files']);
  } finally { rmSync(r.dir, { recursive: true, force: true }); }
  const late = rehearse({ sealedAt: '2026-12-03T00:50:00.000Z' });
  try { assert.deepEqual(check(late.dir), ['the number round 2\'s seal names was already out when the seal was made'], 'sealed the instant the number came out is too late'); } finally { rmSync(late.dir, { recursive: true, force: true }); }
  const b = rehearse();
  try {
    edit(b.dir, 'round2/BEACON.json', (t) => JSON.stringify({ ...JSON.parse(t), randomness: 'f'.repeat(64) }));
    assert.ok(check(b.dir).includes('the number on file is not its signature\'s hash'));
    edit(b.dir, 'round2/BEACON.json', (t) => JSON.stringify({ ...JSON.parse(t), randomness: REAL.randomness, round: REAL.round + 1 }));
    assert.deepEqual(check(b.dir), ['the number on file is not of the round the seal named']);
  } finally { rmSync(b.dir, { recursive: true, force: true }); }
  const d = rehearse();
  try {
    edit(d.dir, 'round2/BEACON.json', (t) => JSON.stringify({ ...JSON.parse(t), dot: d.dot + 1 }));
    assert.deepEqual(check(d.dir), ['the dot on file is not the one the seal and the number make']);
  } finally { rmSync(d.dir, { recursive: true, force: true }); }
  const g = rehearse();
  try {
    edit(g.dir, 'round2/run/genome.json', (t) => JSON.stringify({ ...JSON.parse(t), dot: g.dot + 1 }, null, 1) + '\n');
    assert.deepEqual(check(g.dir), ['round 2\'s run genome is not the sealed genome with the beacon\'s dot']);
  } finally { rmSync(g.dir, { recursive: true, force: true }); }
  const t = rehearse();
  try {
    edit(t.dir, `round2/run/tasks/${t.dot}.json`, (x) => x.replace('"pool":["', '"pool":["9'));
    assert.deepEqual(check(t.dir), ['round 2\'s tasks are not what the law makes from the dot']);
    edit(t.dir, 'round2/SEAL.json', (x) => JSON.stringify({ ...JSON.parse(x), beacon: { chain: 'x', round: REAL.round } }));
    assert.ok(check(t.dir).includes('round 2\'s seal does not name a round of the beacon'));
  } finally { rmSync(t.dir, { recursive: true, force: true }); }
});
