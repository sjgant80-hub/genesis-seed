# The Genesis Seed, round 4: one genome, differentiated cousins

Written down, sealed (`round4/SEAL.json`, by `tools/seal4.mjs`) and pushed before round 4's random number exists,
and so before its run. Verdicts: `kernel/claims-r4.mjs` from the record, read by `kernel/round4.mjs`; the bars there
are the bars here, word for word. A failed claim stays on the page, in red. Simon's go for the fixing layer's runs is
recorded in `round3/GRANT.md`.

## Why

The Sovereign Mind found the agreement loop makes five minds' mistakes the same mistake (0.20 → 0.67). Organ 1 (round
3) tests an external ground. Organ 3 tests the structural fix: keep the cousins cousins, not clones, by construction.

## What changes

- **The trainer is `py/differentiate.py`:** the sealed `py/genesis_seed.py` with one arm changed (the diff is the whole
  change; the sealed trainer is untouched). The third arm, *differentiated*, gives each cousin its own **diet** (a
  bootstrap resample of the same 800 marked sums, seeded by its own dot: no new labels) and its own **slice of the
  shared memory**: kept pool sum k is eaten by cousin i when (k − i) mod 5 is under 2, so each sum feeds two of the five
  and no two cousins eat the same meal. Each cousin's slice size is recorded so the kernels can audit the rule.
- **Controls in the same run:** the undifferentiated cousins (the agreement loop as before), the clones (one mind five
  times), plain training (the marked sums only).
- **The kernels:** `kernel/differentiate.mjs` (a role = genome + diet + gate + switches; the teratoma guard refuses a
  gate that checks what the diet never feeds), `kernel/divergence.mjs` (the slice rule, the same as the trainer's — a
  test pins it to the trainer's own smoke-run record), `kernel/stem.mjs` (a reserve: spin a role, serve, dissolve).
- **The dot** is drawn after the seal from drand, as rounds 2 and 3.

## The claims

**D0 · Each cousin ate its own slice.** In every round of the differentiated arm, each cousin's recorded memory size
is exactly its slice of the kept sums by the slot rule.

**D1 · Differentiated cousins keep their mistakes their own.** The share of one mind's held-out mistakes another made
too rises by at most 0.1 from the grown minds to the differentiated arm's last round, and ends below the
undifferentiated cousins' last round. *Control: the undifferentiated cousins.*

**D2 · A role grown under its gate passes its check; a mismatched one is never grown.** Every differentiated cousin gets
at least 750 of the 1,000 held-out sums right at the last round (genesis's own G2 bar), and the teratoma guard admits
exactly the diet and gate pairs whose diet feeds what the gate checks.

**D3 · The stem reserve makes a role on demand and dissolves it cleanly.** The reserve spins the adder role, serves
every pool sum of round 1 with a differentiated mind's real replies (checked by the oracle), dissolves it back to
exactly its starting state, and refuses a mismatched role without spending anything.

**D4 · Control: clones collapse, differentiated siblings hold.** The clones' last-round share of shared mistakes is at
least 0.9, and the differentiated arm's is below it.

## What was known when these claims were written

- The smoke run of `py/differentiate.py` (practice dot 4001, sizes shrunk, never counted) proved the code runs and the
  slice sizes match the rule; its numbers say nothing about learning (30 growing steps, 0 of 100 sums right).
- D3's lifecycle and D2's grid hold by the kernels' construction once they run; D2's first half and D1 are the tests.
- Forecast: D0, D2's grid, D3 and D4 pass; D1 is uncertain — differentiation by diet and memory slice may slow the
  convergence without stopping it; D2's first half is at risk if a half-memory diet leaves a cousin under 750.
