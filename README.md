# The Genesis Seed

**Live: https://sjgant80-hub.github.io/genesis-seed/**

A tiny transformer (10.7 million weights) grown from one small file, `genome.json`, and then taught by its own agreed
answers, with no teacher. Measured against clones of itself and against plain extra training. Every reply any model
gives is on record, and the judge works every number out again with no model.

**Round 1 is a result.** It was sealed before the random number it named was drawn, then run in the open — Kaggle run
`simongant/genesis-run-20261202` and GitHub gate [47050637770](https://github.com/sjgant80-hub/genesis-seed/actions/runs/47050637770),
both green — and the judge recounts every number below from the raw replies, with no model:

- **S1 · it teaches itself** — 984 of 1,000 held-out sums right after the last round, 950 before the first (won 37, lost 3; luck under 1 in 10,000).
- **S2 · the answers, not the extra training** — 984 against 933 for cousins trained just as long on the 800 marked sums alone (won 53, lost 2).
- **S3 · cousins, not clones** — 984 against 816 for the clones (won 172, lost 4).
- **S4 · what it keeps is mostly right** — 15,074 of 15,376 kept answers right (98.0%).
- **7 of 7 claims pass** (G1, G2, S1–S5), each pinned at the bar written down before the seal.

**Limits (the full list is on the page).** It proves only what is written down: one skill, adding numbers up to 99.
Passing is not the same as worth buying — about 200 more marked sums would have done about as much. Round 1's dot was
public from the first commit, so nothing proves it was not tried first; round 2 is sealed and its dot comes from a drand
round published after the seal.

**Round 3 is a result: every agreed answer checked against reality.** Sealed before its drand number (dot 2040047892),
run once on Kaggle (`simongant/genesis-round3-2040047892`), judged with no model. **6 of 6 claims pass (G0–G5):**
the grounded gate let in no wrong answer in any round, where agreement alone kept out 72.8% in round 1 and 5.0% by round 4;
the minds' mistakes stayed their own (0.196 shared, against 0.734 with agreement alone); 353 of 364 sums first got wrong
were put right (97.0%, against 57.4%); voting, the grounded minds got 996 of 1,000 held-out sums, against 910 for the best
mind trained without the shared memory (won 86, lost 0) and 963 for agreement alone. Limits: sums have a perfect check, and
most work has none; inside the grounded arm one mind alone got 1,000, above its own vote.

**Round 4 is a result: differentiated cousins, 4 of 5 claims pass, D1 fails and stays red.** Sealed before its drand
number (dot 1348987289), run once on Kaggle's free Tesla T4 (`simongant/genesis-round4-1348987289`, 5,034 s), judged with
no model and recounted separately from the raw replies. Each cousin ate its own diet and its own two-in-five slice of the
shared memory (D0: 4 of 4 rounds match the rule). **D1 fails:** the share of one mind's mistakes another made too rose
from 0.268 (the grown minds) to 0.508, past the sealed rise of 0.1; it did end below the undifferentiated cousins' 0.740.
D2 passes (every differentiated mind got 935 to 961 of 1,000; the guard refused exactly the two mismatched roles), D3
passes (the reserve made the adder role, served 4,000 sums, 3,538 right, and dissolved cleanly), D4 passes (clones 1.000).
Voting, the differentiated cousins got 965 of 1,000, the undifferentiated 943. Limits: a different diet slowed the
sameness but did not stop it, and round 3's check against reality (0.196) did more; one run on one dot; sums have a
perfect check. Kaggle's free queue held the first copy for 7 hours without starting it, so a second copy of
the same sealed commit was sent; that copy is the only one that ran.

Supplied by AI Native Solutions. MIT licence, holder Simon Gant.

Powered by the Konomi architecture, created by Thomas Frumkin.
