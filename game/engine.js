// engine.ts – składa reguły tej gry na rdzeniu tur
import { createRunner } from '../core/runner.js';
import { CONFIG } from './config.js';
import { Player } from './player.js';
import { createRng } from './random.js';
import { playTurn } from './turn.js';
export function createGame({ players, seed }) {
    const rng = createRng(seed);
    const listeners = [];
    const emit = (event) => { for (const fn of listeners)
        fn(event); };
    const log = (text) => emit({ type: 'log', text });
    let ctx;
    const runner = createRunner({
        players: players.map((p, i) => new Player({ id: i, name: p.name, animal: p.animal, isBot: p.isBot })),
        playTurn: player => playTurn(ctx, player),
        emit
    });
    ctx = {
        rng,
        state: runner.state,
        emit,
        log,
        field: null,
        extra: false,
        lastRoll: 0,
        roll(player) {
            const value = rng.int(6) + 1;
            ctx.lastRoll = value;
            emit({ type: 'roll', value, playerId: player.id });
            return value;
        },
        move(player, to) {
            const from = player.position;
            player.position = Math.max(CONFIG.start, Math.min(CONFIG.meta, to));
            emit({ type: 'move', playerId: player.id, from, to: player.position });
            if (player.position < CONFIG.meta)
                return true;
            log(`🏆 ${player.emoji} ${player.name} dotarł/a do METY!`);
            runner.finish(player);
            return false;
        }
    };
    return {
        state: runner.state,
        act: runner.act,
        answer: runner.answer,
        resign: runner.resign,
        current: runner.current,
        random: n => rng.int(n),
        subscribe(fn) { listeners.push(fn); },
        start: runner.start
    };
}
