import { events } from './events.js';
import { MAX_WORKERS, RESOURCE_META, WORK_DEFS } from './state.js';
const icons = {
    food: '<path d="M4 20V9m0 0L2 6m2 3 3-3M8 20V8m0 0L6 5m2 3 3-3M12 20V6m0 0L10 3m2 3 3-3M16 20v-9m0 0-2-3m2 3 3-3"/>',
    water: '<path d="M12 2C8 8 5 11.6 5 15a7 7 0 0 0 14 0c0-3.4-3-7-7-13z"/><path d="M8 16a4 4 0 0 0 4 4"/>',
    power: '<path d="m13 2-9 12h7l-1 8 10-12h-7l0-8z"/>',
    meds: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    pop: '<circle cx="9" cy="8" r="3"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M16 5a3 3 0 0 1 0 6m2 4a6 6 0 0 1 4 6"/>',
    trust: '<path d="m2 11 5-5 4 2 3-2 8 5-7 8-5-3-2 1-6-6z"/><path d="m9 11 4 3 3-2M7 6 4 4M19 8l2-3"/>',
    morale: '<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 1 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6z"/>',
    guards: '<path d="M12 2 3.5 6v5c0 5.5 3.6 9.2 8.5 11 4.9-1.8 8.5-5.5 8.5-11V6L12 2z"/><path d="m8 12 3 3 5-6"/>',
    people: '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="8" r="2"/><path d="M2 20v-2a6 6 0 0 1 12 0v2m1-7a5 5 0 0 1 7 5v2"/>',
    tools: '<path d="m4 18 9-9m-1-5 3-2 6 6-2 3-2-2-3 3-6-6z"/><path d="m7 12-5 5 5 5 5-5"/>',
    journal: '<path d="M5 3h13a2 2 0 0 1 2 2v16H6a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2z"/><path d="M3 18a3 3 0 0 1 3-3h14M8 7h8m-8 4h6"/>',
    scale: '<path d="M12 3v18M4 7h16M8 7 4 15H2l-2-2 4-6m12 0 4 8h2l2-2-4-6M7 21h10"/>',
    radio: '<path d="M3 21h18M12 21V7m-4 8 4-8 4 8M6 6a9 9 0 0 1 12 0M3 3a14 14 0 0 1 18 0"/><circle cx="12" cy="7" r="1"/>',
    event: '<path d="M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h4"/><path d="m17 16 1.5 1.5L21 15"/>',
    settings: '<path d="M9.7 2h4.6l.7 2.6 2 .9 2.4-1.1 3.2 3.2-1.1 2.4.9 2 .6 2.7-3.2 3.2-2.4-1.1-2 .9-.7 2.3H9.7L9 17.7l-2-.9-2.4 1.1-3.2-3.2L2.5 12l-.9-2 1.1-2.4 3.2-3.2 2.4 1.1 2-.9z" transform="translate(0 0) scale(.94) translate(1 1)"/><circle cx="12" cy="12" r="3"/>',
    x: '<path d="M5 5 19 19M19 5 5 19"/>',
    alert: '<path d="M12 2 2 21h20L12 2zM12 9v5m0 3v.5"/>',
};
const metricIcons = { food: 'food', water: 'water', power: 'power', meds: 'meds', pop: 'pop', trust: 'trust', morale: 'morale', guards: 'guards' };
const workIcons = ['tools', 'water', 'power', 'meds'];
const metricHelp = {
    food: 'Запасы еды пополняют поисковые группы. Каждый день жители расходуют пайки. Голод приводит к потере людей и доверия.',
    water: 'Фильтрационные смены добывают питьевую воду. Без неё община не продержится долго.',
    power: 'Генераторы дают свет и питание оборудованию. Отключение ухудшает обстановку на станции.',
    meds: 'Лекарства нужны в медицинских и гуманитарных кризисах. Медицинские смены уменьшают потери от болезней.',
    pop: 'Количество людей, остающихся на станции. Их нужно кормить, обеспечивать водой и защищать.',
    trust: 'Доверие жителей к руководству. На него влияют честность, справедливость и принятые решения.',
    morale: 'Моральное состояние общины: уверенность в будущем и способность пережить тяжёлую неделю.',
    guards: 'Безопасность и порядок в убежище. Высокая безопасность не всегда означает высокое доверие.',
};
const metricKeys = Object.keys(RESOURCE_META);
const $ = (id) => { const x = document.getElementById(id); if (!x)
    throw new Error('Missing UI element: ' + id); return x; };
