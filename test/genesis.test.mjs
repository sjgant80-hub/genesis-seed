// genesis.test.mjs — the seed's law: the stream, the genome check, the sums, the reading, the vote, the anchor, the sign test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hash32, stream, readGenome, problems, prompt, line, read, right, want, form, plainly, vote, anchored, cousinSeeds, tasks, signTest } from '../kernel/genesis.mjs';

const G = JSON.parse(readFileSync(new URL('../genome.json', import.meta.url), 'utf8'));
const small = (over = {}) => ({ ...G, skill: { ...G.skill, max: 9, labelled: 20, pool: 50, heldOut: 30, ...(over.skill || {}) }, loop: { ...G.loop, ...(over.loop || {}) }, ...(over.top || {}) });

test('the stream is the same from the same seed, different from another, and stays in [0, 1)', () => {
  assert.equal(hash32('a'), hash32('a')); assert.notEqual(hash32('a'), hash32('b'));
  assert.equal(hash32(''), 167010153);
  const a = stream(7), b = stream(7), c = stream(8);
  const xa = Array.from({ length: 50 }, a), xb = Array.from({ length: 50 }, b), xc = Array.from({ length: 50 }, c);
  assert.deepEqual(xa, xb); assert.notDeepEqual(xa, xc);
  assert.ok(xa.every((x) => x >= 0 && x < 1));
  assert.equal(hash32('genesis'), 4132525281);
  assert.equal(stream('genesis')().toFixed(10), '0.8892134619');
});

test('the genome reads, and every wrong field is named', () => {
  assert.deepEqual(readGenome(G), { ok: true, wrong: [] });
  assert.deepEqual(readGenome(null), { ok: false, wrong: ['the genome is not an object'] });
  const bad = { dot: 0, skill: { kind: 'mul', max: 5, labelled: 0, pool: 1.5, heldOut: -1 }, loop: { cousins: 1, quorum: 3, rounds: 0, anchor: 2, arms: ['cousins'] } };
  assert.deepEqual(readGenome(bad).wrong, [
    'dot must be a whole number from 1', 'the only skill is add', 'skill.max must be 9..999',
    'skill.labelled must be a whole number from 1', 'skill.pool must be a whole number from 1', 'skill.heldOut must be a whole number from 1',
    'loop.cousins must be 2..16', 'loop.quorum must be 1..cousins', 'loop.rounds must be 1..32', 'loop.anchor must be a share from 0 to 1', 'loop.arms must be the four arms, in order']);
  assert.deepEqual(readGenome(small({ skill: { labelled: 50, pool: 50, heldOut: 1 } })).wrong, ['more problems asked for than there are sums']);
  assert.deepEqual(readGenome(small({ skill: { write: 'sideways' } })).wrong, ["skill.write must be 'plain' or 'backwards'"]);
  assert.equal(readGenome(small({ skill: { write: 'plain' } })).ok, true); assert.equal(readGenome(small({ skill: { write: undefined } })).ok, true);
  assert.equal(readGenome(small({ skill: { labelled: 49, pool: 50, heldOut: 1 } })).ok, true, 'exactly every sum is allowed');
  assert.equal(readGenome(small({ loop: { quorum: 5 } })).ok, true, 'quorum may equal the cousins');
  assert.equal(readGenome(small({ loop: { anchor: 0 } })).ok, true); assert.equal(readGenome(small({ loop: { anchor: 1 } })).ok, true);
  assert.equal(readGenome(small({ loop: { anchor: '0.1' } })).ok, false);
  assert.equal(readGenome(small({ skill: { max: 999, labelled: 1, pool: 1, heldOut: 1 } })).ok, true);
  assert.equal(readGenome(small({ skill: { max: 1000 } })).ok, false);
  assert.equal(readGenome(small({ loop: { cousins: 16, quorum: 16, rounds: 32 } })).ok, true);
  assert.equal(readGenome(small({ loop: { cousins: 17 } })).ok, false); assert.equal(readGenome(small({ loop: { rounds: 33 } })).ok, false);
  assert.equal(readGenome({ ...G, dot: 2 ** 31 }).ok, true); assert.equal(readGenome({ ...G, dot: 2 ** 31 + 1 }).ok, false);
  assert.equal(readGenome({ ...G, skill: undefined }).ok, false); assert.equal(readGenome({ ...G, loop: undefined }).ok, false);
});

