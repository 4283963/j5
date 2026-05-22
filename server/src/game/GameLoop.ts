import { GAME_CONFIG } from '../../../shared/types.js';
import { Physics } from './Physics.js';
import { ZombieAI } from './ZombieAI.js';
import type {
  PlayerState, ZombieState, BulletState, InputState, SafeZone,
  CompressedState, CompressedPlayer, CompressedZombie, CompressedBullet, GameStats
} from '../../../shared/types.js';

export class GameLoop {
  private tick = 0;
  private lastTickTime = Date.now();
  private lastZombieSpawn = Date.now();
  private zombieIdCounter = { current: 0 };
  private bulletIdCounter = 0;
  private players: Map<string, PlayerState> = new Map();
  private zombies: ZombieState[] = [];
  private bullets: BulletState[] = [];
  private inputBuffer: Map<string, InputState> = new Map();
  private lastShotTime: Map<string, number> = new Map();
  private score = 0;
  private wave = 1;
  private gameStartTime = 0;
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;
  private onStateUpdate: (state: CompressedState) => void;
  private onGameEnd: (stats: GameStats) => void;
  private safeZone: SafeZone;
  private lastSafeZoneDamage: Map<string, number> = new Map();

  constructor(
    onStateUpdate: (state: CompressedState) => void,
    onGameEnd: (stats: GameStats) => void
  ) {
    this.onStateUpdate = onStateUpdate;
    this.onGameEnd = onGameEnd;
    this.safeZone = {
      x: GAME_CONFIG.MAP_WIDTH / 2,
      y: GAME_CONFIG.MAP_HEIGHT / 2,
      radius: GAME_CONFIG.SAFE_ZONE_INITIAL_RADIUS,
      active: false,
    };
  }

  start(initialPlayers: string[]): void {
    this.isRunning = true;
    this.gameStartTime = Date.now();
    this.tick = 0;
    this.score = 0;
    this.wave = 1;
    this.zombies = [];
    this.bullets = [];
    this.zombieIdCounter.current = 0;
    this.bulletIdCounter = 0;
    this.safeZone = {
      x: GAME_CONFIG.MAP_WIDTH / 2,
      y: GAME_CONFIG.MAP_HEIGHT / 2,
      radius: GAME_CONFIG.SAFE_ZONE_INITIAL_RADIUS,
      active: false,
    };
    this.lastSafeZoneDamage.clear();

    for (let i = 0; i < initialPlayers.length; i++) {
      const playerId = initialPlayers[i];
      const angle = (i / initialPlayers.length) * Math.PI * 2;
      const radius = 100;
      this.players.set(playerId, {
        id: playerId,
        x: GAME_CONFIG.MAP_WIDTH / 2 + Math.cos(angle) * radius,
        y: GAME_CONFIG.MAP_HEIGHT / 2 + Math.sin(angle) * radius,
        velocity: { x: 0, y: 0 },
        health: GAME_CONFIG.PLAYER_MAX_HEALTH,
        angle: 0,
        ammo: GAME_CONFIG.MAX_AMMO,
        kills: 0,
      });
      this.lastShotTime.set(playerId, 0);
      this.lastSafeZoneDamage.set(playerId, 0);
    }

    this.lastTickTime = Date.now();
    this.lastZombieSpawn = Date.now();

    this.intervalId = setInterval(() => this.tickUpdate(), 1000 / GAME_CONFIG.TICK_RATE);
  }

