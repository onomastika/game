import { events } from './events.js';
import { MAX_WORKERS, RESOURCE_META, WORK_DEFS } from './state.js';
const $ = (id) => {
    const node = document.getElementById(id);
    if (!node)
        throw new Error(`Missing UI element: ${id}`);
    return node;
};
const escapeHTML = (input) => String(input).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
const clamp = (v, l = 0, h = 100) => Math.max(l, Math.min(h, v));
const keys = Object.keys(RESOURCE_META);
function resources(s) {
    $('resources').innerHTML = keys.map(k => {
        const [icon, name] = RESOURCE_META[k], max = k === 'pop' ? 140 : k === 'meds' ? 20 : 100;
        const low = (k === 'food' || k === 'water' || k === 'power') ? s[k] < 15 : k === 'meds' ? s[k] < 3 : (k === 'trust' || k === 'morale' || k === 'guards') ? s[k] < 25 : false;
        const note = k === 'pop' ? 'в убежище' : k === 'meds' ? 'единиц' : k === 'trust' || k === 'morale' || k === 'guards' ? 'из 100' : 'условных ед.';
        return `<div class="resource ${low ? 'low' : ''}"><div class="rlabel">${icon} ${name}</div><div class="number">${s[k]}</div><div class="bar"><div class="fill" style="width:${clamp(100 * s[k] / max)}%"></div></div><div class="rsub">${note}</div></div>`;
    }).join('');
}
function workers(s) {
    const total = s.workers.reduce((a, b) => a + b, 0);
    $('workers').innerHTML = WORK_DEFS.map((w, i) => `<div class="worker"><div><b>${w[0]} ${w[1]}</b><small>${w[2]}</small></div><div class="workercontrol"><button class="tiny" data-work="${i}" data-amt="-1" ${s.workers[i] <= 0 || s.phase === 'end' ? 'disabled' : ''} aria-label="Уменьшить работников">−</button><strong>${s.workers[i]}</strong><button class="tiny" data-work="${i}" data-amt="1" ${total >= MAX_WORKERS || s.phase === 'end' ? 'disabled' : ''} aria-label="Добавить работников">+</button></div></div>`).join('');
    $('freeWorkers').textContent = String(MAX_WORKERS - total);
    $('usedWorkers').textContent = String(total);
}
function journal(s) {
    $('journal').innerHTML = s.journal.map(e => `<div class="entry ${e.bad ? 'bad' : ''}"><b>День ${e.day}.</b> ${escapeHTML(e.text)}</div>`).join('');
}
const button = (text, action = 'continue', cls = 'primary') => `<button class="button ${cls} full" data-action="${action}">${text}</button>`;
function story(s) {
    const root = $('story');
    if (s.phase === 'end') {
        const verdict = s.trust >= 65 && s.morale >= 45 ? 'Община сохранила единство' : s.guards >= 65 && s.trust < 40 ? 'Порядок ценой свободы' : s.food < 10 || s.water < 10 ? 'Хрупкое выживание' : 'Неделя противоречий';
        const ending = s.flags.ending === 'evacuate' ? 'Вы готовите отправление за пределы станции.' : s.flags.ending === 'stay' ? 'Вы решили превратить станцию в постоянный дом.' : 'Судьба станции будет решена общим голосованием.';
        root.innerHTML = `<div class="daytag"><span class="muted">ЭПИЛОГ · 7 ДНЕЙ</span><strong>ИТОГ</strong></div><h2 class="storytitle">${verdict}</h2><p class="storytext">Первая неделя после катастрофы закончилась. ${ending}\n\nНа станции осталось ${s.pop} жителей. Они помнят не только твои успехи, но и решения, которые давались тяжелее всего.</p><div class="endstats"><div><b>${s.pop}</b><small>человек</small></div><div><b>${s.trust}/100</b><small>доверие</small></div><div><b>${s.morale}/100</b><small>дух</small></div><div><b>${s.guards}/100</b><small>безопасность</small></div></div><div class="summary">${s.flags.government === 'council' ? 'Создан избранный совет.' : s.flags.government === 'assembly' ? 'Власть перешла собранию.' : 'Чрезвычайная власть сохранена.'} ${s.flags.refugees === 'all' ? 'Беженцы стали частью общины.' : s.flags.refugees === 'none' ? 'Отказ первым беженцам остался болезненной памятью.' : 'Первый поезд навсегда разделил несколько семей.'}</div>${button('↻ Сыграть снова', 'restart')}`;
        return;
    }
    if (s.phase === 'dawn') {
        const r = s.report;
        if (!r)
            return;
        root.innerHTML = `<div class="daytag"><span class="muted">НОВОЕ УТРО</span><strong>ДЕНЬ ${s.day} / 7</strong></div><div class="character"><div class="portrait"><div class="face"></div></div><div><div class="role">Отчёт станции</div><div class="who">Сводка смены</div></div></div><h2 class="storytitle">Ночь пережили</h2><p class="storytext">${escapeHTML(r.text)}</p><div class="optlabel">ИТОГИ РАБОТЫ</div><div class="delta">${r.deltas || '<span>Изменений нет</span>'}</div><div class="summary">${escapeHTML(r.extra)}</div>${button('Начать день ' + s.day)}`;
        return;
    }
    const ev = events[s.day - 1]?.[s.step];
    if (!ev)
        return;
    const desc = typeof ev.desc === 'function' ? ev.desc(s) : ev.desc;
    const top = `<div class="daytag"><span class="muted">${s.step === 0 ? 'СЛУЧАЙ НА СТАНЦИИ' : 'РЕШЕНИЕ СОВЕТА'}</span><strong>ДЕНЬ ${s.day} / 7</strong></div><div class="character"><div class="portrait"><div class="face" style="background:${['#dcb598', '#d0a58e', '#e3bca4'][s.day % 3]}"></div></div><div><div class="role">${escapeHTML(ev.role)}</div><div class="who">${escapeHTML(ev.who)}</div></div></div>`;
    if (s.phase === 'aftermath') {
        root.innerHTML = top + `<h2 class="storytitle">Решение принято</h2><div class="resultbox">${escapeHTML(s.last?.text ?? '')}</div><div class="optlabel">ПОСЛЕДСТВИЯ</div><div class="delta">${s.last?.deltas || '<span>Ресурсы не изменились</span>'}</div><div class="summary">${escapeHTML(s.last?.follow || 'Событие осталось в памяти жителей. Его последствия могут проявиться позднее.')}</div>${button(s.step === 1 ? 'Завершить день →' : 'Следующее событие →')}`;
        return;
    }
    root.innerHTML = top + `<h2 class="storytitle">${escapeHTML(ev.title)}</h2><p class="storytext">${escapeHTML(desc)}</p><div class="optlabel">ВАШЕ РЕШЕНИЕ</div><div class="choices">${ev.choices.map((c, i) => `<button class="choice" data-choice="${i}"><b>0${i + 1}.</b> ${escapeHTML(c[0])}<span>${escapeHTML(c[1])}</span></button>`).join('')}</div>`;
}
export function initUI(model) {
    const render = () => {
        const s = model.state;
        resources(s);
        workers(s);
        journal(s);
        story(s);
        $('sceneCaption').textContent = s.flags.government === 'emergency' ? 'Порядок поддерживается чрезвычайными мерами' : s.flags.refugees === 'all' ? 'Беженцы обживаются на платформе' : 'Связь с поверхностью отсутствует';
        $('saveText').textContent = '● Автосохранение';
    };
    model.subscribe(render);
    $('story').addEventListener('click', event => {
        const target = event.target;
        if (!(target instanceof Element))
            return;
        const ch = target.closest('[data-choice]');
        if (ch) {
            model.decide(Number(ch.dataset.choice));
            return;
        }
        const action = target.closest('[data-action]')?.dataset.action;
        if (action === 'continue')
            model.next();
        if (action === 'restart')
            restart();
    });
    $('workers').addEventListener('click', event => {
        const target = event.target;
        if (!(target instanceof Element))
            return;
        const b = target.closest('[data-work]');
        if (!b)
            return;
        model.adjustWorkers(Number(b.dataset.work), Number(b.dataset.amt));
    });
    function restart() {
        if (!confirm('Начать новую игру? Текущее прохождение будет удалено.'))
            return;
        model.restart();
    }
    $('newGame').addEventListener('click', restart);
}
