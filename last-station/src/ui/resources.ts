import {RESOURCE_META,metricMax} from '../core/read-model.js';
import type {GameState,Metric} from '../core/types.js';
import {$,e,clamp,ico,metricIcons,metricKeys} from './common.js';
const compactNames:Record<Metric,string>={food:'Еда',water:'Вода',power:'Энергия',meds:'Лек.',pop:'Жители',trust:'Доверие',morale:'Дух',guards:'Защита'};
const renderedResources=new WeakMap<HTMLElement,string>();
export function resources(s:GameState):void{
  const root=$('resources');
  const markup=metricKeys.map(k=>{
    const max=metricMax(k);
    const danger=(['food','water','power'].includes(k)&&s[k]<15)||(k==='meds'&&s[k]<3)||(['trust','morale','guards'].includes(k)&&s[k]<25);
    return `<button class="resource ${danger?'low':''}" data-panel="metric-${k}" aria-label="${e(RESOURCE_META[k][1])}: ${s[k]}. Подробнее" title="${e(RESOURCE_META[k][1])}"><span class="resource-icon">${ico(metricIcons[k])}</span><span class="resource-content"><span class="resource-name">${e(RESOURCE_META[k][1])}</span><span class="resource-name-compact" aria-hidden="true">${e(compactNames[k])}</span><strong class="resource-number">${s[k]}</strong></span><span class="resource-meter"><span class="resource-fill" style="display:block;width:${clamp(100*s[k]/max)}%"></span></span></button>`;
  }).join('');
  if(renderedResources.get(root)!==markup){root.innerHTML=markup;renderedResources.set(root,markup);}
}
