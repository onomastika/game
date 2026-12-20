import type {GameState} from '../../core/types.js';
import {$,e,btn} from '../common.js';
export function governance(s:GameState):string{
  const government=s.flags.government==='council'?'Избранный совет':s.flags.government==='assembly'?'Общее собрание':s.flags.government==='emergency'?'Чрезвычайные полномочия':'Временное руководство';
  const policy=s.flags.labor==='committee'?'Рабочий комитет создан':s.flags.labor?'Решение о труде принято':'Вопрос труда открыт';
  return `<span class="eyebrow">ПОЛИТИЧЕСКАЯ ОБСТАНОВКА</span><div class="overview-grid"><div class="overview-card"><small>ФОРМА ВЛАСТИ</small><strong style="font-size:20px">${e(government)}</strong><p>Меняется по ходу сюжетных решений.</p></div><div class="overview-card"><small>ТРУДОВЫЕ ОТНОШЕНИЯ</small><strong style="font-size:20px">${e(policy)}</strong><p>Позиция работников может влиять на доверие.</p></div></div><div class="summary"><strong>В этой версии</strong> новые законы вводятся через решения в сюжетных событиях, а не отдельными свободными указами. Историю принятых решений можно увидеть в хронике.</div>${btn('Перейти к решениям совета','open-story','secondary-action')}`;
}
