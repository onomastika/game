// Phaser 3: copy PNG to assets/characters/
export const CHARACTER_KEY = 'metropunk-character-v1';
export const POSE = { stand: 0, walk: 1, sit: 2, lie: 3 } as const;
export function preloadCharacter(scene: Phaser.Scene) {
  scene.load.spritesheet(CHARACTER_KEY, 'assets/characters/Metropunk_Character_v1.png', { frameWidth: 64, frameHeight: 56 });
}
export function createCharacter(scene: Phaser.Scene, x: number, y: number) {
  return scene.add.sprite(x, y, CHARACTER_KEY, POSE.stand).setOrigin(0.5, 1);
}
// Configure game with pixelArt: true. Change pose using sprite.setFrame(POSE.sit).