test('the sums: three sets that never meet, the same from the same dot, a different deal from another', () => {
  const g = small(), p = problems(g);
  assert.deepEqual([p.labelled.length, p.pool.length, p.heldOut.length], [20, 50, 30]);
  const key = (x) => x.join('+'), all = [...p.labelled, ...p.pool, ...p.heldOut].map(key);
  assert.equal(new Set(all).size, 100, 'no sum is in two sets, and with 100 sums all are dealt');
  assert.ok([...p.labelled, ...p.pool, ...p.heldOut].every(([a, b]) => a >= 0 && a <= 9 && b >= 0 && b <= 9));
  assert.deepEqual(problems(g), p);
  assert.notDeepEqual(problems({ ...g, dot: g.dot + 1 }).heldOut, p.heldOut);
  const plain = { ...G, skill: { ...G.skill, write: undefined } };
  assert.equal(prompt(plain, [37, 58]), '37+58='); assert.equal(line(plain, [37, 58]), '37+58=95\n');
  assert.equal(prompt(G, [7, 58]), '07+58='); assert.equal(line(G, [7, 58]), '07+58=560\n', 'backwards: 065, units first');
  assert.equal(line(G, [99, 99]), '99+99=891\n'); assert.equal(line(G, [0, 0]), '00+00=000\n'); assert.equal(line(G, [5, 5]), '05+05=010\n');
  const big = { ...G, skill: { ...G.skill, max: 999 } };
  assert.equal(line(big, [7, 58]), '007+058=5600\n', 'the answer is as wide as the biggest sum, 1,998');
  assert.deepEqual(problems(G).heldOut.slice(0, 3), problems(G).heldOut.slice(0, 3));
});

test('reading a reply: the digits up to the first newline, written plainly, or nothing', () => {
  assert.equal(read('95\nmore'), '95'); assert.equal(read('95'), '95'); assert.equal(read('1234'), '1234');
  assert.equal(read('12345'), null); assert.equal(read(''), null); assert.equal(read('9 5'), null); assert.equal(read('-5'), null);
  assert.equal(read('95x'), null); assert.equal(read(null), null); assert.equal(read(95), null);
  const plain = { ...G, skill: { ...G.skill, write: 'plain' } };
  assert.equal(form(plain), 'plain'); assert.equal(form(G), 'backwards'); assert.equal(form({ skill: {} }), 'plain', 'no field is the first practice run: plain');
  assert.equal(right(plain, [37, 58], '95\n'), true); assert.equal(right(plain, [37, 58], '095'), false, 'a leading zero is not the plain sum');
  assert.equal(right(plain, [37, 58], '96'), false); assert.equal(right(plain, [0, 0], '0\n'), true);
  assert.equal(right(G, [37, 58], '590\n'), true); assert.equal(right(G, [37, 58], '95'), false, 'the plain form is not the backwards answer');
  assert.equal(right(G, [37, 58], '59'), false, 'the padding is part of the answer'); assert.equal(right(G, [0, 0], '000'), true);
  assert.equal(want(G, [37, 58]), '590'); assert.equal(want(plain, [37, 58]), '95');
  assert.equal(plainly(G, '590'), '95'); assert.equal(plainly(G, '000'), '0'); assert.equal(plainly(G, '891'), '198'); assert.equal(plainly(G, '010'), '10');
  assert.equal(plainly(plain, '095'), '095', 'a plain answer is shown as written'); assert.equal(plainly(G, null), null);
});

