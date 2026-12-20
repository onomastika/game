import { events } from './events.js';
export const STORAGE_KEY = 'laststation_russian_v01'; // Compatible with the original prototype.
export const MAX_WORKERS = 18;
export const RESOURCE_META = {
    food: ['▣', 'Еда'], water: ['◈', 'Вода'], power: ['ϟ', 'Энергия'], meds: ['✚', 'Лекарства'],
    pop: ['♟', 'Жители'], trust: ['✦', 'Доверие'], morale: ['♥', 'Дух'], guards: ['◉', 'Безопасность'],
};
export const WORK_DEFS = [
    ['🔦', 'Поиск припасов', 'Приносят пищу и находки из тоннелей.'],
    ['◈', 'Фильтрация', 'Обеспечивают станцию чистой водой.'],
    ['ϟ', 'Электростанция', 'Поддерживают генераторы и освещение.'],
    ['✚', 'Медпункт', 'Снижают риск болезней и потерь.'],
];
const metricKeys = Object.keys(RESOURCE_META);
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const freshState = () => ({
    day: 1, step: 0, phase: 'event', pop: 70, food: 40, water: 45, power: 35,
    meds: 8, trust: 55, morale: 52, guards: 44, workers: [5, 5, 5, 3], flags: {},
    journal: [{ day: 1, text: 'После катастрофы оставшиеся в живых выбрали временный Совет станции.' }],
    last: null, report: null,
});
function validSave(a) {
    if (!a || typeof a !== 'object')
        return false;
    const s = a;
    return Number.isInteger(s.day) && s.day >= 1 && s.day <= 8 &&
        Number.isInteger(s.step) && s.step >= 0 && s.step < 2 &&
        ['event', 'aftermath', 'dawn', 'end'].includes(s.phase) &&
        Array.isArray(s.workers) && s.workers.length === 4 &&
        s.workers.every(n => Number.isInteger(n) && n >= 0 && n <= MAX_WORKERS) &&
        s.workers.reduce((a, b) => a + b, 0) <= MAX_WORKERS &&
        Array.isArray(s.journal) && !!s.flags && typeof s.flags === 'object' &&
        ['food', 'water', 'power', 'meds', 'pop', 'trust', 'morale', 'guards'].every(k => typeof s[k] === 'number' && Number.isFinite(s[k]));
}
function load() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        return validSave(saved) ? saved : freshState();
    }
    catch {
        return freshState();
    }
}
export class GameModel {
    state;
    listeners = [];
    constructor(initial) { this.state = initial ?? load(); }
    subscribe(listener) { this.listeners.push(listener); listener(); }
    notify() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        }
        catch { /* Private browsing may disable storage. */ }
        for (const cb of this.listeners)
            cb();
    }
    log(message, bad = false) {
        this.state.journal.unshift({ day: this.state.day, text: message, bad });
        this.state.journal = this.state.journal.slice(0, 20);
    }
    apply(delta) {
        for (const [key, value] of Object.entries(delta)) {
            if (typeof value !== 'number' || !Number.isFinite(value))
                continue;
            const hi = key === 'pop' ? 140 : key === 'meds' ? 35 : 100;
            this.state[key] = clamp(this.state[key] + value, 0, hi);
        }
    }
    statDeltas(before) {
        return metricKeys.map(k => {
            const d = this.state[k] - before[k];
            return d ? `<span class="${d > 0 ? 'pos' : 'neg'}">${RESOURCE_META[k][1]} ${d > 0 ? '+' : ''}${d}</span>` : '';
        }).filter(Boolean).join('');
    }
    adjustWorkers(index, delta) {
        if (!Number.isInteger(index) || index < 0 || index >= 4 || ![-1, 1].includes(delta) || this.state.phase === 'end')
            return;
        const proposed = this.state.workers[index] + delta;
        if (proposed < 0 || this.state.workers.reduce((a, b) => a + b, 0) + delta > MAX_WORKERS)
            return;
        this.state.workers[index] = proposed;
        this.notify();
    }
    decide(index) {
        const s = this.state;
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
        let follow = '';
        if (s.day === 6 && s.step === 0 && s.flags.punishment && s.flags.arrests) {
            this.apply({ trust: -5 });
            follow = 'Аресты напомнили жителям о наказанном подростке. Недоверие растёт.';
        }
        if (s.day === 5 && s.step === 0 && s.flags.info === 'hidden') {
            this.apply({ trust: -4 });
            follow = 'Тайна пустого поезда стала предметом подозрений.';
        }
        if (s.day === 7 && s.step === 0 && s.flags.tunnel === 'open') {
            this.apply({ morale: 3 });
            follow = 'Разведанные обходы делают путь менее страшным.';
        }
        s.last = { text: a.text, deltas: this.statDeltas(before), follow: follow || a.follow };
        s.phase = 'aftermath';
        this.log(ev.title + ' — ' + choice[0] + '.');
        this.notify();
    }
    next() {
        const s = this.state;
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
        const s = this.state;
        if (s.day > 7)
            return;
        const before = structuredClone(s);
        const [search, filtration, generation, clinic] = s.workers;
        const foodIncome = Math.max(0, Math.round(search * 1.3 + (s.flags.tunnel === 'open' ? 2 : 0)));
        const waterIncome = Math.max(0, Math.round(filtration * 1.5));
        const powerIncome = Math.max(0, Math.round(generation * 1.55 + (s.flags.engineer ? 1 : 0)));
        const eat = Math.ceil(s.pop / 11), drink = Math.ceil(s.pop / 10), burn = Math.ceil(s.pop / 19) + 2;
        this.apply({ food: foodIncome - eat, water: waterIncome - drink, power: powerIncome - burn, morale: -1 });
        const lines = [`Поисковики принесли ${foodIncome} ед. еды, фильтровальщики — ${waterIncome} ед. воды, генераторы дали ${powerIncome} ед. энергии.`, `На содержание станции потрачено ${eat} ед. еды, ${drink} ед. воды и ${burn} ед. энергии.`];
        let extra = 'Станция готовится к новому дню.';
        if (s.food === 0) {
            this.apply({ morale: -9, trust: -7, pop: -2 });
            extra = 'Голод унёс две жизни. На кухне почти пусто.';
            this.log('Голод: двое жителей погибли.', true);
        }
        if (s.water === 0) {
            this.apply({ morale: -9, trust: -7, pop: -2 });
            extra = 'Недостаток воды унёс две жизни.';
            this.log('Недостаток воды: погибли двое жителей.', true);
        }
        if (s.power === 0) {
            this.apply({ morale: -7, trust: -5 });
            extra = 'Станция погрузилась во тьму. Фильтрация и медицинские приборы под угрозой.';
            this.log('Аварийное отключение электричества.', true);
        }
        if (s.day >= 4 && s.day <= 6 && clinic < 2) {
            this.apply({ pop: -2, morale: -4 });
            extra = 'Недостаток медиков: болезнь унесла две жизни.';
            this.log('Медпункт не справляется с нагрузкой.', true);
        }
        if (s.flags.labor === 'committee')
            this.apply({ trust: 1 });
        if (s.flags.engineer)
            this.apply({ power: 1 });
        if (s.flags.investigation && s.day === 6) {
            this.apply({ guards: 3, trust: 2 });
            lines.push('Расследование помогло вернуть часть дисциплины.');
        }
        s.day++;
        s.step = 0;
        s.phase = s.day > 7 ? 'end' : 'dawn';
        s.report = { text: lines.join(' '), extra, deltas: this.statDeltas(before) };
        this.log(s.phase === 'end' ? 'Семь дней после катастрофы завершились.' : 'Начался день ' + s.day + '.');
        this.notify();
    }
    restart() { this.state = freshState(); this.notify(); }
}
