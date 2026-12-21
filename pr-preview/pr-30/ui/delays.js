// delays.ts – opóźnienia animacji zależne od prędkości
const BASE = { roll: 800, move: 500, turn: 400 };
export function delaysForSpeed(speed) {
    const n = Number(speed);
    if (!n)
        return { roll: 0, move: 0, turn: 0 };
    return {
        roll: BASE.roll / n,
        move: BASE.move / n,
        turn: BASE.turn / n
    };
}
export function initialSpeed(search) {
    const params = new URLSearchParams(search);
    if (params.get('delay') === '0')
        return 0;
    const speed = Number(params.get('speed'));
    return speed > 0 ? speed : 1;
}
