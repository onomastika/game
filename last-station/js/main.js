import { GameModel } from './core/model.js';
import { initUI } from './ui/controller.js';
const model = new GameModel();
initUI(model);
const root = document.getElementById('scene');
const errorMessage = 'Не удалось загрузить Phaser. Проверьте интернет и обновите страницу. Сюжетные решения и экономика продолжают работать.';
function fail() { root.innerHTML = ''; const error = document.createElement('div'); error.className = 'engine-error'; error.textContent = errorMessage; root.append(error); }
async function startScene() {
    try {
        if (typeof Phaser === 'undefined')
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js';
                script.onload = () => resolve();
                script.onerror = () => reject(new Error('Phaser CDN unavailable'));
                document.head.append(script);
            });
        const { MetroScene } = await import('./world/scene.js');
        new Phaser.Game({
            type: Phaser.AUTO, parent: 'scene', width: 640, height: 360, backgroundColor: '#111c26',
            pixelArt: true, roundPixels: true,
            scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 640, height: 360 },
            scene: [new MetroScene(() => model.sceneState)],
        });
    }
    catch (error) {
        console.error('Phaser rendering failed:', error);
        fail();
    }
}
void startScene();
