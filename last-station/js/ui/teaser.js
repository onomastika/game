import { events } from '../core/read-model.js';
import { $ } from './common.js';
export function teaser(s) {
    const ev = events[s.day - 1]?.[s.step];
    let kicker = 'НОВОЕ ОБРАЩЕНИЕ', title = ev?.title || 'Совет станции', sub = 'Совет ожидает вашего решения', symbol = '!';
    if (s.phase === 'aftermath') {
        kicker = 'ПРИНЯТО РЕШЕНИЕ';
        title = 'Последствия выбора';
        sub = s.step === 1 ? 'Завершить текущий день' : 'Перейти к следующему событию';
        symbol = '✓';
    }
    else if (s.phase === 'dawn') {
        kicker = 'НОВОЕ УТРО';
        title = `Сводка дня ${s.day}`;
        sub = 'Рабочие смены завершены';
        symbol = '↗';
    }
    else if (s.phase === 'end') {
        kicker = 'КАМПАНИЯ ЗАВЕРШЕНА';
        title = 'Эпилог станции';
        sub = 'Первые семь дней позади';
        symbol = '★';
    }
    $('teaserKicker').textContent = kicker;
    $('teaserTitle').textContent = title;
    $('teaserSub').textContent = sub;
    $('teaserBadge').textContent = symbol;
}
