import { MAX_WORKERS, metricKeys, metricMax, clamp } from '../core/catalog.js';
export { MAX_WORKERS, RESOURCE_META, WORK_DEFS, metricKeys, metricMax, clamp } from '../core/catalog.js';
export function applyChanges(s, delta) {
    for (const key of metricKeys) {
        const value = delta[key];
        if (typeof value === 'number' && Number.isFinite(value))
            s[key] = clamp(s[key] + value, 0, metricMax(key));
    }
}
export function forecast(s) {
    const [search, filtration, generation, clinic] = s.workers;
    return { foodIncome: Math.max(0, Math.round(search * 1.3 + (s.flags.tunnel === 'open' ? 2 : 0))),
        waterIncome: Math.max(0, Math.round(filtration * 1.5)),
        powerIncome: Math.max(0, Math.round(generation * 1.55 + (s.flags.engineer ? 1 : 0))),
        eat: Math.ceil(s.pop / 11), drink: Math.ceil(s.pop / 10), burn: Math.ceil(s.pop / 19) + 2, clinic };
}
export function adjustWorkers(s, index, delta) {
    if (!Number.isInteger(index) || index < 0 || index >= 4 || ![-1, 1].includes(delta) || s.phase === 'end')
        return false;
    const proposed = s.workers[index] + delta;
    if (proposed < 0 || s.workers.reduce((a, b) => a + b, 0) + delta > MAX_WORKERS)
        return false;
    s.workers[index] = proposed;
    return true;
}