  stop(): void {
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  setInput(playerId: string, input: InputState): void {
    this.inputBuffer.set(playerId, input);
  }

  removePlayer(playerId: string): void {
    this.players.delete(playerId);
    this.inputBuffer.delete(playerId);
    this.lastShotTime.delete(playerId);
  }

  private tickUpdate(): void {
    if (!this.isRunning) return;

    const now = Date.now();
    const deltaTime = (now - this.lastTickTime) / 1000;
    this.lastTickTime = now;
    this.tick++;

    this.processInput(deltaTime);
    this.updateZombies(deltaTime);
    this.updateBullets(deltaTime);
    this.checkCollisions();
    this.spawnZombies(now);
    this.updateSafeZone(now, deltaTime);
    this.checkGameOver();

    const compressedState = this.compressState();
    this.onStateUpdate(compressedState);
  }

  private processInput(deltaTime: number): void {
    for (const [playerId, input] of this.inputBuffer) {
      const player = this.players.get(playerId);
      if (!player || player.health <= 0) continue;

      let vx = 0;
      let vy = 0;

      if (input.keys.includes('w') || input.keys.includes('arrowup')) vy -= 1;
      if (input.keys.includes('s') || input.keys.includes('arrowdown')) vy += 1;
      if (input.keys.includes('a') || input.keys.includes('arrowleft')) vx -= 1;
      if (input.keys.includes('d') || input.keys.includes('arrowright')) vx += 1;

      const normalized = Physics.normalizeVector({ x: vx, y: vy });
      player.velocity.x = normalized.x * GAME_CONFIG.PLAYER_SPEED;
      player.velocity.y = normalized.y * GAME_CONFIG.PLAYER_SPEED;

      player.x += player.velocity.x * deltaTime;
      player.y += player.velocity.y * deltaTime;

      const clamped = Physics.clampToMap(player.x, player.y, GAME_CONFIG.PLAYER_SIZE);
      player.x = clamped.x;
      player.y = clamped.y;

      player.angle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);

      if (input.shooting) {
        this.tryShoot(playerId, player, Date.now());
      }
    }
  }

  private tryShoot(playerId: string, player: PlayerState, now: number): void {
    const lastShot = this.lastShotTime.get(playerId) || 0;
    const shootCooldown = 100;

    if (now - lastShot < shootCooldown) return;
    if (player.ammo <= 0) return;

    this.lastShotTime.set(playerId, now);
    player.ammo--;

    const bullet: BulletState = {
      id: this.bulletIdCounter++,
      x: player.x + Math.cos(player.angle) * 15,
      y: player.y + Math.sin(player.angle) * 15,
      velocity: {
        x: Math.cos(player.angle) * GAME_CONFIG.BULLET_SPEED,
        y: Math.sin(player.angle) * GAME_CONFIG.BULLET_SPEED,
      },
      damage: GAME_CONFIG.BULLET_DAMAGE,
      ownerId: playerId,
    };

    this.bullets.push(bullet);
  }

  private updateZombies(deltaTime: number): void {
    const playerArray = Array.from(this.players.values());
    for (const zombie of this.zombies) {
      ZombieAI.update(zombie, playerArray, deltaTime);
    }
  }

