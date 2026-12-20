import { events } from '../../core/read-model.js';
import { e, ico, btn, deltaHtml } from '../common.js';
export function story(s) {
    if (s.phase === 'end') {
        const verdict = s.trust >= 65 && s.morale >= 45 ? 'Община сохранила единство' : s.guards >= 65 && s.trust < 40 ? 'Порядок ценой свободы' : s.food < 10 || s.water < 10 ? 'Хрупкое выживание' : 'Неделя противоречий';
        const ending = s.flags.ending === 'evacuate' ? 'Вы готовите отправление за пределы станции.' : s.flags.ending === 'stay' ? 'Вы решили превратить станцию в постоянный дом.' : 'Судьба станции будет решена общим голосованием.';
        return `<span class="eyebrow">ЭПИЛОГ · 7 ДНЕЙ</span><h3 class="story-title">${verdict}</h3><p class="story-text">Первая неделя после катастрофы закончилась. ${ending}\n\nНа станции осталось ${s.pop} жителей. Они помнят не только успехи, но и решения, которые давались тяжелее всего.</p><div class="endstats"><div><b>${s.pop}</b><small>человек</small></div><div><b>${s.trust}/100</b><small>доверие</small></div><div><b>${s.morale}/100</b><small>дух</small></div><div><b>${s.guards}/100</b><small>безопасность</small></div></div><div class="summary">${s.flags.government === 'council' ? 'Создан избранный совет.' : s.flags.government === 'assembly' ? 'Власть перешла собранию.' : 'Чрезвычайная власть сохранена.'} ${s.flags.refugees === 'all' ? 'Беженцы стали частью общины.' : s.flags.refugees === 'none' ? 'Отказ первым беженцам остался болезненной памятью.' : 'Первый поезд навсегда разделил несколько семей.'}</div>${btn('↻ Начать новую кампанию', 'restart')}`;
    }
    if (s.phase === 'dawn') {
        const r = s.report;
        if (!r)
            return '<p class="subtle">Сводка недоступна.</p>';
        return `<span class="eyebrow">НОВОЕ УТРО · ДЕНЬ ${s.day} / 7</span><div class="character"><div class="portrait">${ico('people')}</div><div><span class="role">Диспетчерская служба</span><div class="who">Сводка ночной смены</div></div></div><h3 class="story-title">Ночь пережили</h3><p class="story-text">${e(r.text)}</p><span class="eyebrow">ИТОГИ РАБОТЫ</span><div class="deltas">${deltaHtml(r.deltas) || '<span>Без изменений</span>'}</div><div class="summary">${e(r.extra)}</div>${btn('Начать день ' + s.day + ' →', 'continue')}`;
    }
    const ev = events[s.day - 1]?.[s.step];
    if (!ev)
        return '<p class="subtle">Нет новых обращений.</p>';
    const headline = `<span class="eyebrow">${s.step === 0 ? 'СЛУЧАЙ НА СТАНЦИИ' : 'РЕШЕНИЕ СОВЕТА'} · ДЕНЬ ${s.day} / 7</span><div class="character"><div class="portrait">${ico('people')}</div><div><span class="role">${e(ev.role)}</span><div class="who">${e(ev.who)}</div></div></div>`;
    if (s.phase === 'aftermath')
        return headline + `<h3 class="story-title">Решение принято</h3><div class="result-box">${e(s.last?.text || '')}</div><span class="eyebrow">ПОСЛЕДСТВИЯ</span><div class="deltas">${deltaHtml(s.last?.deltas) || '<span>Показатели не изменились</span>'}</div><div class="summary">${e(s.last?.follow || 'Событие осталось в памяти жителей. Его последствия могут проявиться позднее.')}</div>${btn(s.step === 1 ? 'Завершить день →' : 'Следующее событие →', 'continue')}`;
    const desc = typeof ev.desc === 'function' ? ev.desc(s) : ev.desc;
    return headline + `<h3 class="story-title">${e(ev.title)}</h3><p class="story-text">${e(desc)}</p><span class="eyebrow">ВАШЕ РЕШЕНИЕ</span><div class="choices">${ev.choices.map((c, i) => `<button class="choice" data-choice="${i}"><span class="choice-index">0${i + 1}</span><span class="choice-body"><strong>${e(c[0])}</strong><small>${e(c[1])}</small></span></button>`).join('')}</div>`;
}
