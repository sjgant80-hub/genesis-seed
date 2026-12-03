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
| more steps, no new answers | cousins train just as long on the 800 marked sums alone: the control for extra training |

## The claims

| | Claim | It passes when |
|---|---|---|
| G1 | It grows from a dot | every cousin's held-out story text costs at most 1.0 bits a character (random guessing over its characters costs about 6) |
| G2 | It learns the skill from 800 marked sums | before any teaching itself, every cousin gets at least 750 of the 1,000 held-out sums right |
| S1 | It teaches itself | after the last round, the cousins together are right on more held-out sums than before the first round, and luck would do that at most 1 time in 32 |
| S2 | It is the answers, not the extra training | after the last round, the cousins that trained on their own agreed answers beat the cousins that trained just as long on the 800 marked sums alone, and luck would do that at most 1 time in 32 |
| S3 | Cousins, not clones | after the last round, the cousins beat the clones, and luck would do that at most 1 time in 32 |
| S4 | What it keeps is mostly right | at least 90% of the answers the cousins kept, over all rounds, are right |
| S5 | Anyone can check it | every kept set, worked out again from the raw replies, is the set the record says: no mismatch |

"Together" means the answer most of the five wrote. "Luck" is the exact sign test over the sums where the two sides
differ. The held-out sums are never seen in training, and never seen by the loop.

The two growth bars (G1 and G2) are set from the practice runs (never counted) and written here before the
seal. Nothing else on this page changes after the first practice run's numbers are seen. (This page was written and
pushed while practice run 101 was running on Kaggle, before any of its numbers came back: GitHub's clock on this commit
is the record of that.)

## What we expect, written before the first practice run

S2 is the claim that matters: without it, any gain could just be more training. Our honest forecast: S1 and S3 more
likely than not; S2 uncertain (small models trained on their own answers often plateau, as The Distillation's second
round did); S4 likely, because four of five different minds rarely agree on the same wrong sum.

## The change after practice run 101 (written after its numbers, before practice run 102 started)

Practice run 101 (dot 101, never counted; its record, its tasks and its grow log are in `data/practice/101/`) showed:

- The cousins grew: 0.968 to 0.971 bits a character on unseen stories.
- They did not learn to add. Before teaching themselves, each got 39 to 51 of 1,000 unseen sums right, and the last
  digit of their answers was right about 1 time in 10, as often as a guess.
- So teaching themselves made them worse: they agreed mostly on wrong sums (147 of the 4,058 answers they kept were
  right, 3.6%), and after four rounds the cousins together were right on 28 sums where they had started on 54.
  Our forecast above for S4 ("four of five different minds rarely agree on the same wrong sum") was wrong for minds
  that had not learned the skill. It stays above as it was written.

One thing changes, and it is in the genome (`skill.write`): how a sum is written. Written plainly (84+22=106), the
first digit a model must write hangs on a carry it has not worked out yet. Now both numbers are padded to one width
and the answer is padded and written backwards, units first (84+22=601, 07+05=210), so each digit needs only the
question and the digits already written. Small transformers are known to learn sums far more easily this way
(Lee et al., "Teaching Arithmetic to Small Transformers", 2023). The judge marks a reply against the answer written
this way; the page turns answers round for reading.

Also added: a third practice dot (103), in case practice 102 shows the start is still too weak or already too strong
for the loop to show anything. The claims, their rules, the arms, the body, the food and the loop do not change.
The two growth bars are still set from practice before the seal. Practice 101 was grown from the genome as it was
then (sums written plainly) and the page judges it by that genome; the judge refuses any record grown from a genome
other than the one it is given.

## The change after practice runs 102 and 103 and sizing run 201 (written before practice run 104 started)

Practice runs 102 and 103 (sums written backwards, never counted) started even lower: each grown cousin was right on
0 to 13 of 1,000 unseen sums, and most of its replies were not answers at all but ran on into story text. The loop
then lifted the score to about 40 to 57 while keeping almost only wrong answers (2 of the 1,102 kept in 102 were
right). S1 to S3 would have passed that way, and S4 would have failed it. The judge now also counts how many replies
are an answer at all, so the page shows where a gain comes from (a measurement only; no claim and no rule changed).

A sizing run (dot 201, never counted: two cousins grown at 1,000, 2,000 and 4,000 marked sums, stopped before the
loop) gave 0 to 1 of 1,000 right at every size. More marked sums did not help, so the fault was not in how many there
were. It was in the trainer: each row of sums began at the first character of a sum, and written backwards every sum
is exactly ten characters long, so every sum always sat at the same places in a row. Asked with a newline in front, as
the trainer asks, every question sat one place off from anything it had learned. The loop's kept answers come in
different lengths, which broke that pattern; that, not learning sums, is what lifted the loop's score.

