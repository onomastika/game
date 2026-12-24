import Phaser from 'phaser';
import { generateCharacter, POSE, type Appearance } from './character-generator.mjs';
export { POSE };
export function registerCharacter(scene: Phaser.Scene, key: string, appearance: Appearance = {}, build: -2|-1|0|1|2 = -1) {
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.addCanvas(key, generateCharacter(appearance, 0, build));
    if (!texture) throw new Error('Cannot register texture: ' + key);
    for (let i=0;i<4;i++) texture.add(i, 0, i*64, 0, 64, 56);
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  return key;
}
export function spawnCharacter(scene: Phaser.Scene, key: string, x: number, y: number) {
  return scene.add.sprite(x,y,key,POSE.stand).setOrigin(0.5,1);
}
