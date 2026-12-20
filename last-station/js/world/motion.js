// Presentation-only timeline. All times are seconds, coordinates are scene pixels.
// No simulation state, DOM or Phaser dependency.
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const TRAIN_CYCLE = 34;
export function trainMotion(time, reducedMotion = false) {
    if (reducedMotion)
        return { phase: 12, x: 19, open: 1, stopped: true, status: 'СТОЯНКА СОСТАВА' };
    const phase = ((time % TRAIN_CYCLE) + TRAIN_CYCLE) % TRAIN_CYCLE;
    if (phase < 7)
        return { phase, x: -615 + 634 * ease(phase / 7), open: 0, stopped: false, status: 'ПРИБЫТИЕ СОСТАВА' };
    if (phase >= 26)
        return { phase, x: 19 + 690 * ease((phase - 26) / 8), open: 0, stopped: false, status: 'ОТПРАВЛЕНИЕ СОСТАВА' };
    const open = phase < 9 ? ease((phase - 7) / 2) : phase >= 23 ? ease((26 - phase) / 3) : 1;
    return { phase, x: 19, open, stopped: true, status: phase < 9 ? 'ОТКРЫТИЕ ДВЕРЕЙ' : phase < 23 ? 'ПОСАДКА И ВЫСАДКА' : 'ЗАКРЫТИЕ ДВЕРЕЙ' };
}
// Passengers traverse the doorway and join/leave through the platform edges;
// each journey begins and ends fully hidden by train or screen edge.
export function doorwayPassengers(phase) {
    const travelers = [];
    for (let i = 0; i < 5; i++) {
        const door = [123, 317, 511][i % 3], sign = i % 2 ? -1 : 1;
        const from = door, to = sign === 1 ? 660 : -20;
        const begin = 9.2 + i * .53, end = 18 + i * .7;
        if (phase >= begin && phase < end) {
            const progress = clamp((phase - begin) / (end - begin));
            // The departing passenger emerges across the platform then follows the surface.
            const foot = 244 + 18 * ease(progress * 7) + (i % 3) * 2;
            travelers.push({ x: from + (to - from) * progress, foot, seed: 20 + i, scale: .87 + .09 * ease(progress * 6), direction: sign, walking: true });
        }
        const entry = sign === 1 ? 660 : -20, enter = 14 + i * .45, arrive = 21.1 + i * .36;
        if (phase >= enter && phase < arrive) {
            const progress = clamp((phase - enter) / (arrive - enter));
            const foot = 263 + (i % 3) * 2 - 18 * ease((progress - .80) * 5);
            travelers.push({ x: entry + (door - entry) * progress, foot, seed: 33 + i, scale: .96 - .09 * ease((progress - .8) * 5), direction: -sign, walking: true });
        }
    }
    return travelers;
}
