// set-bars.mjs — set the two growth bars by the rule CLAIMS.md wrote down before practice 105 and 106 came back.
//   G1: 1.0 bits a character (set before those runs, from the 42 cousins grown before them).
//   G2: the largest multiple of 25 at or below 90% of the weakest grown cousin in practice runs 105 and 106.
//   node tools/set-bars.mjs           writes the numbers into CLAIMS.md and the judge's BARS
//   node tools/set-bars.mjs --check   CI: before they are set, says so; after, fails unless CLAIMS.md, the judge and
//                                     the rule (worked again from the two records) all say the same numbers
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { measure } from '../kernel/judge.mjs';

export const RULE_DOTS = [105, 106];
export const BITS = 1.0;
// barFrom(bases) → the G2 bar from every grown cousin's held-out score in the rule's practice runs
export const barFrom = (bases) => Math.floor((0.9 * Math.min(...bases)) / 25) * 25;

export function fromRecords(root = '.') {
  const bases = [];
  for (const d of RULE_DOTS) {
    const p = `${root}/data/practice/${d}/record.json`;
    if (!existsSync(p)) return { ok: false, why: `practice ${d} is not on file` };
    const rec = JSON.parse(readFileSync(p, 'utf8')), m = measure(rec, rec.genome);
    if (!m.ok) return { ok: false, why: `practice ${d} does not read: ${m.why}` };
    bases.push(...m.base);
  }
  return { ok: true, bases, base: barFrom(bases) };
}

const BARS_LINE = /export const BARS = \{ bitsPerChar: ([0-9.]+), baseRight: ([0-9]+), /;

if (process.argv[1] && process.argv[1].endsWith('set-bars.mjs')) {
  const claims = readFileSync('CLAIMS.md', 'utf8'), judge = readFileSync('kernel/judge.mjs', 'utf8');
  const unset = /BAR_BITS|BAR_BASE/.test(claims);
  const r = fromRecords();
  if (process.argv.includes('--check')) {
    if (unset) { console.log('the growth bars are not set yet'); process.exit(0); }
    if (!r.ok) { console.error('the bars are set but the rule cannot be worked again: ' + r.why); process.exit(1); }
    const j = BARS_LINE.exec(judge), wrong = [];
    if (!j || Number(j[1]) !== BITS || Number(j[2]) !== r.base) wrong.push(`the judge's BARS are not { bitsPerChar: ${BITS}, baseRight: ${r.base} }`);
    if (!claims.includes(`at most ${BITS.toFixed(1)} bits a character`)) wrong.push(`CLAIMS.md's G1 does not say ${BITS.toFixed(1)}`);
    if (!claims.includes(`at least ${r.base} of the 1,000 held-out sums`)) wrong.push(`CLAIMS.md's G2 does not say ${r.base}`);
    if (wrong.length) { console.error('THE BARS DO NOT AGREE:\n  ' + wrong.join('\n  ')); process.exit(1); }
    console.log(`the bars agree: G1 ${BITS.toFixed(1)} bits a character, G2 ${r.base} (90% of the weakest of ${r.bases.join(', ')}, down to 25)`);
  } else {
    if (!unset) { console.error('the bars are already set'); process.exit(1); }
    if (!r.ok) { console.error(r.why); process.exit(1); }
    if (!BARS_LINE.test(judge)) { console.error('cannot find the judge\'s BARS'); process.exit(1); }
    writeFileSync('CLAIMS.md', claims.replace('at most BAR_BITS bits', `at most ${BITS.toFixed(1)} bits`).replace('at least BAR_BASE of', `at least ${r.base} of`));
    writeFileSync('kernel/judge.mjs', judge.replace(BARS_LINE, `export const BARS = { bitsPerChar: ${BITS}, baseRight: ${r.base}, `));
    console.log(`set: G1 ${BITS.toFixed(1)} bits a character, G2 ${r.base} (90% of the weakest of ${r.bases.join(', ')}, down to 25)`);
  }
}
