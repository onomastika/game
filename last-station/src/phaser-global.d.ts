/** Minimal ambient types for the pinned Phaser browser-global runtime.
 * For full IDE typings, install the `phaser` package listed in package.json.
 */
declare namespace Phaser {
  class Game { constructor(config: Record<string, unknown>); }
  const AUTO: number;
  namespace Scale { const FIT: number; const CENTER_BOTH: number; }
  namespace GameObjects {
    interface Graphics { clear(): this; fillStyle(color: number, alpha?: number): this; fillRect(x: number,y:number,w:number,h:number): this; setDepth(depth:number): this; }
    interface Text { setText(value:string): this; setDepth(depth:number): this; }
  }
  interface AddManager {
    graphics(): GameObjects.Graphics;
    text(x:number,y:number,text:string,style?:Record<string,unknown>): GameObjects.Text;
  }
  class Scene {
    constructor(config?: string | Record<string, unknown>);
    add: AddManager;
  }
}
