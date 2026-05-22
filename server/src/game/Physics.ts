import { GAME_CONFIG } from '../../../shared/types.js';
import type { PlayerState, ZombieState, BulletState, Vector2 } from '../../../shared/types.js';

export class Physics {
  static checkCircleCollision(
    x1: number, y1: number, r1: number,
    x2: number, y2: number, r2: number
  ): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < r1 + r2;
  }

  static clampToMap(x: number, y: number, size: number): Vector2 {
    const halfSize = size / 2;
    return {
      x: Math.max(halfSize, Math.min(GAME_CONFIG.MAP_WIDTH - halfSize, x)),
      y: Math.max(halfSize, Math.min(GAME_CONFIG.MAP_HEIGHT - halfSize, y)),
    };
  }

  static normalizeVector(v: Vector2): Vector2 {
    const length = Math.sqrt(v.x * v.x + v.y * v.y);
    if (length === 0) return { x: 0, y: 0 };
    return { x: v.x / length, y: v.y / length };
  }

  static checkPlayerZombieCollision(player: PlayerState, zombie: ZombieState): boolean {
    return this.checkCircleCollision(
      player.x, player.y, GAME_CONFIG.PLAYER_SIZE / 2,
      zombie.x, zombie.y, GAME_CONFIG.ZOMBIE_SIZE / 2
    );
  }

  static checkBulletZombieCollision(bullet: BulletState, zombie: ZombieState): boolean {
    return this.checkCircleCollision(
      bullet.x, bullet.y, GAME_CONFIG.BULLET_SIZE / 2,
      zombie.x, zombie.y, GAME_CONFIG.ZOMBIE_SIZE / 2
    );
  }

  static checkBulletPlayerCollision(bullet: BulletState, player: PlayerState): boolean {
    return this.checkCircleCollision(
      bullet.x, bullet.y, GAME_CONFIG.BULLET_SIZE / 2,
      player.x, player.y, GAME_CONFIG.PLAYER_SIZE / 2
    );
  }
}
