import { freshState } from '../core/initial.js';
import { MAX_WORKERS, RESOURCE_META, metricKeys, metricMax } from '../core/catalog.js';
export const STORAGE_KEY = 'laststation_russian_v01';
export const BACKUP_KEY = STORAGE_KEY + '_pre_architecture_first';
// The legacy backup is immutable. Keep a separate last known good checkpoint
// and archive unreadable primary saves rather than overwriting them.
export const CHECKPOINT_KEY = STORAGE_KEY + '_checkpoint';
export const RECOVERY_KEY = STORAGE_KEY + '_unreadable';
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
            if (!m || !Object.hasOwn(names, m[1]) || Object.hasOwn(out, names[m[1]]) || !Number.isFinite(Number(m[2])))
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
function parseSaved(raw) {
    if (raw === null)
        return null;
    try {
        return decodeSave(JSON.parse(raw));
    }
    catch {
        return null;
    }
}
function archiveUnreadable(raw) {
    // Never replace the pre-migration backup or a different corrupt payload.
    // Repeated attempts with the same raw bytes reuse the existing archive.
    for (let i = 0; i < 32; i++) {
        const key = i === 0 ? RECOVERY_KEY : `${RECOVERY_KEY}_${i}`;
        const existing = localStorage.getItem(key);
        if (existing === raw)
            return;
        if (existing === null) {
            localStorage.setItem(key, raw);
            return;
        }
    }
    // All archive slots occupied: fail safely instead of deleting original data.
    throw new Error('No free recovery archive slot');
}
export function load() {
    let raw;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
    }
    catch {
        return { state: freshState(), status: 'unavailable' };
    }
    if (raw === null) {
        // A missing primary can still have a recoverable checkpoint. Do not
        // report a recovered state as saved or mutate storage during load.
        try {
            const checkpoint = parseSaved(localStorage.getItem(CHECKPOINT_KEY));
            return checkpoint ? { state: checkpoint, status: 'invalid' } : { state: freshState(), status: 'unsaved' };
        }
        catch {
            return { state: freshState(), status: 'unavailable' };
        }
    }
    const state = parseSaved(raw);
    if (state)
        return { state, status: 'loaded' };
    // Resume the newest known good previous checkpoint if it exists. Keep the
    // existing 'invalid' status so the damaged primary is not reported as saved.
    // Do not mutate storage during load; the next successful write archives it.
    let checkpoint = null;
    try {
        checkpoint = parseSaved(localStorage.getItem(CHECKPOINT_KEY));
    }
    catch { /* primary remains untouched */ }
    return { state: checkpoint ?? freshState(), status: 'invalid' };
}
export function save(state) {
    try {
        const validated = decodeSave({ version, state });
        if (!validated)
            return 'invalid';
        const next = JSON.stringify({ version, state: validated });
        const previous = localStorage.getItem(STORAGE_KEY);
        if (previous === next)
            return 'saved';
        if (previous !== null) {
            const prior = parseSaved(previous);
            let current = false;
            try {
                const parsed = JSON.parse(previous);
                current = record(parsed) && parsed.version === version && prior !== null;
            }
            catch { /* preserve original bytes */ }
            if (!current) {
                const backup = localStorage.getItem(BACKUP_KEY);
                if (backup === null)
                    localStorage.setItem(BACKUP_KEY, previous);
                else if (backup !== previous)
                    archiveUnreadable(previous);
            }
            // Update the checkpoint only from a validated save. Perform protective
            // writes first: if quota is exceeded, the original primary survives.
            if (prior !== null) {
                const checkpoint = JSON.stringify({ version, state: prior });
                if (localStorage.getItem(CHECKPOINT_KEY) !== checkpoint)
                    localStorage.setItem(CHECKPOINT_KEY, checkpoint);
            }
        }
        localStorage.setItem(STORAGE_KEY, next);
        return 'saved';
    }
    catch {
        return 'unavailable';
    }
}
