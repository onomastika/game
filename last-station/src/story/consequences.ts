import type {GameState, StatChanges} from '../core/types.js';
export function followUp(s:GameState,eventId:string,apply:(d:StatChanges)=>void):string {
    let follow = '';
    if (eventId==='shift-disruption' && s.flags.punishment && s.flags.arrests) {
      apply({trust:-5}); follow='Аресты напомнили жителям о наказанном подростке. Недоверие растёт.';
    }
    if (eventId==='escape-rumors' && s.flags.info==='hidden') {
      apply({trust:-4}); follow='Тайна пустого поезда стала предметом подозрений.';
    }
    if (eventId==='last-train' && s.flags.tunnel==='open') {
      apply({morale:3}); follow='Разведанные обходы делают путь менее страшным.';
    }
  return follow;
}
