import type {
  CompressedState, CompressedPlayer, CompressedZombie, CompressedBullet,
  PlayerState, ZombieState, BulletState, SafeZone
} from '@shared/types.js';

const INTERPOLATION_DELAY = 100;

interface StateBufferEntry {
  tick: number;
  state: CompressedState;
  timestamp: number;
}

export interface InterpolatedState {
  players: Map<string, PlayerState>;
  zombies: Map<number, ZombieState>;
  bullets: Map<number, BulletState>;
  score: number;
  wave: number;
  safeZone: SafeZone;
}

export class InterpolationBuffer {
  private buffer: StateBufferEntry[] = [];
  private maxBufferSize = 60;

  addState(state: CompressedState): void {
    this.buffer.push({
      tick: state.t,
      state,
      timestamp: Date.now(),
    });

    while (this.buffer.length > this.maxBufferSize) {
      this.buffer.shift();
    }
  }

  getInterpolatedState(): InterpolatedState | null {
    if (this.buffer.length < 2) {
      return this.buildStateFromLatest();
    }

    const now = Date.now() - INTERPOLATION_DELAY;

    let prevIndex = -1;
    let nextIndex = -1;

    for (let i = 0; i < this.buffer.length - 1; i++) {
      if (this.buffer[i].timestamp <= now && this.buffer[i + 1].timestamp >= now) {
        prevIndex = i;
        nextIndex = i + 1;
        break;
      }
    }

    if (prevIndex === -1) {
      if (now < this.buffer[0].timestamp) {
        prevIndex = 0;
        nextIndex = 1;
      } else {
        prevIndex = this.buffer.length - 2;
        nextIndex = this.buffer.length - 1;
      }
    }

    const prev = this.buffer[prevIndex];
    const next = this.buffer[nextIndex];

    const timeDiff = next.timestamp - prev.timestamp;
    const alpha = timeDiff === 0 ? 1 : (now - prev.timestamp) / timeDiff;
    const clampedAlpha = Math.max(0, Math.min(1, alpha));

    return this.interpolateStates(prev.state, next.state, clampedAlpha);
  }

  private buildStateFromLatest(): InterpolatedState | null {
    if (this.buffer.length === 0) return null;

    const latest = this.buffer[this.buffer.length - 1].state;
    const players = new Map<string, PlayerState>();
    const zombies = new Map<number, ZombieState>();
    const bullets = new Map<number, BulletState>();

    for (const p of latest.p) {
      players.set(p.i, this.expandPlayer(p));
    }

    for (const z of latest.z) {
      zombies.set(z.i, this.expandZombie(z));
    }

    for (const b of latest.b) {
      bullets.set(b.i, this.expandBullet(b));
    }

    return {
      players,
      zombies,
      bullets,
      score: latest.s,
      wave: latest.w,
      safeZone: {
        x: latest.sz.x,
        y: latest.sz.y,
        radius: latest.sz.r,
        active: latest.sz.a === 1,
      },
    };
  }

  private interpolateStates(
    prev: CompressedState,
    next: CompressedState,
    alpha: number
  ): InterpolatedState {
    const players = new Map<string, PlayerState>();
    const zombies = new Map<number, ZombieState>();
    const bullets = new Map<number, BulletState>();

    const prevPlayerMap = new Map(prev.p.map(p => [p.i, p]));
    for (const nextP of next.p) {
      const prevP = prevPlayerMap.get(nextP.i);
      if (prevP) {
        players.set(nextP.i, this.interpolatePlayer(prevP, nextP, alpha));
      } else {
        players.set(nextP.i, this.expandPlayer(nextP));
      }
    }

    const prevZombieMap = new Map(prev.z.map(z => [z.i, z]));
    for (const nextZ of next.z) {
      const prevZ = prevZombieMap.get(nextZ.i);
      if (prevZ) {
        zombies.set(nextZ.i, this.interpolateZombie(prevZ, nextZ, alpha));
      } else {
        zombies.set(nextZ.i, this.expandZombie(nextZ));
      }
    }

    for (const nextB of next.b) {
      bullets.set(nextB.i, this.expandBullet(nextB));
    }

    const safeZone: SafeZone = {
      x: next.sz.x,
      y: next.sz.y,
      radius: prev.sz.r + (next.sz.r - prev.sz.r) * alpha,
      active: next.sz.a === 1,
    };

    return {
      players,
      zombies,
      bullets,
      score: Math.round(prev.s + (next.s - prev.s) * alpha),
      wave: next.w,
      safeZone,
    };
  }

  private interpolatePlayer(
    prev: CompressedPlayer,
    next: CompressedPlayer,
    alpha: number
  ): PlayerState {
    const anglePrev = (prev.a / 255) * Math.PI * 2 - Math.PI;
    const angleNext = (next.a / 255) * Math.PI * 2 - Math.PI;

    return {
      id: next.i,
      x: prev.x + (next.x - prev.x) * alpha,
      y: prev.y + (next.y - prev.y) * alpha,
      velocity: { x: 0, y: 0 },
      health: prev.h + (next.h - prev.h) * alpha,
      angle: this.interpolateAngle(anglePrev, angleNext, alpha),
      ammo: 30,
      kills: next.k,
    };
  }

  private interpolateZombie(
    prev: CompressedZombie,
    next: CompressedZombie,
    alpha: number
  ): ZombieState {
    return {
      id: next.i,
      x: prev.x + (next.x - prev.x) * alpha,
      y: prev.y + (next.y - prev.y) * alpha,
      velocity: { x: 0, y: 0 },
      health: prev.h + (next.h - prev.h) * alpha,
      speed: 80,
    };
  }

  private interpolateAngle(prev: number, next: number, alpha: number): number {
    let diff = next - prev;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return prev + diff * alpha;
  }

  private expandPlayer(p: CompressedPlayer): PlayerState {
    return {
      id: p.i,
      x: p.x,
      y: p.y,
      velocity: { x: 0, y: 0 },
      health: p.h,
      angle: (p.a / 255) * Math.PI * 2 - Math.PI,
      ammo: 30,
      kills: p.k,
    };
  }

  private expandZombie(z: CompressedZombie): ZombieState {
    return {
      id: z.i,
      x: z.x,
      y: z.y,
      velocity: { x: 0, y: 0 },
      health: z.h,
      speed: 80,
    };
  }

  private expandBullet(b: CompressedBullet): BulletState {
    return {
      id: b.i,
      x: b.x,
      y: b.y,
      velocity: { x: b.vx, y: b.vy },
      damage: 25,
      ownerId: '',
    };
  }

  clear(): void {
    this.buffer = [];
  }
}
