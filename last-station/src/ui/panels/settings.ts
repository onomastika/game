import {$,btn} from '../common.js';
export function settings():string{
  return `<div class="setting-row"><div><strong>Полноэкранный режим</strong><small>Освободить больше места для сцены.</small></div>${btn('Развернуть','fullscreen','secondary-action')}</div><div class="setting-row"><div><strong>Новая кампания</strong><small>Начать семь дней заново. Текущее сохранение будет заменено.</small></div>${btn('Новая игра','restart','secondary-action')}</div><p class="subtle">Игра сохраняется автоматически на этом устройстве. Для работы пиксельной сцены требуется загрузка Phaser; события доступны и при ошибке загрузки сцены.</p>`;
}
