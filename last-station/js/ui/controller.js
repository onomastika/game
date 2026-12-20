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
const buttonsWithin = (root) => Array.from(root.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]')).filter(el => el.tabIndex >= 0 && el.getClientRects().length > 0);
const findTrigger = (panel) => Array.from(document.querySelectorAll('[data-panel]'))
    .filter(el => el.dataset.panel === panel);
function captureTrigger(element, panel) {
    const trigger = element?.closest('[data-panel]') ?? null;
    const key = trigger?.dataset.panel ?? panel;
    return { element: trigger, panel: key, index: Math.max(0, trigger ? findTrigger(key).indexOf(trigger) : 0) };
}
function restoreTrigger(origin) {
    const matches = findTrigger(origin.panel);
    const element = origin.element?.isConnected ? origin.element : matches[origin.index] ?? matches[0];
    element?.focus({ preventScroll: true });
}
function controlIdentity(el) {
    const button = el?.closest('button');
    if (!button)
        return null;
    const { action, choice, work, amt } = button.dataset;
    return action !== undefined || choice !== undefined || work !== undefined ? { action, choice, work, amt } : null;
}
function matchesControl(button, identity) {
    return button.dataset.action === identity.action && button.dataset.choice === identity.choice && button.dataset.work === identity.work && button.dataset.amt === identity.amt;
}
export function initUI(model) {
    let active = null;
    let focusOrigin = null;
    let renderedPanel = null, renderedMarkup = '', storyPosition = '';
    const app = $('app'), layer = $('modalLayer'), body = $('modalBody'), card = layer.querySelector('.modal-card');
    function focusStoryHeading() {
        const heading = body.querySelector('.story-title');
        if (heading) {
            heading.tabIndex = -1;
            heading.focus({ preventScroll: true });
        }
        else
            card.focus({ preventScroll: true });
    }
    for (const placeholder of document.querySelectorAll('[data-icon]'))
        placeholder.innerHTML = ico(placeholder.dataset.icon || 'event');
    const redraw = () => {
        const s = model.state;
        const focused = active ? null : document.activeElement;
        const trigger = focused?.closest('[data-panel]');
        const backgroundFocus = trigger ? captureTrigger(trigger, trigger.dataset.panel) : null;
        resources(s);
        teaser(s);
        if (backgroundFocus && !backgroundFocus.element?.isConnected)
            restoreTrigger(backgroundFocus);
        $('dayNumber').innerHTML = String(Math.min(7, s.day)).padStart(2, '0') + '<span>/07</span>';
        $('saveText').textContent = ({ saved: 'ДАННЫЕ СОХРАНЕНЫ', loaded: 'ДАННЫЕ СОХРАНЕНЫ', unsaved: 'НЕТ СОХРАНЕНИЯ', invalid: 'СОХРАНЕНИЕ ПОВРЕЖДЕНО', unavailable: 'СОХРАНЕНИЕ НЕДОСТУПНО' })[model.saveStatus];
        $('sceneCaption').textContent = s.flags.government === 'emergency' ? 'На станции действует чрезвычайный порядок' : s.flags.refugees === 'all' ? 'Беженцы осваиваются на платформе' : 'Связь с поверхностью отсутствует';
        document.querySelectorAll('[data-panel]').forEach(button => {
            button.classList.toggle('selected', button.dataset.panel === active);
            button.setAttribute('aria-haspopup', 'dialog');
            button.setAttribute('aria-expanded', String(button.dataset.panel === active));
            if (button.matches('.tool-button'))
                button.setAttribute('aria-pressed', String(button.dataset.panel === active));
        });
        if (active) {
            const markup = panelHtml(active, s);
            const position = active === 'story' ? [s.day, s.step, s.phase].join(':') : '';
            const samePanel = renderedPanel === active;
            const newStory = samePanel && active === 'story' && storyPosition !== position;
            if (renderedMarkup !== markup || !samePanel) {
                const hadFocus = body.contains(document.activeElement);
                const control = hadFocus ? controlIdentity(document.activeElement) : null;
                const y = body.scrollTop;
                body.innerHTML = markup;
                body.scrollTop = samePanel && !newStory ? y : 0;
                if (newStory) {
                    focusStoryHeading();
                }
                else if (hadFocus && samePanel) {
                    const candidates = buttonsWithin(body);
                    const exact = control ? candidates.find(button => matchesControl(button, control)) : undefined;
                    const adjacent = control?.work !== undefined ? candidates.find(button => button.dataset.work === control.work) : undefined;
                    (exact ?? adjacent ?? candidates[0] ?? card).focus({ preventScroll: true });
                    if (exact || adjacent)
                        body.scrollTop = y;
                }
            }
            renderedPanel = active;
            renderedMarkup = markup;
            storyPosition = position;
        }
    };
    function open(panel, trigger) {
        if (!active)
            focusOrigin = captureTrigger(trigger ?? document.activeElement, panel);
        active = panel;
        layer.hidden = false;
        const def = basePanel(panel);
        $('modalTitle').textContent = def.name;
        $('modalEyebrow').textContent = def.kicker;
        $('modalIcon').innerHTML = ico(def.icon);
        body.scrollTop = 0;
        redraw();
        card.focus({ preventScroll: true });
        app.inert = true;
    }
    function close() {
        if (!active)
            return;
        active = null;
        app.inert = false;
        layer.hidden = true;
        renderedPanel = null;
        renderedMarkup = '';
        storyPosition = '';
        redraw();
        if (focusOrigin)
            restoreTrigger(focusOrigin);
        focusOrigin = null;
    }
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
        if (active && !layer.contains(t))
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
        const trigger = t.closest('[data-panel]');
        const p = trigger?.dataset.panel;
        if (p)
            open(p, trigger ?? undefined);
    });
    document.addEventListener('focusin', ev => {
        if (active && ev.target instanceof Node && !card.contains(ev.target))
            card.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', ev => {
        if (ev.key === 'Escape' && active) {
            ev.preventDefault();
            close();
            return;
        }
        if (active) {
            if (ev.key === 'Tab') {
                const controls = buttonsWithin(card), first = controls[0], last = controls[controls.length - 1];
                const current = document.activeElement;
                if (!first || !last) {
                    ev.preventDefault();
                    card.focus({ preventScroll: true });
                }
                else if (ev.shiftKey && (current === first || !card.contains(current) || current === card)) {
                    ev.preventDefault();
                    last.focus();
                }
                else if (!ev.shiftKey && (current === last || !card.contains(current) || current === card)) {
                    ev.preventDefault();
                    first.focus();
                }
            }
            return;
        }
        if (ev.ctrlKey || ev.metaKey || ev.altKey)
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
