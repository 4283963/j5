import * as PIXI from 'pixi.js';
import { GAME_CONFIG } from '@shared/types.js';
import type { ZombieState } from '@shared/types.js';

export class ZombieSprite {
  private container: PIXI.Container;
  private body: PIXI.Graphics;
  private zombieId: number;

  constructor(zombieId: number) {
    this.zombieId = zombieId;
    this.container = new PIXI.Container();

    this.body = new PIXI.Graphics();
    this.drawBody();
    this.container.addChild(this.body);
  }

  private drawBody(): void {
    this.body.clear();

    const size = GAME_CONFIG.ZOMBIE_SIZE;

    this.body.beginFill(0x4a5568);
    this.body.drawRect(-size / 2, -size / 2, size, size);
    this.body.endFill();

    this.body.beginFill(0xef4444);
    this.body.drawRect(-size / 4, -size / 4, 4, 4);
    this.body.drawRect(size / 4 - 4, -size / 4, 4, 4);
    this.body.endFill();

    this.body.lineStyle(2, 0x1a202c);
    this.body.drawRect(-size / 2, -size / 2, size, size);
  }

  update(state: ZombieState): void {
    this.container.x = state.x;
    this.container.y = state.y;

    const angle = Math.atan2(state.velocity.y, state.velocity.x);
    this.container.rotation = angle;
  }

  getContainer(): PIXI.Container {
    return this.container;
  }

  getZombieId(): number {
    return this.zombieId;
  }

  destroy(): void {
    this.container.destroy();
  }
}
