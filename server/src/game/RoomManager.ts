import { Room } from './Room.js';
import type { CompressedState, GameStats } from '../../../shared/types.js';

export class RoomManager {
  private rooms: Map<string, Room> = new Map();
  private playerToRoom: Map<string, string> = new Map();
  private onStateUpdate: (roomId: string, state: CompressedState) => void;
  private onGameEnd: (roomId: string, stats: GameStats) => void;

  constructor(
    onStateUpdate: (roomId: string, state: CompressedState) => void,
    onGameEnd: (roomId: string, stats: GameStats) => void
  ) {
    this.onStateUpdate = onStateUpdate;
    this.onGameEnd = onGameEnd;
  }

  createRoom(name: string, hostId: string, hostNickname: string, maxPlayers: number = 4): Room {
    const room = new Room(name, hostId, maxPlayers, this.onStateUpdate, this.onGameEnd);
    this.rooms.set(room.id, room);
    room.addPlayer(hostId, hostNickname);
    this.playerToRoom.set(hostId, room.id);
    return room;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getRoomsList(): Room[] {
    return Array.from(this.rooms.values()).filter(r => r.gameState === 'waiting');
  }

  joinRoom(roomId: string, playerId: string, nickname: string): Room | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    if (room.getPlayerCount() >= room.maxPlayers) return null;
    if (room.gameState !== 'waiting') return null;

    room.addPlayer(playerId, nickname);
    this.playerToRoom.set(playerId, roomId);
    return room;
  }

  leaveRoom(playerId: string): void {
    const roomId = this.playerToRoom.get(playerId);
    if (!roomId) return;

    const room = this.rooms.get(roomId);
    if (room) {
      room.removePlayer(playerId);
      if (room.getPlayerCount() === 0) {
        this.rooms.delete(roomId);
      }
    }
    this.playerToRoom.delete(playerId);
  }

  getPlayerRoom(playerId: string): Room | undefined {
    const roomId = this.playerToRoom.get(playerId);
    if (!roomId) return undefined;
    return this.rooms.get(roomId);
  }

  removeEmptyRooms(): void {
    for (const [roomId, room] of this.rooms) {
      if (room.getPlayerCount() === 0) {
        this.rooms.delete(roomId);
      }
    }
  }
}
