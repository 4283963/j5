import * as PIXI from 'pixi.js';
import { GAME_CONFIG } from '@shared/types.js';
import type { PlayerState } from '@shared/types.js';

export class PlayerSprite {
  private container: PIXI.Container;
  private body: PIXI.Graphics;
  private gun: PIXI.Graphics;
  private nickname: PIXI.Text;
  private healthBar: PIXI.Graphics;
  private healthBarBg: PIXI.Graphics;
  private playerId: string;
  private isLocal: boolean;

  constructor(playerId: string, nickname: string, isLocal: boolean = false) {
    this.playerId = playerId;
    this.isLocal = isLocal;

    this.container = new PIXI.Container();

    this.body = new PIXI.Graphics();
    this.drawBody();
    this.container.addChild(this.body);

    this.gun = new PIXI.Graphics();
    this.drawGun();
    this.container.addChild(this.gun);

    this.healthBarBg = new PIXI.Graphics();
    this.healthBarBg.beginFill(0x333333);
    this.healthBarBg.drawRect(-18, -35, 36, 6);
    this.healthBarBg.endFill();
    this.container.addChild(this.healthBarBg);

    this.healthBar = new PIXI.Graphics();
    this.container.addChild(this.healthBar);

    const style = new PIXI.TextStyle({
      fontFamily: 'VT323, monospace',
      fontSize: 14,
      fill: isLocal ? 0x4ade80 : 0xffffff,
      align: 'center',
      dropShadow: true,
      dropShadowColor: 0x000000,
      dropShadowBlur: 2,
    });

    this.nickname = new PIXI.Text(nickname, style);
    this.nickname.anchor.set(0.5, 1);
    this.nickname.y = -42;
    this.container.addChild(this.nickname);
  }

  private drawBody(): void {
    this.body.clear();

    const color = this.isLocal ? 0x4ade80 : 0x60a5fa;
    const size = GAME_CONFIG.PLAYER_SIZE;

    this.body.beginFill(color);
    this.body.drawRect(-size / 2, -size / 2, size, size);
    this.body.endFill();

    this.body.beginFill(0x000000);
    this.body.drawRect(-size / 4, -size / 4, 4, 4);
    this.body.drawRect(size / 4 - 4, -size / 4, 4, 4);
    this.body.endFill();

    this.body.lineStyle(2, 0x000000);
    this.body.drawRect(-size / 2, -size / 2, size, size);
  }

  private drawGun(): void {
    this.gun.clear();
    this.gun.beginFill(0x333333);
    this.gun.drawRect(0, -3, 20, 6);
    this.gun.endFill();
    this.gun.beginFill(0x555555);
    this.gun.drawRect(18, -4, 4, 8);
    this.gun.endFill();
  }

  update(state: PlayerState): void {
    this.container.x = state.x;
    this.container.y = state.y;
    this.container.rotation = state.angle;

    this.healthBar.clear();
    const healthPercent = Math.max(0, state.health / GAME_CONFIG.PLAYER_MAX_HEALTH);
    const barWidth = 36 * healthPercent;
    this.healthBar.beginFill(healthPercent > 0.5 ? 0x4ade80 : healthPercent > 0.25 ? 0xfbbf24 : 0xef4444);
    this.healthBar.drawRect(-18, -35, barWidth, 6);
    this.healthBar.endFill();
  }

  getContainer(): PIXI.Container {
    return this.container;
  }

  getPlayerId(): string {
    return this.playerId;
  }

  destroy(): void {
    this.container.destroy();
  }
}
