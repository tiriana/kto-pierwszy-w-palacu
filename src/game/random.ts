// random.ts – deterministyczny generator liczb pseudolosowych (mulberry32)

import type { Rng } from './types.ts';

export function createRng(seed: number): Rng {
  let state = (Number(seed) >>> 0) || 0x9e3779b9;

  function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    int: n => Math.floor(next() * n),
    pick: items => items[Math.floor(next() * items.length)]
  };
}
