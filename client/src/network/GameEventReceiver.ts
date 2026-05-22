import type { CompressedState, PlayerState, ZombieState, BulletState } from '@shared/types.js';

export type GameEventType = 'state' | 'bulletCreated' | 'playerHit' | 'zombieKilled';

export interface GameEvent {
  type: GameEventType;
  timestamp: number;
  data: unknown;
}

export interface BulletCreatedData {
  bulletId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ownerId: string;
}

export interface PlayerHitData {
  playerId: string;
  damage: number;
  remainingHealth: number;
}

export interface ZombieKilledData {
  zombieId: number;
  killerId: string;
  scoreGained: number;
}

export type EventHandler<T = unknown> = (data: T) => void;

export class GameEventReceiver {
  private eventQueue: GameEvent[] = [];
  private handlers: Map<GameEventType, Set<EventHandler>> = new Map();
  private isProcessing: boolean = false;
  private maxEventsPerFrame: number = 100;

  on<T>(type: GameEventType, handler: EventHandler<T>): void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler as EventHandler);
  }

  off<T>(type: GameEventType, handler: EventHandler<T>): void {
    const typeHandlers = this.handlers.get(type);
    if (typeHandlers) {
      typeHandlers.delete(handler as EventHandler);
    }
  }

  receiveState(state: CompressedState): void {
    this.enqueueEvent('state', state);
  }

  receiveBulletCreated(data: BulletCreatedData): void {
    this.enqueueEvent('bulletCreated', data);
  }

  receivePlayerHit(data: PlayerHitData): void {
    this.enqueueEvent('playerHit', data);
  }

  receiveZombieKilled(data: ZombieKilledData): void {
    this.enqueueEvent('zombieKilled', data);
  }

  private enqueueEvent(type: GameEventType, data: unknown): void {
    this.eventQueue.push({
      type,
      timestamp: Date.now(),
      data,
    });
  }

  processEvents(): void {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      let processed = 0;
      while (this.eventQueue.length > 0 && processed < this.maxEventsPerFrame) {
        const event = this.eventQueue.shift();
        if (event) {
          this.dispatchEvent(event);
        }
        processed++;
      }
    } finally {
      this.isProcessing = false;
    }
  }

  private dispatchEvent(event: GameEvent): void {
    const typeHandlers = this.handlers.get(event.type);
    if (typeHandlers) {
      for (const handler of typeHandlers) {
        try {
          handler(event.data);
        } catch (error) {
          console.error(`Error in ${event.type} handler:`, error);
        }
      }
    }
  }

  hasPendingEvents(): boolean {
    return this.eventQueue.length > 0;
  }

  clear(): void {
    this.eventQueue = [];
  }

  destroy(): void {
    this.clear();
    this.handlers.clear();
  }
}
