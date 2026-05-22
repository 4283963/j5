import * as PIXI from 'pixi.js';
import { GAME_CONFIG } from '@shared/types.js';
import type { BulletState } from '@shared/types.js';

export class BulletSprite {
  private container: PIXI.Container;
  private body: PIXI.Graphics;
  private bulletId: number;

  constructor(bulletId: number) {
    this.bulletId = bulletId;
    this.container = new PIXI.Container();

    this.body = new PIXI.Graphics();
    this.drawBody();
    this.container.addChild(this.body);
  }

  private drawBody(): void {
    this.body.clear();

    const size = GAME_CONFIG.BULLET_SIZE;

    this.body.beginFill(0xfbbf24);
    this.body.drawCircle(0, 0, size / 2);
    this.body.endFill();

    this.body.beginFill(0xfef08a);
    this.body.drawCircle(0, 0, size / 4);
    this.body.endFill();
  }

  update(state: BulletState): void {
    this.container.x = state.x;
    this.container.y = state.y;
  }

  getContainer(): PIXI.Container {
    return this.container;
  }

  getBulletId(): number {
    return this.bulletId;
  }

  destroy(): void {
    this.container.destroy();
  }
}
