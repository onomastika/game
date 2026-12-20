import { RESOURCE_META, metricMax } from '../core/read-model.js';
import { $, e, clamp, ico, metricIcons, metricKeys } from './common.js';
export function resources(s) {
    $('resources').innerHTML = metricKeys.map(k => {
        const max = metricMax(k);
        const danger = (['food', 'water', 'power'].includes(k) && s[k] < 15) || (k === 'meds' && s[k] < 3) || (['trust', 'morale', 'guards'].includes(k) && s[k] < 25);
        return `<button class="resource ${danger ? 'low' : ''}" data-panel="metric-${k}" aria-label="${e(RESOURCE_META[k][1])}: ${s[k]}. Подробнее" title="${e(RESOURCE_META[k][1])}"><span class="resource-icon">${ico(metricIcons[k])}</span><span class="resource-content"><span class="resource-name">${e(RESOURCE_META[k][1])}</span><strong class="resource-number">${s[k]}</strong></span><span class="resource-meter"><span class="resource-fill" style="display:block;width:${clamp(100 * s[k] / max)}%"></span></span></button>`;
    }).join('');
}