const e = (value) => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const ico = (key) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${icons[key] ?? icons.event}</svg>`;
const btn = (label, action, cls = 'primary-action') => `<button class="${cls}" data-action="${action}">${e(label)}</button>`;
const basePanel = (panel) => {
    if (panel.startsWith('metric-')) {
        const metric = panel.slice(7);
        return { name: RESOURCE_META[metric]?.[1] || 'Показатель', kicker: 'ОБЩАЯ СВОДКА / РЕСУРС', icon: metricIcons[metric] || 'event' };
    }
    const nonMetricPanels = {
        story: { name: 'Решения совета', kicker: 'ЗАСЕДАНИЕ · СОБЫТИЯ', icon: 'event' },
        workers: { name: 'Рабочие смены', kicker: 'СЛУЖБЫ · РАСПРЕДЕЛЕНИЕ', icon: 'tools' },
        residents: { name: 'Наша община', kicker: 'НАСЕЛЕНИЕ · ОБСТАНОВКА', icon: 'people' },
        journal: { name: 'Хроника станции', kicker: 'АРХИВ · ПАМЯТЬ ОБЩИНЫ', icon: 'journal' },
        governance: { name: 'Порядок и власть', kicker: 'ПОЛИТИКА · ПРИНЯТЫЕ РЕШЕНИЯ', icon: 'scale' },
        radio: { name: 'За пределами станции', kicker: 'СВЯЗЬ · ДРУГИЕ УБЕЖИЩА', icon: 'radio' },
        settings: { name: 'Параметры игры', kicker: 'СИСТЕМА · УПРАВЛЕНИЕ', icon: 'settings' },
    };
    return nonMetricPanels[panel];
};
function resources(s) {
    $('resources').innerHTML = metricKeys.map(k => {
        const max = k === 'pop' ? 140 : k === 'meds' ? 35 : 100;
        const danger = (['food', 'water', 'power'].includes(k) && s[k] < 15) || (k === 'meds' && s[k] < 3) || (['trust', 'morale', 'guards'].includes(k) && s[k] < 25);
        return `<button class="resource ${danger ? 'low' : ''}" data-panel="metric-${k}" aria-label="${e(RESOURCE_META[k][1])}: ${s[k]}. Подробнее" title="${e(RESOURCE_META[k][1])}"><span class="resource-icon">${ico(metricIcons[k])}</span><span class="resource-content"><span class="resource-name">${e(RESOURCE_META[k][1])}</span><strong class="resource-number">${s[k]}</strong></span><span class="resource-meter"><span class="resource-fill" style="display:block;width:${clamp(100 * s[k] / max)}%"></span></span></button>`;
    }).join('');
}
function story(s) {
    if (s.phase === 'end') {
        const verdict = s.trust >= 65 && s.morale >= 45 ? 'Община сохранила единство' : s.guards >= 65 && s.trust < 40 ? 'Порядок ценой свободы' : s.food < 10 || s.water < 10 ? 'Хрупкое выживание' : 'Неделя противоречий';
        const ending = s.flags.ending === 'evacuate' ? 'Вы готовите отправление за пределы станции.' : s.flags.ending === 'stay' ? 'Вы решили превратить станцию в постоянный дом.' : 'Судьба станции будет решена общим голосованием.';
        return `<span class="eyebrow">ЭПИЛОГ · 7 ДНЕЙ</span><h3 class="story-title">${verdict}</h3><p class="story-text">Первая неделя после катастрофы закончилась. ${ending}\n\nНа станции осталось ${s.pop} жителей. Они помнят не только успехи, но и решения, которые давались тяжелее всего.</p><div class="endstats"><div><b>${s.pop}</b><small>человек</small></div><div><b>${s.trust}/100</b><small>доверие</small></div><div><b>${s.morale}/100</b><small>дух</small></div><div><b>${s.guards}/100</b><small>безопасность</small></div></div><div class="summary">${s.flags.government === 'council' ? 'Создан избранный совет.' : s.flags.government === 'assembly' ? 'Власть перешла собранию.' : 'Чрезвычайная власть сохранена.'} ${s.flags.refugees === 'all' ? 'Беженцы стали частью общины.' : s.flags.refugees === 'none' ? 'Отказ первым беженцам остался болезненной памятью.' : 'Первый поезд навсегда разделил несколько семей.'}</div>${btn('↻ Начать новую кампанию', 'restart')}`;
    }
    if (s.phase === 'dawn') {
        const r = s.report;
        if (!r)
            return '<p class="subtle">Сводка недоступна.</p>';
        return `<span class="eyebrow">НОВОЕ УТРО · ДЕНЬ ${s.day} / 7</span><div class="character"><div class="portrait">${ico('people')}</div><div><span class="role">Диспетчерская служба</span><div class="who">Сводка ночной смены</div></div></div><h3 class="story-title">Ночь пережили</h3><p class="story-text">${e(r.text)}</p><span class="eyebrow">ИТОГИ РАБОТЫ</span><div class="deltas">${r.deltas || '<span>Без изменений</span>'}</div><div class="summary">${e(r.extra)}</div>${btn('Начать день ' + s.day + ' →', 'continue')}`;
    }
    const ev = events[s.day - 1]?.[s.step];
    if (!ev)
        return '<p class="subtle">Нет новых обращений.</p>';
    const headline = `<span class="eyebrow">${s.step === 0 ? 'СЛУЧАЙ НА СТАНЦИИ' : 'РЕШЕНИЕ СОВЕТА'} · ДЕНЬ ${s.day} / 7</span><div class="character"><div class="portrait">${ico('people')}</div><div><span class="role">${e(ev.role)}</span><div class="who">${e(ev.who)}</div></div></div>`;
    if (s.phase === 'aftermath')
        return headline + `<h3 class="story-title">Решение принято</h3><div class="result-box">${e(s.last?.text || '')}</div><span class="eyebrow">ПОСЛЕДСТВИЯ</span><div class="deltas">${s.last?.deltas || '<span>Показатели не изменились</span>'}</div><div class="summary">${e(s.last?.follow || 'Событие осталось в памяти жителей. Его последствия могут проявиться позднее.')}</div>${btn(s.step === 1 ? 'Завершить день →' : 'Следующее событие →', 'continue')}`;
    const desc = typeof ev.desc === 'function' ? ev.desc(s) : ev.desc;
    return headline + `<h3 class="story-title">${e(ev.title)}</h3><p class="story-text">${e(desc)}</p><span class="eyebrow">ВАШЕ РЕШЕНИЕ</span><div class="choices">${ev.choices.map((c, i) => `<button class="choice" data-choice="${i}"><span class="choice-index">0${i + 1}</span><span class="choice-body"><strong>${e(c[0])}</strong><small>${e(c[1])}</small></span></button>`).join('')}</div>`;
}
function workers(s) {
    const used = s.workers.reduce((a, b) => a + b, 0);
    return `<div class="summary">Распределение смен определяет ежедневную добычу еды, воды и электричества. Медики помогают в борьбе с болезнями. Изменения вступают в силу при завершении дня.</div><div class="worker-grid">${WORK_DEFS.map((w, i) => `<div class="worker"><div class="worker-left"><span class="worker-symbol">${ico(workIcons[i])}</span><div><strong>${e(w[1])}</strong><small>${e(w[2])}</small></div></div><div class="worker-control"><button class="tiny" data-work="${i}" data-amt="-1" aria-label="Убрать работника: ${e(w[1])}" ${s.workers[i] === 0 || s.phase === 'end' ? 'disabled' : ''}>−</button><b>${s.workers[i]}</b><button class="tiny" data-work="${i}" data-amt="1" aria-label="Добавить работника: ${e(w[1])}" ${used >= MAX_WORKERS || s.phase === 'end' ? 'disabled' : ''}>+</button></div></div>`).join('')}</div><div class="worker-footer"><span>Свободно: <strong>${MAX_WORKERS - used}</strong></span><span>На сменах: <strong>${used} / ${MAX_WORKERS}</strong></span></div>`;
}
function journal(s) {
    return `<div class="summary">Действия руководства остаются в истории станции. Жители могут вернуться к прошлым решениям даже через несколько дней.</div><div class="journal-list">${s.journal.map(a => `<div class="entry ${a.bad ? 'bad' : ''}"><b>ДЕНЬ ${a.day}</b>${e(a.text)}</div>`).join('')}</div>`;
}
function residents(s) {
    return `<span class="eyebrow">ЛЮДИ · ОБЩЕЕ СОСТОЯНИЕ</span><div class="overview-grid"><div class="overview-card"><small>ЖИТЕЛИ В УБЕЖИЩЕ</small><strong>${s.pop}</strong><p>Люди, которых нужно обеспечить всем необходимым.</p></div><div class="overview-card"><small>ДОВЕРИЕ К СОВЕТУ</small><strong>${s.trust}/100</strong><p>Оценка действий руководства.</p></div><div class="overview-card"><small>МОРАЛЬНЫЙ ДУХ</small><strong>${s.morale}/100</strong><p>Вера общины в возможность выжить.</p></div><div class="overview-card"><small>ОБЩЕСТВЕННЫЙ ПОРЯДОК</small><strong>${s.guards}/100</strong><p>Способность предотвращать угрозы и конфликты.</p></div></div><div class="summary"><strong>На подходе: личные истории.</strong> Позже у жителей появятся отношения, память и самостоятельные действия. Сейчас изменения общества происходят через сюжетные события и показатели.</div>`;
}
function governance(s) {
    const government = s.flags.government === 'council' ? 'Избранный совет' : s.flags.government === 'assembly' ? 'Общее собрание' : s.flags.government === 'emergency' ? 'Чрезвычайные полномочия' : 'Временное руководство';
    const policy = s.flags.labor === 'committee' ? 'Рабочий комитет создан' : s.flags.labor ? 'Решение о труде принято' : 'Вопрос труда открыт';
    return `<span class="eyebrow">ПОЛИТИЧЕСКАЯ ОБСТАНОВКА</span><div class="overview-grid"><div class="overview-card"><small>ФОРМА ВЛАСТИ</small><strong style="font-size:20px">${e(government)}</strong><p>Меняется по ходу сюжетных решений.</p></div><div class="overview-card"><small>ТРУДОВЫЕ ОТНОШЕНИЯ</small><strong style="font-size:20px">${e(policy)}</strong><p>Позиция работников может влиять на доверие.</p></div></div><div class="summary"><strong>В этой версии</strong> новые законы вводятся через решения в сюжетных событиях, а не отдельными свободными указами. Историю принятых решений можно увидеть в хронике.</div>${btn('Перейти к решениям совета', 'open-story', 'secondary-action')}`;
}
function radio() {
    return `<div class="notice-lock">${ico('radio')}<strong>СИГНАЛ НЕ ОБНАРУЖЕН</strong><p>Дальняя связь пока молчит. На позднем этапе игры здесь появятся другие уцелевшие станции, переговоры и обмен ресурсами.</p></div><div class="summary">Пока вся игра разворачивается на станции «Северная». Доступ к соседним станциям — запланированная механика, сейчас она не действует.</div>`;
}
function settings() {
    return `<div class="setting-row"><div><strong>Полноэкранный режим</strong><small>Освободить больше места для сцены.</small></div>${btn('Развернуть', 'fullscreen', 'secondary-action')}</div><div class="setting-row"><div><strong>Новая кампания</strong><small>Начать семь дней заново. Текущее сохранение будет заменено.</small></div>${btn('Новая игра', 'restart', 'secondary-action')}</div><p class="subtle">Игра сохраняется автоматически на этом устройстве. Для работы пиксельной сцены требуется загрузка Phaser; события доступны и при ошибке загрузки сцены.</p>`;
}
function metric(s, k) {
    const max = k === 'pop' ? 140 : k === 'meds' ? 35 : 100;
    const detail = k === 'food' ? `Смена поисковиков: ${s.workers[0]} человек. Приблизительный доход: ${Math.round(s.workers[0] * 1.3)} ед. за день. Потребление: ${Math.ceil(s.pop / 11)} ед.` :
        k === 'water' ? `На фильтрации: ${s.workers[1]} человек. Приблизительный доход: ${Math.round(s.workers[1] * 1.5)} ед. за день. Потребление: ${Math.ceil(s.pop / 10)} ед.` :
            k === 'power' ? `В электростанции: ${s.workers[2]} человек. Доход от генераторов: ${Math.round(s.workers[2] * 1.55)} ед. за день. Потребление: ${Math.ceil(s.pop / 19) + 2} ед.` :
                k === 'meds' ? `Медики на смене: ${s.workers[3]} человек. Лекарства используются при сюжетных событиях.` :
                    'На показатель влияют сюжетные решения и ежедневные события.';
    return `<div class="stat-detail"><div class="stat-detail-icon">${ico(metricIcons[k])}</div><div><small>ТЕКУЩЕЕ ЗНАЧЕНИЕ</small><strong class="stat-detail-value">${s[k]}<small style="display:inline;font-size:14px;color:#a7b4b1"> / ${max}</small></strong></div></div><div class="stat-bar"><div style="width:${clamp(100 * s[k] / max)}%"></div></div><p class="story-text">${e(metricHelp[k])}</p><div class="summary">${e(detail)}</div>${['food', 'water', 'power', 'meds'].includes(k) ? btn('Открыть рабочие смены', 'open-workers', 'secondary-action') : btn('Община и показатели', 'open-residents', 'secondary-action')}`;
}
function panelHtml(panel, s) {
    if (panel.startsWith('metric-'))
        return metric(s, panel.slice(7));
    switch (panel) {
        case 'story': return story(s);
        case 'workers': return workers(s);
        case 'residents': return residents(s);
        case 'journal': return journal(s);
        case 'governance': return governance(s);
        case 'radio': return radio();
        case 'settings': return settings();
        default: return '';
    }
}
function teaser(s) {
    const ev = events[s.day - 1]?.[s.step];
    let kicker = 'НОВОЕ ОБРАЩЕНИЕ', title = ev?.title || 'Совет станции', sub = 'Совет ожидает вашего решения', symbol = '!';
    if (s.phase === 'aftermath') {
        kicker = 'ПРИНЯТО РЕШЕНИЕ';
        title = 'Последствия выбора';
        sub = s.step === 1 ? 'Завершить текущий день' : 'Перейти к следующему событию';
        symbol = '✓';
    }
    else if (s.phase === 'dawn') {
        kicker = 'НОВОЕ УТРО';
        title = `Сводка дня ${s.day}`;
        sub = 'Рабочие смены завершены';
        symbol = '↗';
    }
    else if (s.phase === 'end') {
        kicker = 'КАМПАНИЯ ЗАВЕРШЕНА';
        title = 'Эпилог станции';
        sub = 'Первые семь дней позади';
        symbol = '★';
    }
    $('teaserKicker').textContent = kicker;
    $('teaserTitle').textContent = title;
    $('teaserSub').textContent = sub;
    $('teaserBadge').textContent = symbol;
}
export function initUI(model) {
    let active = null;
    let focusOrigin = null;
    const layer = $('modalLayer'), body = $('modalBody'), card = layer.querySelector('.modal-card');
    for (const placeholder of document.querySelectorAll('[data-icon]'))
        placeholder.innerHTML = ico(placeholder.dataset.icon || 'event');
    const redraw = () => {
        const s = model.state;
        resources(s);
        teaser(s);
        $('dayNumber').innerHTML = String(Math.min(7, s.day)).padStart(2, '0') + '<span>/07</span>';
        $('saveText').textContent = 'ДАННЫЕ СОХРАНЕНЫ';
        $('sceneCaption').textContent = s.flags.government === 'emergency' ? 'На станции действует чрезвычайный порядок' : s.flags.refugees === 'all' ? 'Беженцы осваиваются на платформе' : 'Связь с поверхностью отсутствует';
        document.querySelectorAll('[data-panel]').forEach(button => {
            button.classList.toggle('selected', button.dataset.panel === active);
            if (button.matches('.tool-button'))
                button.setAttribute('aria-pressed', String(button.dataset.panel === active));
        });
        if (active) {
            const y = body.scrollTop;
            body.innerHTML = panelHtml(active, s);
            body.scrollTop = y;
        }
    };
    function open(panel) {
        if (!active)
            focusOrigin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        active = panel;
        layer.hidden = false;
        const def = basePanel(panel);
        $('modalTitle').textContent = def.name;
        $('modalEyebrow').textContent = def.kicker;
        $('modalIcon').innerHTML = ico(def.icon);
        body.scrollTop = 0;
        redraw();
        card.focus({ preventScroll: true });
    }
    function close() { if (!active)
        return; active = null; layer.hidden = true; redraw(); focusOrigin?.focus({ preventScroll: true }); focusOrigin = null; }
    function restart() { if (!window.confirm('Начать новую кампанию? Текущее прохождение будет удалено.'))
        return; model.restart(); close(); }
    async function fullscreen() {
        try {
            if (!document.fullscreenElement)
                await document.documentElement.requestFullscreen();
            else
                await document.exitFullscreen();
        }
        catch {
            window.alert('Полноэкранный режим недоступен в этом браузере.');
        }
    }
    document.addEventListener('click', ev => {
        const t = ev.target;
        if (!(t instanceof Element))
            return;
        if (t.closest('[data-close="modal"]') || t.closest('#closeModal')) {
            close();
            return;
        }
        const ch = t.closest('[data-choice]');
        if (ch) {
            model.decide(Number(ch.dataset.choice));
            return;
        }
        const wb = t.closest('[data-work]');
        if (wb) {
            model.adjustWorkers(Number(wb.dataset.work), Number(wb.dataset.amt));
            return;
        }
        const action = t.closest('[data-action]')?.dataset.action;
        if (action) {
            if (action === 'continue')
                model.next();
            else if (action === 'restart')
                restart();
            else if (action === 'fullscreen')
                void fullscreen();
            else if (action === 'open-workers')
                open('workers');
            else if (action === 'open-residents')
                open('residents');
            else if (action === 'open-story')
                open('story');
            return;
        }
        const p = t.closest('[data-panel]')?.dataset.panel;
        if (p)
            open(p);
    });
    document.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') {
            close();
            return;
        }
        if (ev.ctrlKey || ev.metaKey || ev.altKey || active)
            return;
        if (ev.key.toLowerCase() === 'e')
            open('story');
        if (ev.key.toLowerCase() === 'm')
            open('workers');
        if (ev.key.toLowerCase() === 'j')
            open('journal');
    });
    model.subscribe(redraw);
}
