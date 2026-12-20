import { $, ico, basePanel } from './common.js';
import { resources } from './resources.js';
import { teaser } from './teaser.js';
import { story } from './panels/story.js';
import { workers } from './panels/workers.js';
import { journal } from './panels/journal.js';
import { residents } from './panels/residents.js';
import { governance } from './panels/governance.js';
import { radio } from './panels/radio.js';
import { settings } from './panels/settings.js';
import { metric } from './panels/metric.js';
function panelHtml(panel, s) {
    if (panel.startsWith('metric-'))
        return metric(s, panel.slice(7));
    switch (panel) {
        case 'story': return story(s);
        case 'workers': return workers(s);
        case 'residents': return residents(s);
        case 'journal': return journal(s);
        case 'governance': return governance(s);
        case 'radio': return radio();
        case 'settings': return settings();
        default: return '';
    }
}
export function initUI(model) {
    let active = null;
    let focusOrigin = null;
    const layer = $('modalLayer'), body = $('modalBody'), card = layer.querySelector('.modal-card');
    for (const placeholder of document.querySelectorAll('[data-icon]'))
        placeholder.innerHTML = ico(placeholder.dataset.icon || 'event');
    const redraw = () => {
        const s = model.state;
        resources(s);
        teaser(s);
        $('dayNumber').innerHTML = String(Math.min(7, s.day)).padStart(2, '0') + '<span>/07</span>';
        $('saveText').textContent = ({ saved: 'ДАННЫЕ СОХРАНЕНЫ', loaded: 'ДАННЫЕ СОХРАНЕНЫ', unsaved: 'НЕТ СОХРАНЕНИЯ', invalid: 'СОХРАНЕНИЕ ПОВРЕЖДЕНО', unavailable: 'СОХРАНЕНИЕ НЕДОСТУПНО' })[model.saveStatus];
        $('sceneCaption').textContent = s.flags.government === 'emergency' ? 'На станции действует чрезвычайный порядок' : s.flags.refugees === 'all' ? 'Беженцы осваиваются на платформе' : 'Связь с поверхностью отсутствует';
        document.querySelectorAll('[data-panel]').forEach(button => {
            button.classList.toggle('selected', button.dataset.panel === active);
            if (button.matches('.tool-button'))
                button.setAttribute('aria-pressed', String(button.dataset.panel === active));
        });
        if (active) {
            const y = body.scrollTop;
            body.innerHTML = panelHtml(active, s);
            body.scrollTop = y;
        }
    };
    function open(panel) {
        if (!active)
            focusOrigin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        active = panel;
        layer.hidden = false;
        const def = basePanel(panel);
        $('modalTitle').textContent = def.name;
        $('modalEyebrow').textContent = def.kicker;
        $('modalIcon').innerHTML = ico(def.icon);
        body.scrollTop = 0;
        redraw();
        card.focus({ preventScroll: true });
    }
    function close() { if (!active)
        return; active = null; layer.hidden = true; redraw(); focusOrigin?.focus({ preventScroll: true }); focusOrigin = null; }
    function restart() { if (!window.confirm('Начать новую кампанию? Текущее прохождение будет удалено.'))
        return; model.restart(); close(); }
    async function fullscreen() {
        try {
            if (!document.fullscreenElement)
                await document.documentElement.requestFullscreen();
            else
                await document.exitFullscreen();
        }
        catch {
            window.alert('Полноэкранный режим недоступен в этом браузере.');
        }
    }
    document.addEventListener('click', ev => {
        const t = ev.target;
        if (!(t instanceof Element))
            return;
        if (t.closest('[data-close="modal"]') || t.closest('#closeModal')) {
            close();
            return;
        }
        const ch = t.closest('[data-choice]');
        if (ch) {
            model.decide(Number(ch.dataset.choice));
            return;
        }
        const wb = t.closest('[data-work]');
        if (wb) {
            model.adjustWorkers(Number(wb.dataset.work), Number(wb.dataset.amt));
            return;
        }
        const action = t.closest('[data-action]')?.dataset.action;
        if (action) {
            if (action === 'continue')
                model.next();
            else if (action === 'restart')
                restart();
            else if (action === 'fullscreen')
                void fullscreen();
            else if (action === 'open-workers')
                open('workers');
            else if (action === 'open-residents')
                open('residents');
            else if (action === 'open-story')
                open('story');
            return;
        }
        const p = t.closest('[data-panel]')?.dataset.panel;
        if (p)
            open(p);
    });
    document.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') {
            close();
            return;
        }
        if (ev.ctrlKey || ev.metaKey || ev.altKey || active)
            return;
        if (ev.key.toLowerCase() === 'e')
            open('story');
        if (ev.key.toLowerCase() === 'm')
            open('workers');
        if (ev.key.toLowerCase() === 'j')
            open('journal');
    });
    model.subscribe(redraw);
}
