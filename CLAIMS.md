# The Genesis Seed: what is claimed, written down before the run that counts

## What it is

One small file, `genome.json`, holds a whole genome: the body a model will have (6 layers, width 384: 10,721,664
weights), the dot it starts from (a random seed), the food it reads (a slice of TinyStories, a public set of simple
stories), one skill that code can check (adding two numbers from 0 to 99), and the loop by which it teaches itself.

Running it grows five cousins, each from its own dot. Then the cousins teach themselves: they answer 4,000 sums nobody
marked, keep only an answer at least four of the five wrote, and train on what they kept. Four rounds. No teacher, no
answer key. Each round rewrites every cousin's weights, and the record keeps every reply and every round's weights hash.

## The four arms

| Arm | What changes |
|---|---|
| cousins | the self-teaching loop, as above |
| clones | one mind five times: it always agrees with itself, so every answer it writes is kept, right or wrong |
| cousins+anchor | cousins, and on 15% of the sums (picked by the dot, not by anyone) code checks a kept answer and drops it if it is wrong. That 15% IS a teacher signal, and is said as one |
| more steps, no new answers | cousins train just as long on the 400 marked sums alone: the control for extra training |

## The claims

| | Claim | It passes when |
|---|---|---|
| G1 | It grows from a dot | every cousin's held-out story text costs at most BAR_BITS bits a character (random guessing over its characters costs about 6) |
| G2 | It learns the skill from 400 marked sums | before any teaching itself, every cousin gets at least BAR_BASE of the 1,000 held-out sums right |
| S1 | It teaches itself | after the last round, the cousins together are right on more held-out sums than before the first round, and luck would do that at most 1 time in 32 |
| S2 | It is the answers, not the extra training | after the last round, the cousins that trained on their own agreed answers beat the cousins that trained just as long on the 400 marked sums alone, and luck would do that at most 1 time in 32 |
| S3 | Cousins, not clones | after the last round, the cousins beat the clones, and luck would do that at most 1 time in 32 |
| S4 | What it keeps is mostly right | at least 90% of the answers the cousins kept, over all rounds, are right |
| S5 | Anyone can check it | every kept set, worked out again from the raw replies, is the set the record says: no mismatch |

"Together" means the answer most of the five wrote. "Luck" is the exact sign test over the sums where the two sides
differ. The held-out sums are never seen in training, and never seen by the loop.

BAR_BITS and BAR_BASE are set from the practice runs (dots 101 and 102, never counted) and written here before the
seal. Nothing else on this page changes after the first practice run's numbers are seen. (This page was written and
pushed while practice run 101 was running on Kaggle, before any of its numbers came back: GitHub's clock on this commit
is the record of that.)

## What we expect, written before the first practice run

S2 is the claim that matters: without it, any gain could just be more training. Our honest forecast: S1 and S3 more
likely than not; S2 uncertain (small models trained on their own answers often plateau, as The Distillation's second
round did); S4 likely, because four of five different minds rarely agree on the same wrong sum.

## What counts

One sealed run, on the genome's own dot (20261202), on Kaggle's free Tesla T4, at the sealed commit. The practice dots
run first and are kept, never counted. The seal (`SEAL.json`) holds the hash of every file that could change a result;
CI fails if any changes after it.

## What this does not claim

- It does not rewrite its own design: it rewrites its own weights, in rounds, from answers it agreed on.
- A 10-million-weight model trained for minutes writes simple, broken stories. The point is that it is grown from a
  seed you hold and that it improves itself, not that it is clever.
- One skill (adding), one corpus, one kind of machine. A result here says nothing about open questions.
