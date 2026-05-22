import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { RoomManager } from '../game/RoomManager.js';
import type { CompressedState, GameStats, InputState } from '../../../shared/types.js';

interface PlayerSession {
  id: string;
  nickname: string;
}

export class SocketServer {
  private io: SocketIOServer;
  private roomManager: RoomManager;
  private players: Map<string, PlayerSession> = new Map();

  constructor(httpServer: HTTPServer) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    });

    this.roomManager = new RoomManager(
      (roomId, state) => this.broadcastRoomState(roomId, state),
      (roomId, stats) => this.broadcastGameEnd(roomId, stats)
    );

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log(`Player connected: ${socket.id}`);

      socket.on('player:join', ({ nickname }: { nickname: string }) => {
        const safeNickname = nickname.slice(0, 20) || `Player_${socket.id.slice(0, 4)}`;
        this.players.set(socket.id, { id: socket.id, nickname: safeNickname });
        socket.emit('player:joined', { playerId: socket.id, nickname: safeNickname });
        this.broadcastRoomList();
      });

      socket.on('room:list', () => {
        socket.emit('room:list', this.roomManager.getRoomsList().map(r => r.toJSON()));
      });

      socket.on('room:create', ({ name, maxPlayers }: { name: string; maxPlayers: number }) => {
        const player = this.players.get(socket.id);
        if (!player) return;

        const currentRoom = this.roomManager.getPlayerRoom(socket.id);
        if (currentRoom) return;

        const room = this.roomManager.createRoom(name, socket.id, player.nickname, maxPlayers || 4);
        socket.join(room.id);
        socket.emit('room:joined', room.toJSON());
        socket.to(room.id).emit('room:playerJoined', room.players.get(socket.id));
        this.broadcastRoomList();
      });

      socket.on('room:join', ({ roomId }: { roomId: string }) => {
        const player = this.players.get(socket.id);
        if (!player) return;

        const currentRoom = this.roomManager.getPlayerRoom(socket.id);
        if (currentRoom) return;

        const room = this.roomManager.joinRoom(roomId, socket.id, player.nickname);
        if (room) {
          socket.join(room.id);
          socket.emit('room:joined', room.toJSON());
          socket.to(room.id).emit('room:playerJoined', room.players.get(socket.id));
          this.broadcastRoomList();
        } else {
          socket.emit('room:joinFailed', { reason: 'Room not available' });
        }
      });

      socket.on('room:leave', () => {
        const room = this.roomManager.getPlayerRoom(socket.id);
        if (room) {
          socket.leave(room.id);
          socket.to(room.id).emit('room:playerLeft', { playerId: socket.id });
          this.roomManager.leaveRoom(socket.id);
          socket.emit('room:left');
          this.broadcastRoomList();
        }
      });

      socket.on('room:ready', ({ ready }: { ready: boolean }) => {
        const room = this.roomManager.getPlayerRoom(socket.id);
        if (room) {
          room.setPlayerReady(socket.id, ready);
          this.io.to(room.id).emit('room:readyUpdate', { playerId: socket.id, ready });
        }
      });

      socket.on('game:start', () => {
        const room = this.roomManager.getPlayerRoom(socket.id);
        if (room && room.hostId === socket.id && room.canStartGame()) {
          room.startGame();
          this.io.to(room.id).emit('game:started', { startTime: Date.now() });
          this.broadcastRoomList();
        }
      });

      socket.on('input:update', (input: InputState) => {
        const room = this.roomManager.getPlayerRoom(socket.id);
        if (room && room.gameState === 'playing') {
          room.setInput(socket.id, input);
        }
      });

      socket.on('disconnect', () => {
        console.log(`Player disconnected: ${socket.id}`);
        const room = this.roomManager.getPlayerRoom(socket.id);
        if (room) {
          socket.to(room.id).emit('room:playerLeft', { playerId: socket.id });
          this.roomManager.leaveRoom(socket.id);
          this.broadcastRoomList();
        }
        this.players.delete(socket.id);
      });
    });
  }

  private broadcastRoomState(roomId: string, state: CompressedState): void {
    this.io.to(roomId).volatile.emit('game:state', state);
  }

  private broadcastGameEnd(roomId: string, stats: GameStats): void {
    this.io.to(roomId).emit('game:ended', { stats });
  }

  private broadcastRoomList(): void {
    const rooms = this.roomManager.getRoomsList().map(r => r.toJSON());
    this.io.emit('room:list', rooms);
  }
}
