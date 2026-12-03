// make-sizing.mjs — write the sizing genomes: the sealed genome with only the number of marked sums changed, two
// cousins each, on sizing dot 201. A sizing run grows the cousins and stops before the loop (py --grow-only): it says
// how many marked sums a grown cousin needs to add at all. Never counted; the judge cannot read a sizing record.
//   node tools/make-sizing.mjs [--dot 202] 1000 2000 4000        (default sizing dot 201)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readGenome, tasks } from '../kernel/genesis.mjs';

const g = JSON.parse(readFileSync('genome.json', 'utf8'));
const at = process.argv.indexOf('--dot'), DOT = at > 0 ? Number(process.argv[at + 1]) : 201;
const sizes = process.argv.slice(2).filter((x, i, a) => x !== '--dot' && a[i - 1] !== '--dot').map(Number);
if (!sizes.length || !sizes.every((n) => Number.isInteger(n) && n > 0)) { console.error('give the numbers of marked sums, e.g. 1000 2000 4000'); process.exit(1); }
for (const n of sizes) {
  const s = { ...g, note: `Sizing only, never counted: the genome with ${n} marked sums and two cousins.`, dot: DOT, practiceDots: [], skill: { ...g.skill, labelled: n }, loop: { ...g.loop, cousins: 2, quorum: 2 } };
  const ok = readGenome(s);
  if (!ok.ok) { console.error(`${n}: the sizing genome does not read: ${ok.wrong.join('; ')}`); process.exit(1); }
  mkdirSync(`sizing/${DOT}/${n}/tasks`, { recursive: true });
  writeFileSync(`sizing/${DOT}/${n}/genome.json`, JSON.stringify(s, null, 1) + '\n');
  writeFileSync(`sizing/${DOT}/${n}/tasks/${DOT}.json`, JSON.stringify(tasks(s)) + '\n');
  console.log(`sizing/${DOT}/${n}: ${n} marked · pool ${s.skill.pool} · held out ${s.skill.heldOut} · 2 cousins · dot ${DOT}`);
}
