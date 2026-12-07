# The Genesis Seed, round 3: every answer checked against reality

Written down, sealed (`round3/SEAL.json`, by `tools/seal3.mjs`) and pushed before round 3's random number exists, and
so before its run. The verdicts are worked out by `kernel/claims-r3.mjs` from the record, read by
`kernel/round3.mjs`; the bars there are the bars here, word for word. A claim that fails stays on the page, in red.

## Why a round 3

The Sovereign Mind (sjgant80-hub/sovereign-mind) measured rounds 1 and 2 with seven instruments. On the agreement-only
gate it found: the gate kept 72–75% of wrong answers out in round 1 and almost none by round 4; none of the 102 wrong
answers that entered memory was ever put right; the share of one mind's mistakes another made too rose from 0.20 to
0.67; and the five minds beat their best member, trained alone, by +6 of 1,000 in round 2, not significant (p 0.07).
Its reading of the root: the loop rewards agreement, not truth, because the gate has no external ground.

Round 3 tests the fix. It is the first organ of the fixing layer: **the external grounder.**

## What changes, and what does not

- **One number in the genome:** `loop.anchor` goes from 0.15 to 1 (`round3/genome.json`). In the cousins+anchor arm an
  agreed answer enters memory only if code's check (the sum, worked out by the law) says it is right — now on every sum,
  where rounds 1 and 2 checked 15%. Agreement becomes necessary and not sufficient.
- **The controls are in the same run:** the cousins arm is the agreement-only gate; the more-steps arm is plain training
  (the same minds and steps, the marked sums only, no new answers); the clones arm is one mind taught by itself.
- **The trainer, the law and the beacon are the sealed files, unchanged.** The run reads its genome and tasks from
  `round3/run/` (as round 2 read `round2/run/`).
- **Three slices that never meet:** the minds train on the 800 marked sums and on what the gate keeps from the 4,000
  pool sums; the oracle (`kernel/checker.mjs`) answers only about the pool; the measure is the 1,000 held-out sums,
  which the oracle refuses to be asked about. Grounding cannot leak into the measure.
- **The dot** is drawn after the seal from drand, exactly as round 2's was (`kernel/beacon.mjs`).

## The claims

**G0 · The grounded gate is the gate that ran.** In every round of the grounded arm, every sum in memory had quorum
agreement AND the oracle's yes, every such sum is in memory, and every agreed sum the oracle refused is on the record's
refused list, and nothing else.

**G1 · Diversity holds: the grounded minds' mistakes stay their own.** The share of one mind's held-out mistakes another
made too rises by at most 0.1 from the grown minds to the grounded arm's last round, and ends below the agreement-only
arm's. *Control: the agreement-only gate.*

**G2 · The gate does not fade.** In every round the grounded gate keeps out every wrong answer the minds agree on (by
construction of the oracle: this half checks the plumbing), and the agreement-only gate in the same run keeps out less
than 25% of wrong answers by the last round (the fade, on a fresh dot). *Control: the agreement-only gate.*

**G3 · Lock-in breaks: wrong answers get put right.** Of the pool sums the minds got wrong in round 1, the grounded arm
gets at least 25% right in the last round, at least 10 points more than the agreement-only arm. *Control: the
agreement-only gate.*

**G4 · The keystone turns significant: the grounded mesh beats its best member.** Held-out sums, last round: the
grounded minds voting get more right than the best made without the shared memory (plain training's minds alone or
voting, mind 0 taught only by itself), one-sided sign test p under 0.05. *Control: plain training and the clones.*

**G5 · It beats both controls.** Held-out sums, last round, voting: the grounded minds get more right than the
agreement-only minds and more than plain training's minds, each one-sided sign test p under 0.05.

## What was known when these claims were written

- Round 1 and 2's anchor arms checked 15% of sums. Genesis's own pages published their results; this file was written
  without computing any of round 3's measures on those arms, and no round-3 run exists.
- G2's first half holds by construction once G0 holds; it is there so the page shows the grounded gate's filter beside
  the agreement-only gate's, round by round, on the same dot.
- The forecast, written now: G0 and G2 pass; G3 is likely to pass (wrong answers never enter memory, so nothing locks
  them in); G1 is uncertain (the minds still train on each other's right answers and may converge); G4 and G5 are the
  ones at risk — the agreement-only loop already reached 984 and 993 of 1,000, so there may be few sums left to win.

## What round 3 does not claim

That grounding fixes a loop whose answers no code can check. This task (sums under 100) has a perfect oracle; most work
does not. The result says what an external ground does where one exists.