  private updateBullets(deltaTime: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      bullet.x += bullet.velocity.x * deltaTime;
      bullet.y += bullet.velocity.y * deltaTime;

      if (
        bullet.x < 0 || bullet.x > GAME_CONFIG.MAP_WIDTH ||
        bullet.y < 0 || bullet.y > GAME_CONFIG.MAP_HEIGHT
      ) {
        this.bullets.splice(i, 1);
      }
    }
  }

  private checkCollisions(): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      for (let j = this.zombies.length - 1; j >= 0; j--) {
        const zombie = this.zombies[j];
        if (Physics.checkBulletZombieCollision(bullet, zombie)) {
          zombie.health -= bullet.damage;
          this.bullets.splice(i, 1);

          if (zombie.health <= 0) {
            this.zombies.splice(j, 1);
            this.score += 100;
            const player = this.players.get(bullet.ownerId);
            if (player) player.kills++;
          }
          break;
        }
      }
    }

    for (const zombie of this.zombies) {
      for (const [playerId, player] of this.players) {
        if (player.health <= 0) continue;
        if (Physics.checkPlayerZombieCollision(player, zombie)) {
          player.health -= GAME_CONFIG.ZOMBIE_DAMAGE * 0.05;
          if (player.health <= 0) {
            player.health = 0;
          }
        }
      }
    }
  }

  private spawnZombies(now: number): void {
    if (this.zombies.length >= GAME_CONFIG.MAX_ZOMBIES) return;

    const spawnInterval = Math.max(1000, GAME_CONFIG.ZOMBIE_SPAWN_INTERVAL - this.wave * 200);
    if (now - this.lastZombieSpawn > spawnInterval) {
      this.lastZombieSpawn = now;
      const playerArray = Array.from(this.players.values());
      const zombie = ZombieAI.spawnZombie(this.zombieIdCounter, playerArray);
      if (zombie) {
        this.zombies.push(zombie);
      }

      if (this.score > this.wave * 1000) {
        this.wave++;
      }
    }
  }

  private updateSafeZone(now: number, deltaTime: number): void {
    const elapsed = now - this.gameStartTime;

    if (elapsed >= GAME_CONFIG.SAFE_ZONE_DELAY) {
      if (!this.safeZone.active) {
        this.safeZone.active = true;
      }

      if (this.safeZone.radius > GAME_CONFIG.SAFE_ZONE_MIN_RADIUS) {
        this.safeZone.radius -= GAME_CONFIG.SAFE_ZONE_SHRINK_RATE * deltaTime;
        if (this.safeZone.radius < GAME_CONFIG.SAFE_ZONE_MIN_RADIUS) {
          this.safeZone.radius = GAME_CONFIG.SAFE_ZONE_MIN_RADIUS;
        }
      }

      for (const [playerId, player] of this.players) {
        if (player.health <= 0) continue;

        const dx = player.x - this.safeZone.x;
        const dy = player.y - this.safeZone.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > this.safeZone.radius) {
          const lastDamage = this.lastSafeZoneDamage.get(playerId) || 0;
          if (now - lastDamage >= GAME_CONFIG.SAFE_ZONE_DAMAGE_INTERVAL) {
            player.health -= GAME_CONFIG.SAFE_ZONE_DAMAGE;
            this.lastSafeZoneDamage.set(playerId, now);
            if (player.health < 0) {
              player.health = 0;
            }
          }
        }
      }
    }
  }

  private checkGameOver(): void {
    const alivePlayers = Array.from(this.players.values()).filter(p => p.health > 0);
    if (alivePlayers.length === 0 && this.players.size > 0) {
      this.endGame();
    }
  }

  private endGame(): void {
    this.stop();
    const stats: GameStats = {
      survivors: Array.from(this.players.values()).map(p => ({
        playerId: p.id,
        nickname: p.id,
        kills: p.kills,
      })),
      totalKills: this.score / 100,
      wave: this.wave,
      survivalTime: (Date.now() - this.gameStartTime) / 1000,
    };
    this.onGameEnd(stats);
  }

  private compressState(): CompressedState {
    const players: CompressedPlayer[] = [];
    for (const [id, player] of this.players) {
      players.push({
        i: id,
        x: Math.round(player.x),
        y: Math.round(player.y),
        a: Math.round(((player.angle + Math.PI) / (Math.PI * 2)) * 255),
        h: Math.round(player.health),
        k: player.kills,
      });
    }

    const zombies: CompressedZombie[] = this.zombies.map(z => ({
      i: z.id,
      x: Math.round(z.x),
      y: Math.round(z.y),
      h: Math.round(z.health),
    }));

    const bullets: CompressedBullet[] = this.bullets.map(b => ({
      i: b.id,
      x: Math.round(b.x),
      y: Math.round(b.y),
      vx: Math.round(b.velocity.x),
      vy: Math.round(b.velocity.y),
    }));

    return {
      t: this.tick,
      p: players,
      z: zombies,
      b: bullets,
      s: this.score,
      w: this.wave,
      sz: {
        x: Math.round(this.safeZone.x),
        y: Math.round(this.safeZone.y),
        r: Math.round(this.safeZone.radius),
        a: this.safeZone.active ? 1 : 0,
      },
    };
  }

  getPlayerCount(): number {
    return this.players.size;
  }
}
