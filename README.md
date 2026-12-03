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

Supplied by AI Native Solutions. MIT licence, holder Simon Gant.

Powered by the Konomi architecture, created by Thomas Frumkin.
