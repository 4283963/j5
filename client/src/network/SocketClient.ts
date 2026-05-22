import { io, Socket } from 'socket.io-client';
import type {
  Room, Player, CompressedState, InputState, GameStats
} from '@shared/types.js';
import { GameEventReceiver } from './GameEventReceiver.js';

export type { Room, Player, CompressedState, InputState, GameStats };
export { GameEventReceiver };

export class SocketClient {
  private socket: Socket;
  private playerId: string = '';
  private nickname: string = '';
  private currentRoom: Room | null = null;
  private eventReceiver: GameEventReceiver;

  private onRoomListCallback: ((rooms: Room[]) => void) | null = null;
  private onRoomJoinedCallback: ((room: Room) => void) | null = null;
  private onPlayerJoinedCallback: ((player: Player) => void) | null = null;
  private onPlayerLeftCallback: ((playerId: string) => void) | null = null;
  private onReadyUpdateCallback: ((playerId: string, ready: boolean) => void) | null = null;
  private onGameStartedCallback: ((startTime: number) => void) | null = null;
  private onGameStateCallback: ((state: CompressedState) => void) | null = null;
  private onGameEndedCallback: ((stats: GameStats) => void) | null = null;

  constructor() {
    this.socket = io({
      transports: ['websocket', 'polling'],
    });

    this.eventReceiver = new GameEventReceiver();
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.socket.on('connect', () => {
      console.log('Connected to server:', this.socket.id);
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });

    this.socket.on('player:joined', ({ playerId, nickname }: { playerId: string; nickname: string }) => {
      this.playerId = playerId;
      this.nickname = nickname;
    });

    this.socket.on('room:list', (rooms: Room[]) => {
      if (this.onRoomListCallback) {
        this.onRoomListCallback(rooms);
      }
    });

    this.socket.on('room:joined', (room: Room) => {
      this.currentRoom = room;
      if (this.onRoomJoinedCallback) {
        this.onRoomJoinedCallback(room);
      }
    });

    this.socket.on('room:playerJoined', (player: Player) => {
      if (this.currentRoom) {
        this.currentRoom.players.push(player);
      }
      if (this.onPlayerJoinedCallback) {
        this.onPlayerJoinedCallback(player);
      }
    });

    this.socket.on('room:playerLeft', ({ playerId }: { playerId: string }) => {
      if (this.currentRoom) {
        this.currentRoom.players = this.currentRoom.players.filter(p => p.id !== playerId);
      }
      if (this.onPlayerLeftCallback) {
        this.onPlayerLeftCallback(playerId);
      }
    });

    this.socket.on('room:readyUpdate', ({ playerId, ready }: { playerId: string; ready: boolean }) => {
      if (this.currentRoom) {
        const player = this.currentRoom.players.find(p => p.id === playerId);
        if (player) player.ready = ready;
      }
      if (this.onReadyUpdateCallback) {
        this.onReadyUpdateCallback(playerId, ready);
      }
    });

    this.socket.on('game:started', ({ startTime }: { startTime: number }) => {
      if (this.onGameStartedCallback) {
        this.onGameStartedCallback(startTime);
      }
    });

    this.socket.on('game:state', (state: CompressedState) => {
      this.eventReceiver.receiveState(state);
      if (this.onGameStateCallback) {
        this.onGameStateCallback(state);
      }
    });

    this.socket.on('game:ended', ({ stats }: { stats: GameStats }) => {
      if (this.onGameEndedCallback) {
        this.onGameEndedCallback(stats);
      }
    });
  }

  join(nickname: string): void {
    this.socket.emit('player:join', { nickname });
  }

  createRoom(name: string, maxPlayers: number = 4): void {
    this.socket.emit('room:create', { name, maxPlayers });
  }

  joinRoom(roomId: string): void {
    this.socket.emit('room:join', { roomId });
  }

  leaveRoom(): void {
    this.socket.emit('room:leave');
    this.currentRoom = null;
  }

  setReady(ready: boolean): void {
    this.socket.emit('room:ready', { ready });
  }

  startGame(): void {
    this.socket.emit('game:start');
  }

  sendInput(input: InputState): void {
    this.socket.emit('input:update', input);
  }

  requestRoomList(): void {
    this.socket.emit('room:list');
  }

  getPlayerId(): string {
    return this.playerId;
  }

  getNickname(): string {
    return this.nickname;
  }

  getCurrentRoom(): Room | null {
    return this.currentRoom;
  }

  onRoomList(callback: (rooms: Room[]) => void): void {
    this.onRoomListCallback = callback;
  }

  onRoomJoined(callback: (room: Room) => void): void {
    this.onRoomJoinedCallback = callback;
  }

  onPlayerJoined(callback: (player: Player) => void): void {
    this.onPlayerJoinedCallback = callback;
  }

  onPlayerLeft(callback: (playerId: string) => void): void {
    this.onPlayerLeftCallback = callback;
  }

  onReadyUpdate(callback: (playerId: string, ready: boolean) => void): void {
    this.onReadyUpdateCallback = callback;
  }

  onGameStarted(callback: (startTime: number) => void): void {
    this.onGameStartedCallback = callback;
  }

  onGameState(callback: (state: CompressedState) => void): void {
    this.onGameStateCallback = callback;
  }

  onGameEnded(callback: (stats: GameStats) => void): void {
    this.onGameEndedCallback = callback;
  }

  getEventReceiver(): GameEventReceiver {
    return this.eventReceiver;
  }

  disconnect(): void {
    this.eventReceiver.destroy();
    this.socket.disconnect();
  }
}
