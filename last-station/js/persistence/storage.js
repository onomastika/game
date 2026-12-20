import { freshState } from '../core/initial.js';
import { MAX_WORKERS, RESOURCE_META, metricKeys, metricMax } from '../core/catalog.js';
export const STORAGE_KEY = 'laststation_russian_v01';
export const BACKUP_KEY = STORAGE_KEY + '_pre_architecture_first';
const record = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const version = 1;
function validDeltas(x) {
    // v0.1–v0.3 stored UI markup. Parse only known metric labels and numeric deltas;
    // never return the old markup to the DOM.
    if (typeof x === 'string') {
        const out = {};
        let rest = x;
        const names = Object.fromEntries(metricKeys.map(k => [RESOURCE_META[k][1], k]));
        while (rest) {
            const m = /^<span class="(?:pos|neg)">([^<>]+) ([+-]?\d+(?:\.\d+)?)<\/span>/.exec(rest);
            if (!m || !Object.hasOwn(names, m[1]) || !Number.isFinite(Number(m[2])))
                return null;
            out[names[m[1]]] = Number(m[2]);
            rest = rest.slice(m[0].length);
        }
        return out;
    }
    if (!record(x) || Object.entries(x).some(([k, v]) => !metricKeys.includes(k) || typeof v !== 'number' || !Number.isFinite(v)))
        return null;
    return { ...x };
}
function validMessage(x, kind) {
    if (!record(x) || typeof x.text !== 'string' || typeof x[kind] !== 'string')
        return null;
    const deltas = validDeltas(x.deltas);
    return deltas ? { text: x.text, deltas, detail: x[kind] } : null;
}
export function decodeSave(raw) {
    if (!record(raw))
        return null;
    const payload = Object.hasOwn(raw, 'version') ? (raw.version === version ? raw.state : null) : raw;
    if (!record(payload))
        return null;
    const s = payload;
    if (!Number.isInteger(s.day) || s.day < 1 || s.day > 8 || !Number.isInteger(s.step) || s.step < 0 || s.step > 1 ||
        !['event', 'aftermath', 'dawn', 'end'].includes(s.phase) || (s.day === 8) !== (s.phase === 'end') ||
        ((s.phase === 'dawn' || s.phase === 'end') && s.step !== 0) || (s.phase === 'dawn' && s.day < 2) ||
        !Array.isArray(s.workers) || s.workers.length !== 4 || s.workers.some(n => !Number.isInteger(n) || n < 0 || n > MAX_WORKERS) ||
        s.workers.reduce((a, b) => a + b, 0) > MAX_WORKERS || !record(s.flags) ||
        Object.values(s.flags).some(v => typeof v !== 'string' && typeof v !== 'boolean') ||
        !Array.isArray(s.journal) || s.journal.some(j => !record(j) || !Number.isInteger(j.day) || typeof j.text !== 'string' || (j.bad !== undefined && typeof j.bad !== 'boolean')) ||
        metricKeys.some(k => typeof s[k] !== 'number' || !Number.isFinite(s[k]) || s[k] < 0 || s[k] > metricMax(k)))
        return null;
    const last = validMessage(s.last, 'follow'), report = validMessage(s.report, 'extra');
    if ((s.phase === 'aftermath' && !last) || (s.phase === 'dawn' && !report) || (s.last != null && !last) || (s.report != null && !report))
        return null;
    return { ...structuredClone(s), last: last ? { text: last.text, deltas: last.deltas, follow: last.detail } : null, report: report ? { text: report.text, deltas: report.deltas, extra: report.detail } : null };
}
export function load() {
    let raw;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
    }
    catch {
        return { state: freshState(), status: 'unavailable' };
    }
    if (raw === null)
        return { state: freshState(), status: 'unsaved' };
    try {
        const state = decodeSave(JSON.parse(raw));
        if (state)
            return { state, status: 'loaded' };
    }
    catch { /* invalid */ }
    return { state: freshState(), status: 'invalid' };
}
export function save(state) {
    try {
        const previous = localStorage.getItem(STORAGE_KEY);
        if (previous !== null && localStorage.getItem(BACKUP_KEY) === null) {
            // One-time backup before replacing a legacy or damaged save. If storage is
            // full, fail without replacing the original.
            let current = false;
            try {
                const parsed = JSON.parse(previous);
                current = record(parsed) && parsed.version === version && decodeSave(parsed) !== null;
            }
            catch { /* preserve original bytes */ }
            if (!current)
                localStorage.setItem(BACKUP_KEY, previous);
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ version, state }));
        return 'saved';
    }
    catch {
        return 'unavailable';
    }
}
