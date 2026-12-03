// seal-skill2.mjs — the second skill's seal, its random number and its check. The same machinery as round 2
// (tools/seal2.mjs), over the second skill's files, so even the builder, sealing again and again, cannot choose its
// dot: the number that sets it does not exist when the seal is made.
//   node skill2/tools/seal-skill2.mjs --write    seal skill 2 and name a beacon round half an hour ahead (refuses to overwrite)
//   node skill2/tools/seal-skill2.mjs --beacon   once that round is out: fetch it from two relays, check it, write the dot and the run
//   node skill2/tools/seal-skill2.mjs --check    CI, no network: the seal holds, the round was still to come when sealed,
//                                                and the number, the dot, the run's genome and its tasks are what the kernels make
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { BEACON, nameRound, roundDue, randomnessOf, dotOf, beaconFault, fill } from '../../kernel/beacon.mjs';
import { readGenome, tasks } from '../kernel/skill2.mjs';

export const SEALED = ['skill2/genome.json', 'skill2/CLAIMS.md', 'skill2/kernel/skill2.mjs', 'skill2/kernel/judge2.mjs', 'kernel/beacon.mjs', 'skill2/py/genesis_seed2.py', 'skill2/tools/seal-skill2.mjs'];
const sha = (s) => createHash('sha256').update(s).digest('hex');
const fileHash = (t) => sha(String(t).replace(/\r\n/g, '\n'));
const read = (root, f) => readFileSync(`${root}/${f}`, 'utf8');
const json = (root, f) => JSON.parse(read(root, f));
export const now = (root = '.') => {
  const files = Object.fromEntries(SEALED.map((f) => [f, fileHash(read(root, f))]));
  return { v: 'genesis-seed/seal/skill2', files, sha256: sha(Object.keys(files).sort().map((k) => `${k} ${files[k]}`).join('\n')) };
};

/** check(root) → [] when skill 2's seal, number, dot and run all say what the files and kernels say; else what is wrong */
export function check(root = '.') {
  if (!existsSync(`${root}/skill2/SEAL.json`)) return [];
  const wrong = [];
  let seal; try { seal = json(root, 'skill2/SEAL.json'); } catch { return ['skill 2\'s seal cannot be read']; }
  const is = now(root);
  for (const f of SEALED) if ((seal.files || {})[f] !== is.files[f]) wrong.push(`${f} has changed since skill 2's seal`);
  if (seal.sha256 !== is.sha256) wrong.push('skill 2\'s seal hash is not the hash of its files');
  const named = seal.beacon || {};
  if (named.chain !== BEACON.chain || !Number.isInteger(named.round)) wrong.push('skill 2\'s seal does not name a round of the beacon');
  else if (!(Date.parse(roundDue(named.round)) > Date.parse(seal.sealed))) wrong.push('the number skill 2\'s seal names was already out when the seal was made');
  if (existsSync(`${root}/skill2/BEACON.json`)) {
    let b = {}; try { b = json(root, 'skill2/BEACON.json'); } catch { b = {}; }
    if (b.round !== named.round) wrong.push('the number on file is not of the round the seal named');
    if (randomnessOf(b.signature) !== b.randomness) wrong.push('the number on file is not its signature\'s hash');
    const dot = dotOf(seal.sha256, b.randomness);
    if (b.dot !== dot) wrong.push('the dot on file is not the one the seal and the number make');
    const g = json(root, 'skill2/genome.json'), filled = fill(g, dot);
    let run = null; try { run = json(root, 'skill2/run/genome.json'); } catch { run = null; }
    if (JSON.stringify(run) !== JSON.stringify(filled)) wrong.push('skill 2\'s run genome is not the sealed genome with the beacon\'s dot');
    else if (!readGenome(filled).ok) wrong.push('skill 2\'s run genome does not read');
    else {
      let t = null; try { t = read(root, `skill2/run/tasks/${dot}.json`).replace(/\r\n/g, '\n'); } catch { t = null; }
      if (t !== JSON.stringify(tasks(filled)) + '\n') wrong.push('skill 2\'s tasks are not what the law makes from the dot');
    }
  }
  return wrong;
}

async function fetchRound(relay, round) {
  const r = await fetch(`${relay}/${BEACON.chain}/public/${round === 'latest' ? 'latest' : round}`);
  if (!r.ok) throw new Error(`${relay} answered ${r.status}`);
  const j = await r.json();
  return { relay, round: j.round, randomness: j.randomness || randomnessOf(j.signature), signature: j.signature };
}

if (process.argv[1] && process.argv[1].endsWith('seal-skill2.mjs')) {
  if (process.argv.includes('--write')) {
    if (existsSync('skill2/SEAL.json')) { console.error('skill 2 is already sealed: a run is sealed once'); process.exit(1); }
    const latest = (await fetchRound(BEACON.relays[0], 'latest')).round;
    const sealed = new Date().toISOString(), round = nameRound(latest, Date.parse(sealed));
    const s = { ...now(), sealed, beacon: { chain: BEACON.chain, name: BEACON.name, round, due: roundDue(round), latestWhenSealed: latest } };
    writeFileSync('skill2/SEAL.json', JSON.stringify(s, null, 1) + '\n');
    console.log(`skill 2 sealed ${s.sha256.slice(0, 12)} · names drand round ${round}, due ${s.beacon.due}`);
  } else if (process.argv.includes('--beacon')) {
    const seal = JSON.parse(readFileSync('skill2/SEAL.json', 'utf8')), named = seal.beacon;
    const got = await Promise.all(BEACON.relays.map((r) => fetchRound(r, named.round)));
    const fault = beaconFault(named, got, Date.now());
    if (fault) { console.error('NOT KEPT: ' + fault); process.exit(1); }
    const dot = dotOf(seal.sha256, got[0].randomness), filled = fill(JSON.parse(readFileSync('skill2/genome.json', 'utf8')), dot);
    writeFileSync('skill2/BEACON.json', JSON.stringify({ round: named.round, randomness: got[0].randomness, signature: got[0].signature, relays: got.map((g) => g.relay), fetched: new Date().toISOString(), dot }, null, 1) + '\n');
    mkdirSync('skill2/run/tasks', { recursive: true });
    writeFileSync('skill2/run/genome.json', JSON.stringify(filled, null, 1) + '\n');
    writeFileSync(`skill2/run/tasks/${dot}.json`, JSON.stringify(tasks(filled)) + '\n');
    console.log(`round ${named.round}'s number from ${got.length} relays, agreed and checked · skill 2's dot ${dot}`);
  } else {
    const w = check(); if (w.length) { console.error('SKILL 2 DOES NOT HOLD:\n  ' + w.join('\n  ')); process.exit(1); }
    console.log(existsSync('skill2/SEAL.json') ? (existsSync('skill2/BEACON.json') ? 'skill 2: the seal, the number and the dot hold' : 'skill 2: the seal holds; its number is not out or not fetched yet') : 'skill 2: not sealed yet');
  }
}
