import {RESOURCE_META} from '../core/read-model.js';
import type {Metric,StatChanges} from '../core/types.js';
export const icons: Record<string,string> = {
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
export const metricIcons:Record<Metric,string>={food:'food',water:'water',power:'power',meds:'meds',pop:'pop',trust:'trust',morale:'morale',guards:'guards'};
export const workIcons=['tools','water','power','meds'];
export const metricKeys=Object.keys(RESOURCE_META) as Metric[];
export const $=(id:string):HTMLElement=>{const x=document.getElementById(id);if(!x)throw new Error('Missing UI element: '+id);return x;};
export const e=(value:unknown):string=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c));
export const clamp=(n:number,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
export const ico=(key:string)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${icons[key]??icons.event}</svg>`;
export const btn=(label:string,action:string,cls='primary-action')=>`<button class="${cls}" data-action="${action}">${e(label)}</button>`;
export type Panel='story'|'workers'|'residents'|'journal'|'governance'|'radio'|'settings'|`metric-${Metric}`;
export const basePanel=(panel:Panel):{name:string,kicker:string,icon:string}=>{
  if(panel.startsWith('metric-')){const metric=panel.slice(7) as Metric;return{name:RESOURCE_META[metric]?.[1]||'Показатель',kicker:'ОБЩАЯ СВОДКА / РЕСУРС',icon:metricIcons[metric]||'event'};}
  const nonMetricPanels:Record<Exclude<Panel,`metric-${Metric}`>,{name:string,kicker:string,icon:string}>={
    story:{name:'Решения совета',kicker:'ЗАСЕДАНИЕ · СОБЫТИЯ',icon:'event'},
    workers:{name:'Рабочие смены',kicker:'СЛУЖБЫ · РАСПРЕДЕЛЕНИЕ',icon:'tools'},
    residents:{name:'Наша община',kicker:'НАСЕЛЕНИЕ · ОБСТАНОВКА',icon:'people'},
    journal:{name:'Хроника станции',kicker:'АРХИВ · ПАМЯТЬ ОБЩИНЫ',icon:'journal'},
    governance:{name:'Порядок и власть',kicker:'ПОЛИТИКА · ПРИНЯТЫЕ РЕШЕНИЯ',icon:'scale'},
    radio:{name:'За пределами станции',kicker:'СВЯЗЬ · ДРУГИЕ УБЕЖИЩА',icon:'radio'},
    settings:{name:'Параметры игры',kicker:'СИСТЕМА · УПРАВЛЕНИЕ',icon:'settings'},
  };
  return nonMetricPanels[panel as Exclude<Panel,`metric-${Metric}`>];
};

export function deltaHtml(deltas:StatChanges|undefined):string {
  return metricKeys.map(k=>{const d=deltas?.[k];return d?`<span class="${d>0?'pos':'neg'}">${e(RESOURCE_META[k][1])} ${d>0?'+':''}${d}</span>`:'';}).join('');
}
