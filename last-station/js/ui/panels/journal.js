import { e } from '../common.js';
export function journal(s) {
    return `<div class="summary">Действия руководства остаются в истории станции. Жители могут вернуться к прошлым решениям даже через несколько дней.</div><div class="journal-list">${s.journal.map(a => `<div class="entry ${a.bad ? 'bad' : ''}"><b>ДЕНЬ ${a.day}</b>${e(a.text)}</div>`).join('')}</div>`;
}
