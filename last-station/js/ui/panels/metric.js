import { metricMax, forecast } from '../../core/read-model.js';
import { e, clamp, ico, btn, metricIcons } from '../common.js';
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
export function metric(s, k) {
    const max = metricMax(k);
    const detail = k === 'food' ? `Смена поисковиков: ${s.workers[0]} человек. Приблизительный доход: ${forecast(s).foodIncome} ед. за день. Потребление: ${forecast(s).eat} ед.` :
        k === 'water' ? `На фильтрации: ${s.workers[1]} человек. Приблизительный доход: ${forecast(s).waterIncome} ед. за день. Потребление: ${forecast(s).drink} ед.` :
            k === 'power' ? `В электростанции: ${s.workers[2]} человек. Доход от генераторов: ${forecast(s).powerIncome} ед. за день. Потребление: ${forecast(s).burn} ед.` :
                k === 'meds' ? `Медики на смене: ${s.workers[3]} человек. Лекарства используются при сюжетных событиях.` :
                    'На показатель влияют сюжетные решения и ежедневные события.';
    return `<div class="stat-detail"><div class="stat-detail-icon">${ico(metricIcons[k])}</div><div><small>ТЕКУЩЕЕ ЗНАЧЕНИЕ</small><strong class="stat-detail-value">${s[k]}<small style="display:inline;font-size:14px;color:#a7b4b1"> / ${max}</small></strong></div></div><div class="stat-bar"><div style="width:${clamp(100 * s[k] / max)}%"></div></div><p class="story-text">${e(metricHelp[k])}</p><div class="summary">${e(detail)}</div>${['food', 'water', 'power', 'meds'].includes(k) ? btn('Открыть рабочие смены', 'open-workers', 'secondary-action') : btn('Община и показатели', 'open-residents', 'secondary-action')}`;
}
