# The Genesis Seed, second skill: the distance, written down before the run that counts

Written, and pushed, before this skill's seal and before its dot exists. The question round 2 could not answer on its
own: round 1 found that five tiny cousins can teach themselves to add, with no teacher, and that the gain is the
answers and not the extra training. **Does the same hold for a different operation?** This run grows the same body on
the same food, but the skill is the distance between two numbers, `|a-b|`, not the sum — a different thing code can
check just as exactly.

## What is the same as round 1

- **The body, food, grow and loop**, byte for byte (`skill2/genome.json`: 6 layers, width 384, 10.7M weights; the same
  slice of TinyStories; 6,000 steps to grow; five cousins, quorum four, four rounds). Only the skill differs.
- **The judge's law.** The marking, the vote, the anchor and the sign test in `skill2/kernel/judge2.mjs` are word for
  word round 1's `kernel/judge.mjs`; only the skill it reads (the distance, from `skill2/kernel/skill2.mjs`) and the
  claims' wording differ. Round 1's own kernels are untouched, so round 1's and round 2's seals still hold.
- **The claims and their pass marks**, the judge's seven, with the same bars: G1 at most 1.0 bits a character; G2 at
  least 750 of 1,000; S4 at least 90%; luck at most 1 in 32. S5 checks the bookkeeping.

## What is different: the skill

The skill is the distance `|a-b|` for `a` and `b` from 0 to 99, written backwards (units first, padded to two digits):
`07-04=30`. The distance is never negative, so no sign is ever written. Code checks every answer by working the
distance out again (`skill2/kernel/skill2.mjs`, `distance`). Everything else — how the sets are dealt, how the loop
keeps an answer four of five wrote, how the anchor drops a kept answer code knows is wrong — is round 1's, unchanged.

## The claims

| | Claim | It passes when |
|---|---|---|
| G1 | It grows from a dot | every cousin's held-out story text costs at most 1.0 bits a character (random guessing over its characters costs about 6) |
| G2 | It learns the distance from 800 marked problems | before any teaching itself, every cousin gets at least 750 of the 1,000 held-out distances right |
| S1 | It teaches itself | after the last round, the cousins together are right on more held-out distances than before the first round, and luck would do that at most 1 time in 32 |
| S2 | It is the answers, not the extra training | after the last round, the cousins that trained on their own agreed answers beat the cousins that trained just as long on the 800 marked problems alone, and luck would do that at most 1 time in 32 |
| S3 | Cousins, not clones | after the last round, the cousins beat the clones, and luck would do that at most 1 time in 32 |
| S4 | What it keeps is mostly right | at least 90% of the answers the cousins kept, over all rounds, are right |
| S5 | Anyone can check it | every kept set, worked out again from the raw replies, is the set the record says: no mismatch |

## How the bars were set, and the one honest difference from round 1

Round 1 set its two growth bars (G1 and G2) from practice runs on free GPU that were never counted, before the seal.
**This skill has no practice runs.** They were not made: the builder had no sovereign GPU up at the time of sealing,
and the rule here is to route grown work to free Kaggle/Colab GPU only, at no cost. So G1 and G2 here are a
**pre-registered forecast, not a practice-calibrated bar**, and this page says so plainly rather than dress it up:

- **G1 = 1.0 bits a character.** Well founded: the body and food are round 1's exactly, and every one of round 1's
  cousins grew to about 0.97 bits a character. The language half of the run does not change with the skill.
- **G2 = 750 of 1,000.** A forecast. The distance is no harder for this model than addition: both are two numbers in,
  one number out, and the distance's answer is narrower (0 to 99, two digits) than the sum's (0 to 198, three digits).
  In round 1 every practice cousin got 861 to 999 of 1,000 sums right, so 750 is a floor we expect the distance to
  clear. If it does not, G2 fails, in red, and stays on show.

## Our forecast, written before the seal

We expect G1, G2, S2, S3, S4 and S5 to pass and S1 to be the one at risk — the same shape round 1 found, because the
cousins may start so close to 1,000 that there are few distances left to win. If the distance turns out harder than
addition and the cousins start low, S1 has more room but S2 and S3 become the harder tests. Whatever happens is kept.

## What this does not claim

One sealed run on a second skill is one run. It tests whether round 1's finding is particular to addition or holds for
another operation; it does not make either run a large study. Still one skill-family (arithmetic on two small numbers),
one corpus, one kind of machine.
