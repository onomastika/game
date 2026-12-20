import { events } from '../story/events.js';
import { followUp } from '../story/consequences.js';
import { settleEconomy } from '../economy/day.js';
import { applyChanges, adjustWorkers, metricKeys } from '../economy/rules.js';
import { applyPolicies } from '../society/policies.js';
import { load, save } from '../persistence/storage.js';
import { freshState } from './initial.js';
export class GameModel {
    data;
    get state() { return structuredClone(this.data); }
    get sceneState() { return { day: this.data.day, pop: this.data.pop }; }
    saveStatus;
    listeners = [];
    constructor(initial) { const loaded = initial ? { state: structuredClone(initial), status: 'unsaved' } : load(); this.data = loaded.state; this.saveStatus = loaded.status; }
    subscribe(listener) { this.listeners.push(listener); listener(); return () => { this.listeners = this.listeners.filter(cb => cb !== listener); }; }
    notify() {
        this.saveStatus = save(this.data);
        for (const cb of this.listeners)
            cb();
    }
    log(message, bad = false) {
        this.data.journal.unshift({ day: this.data.day, text: message, bad });
        this.data.journal = this.data.journal.slice(0, 20);
    }
    apply(delta) { applyChanges(this.data, delta); }
    statDeltas(before) {
        return Object.fromEntries(metricKeys.map(k => [k, this.data[k] - before[k]]).filter(([, d]) => d !== 0));
    }
    adjustWorkers(index, delta) { if (adjustWorkers(this.data, index, delta))
        this.notify(); }
    decide(index) {
        const s = this.data;
        if (s.phase !== 'event' || !Number.isInteger(index))
            return;
        const ev = events[s.day - 1]?.[s.step];
        const choice = ev?.choices[index];
        if (!choice)
            return;
        const a = choice[2];
        const before = structuredClone(s);
        this.apply(a.add);
        Object.assign(s.flags, a.flags);
        const follow = followUp(s, ev.id, d => this.apply(d));
        s.last = { text: a.text, deltas: this.statDeltas(before), follow: follow || a.follow };
        s.phase = 'aftermath';
        this.log(ev.title + ' — ' + choice[0] + '.');
        this.notify();
    }
    next() {
        const s = this.data;
        if (s.phase === 'aftermath') {
            if (s.step === 0) {
                s.step = 1;
                s.phase = 'event';
                this.notify();
            }
            else
                this.advanceDay();
        }
        else if (s.phase === 'dawn') {
            s.phase = 'event';
            this.notify();
        }
    }
    advanceDay() {
        const s = this.data;
        if (s.day > 7)
            return;
        const before = structuredClone(s);
        const { lines, extra } = settleEconomy(s, d => this.apply(d), (message, bad) => this.log(message, bad));
        applyPolicies(s, d => this.apply(d), lines);
        s.day++;
        s.step = 0;
        s.phase = s.day > 7 ? 'end' : 'dawn';
        s.report = { text: lines.join(' '), extra, deltas: this.statDeltas(before) };
        this.log(s.phase === 'end' ? 'Семь дней после катастрофы завершились.' : 'Начался день ' + s.day + '.');
        this.notify();
    }
    restart() { this.data = freshState(); this.notify(); }
}
