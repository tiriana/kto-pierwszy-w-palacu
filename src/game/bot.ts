// bot.ts – bot podejmuje decyzje silnika; nie zna reguł postaci

import type { Game } from './types.ts';

export type BotStyle = 'smart' | 'random';

export function botStep(engine: Game, style: BotStyle = 'smart'): boolean {
  const pending = engine.state.pending;
  if (!pending) return false;

  const player = engine.state.players[engine.state.currentIdx];
  if (!player.isBot || player.resigned) return false;

  if (pending.kind === 'answer') {
    return engine.answer(pickAnswer(pending.options, style, n => engine.random(n)));
  }
  return engine.act();
}

export function pickAnswer(options: string[], style: BotStyle, randomInt: (n: number) => number): number {
  return style === 'random' ? randomInt(options.length) : bestAnswer(options);
}

// Wybiera odpowiedź, która posuwa najdalej: największa liczba w treści
// (np. „2 pola” vs „3 pola”), inaczej pierwsza opcja bez przeczenia.
export function bestAnswer(options: string[]): number {
  const numbers = options.map(option => {
    const match = option.match(/\d+/);
    return match ? Number(match[0]) : null;
  });

  let best = -1;
  let bestValue = -Infinity;
  numbers.forEach((value, index) => {
    if (value !== null && value > bestValue) {
      best = index;
      bestValue = value;
    }
  });
  if (best >= 0) return best;

  const positive = options.findIndex(option => !/^\s*(nie|no)\b/i.test(option));
  return positive >= 0 ? positive : 0;
}
