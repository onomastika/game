import { GameModel } from './state.js';
import { MetroScene } from './scene.js';
import { initUI } from './ui.js';
const model = new GameModel();
initUI(model);
if (typeof Phaser === 'undefined') {
    document.getElementById('scene').innerHTML = '<div class="engine-error">Не удалось загрузить игровой движок Phaser. Проверьте соединение с интернетом и перезагрузите страницу. Сюжетная часть игры продолжает работать.</div>';
}
else {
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
}
