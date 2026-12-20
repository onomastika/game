import type {GameModel} from '../core/model.js';
import type {GameState,Metric} from '../core/types.js';
import {$,ico,basePanel,type Panel} from './common.js';
import {resources} from './resources.js';
import {teaser} from './teaser.js';
import {story} from './panels/story.js';
import {workers} from './panels/workers.js';
import {journal} from './panels/journal.js';
import {residents} from './panels/residents.js';
import {governance} from './panels/governance.js';
import {radio} from './panels/radio.js';
import {settings} from './panels/settings.js';
import {metric} from './panels/metric.js';
function panelHtml(panel:Panel,s:GameState):string{
  if(panel.startsWith('metric-'))return metric(s,panel.slice(7) as Metric);
  switch(panel){case 'story':return story(s);case 'workers':return workers(s);case 'residents':return residents(s);case 'journal':return journal(s);case 'governance':return governance(s);case 'radio':return radio();case 'settings':return settings(); default:return '';}
}
export function initUI(model:GameModel):void{
  let active:Panel|null=null;
  let focusOrigin:HTMLElement|null=null;
  const layer=$('modalLayer'),body=$('modalBody'),card=layer.querySelector<HTMLElement>('.modal-card')!;
  for(const placeholder of document.querySelectorAll<HTMLElement>('[data-icon]'))placeholder.innerHTML=ico(placeholder.dataset.icon||'event');
  const redraw=()=>{
    const s=model.state;
    resources(s);teaser(s);
    $('dayNumber').innerHTML=String(Math.min(7,s.day)).padStart(2,'0')+'<span>/07</span>';
    $('saveText').textContent=({saved:'ДАННЫЕ СОХРАНЕНЫ',loaded:'ДАННЫЕ СОХРАНЕНЫ',unsaved:'НЕТ СОХРАНЕНИЯ',invalid:'СОХРАНЕНИЕ ПОВРЕЖДЕНО',unavailable:'СОХРАНЕНИЕ НЕДОСТУПНО'})[model.saveStatus];
    $('sceneCaption').textContent=s.flags.government==='emergency'?'На станции действует чрезвычайный порядок':s.flags.refugees==='all'?'Беженцы осваиваются на платформе':'Связь с поверхностью отсутствует';
    document.querySelectorAll<HTMLElement>('[data-panel]').forEach(button=>{
      button.classList.toggle('selected',button.dataset.panel===active);
      if(button.matches('.tool-button'))button.setAttribute('aria-pressed',String(button.dataset.panel===active));
    });
    if(active){const y=body.scrollTop;body.innerHTML=panelHtml(active,s);body.scrollTop=y;}
  };
  function open(panel:Panel):void{
    if(!active)focusOrigin=document.activeElement instanceof HTMLElement?document.activeElement:null;
    active=panel;layer.hidden=false;
    const def=basePanel(panel);$('modalTitle').textContent=def.name;$('modalEyebrow').textContent=def.kicker;$('modalIcon').innerHTML=ico(def.icon);
    body.scrollTop=0;redraw();card.focus({preventScroll:true});
  }
  function close():void{if(!active)return;active=null;layer.hidden=true;redraw();focusOrigin?.focus({preventScroll:true});focusOrigin=null;}
  function restart():void{if(!window.confirm('Начать новую кампанию? Текущее прохождение будет удалено.'))return;model.restart();close();}
  async function fullscreen():Promise<void>{
    try{
      if(!document.fullscreenElement)await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    }catch{window.alert('Полноэкранный режим недоступен в этом браузере.');}
  }
  document.addEventListener('click',ev=>{
    const t=ev.target;if(!(t instanceof Element))return;
    if(t.closest('[data-close="modal"]')||t.closest('#closeModal')){close();return;}
    const ch=t.closest<HTMLElement>('[data-choice]');if(ch){model.decide(Number(ch.dataset.choice));return;}
    const wb=t.closest<HTMLElement>('[data-work]');if(wb){model.adjustWorkers(Number(wb.dataset.work),Number(wb.dataset.amt));return;}
    const action=t.closest<HTMLElement>('[data-action]')?.dataset.action;
    if(action){if(action==='continue')model.next();else if(action==='restart')restart();else if(action==='fullscreen')void fullscreen();else if(action==='open-workers')open('workers');else if(action==='open-residents')open('residents');else if(action==='open-story')open('story');return;}
    const p=t.closest<HTMLElement>('[data-panel]')?.dataset.panel as Panel|undefined;
    if(p)open(p);
  });
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){close();return;}
    if(ev.ctrlKey||ev.metaKey||ev.altKey||active)return;
    if(ev.key.toLowerCase()==='e')open('story');
    if(ev.key.toLowerCase()==='m')open('workers');
    if(ev.key.toLowerCase()==='j')open('journal');
  });
  model.subscribe(redraw);
}
