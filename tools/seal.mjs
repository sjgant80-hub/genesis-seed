// seal.mjs — freeze every file that could change a result, before the run that counts.
//   node tools/seal.mjs --write     writes SEAL.json (refuses to overwrite one)     node tools/seal.mjs --check   CI: fails if any sealed file changed
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const SEALED = ['genome.json', 'CLAIMS.md', 'kernel/genesis.mjs', 'kernel/judge.mjs', 'py/genesis_seed.py', 'tasks/20261202.json'];
const sha = (s) => createHash('sha256').update(s).digest('hex');
// hash what git stores: line ends made LF before hashing
export const fileHash = (t) => sha(String(t).replace(/\r\n/g, '\n'));
export const now = (root = '.') => {
  const files = Object.fromEntries(SEALED.map((f) => [f, fileHash(readFileSync(`${root}/${f}`, 'utf8'))]));
  return { v: 'genesis-seed/seal/1', files, sha256: sha(Object.keys(files).sort().map((k) => `${k} ${files[k]}`).join('\n')) };
};
export function check(root = '.') {
  if (!existsSync(`${root}/SEAL.json`)) return [];
  const seal = JSON.parse(readFileSync(`${root}/SEAL.json`, 'utf8')), is = now(root), wrong = [];
  for (const f of SEALED) if (seal.files[f] !== is.files[f]) wrong.push(`${f} has changed since the seal`);
  if (seal.sha256 !== is.sha256) wrong.push('the seal\'s hash is not the hash of its files');
  return wrong;
}

if (process.argv[1] && process.argv[1].endsWith('seal.mjs')) {
  if (process.argv.includes('--write')) {
    if (existsSync('SEAL.json')) { console.error('a seal is already on file: a run is sealed once'); process.exit(1); }
    if (/BAR_BITS|BAR_BASE/.test(readFileSync('CLAIMS.md', 'utf8'))) { console.error('CLAIMS.md still has unset bars'); process.exit(1); }
    const s = { ...now(), sealed: new Date().toISOString() };
    writeFileSync('SEAL.json', JSON.stringify(s, null, 1) + '\n'); console.log('sealed', s.sha256.slice(0, 12));
  } else {
    const w = check(); if (w.length) { console.error('THE SEAL DOES NOT HOLD:\n  ' + w.join('\n  ')); process.exit(1); }
    console.log(existsSync('SEAL.json') ? 'the seal holds' : 'not sealed yet');
  }
}