test('the vote keeps an answer only when enough models wrote it, and well-formed', () => {
  assert.deepEqual(vote(['95', '95\n', '95', '96', 'x'], 3), { answer: '95', count: 3, kept: true });
  assert.deepEqual(vote(['95', '95', '96', '96', '7'], 3), { answer: '95', count: 2, kept: false }, 'a tie goes to the earliest model\'s answer, and is not kept');
  assert.deepEqual(vote(['96', '96', '95', '95'], 2), { answer: '96', count: 2, kept: true });
  assert.deepEqual(vote(['95', '96'], 1), { answer: '95', count: 1, kept: true });
  assert.deepEqual(vote(['96', '95'], 1), { answer: '96', count: 1, kept: true });
  assert.deepEqual(vote(['7', '96', '96'], 2), { answer: '96', count: 2, kept: true }, 'more votes beat an earlier model');
  assert.deepEqual(vote(['x', 'y', ''], 1), { answer: null, count: 0, kept: false });
  assert.deepEqual(vote('95', 1), { answer: null, count: 0, kept: false });
  assert.deepEqual(vote(['5', '5', '5', '5', '5'], 5), { answer: '5', count: 5, kept: true });
  assert.deepEqual(vote(['5', '5', '5', '5', '4'], 5), { answer: '5', count: 4, kept: false });
});

test('the anchor picks its share of the pool by the dot alone; the cousins get their seeds from the dot', () => {
  const g = small({ skill: { max: 99, labelled: 400, pool: 4000, heldOut: 1000 } });
  const picks = Array.from({ length: 4000 }, (_, i) => anchored(g, i)), share = picks.filter(Boolean).length / 4000;
  assert.ok(share > 0.13 && share < 0.17, `share ${share}`);
  assert.deepEqual(Array.from({ length: 4000 }, (_, i) => anchored(g, i)), picks);
  assert.equal(Array.from({ length: 200 }, (_, i) => anchored({ ...g, loop: { ...g.loop, anchor: 0 } }, i)).some(Boolean), false);
  assert.equal(Array.from({ length: 200 }, (_, i) => anchored({ ...g, loop: { ...g.loop, anchor: 1 } }, i)).every(Boolean), true);
  assert.equal(picks.filter(Boolean).length, 635, 'the sealed dot picks 635 of 4,000');
  assert.equal(anchored({ dot: 20261202, loop: { anchor: 0 } }, 17425), false, 'a residue of exactly 0 is not under a share of 0');
  assert.equal(anchored({ dot: 20261202, loop: { anchor: 0.15 } }, 3485), false, 'a residue of exactly 1,500 is not under 15%');
  assert.equal(anchored({ dot: 20261202, loop: { anchor: 0.1501 } }, 3485), true);
  const s = cousinSeeds(G);
  assert.equal(s.length, 5); assert.equal(new Set(s).size, 5); assert.deepEqual(cousinSeeds(G), s);
  assert.notDeepEqual(cousinSeeds({ ...G, dot: 101 }), s);
});

test('tasks: what the trainer reads is exactly the kernel\'s sums, anchor and seeds', () => {
  const g = small(), t = tasks(g), p = problems(g);
  assert.equal(t.v, 'genesis-seed/tasks/1'); assert.equal(t.dot, g.dot);
  assert.deepEqual(t.labelled, p.labelled.map((x) => line(g, x))); assert.deepEqual(t.pool, p.pool.map((x) => prompt(g, x))); assert.deepEqual(t.heldOut, p.heldOut.map((x) => prompt(g, x)));
  assert.ok(t.labelled.every((l) => /^[0-9]\+[0-9]=[0-9]{2}\n$/.test(l)), 'max 9: one-digit numbers, two-digit answers, backwards');
  assert.deepEqual(t.anchored, p.pool.map((_, i) => anchored(g, i))); assert.deepEqual(t.cousinSeeds, cousinSeeds(g));
  for (const dot of [G.dot, ...G.practiceDots]) assert.equal(readFileSync(new URL(`../tasks/${dot}.json`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), JSON.stringify(tasks({ ...G, dot })) + '\n', `tasks/${dot}.json is the kernel's`);
});

test('the sign test: exact one-sided odds of luck doing at least this well', () => {
  assert.equal(signTest(0, 0), 1); assert.equal(signTest(5, 0), 1 / 32); assert.equal(signTest(4, 1), 6 / 32);
  assert.equal(signTest(0, 3), 1); assert.equal(signTest(10, 0), 1 / 1024);
  assert.equal(signTest(16, 6).toFixed(5), '0.02624');
  assert.equal(signTest(-1, 3), 1); assert.equal(signTest(1.5, 2), 1); assert.equal(signTest(2, -1), 1); assert.equal(signTest(2, 0.5), 1);
  assert.equal(signTest(0, 5), 1); assert.equal(signTest(3, 0), 1 / 8);
});
