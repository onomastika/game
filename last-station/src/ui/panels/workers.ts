import {MAX_WORKERS,WORK_DEFS} from '../../core/read-model.js';
import type {GameState} from '../../core/types.js';
import {$,e,ico,workIcons} from '../common.js';
export function workers(s:GameState):string{
  const used=s.workers.reduce((a,b)=>a+b,0);
  return `<div class="summary">Распределение смен определяет ежедневную добычу еды, воды и электричества. Медики помогают в борьбе с болезнями. Изменения вступают в силу при завершении дня.</div><div class="worker-grid">${WORK_DEFS.map((w,i)=>`<div class="worker"><div class="worker-left"><span class="worker-symbol">${ico(workIcons[i])}</span><div><strong>${e(w[1])}</strong><small>${e(w[2])}</small></div></div><div class="worker-control"><button class="tiny" data-work="${i}" data-amt="-1" aria-label="Убрать работника: ${e(w[1])}" ${s.workers[i]===0||s.phase==='end'?'disabled':''}>−</button><b>${s.workers[i]}</b><button class="tiny" data-work="${i}" data-amt="1" aria-label="Добавить работника: ${e(w[1])}" ${used>=MAX_WORKERS||s.phase==='end'?'disabled':''}>+</button></div></div>`).join('')}</div><div class="worker-footer"><span>Свободно: <strong>${MAX_WORKERS-used}</strong></span><span>На сменах: <strong>${used} / ${MAX_WORKERS}</strong></span></div>`;
}
