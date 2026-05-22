import { v4 as uuidv4 } from 'uuid';
import { GameLoop } from './GameLoop.js';
import type { Player, Room as RoomType, CompressedState, GameStats } from '../../../shared/types.js';

export class Room {
  id: string;
  name: string;
  hostId: string;
  maxPlayers: number;
  players: Map<string, Player> = new Map();
  gameState: 'waiting' | 'playing' | 'ended' = 'waiting';
  private gameLoop: GameLoop | null = null;
  private onStateUpdate: (roomId: string, state: CompressedState) => void;
  private onGameEnd: (roomId: string, stats: GameStats) => void;

  constructor(
    name: string,
    hostId: string,
    maxPlayers: number,
    onStateUpdate: (roomId: string, state: CompressedState) => void,
    onGameEnd: (roomId: string, stats: GameStats) => void
  ) {
    this.id = uuidv4();
    this.name = name;
    this.hostId = hostId;
    this.maxPlayers = maxPlayers;
    this.onStateUpdate = onStateUpdate;
    this.onGameEnd = onGameEnd;
  }

  addPlayer(playerId: string, nickname: string): Player {
    const player: Player = {
      id: playerId,
      nickname,
      roomId: this.id,
      ready: false,
      isHost: playerId === this.hostId,
    };
    this.players.set(playerId, player);
    return player;
  }

  removePlayer(playerId: string): void {
    this.players.delete(playerId);
    if (this.gameLoop) {
      this.gameLoop.removePlayer(playerId);
    }
    if (this.players.size === 0) {
      this.stopGame();
    } else if (playerId === this.hostId) {
      const newHost = this.players.values().next().value;
      if (newHost) {
        newHost.isHost = true;
        this.hostId = newHost.id;
      }
    }
  }

  setPlayerReady(playerId: string, ready: boolean): void {
    const player = this.players.get(playerId);
    if (player) {
      player.ready = ready;
    }
  }

  canStartGame(): boolean {
    if (this.gameState !== 'waiting') return false;
    if (this.players.size < 1) return false;
    return true;
  }

  startGame(): void {
    if (!this.canStartGame()) return;

    this.gameState = 'playing';
    const playerIds = Array.from(this.players.keys());

    this.gameLoop = new GameLoop(
      (state) => this.onStateUpdate(this.id, state),
      (stats) => {
        this.gameState = 'ended';
        const enrichedStats = {
          ...stats,
          survivors: stats.survivors.map(s => ({
            ...s,
            nickname: this.players.get(s.playerId)?.nickname || s.playerId
          }))
        };
        this.onGameEnd(this.id, enrichedStats);
      }
    );

    this.gameLoop.start(playerIds);
  }

  stopGame(): void {
    if (this.gameLoop) {
      this.gameLoop.stop();
      this.gameLoop = null;
    }
    this.gameState = 'waiting';
  }

  setInput(playerId: string, input: any): void {
    if (this.gameLoop && this.gameState === 'playing') {
      this.gameLoop.setInput(playerId, input);
    }
  }

  toJSON(): RoomType {
    return {
      id: this.id,
      name: this.name,
      hostId: this.hostId,
      maxPlayers: this.maxPlayers,
      players: Array.from(this.players.values()),
      gameState: this.gameState,
    };
  }

  getPlayerCount(): number {
    return this.players.size;
  }
}
