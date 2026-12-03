# The Genesis Seed, round 2: the same run, on a dot nobody chose

Written down, and pushed, before round 2's seal and before its random number exists.

## Why a round 2

Round 1's dot (20261202) was in `genome.json` from the first commit. Nothing could prove that no run was made on it
before the seal. A careful reader said so, and the page says so. Round 2 removes that doubt: its dot does not exist
until after the seal.

## What is the same

- **The genome**, in everything that grows the cousins (`round2/genome.json`: body, food, skill, grow and loop are
  round 1's, byte for byte). Only the dot and the practice dots differ.
- **The code.** The trainer (`py/genesis_seed.py`), the law (`kernel/genesis.mjs`) and the judge (`kernel/judge.mjs`)
  are the files round 1 sealed, unchanged; round 1's seal still covers them, and CI fails if any of them changes.
- **The claims and their pass marks:** the judge's seven, word for word as `kernel/judge.mjs` states them, with the
  bars set before round 1 (G1 at most 1.0 bits a character; G2 at least 750 of 1,000; S4 at least 90%; luck at most 1
  in 32). The judge still calls S1 "It teaches itself", a name written before round 1; read it as "the five cousins
  together get more unseen sums right after the rounds than before", which is its rule. S5 checks the bookkeeping.

## What is different: the dot

1. The seal (`round2/SEAL.json`, made by `tools/seal2.mjs`) names a round of the drand beacon still to come: 60 rounds
   (half an hour) after the latest one when the seal is made. drand is a public randomness service run by a group of
   independent organisations (the League of Entropy); each round's number is published for anyone to read.
2. When that round is out, its number is fetched from two relays (api.drand.sh and drand.cloudflare.com). They must
   agree, and the number must be the SHA-256 hash of the round's signature, which anyone can check.
3. The dot is the first eight hex digits of SHA-256(the seal's hash + ":" + that number), as a whole number, mod 2^31,
   plus 1 (`kernel/beacon.mjs`, `dotOf`). So even the builder, sealing again and again, could not choose the dot: the
   number that sets it does not exist when the seal is made.
4. The tasks for that dot are then made by the law alone (`round2/run/tasks/<dot>.json`), and the run is made once,
   on Kaggle's free Tesla T4, from the commit that records the number. No sealed file changes.

## Our forecast, written before the seal

Practice runs 105 and 106 and round 1 all passed every claim at these settings. We expect the same: G1, G2, S2, S3, S4
and S5 pass. S1 is again the one at risk, for the same reason as before: if the cousins together already start close to
1,000, there may be fewer than 5 sums left to win. From round 1, we also expect again that nearly all the gain comes in
the first round and that wrong answers the cousins agree on stay wrong. Whatever happens is kept, in red if it fails.

## What this does not claim

One more sealed run makes two. That is still a small number of runs, on one skill, one corpus and one kind of machine.
