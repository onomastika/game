import { GameModel } from './state.js';
import { initUI } from './ui.js';
const model = new GameModel();
initUI(model);
const root = document.getElementById('scene');
const errorMessage = 'Не удалось загрузить Phaser. Проверьте интернет и обновите страницу. Сюжетные решения и экономика продолжают работать.';
if (typeof Phaser === 'undefined') {
    root.innerHTML = `<div class="engine-error">${errorMessage}</div>`;
}
else {
    // Lazy import prevents a missing CDN script from breaking the story UI.
    import('./scene.js').then(({ MetroScene }) => {
        new Phaser.Game({
            type: Phaser.AUTO,
            parent: 'scene',
            width: 640,
            height: 360,
            backgroundColor: '#111c26',
            pixelArt: true,
            roundPixels: true,
            scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 640, height: 360 },
            scene: [new MetroScene(model)],
        });
    }).catch(error => {
        console.error('Phaser rendering failed:', error);
        root.innerHTML = `<div class="engine-error">${errorMessage}</div>`;
    });
}
