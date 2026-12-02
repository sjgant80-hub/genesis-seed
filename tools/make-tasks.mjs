// make-tasks.mjs — write tasks/<dot>.json for the genome's dot and its practice dots, from the kernel alone.
//   node tools/make-tasks.mjs          writes them      node tools/make-tasks.mjs --check   fails if any differs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { readGenome, tasks } from '../kernel/genesis.mjs';
const g = JSON.parse(readFileSync('genome.json', 'utf8')), ok = readGenome(g);
if (!ok.ok) { console.error('the genome does not read: ' + ok.wrong.join('; ')); process.exit(1); }
let stale = 0;
for (const dot of [g.dot, ...(g.practiceDots || [])]) {
  const text = JSON.stringify(tasks({ ...g, dot })) + '\n', file = `tasks/${dot}.json`;
  if (process.argv.includes('--check')) { if (!existsSync(file) || readFileSync(file, 'utf8') !== text) { console.error(`${file} is not what the kernel makes`); stale++; } }
  else writeFileSync(file, text);
}
if (stale) process.exit(1);
console.log(process.argv.includes('--check') ? 'tasks match the kernel' : 'tasks written');
