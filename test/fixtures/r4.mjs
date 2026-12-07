// r4.mjs — a small made-up record shaped like a round-4 run (a differentiated arm with its slice sizes). Not a real run.
import * as genesis from '../../kernel/genesis.mjs';
import { make as make3, G as G3 } from './r3.mjs';
import { slice } from '../../kernel/divergence.mjs';

export const G = { ...G3, loop: { ...G3.loop, anchor: 0.15, differentiate: { diet: 'bootstrap', memorySlots: 2 } } };
export function make(g = G, wrong) {
  const rec = make3(g, wrong), n = g.loop.cousins, slots = g.loop.differentiate.memorySlots;
  const diff = rec.arms.cousins.map((r) => ({ ...r, heldOut: r.heldOut.map((l, i) => (i === 0 ? l : l.map((x, k) => (k % 2 ? x : rec.grown[i].heldOut[k])))), memory: Array.from({ length: n }, (_, i) => slice(r.kept, i, n, slots).length) }));
  const arms = { cousins: rec.arms.cousins, clones: rec.arms.clones, differentiated: diff, 'more steps, no new answers': rec.arms['more steps, no new answers'] };
  return { ...rec, genome: g, arms };
}