The fix, in the trainer only: a row of sums now starts at a random point, as a row of stories already did, so a sum
can sit anywhere. The genome is unchanged except that practice dots 104 to 106 are added. Practice 104 runs at 400
marked sums; sizing run 202 (1,000 and 2,000 marked sums) runs beside it, in case 400 is still too few. If the number
of marked sums has to change, that change, and the claim texts that name 400 (G2 and S2), will be written here first.

## The change after practice run 104 and sizing runs 202 to 204: 800 marked sums (written before practice 105 started)

With the fix, how many unseen sums a grown cousin gets right depends sharply on how many marked sums it learned from
(sizing runs 202 to 204 and practice 104, never counted; two cousins a size, five at 400):

| marked sums | 50 | 100 | 200 | 300 | 400 | 500 | 700 | 1,000 | 2,000 |
|---|---|---|---|---|---|---|---|---|---|
| right, of 1,000 | 4, 9 | 4, 13 | 10, 17 | 23, 32 | 79 to 182 | 219, 223 | 554, 561 | 982, 994 | 1,000, 1,000 |

Practice 104 (400 marked sums) showed what a weak start does to the loop: four of the five cousins agreed mostly on the
same wrong sums (of what they kept, 920 of 8,341 were right, 11%), and nothing improved (together 120, then 103). At
1,000 marked sums there is almost nothing left to learn. So the genome now gives 800 marked sums: a start where, we
expect, most of what the cousins agree on is right and there are still sums to get right.

What changed: `skill.labelled` 400 → 800, and the claim texts that carried the number (G2's name, S2's rule, and the
control arm's line above) now say 800. Nothing else: the rules, the arms, the body, the food, the loop and the trainer
are as they were for practice 104. The two growth bars are set from practice runs 105 and 106 before the seal.

Our forecast, written before practice 105: S4 is the hard one. In every practice run so far, what the cousins agreed on
was barely more often right than what any one of them wrote, because all five learn from the same marked sums and make
the same mistakes. If that holds at 800, S4 fails and the loop may not climb.

## How the two growth bars are set (written while practice 105 and 106 run, before any of their numbers)

- G1: 1.0 bits a character. Every cousin grown so far, 42 of them across practice runs 101 to 104 and sizing runs 201
  to 204, came in between 0.9656 and 0.9738, so a healthy grow passes and a broken one does not. Set now.
- G2: the largest multiple of 25 at or below 90% of the weakest grown cousin in practice runs 105 and 106. Worked out
  by code (tools/set-bars.mjs) from those two records; CI checks it again, and checks that the judge and this page
  say the same numbers.

## Practice runs 105 and 106, the bars, and our forecast for the run that counts (written before the seal)

At 800 marked sums (never counted), the grown cousins were right on 861 to 949 (105) and 912 to 999 (106) of 1,000
unseen sums, and the loop climbed: together 953 → 985 (105) and 990 → 999 (106). Training as long on the marked sums
alone stayed flat (950, 986); clones stayed flat (856, 959). Of what the cousins kept, 98.6% (105) and 99.7% (106) was
right, so the forecast above that S4 is the hard one was wrong at this start. Every claim passed in both practice runs.

The bars, by the rule above (tools/set-bars.mjs): G1 1.0 bits a character; G2 750 (90% of the weakest grown cousin in
105 and 106, 861, is 774.9, down to 750).

Our forecast for the run that counts: G1, G2, S2, S3, S4 and S5 pass. S1 is the one at risk, and the risk is the start,
not the loop: in practice 106 the cousins together already had 990 of 1,000 right, so there were only 9 sums left to
win, and the sign test needs at least 5 wins (with no loss) to pass. If the run that counts starts even closer to
1,000, S1 can fail for lack of sums to win. The dot decides that, not us; if it happens, S1 stays red.

The genome's dot (20261202) has been in genome.json since the first commit, and no run has been made on it: the run
that counts is made once, on Kaggle, at the sealed commit, after the seal is pushed.

## What counts

One sealed run, on the genome's own dot (20261202), on Kaggle's free Tesla T4, at the sealed commit. The practice dots
run first and are kept, never counted. The seal (`SEAL.json`) holds the hash of every file that could change a result;
CI fails if any changes after it.

## What this does not claim

- It does not rewrite its own design: it rewrites its own weights, in rounds, from answers it agreed on.
- A 10-million-weight model trained for minutes writes simple, broken stories. The point is that it is grown from a
  seed you hold and that it improves itself, not that it is clever.
- One skill (adding), one corpus, one kind of machine. A result here says nothing about open questions.
