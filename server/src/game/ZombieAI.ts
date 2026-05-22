import { GAME_CONFIG } from '../../../shared/types.js';
import { Physics } from './Physics.js';
import type { PlayerState, ZombieState, Vector2 } from '../../../shared/types.js';

export class ZombieAI {
  static update(zombie: ZombieState, players: PlayerState[], deltaTime: number): void {
    const alivePlayers = players.filter(p => p.health > 0);
    if (alivePlayers.length === 0) {
      zombie.velocity = { x: 0, y: 0 };
      return;
    }

    const nearestPlayer = this.findNearestPlayer(zombie, alivePlayers);
    if (!nearestPlayer) return;

    const direction: Vector2 = {
      x: nearestPlayer.x - zombie.x,
      y: nearestPlayer.y - zombie.y,
    };

    const normalized = Physics.normalizeVector(direction);
    zombie.velocity = {
      x: normalized.x * zombie.speed,
      y: normalized.y * zombie.speed,
    };

    zombie.x += zombie.velocity.x * deltaTime;
    zombie.y += zombie.velocity.y * deltaTime;

    const clamped = Physics.clampToMap(zombie.x, zombie.y, GAME_CONFIG.ZOMBIE_SIZE);
    zombie.x = clamped.x;
    zombie.y = clamped.y;
  }

  private static findNearestPlayer(zombie: ZombieState, players: PlayerState[]): PlayerState | null {
    let nearest: PlayerState | null = null;
    let minDistance = Infinity;

    for (const player of players) {
      const dx = player.x - zombie.x;
      const dy = player.y - zombie.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < minDistance) {
        minDistance = distance;
        nearest = player;
      }
    }

    return nearest;
  }

  static createZombie(id: number, x: number, y: number): ZombieState {
    return {
      id,
      x,
      y,
      velocity: { x: 0, y: 0 },
      health: 100,
      speed: GAME_CONFIG.ZOMBIE_SPEED + Math.random() * 30,
    };
  }

  static spawnZombie(zombieIdCounter: { current: number }, players: PlayerState[]): ZombieState | null {
    const alivePlayers = players.filter(p => p.health > 0);
    if (alivePlayers.length === 0) return null;

    const randomPlayer = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];

    const angle = Math.random() * Math.PI * 2;
    const distance = 400 + Math.random() * 200;
    let x = randomPlayer.x + Math.cos(angle) * distance;
    let y = randomPlayer.y + Math.sin(angle) * distance;

    const clamped = Physics.clampToMap(x, y, GAME_CONFIG.ZOMBIE_SIZE);
    x = clamped.x;
    y = clamped.y;

    const zombie = this.createZombie(zombieIdCounter.current++, x, y);
    return zombie;
  }
}
