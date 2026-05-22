import { SocketClient } from './network/SocketClient.js';
import { GameEngine } from './game/GameEngine.js';
import { Lobby } from './ui/Lobby.js';
import { RoomView } from './ui/RoomView.js';
import { HUD } from './ui/HUD.js';
import { GameOver } from './ui/GameOver.js';
import type { Room, GameStats } from './network/SocketClient.js';

type GameState = 'login' | 'lobby' | 'room' | 'playing' | 'gameover';

export class App {
  private container: HTMLElement;
  private socketClient: SocketClient;
  private gameEngine: GameEngine | null = null;
  private lobby: Lobby | null = null;
  private roomView: RoomView | null = null;
  private hud: HUD | null = null;
  private gameOver: GameOver | null = null;
  private gameState: GameState = 'login';
  private currentRoom: Room | null = null;
  private playerNickname: string = '';

  constructor(container: HTMLElement) {
    this.container = container;
    this.socketClient = new SocketClient();
    this.showLoginScreen();
  }

  private showLoginScreen(): void {
    this.clearContainer();

    const loginWrapper = document.createElement('div');
    loginWrapper.style.cssText = `
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%);
      position: relative;
      overflow: hidden;
    `;

    const bg = document.createElement('div');
    bg.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-image: 
        radial-gradient(circle at 20% 80%, rgba(233, 69, 96, 0.15) 0%, transparent 50%),
        radial-gradient(circle at 80% 20%, rgba(233, 69, 96, 0.15) 0%, transparent 50%);
      pointer-events: none;
    `;
    loginWrapper.appendChild(bg);

    const title = document.createElement('h1');
    title.className = 'pixel-font';
    title.textContent = 'ZOMBIE SURVIVAL';
    title.style.cssText = `
      font-size: 56px;
      color: #e94560;
      text-shadow: 
        4px 4px 0 #8b2340,
        8px 8px 30px rgba(233, 69, 96, 0.6);
      margin-bottom: 10px;
      letter-spacing: 4px;
      position: relative;
      z-index: 10;
      animation: titlePulse 3s ease-in-out infinite;
    `;
    loginWrapper.appendChild(title);

    const subtitle = document.createElement('p');
    subtitle.className = 'retro-font';
    subtitle.textContent = '像素丧尸生存射击';
    subtitle.style.cssText = `
      font-size: 28px;
      color: #888;
      margin-bottom: 50px;
      position: relative;
      z-index: 10;
    `;
    loginWrapper.appendChild(subtitle);

    const panel = document.createElement('div');
    panel.className = 'pixel-border';
    panel.style.cssText = `
      background: rgba(26, 26, 46, 0.95);
      padding: 40px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      position: relative;
      z-index: 10;
    `;
    loginWrapper.appendChild(panel);

    const label = document.createElement('label');
    label.className = 'pixel-font';
    label.textContent = '输入你的昵称';
    label.style.cssText = `
      color: #e94560;
      font-size: 14px;
      text-align: center;
    `;
    panel.appendChild(label);

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'input-field';
    input.placeholder = '幸存者...';
    input.maxLength = 15;
    input.style.cssText = `
      min-width: 300px;
      text-align: center;
      font-size: 24px;
    `;
    panel.appendChild(input);

    const startBtn = document.createElement('button');
    startBtn.className = 'pixel-btn';
    startBtn.textContent = '进入游戏';
    startBtn.style.cssText = `
      font-size: 14px;
      padding: 16px 32px;
    `;

    const enterGame = () => {
      const nickname = input.value.trim() || `幸存者_${Math.floor(Math.random() * 1000)}`;
      this.playerNickname = nickname;
      this.socketClient.join(nickname);
      this.gameState = 'lobby';
      this.showLobby();
    };

    startBtn.onclick = enterGame;
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') enterGame();
    });
    panel.appendChild(startBtn);

    const style = document.createElement('style');
    style.textContent = `
      @keyframes titlePulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.02); }
      }
    `;
    loginWrapper.appendChild(style);

    this.container.appendChild(loginWrapper);

    setTimeout(() => input.focus(), 100);
  }

  private showLobby(): void {
    this.clearContainer();

    this.lobby = new Lobby(this.socketClient, (room: Room) => {
      this.currentRoom = room;
      this.gameState = 'room';
      this.showRoom();
    });

    this.socketClient.onRoomJoined((room: Room) => {
      this.currentRoom = room;
      this.gameState = 'room';
      this.showRoom();
    });

    this.container.appendChild(this.lobby.getElement());
  }

  private showRoom(): void {
    this.clearContainer();

    if (!this.currentRoom) return;

    this.roomView = new RoomView(
      this.socketClient,
      this.currentRoom,
      () => this.startGame(),
      () => {
        this.gameState = 'lobby';
        this.showLobby();
      }
    );

    this.socketClient.onGameStarted(() => {
      this.gameState = 'playing';
      this.showGame();
    });

    this.container.appendChild(this.roomView.getElement());
  }

  private async showGame(): Promise<void> {
    this.clearContainer();

    const canvas = document.createElement('canvas');
    canvas.id = 'game-canvas';
    canvas.style.cssText = `
      display: block;
      width: 100%;
      height: 100%;
      cursor: none;
    `;
    this.container.appendChild(canvas);

    this.hud = new HUD();
    this.container.appendChild(this.hud.getElement());

    const playerId = this.socketClient.getPlayerId();
    this.gameEngine = new GameEngine(canvas, this.socketClient, playerId);
    await this.gameEngine.init();

    this.gameEngine.setOnScoreUpdate((score: number, wave: number) => {
      if (this.hud) {
        this.hud.updateScore(score);
        this.hud.updateWave(wave);
      }
    });

    this.gameEngine.setOnHealthUpdate((health: number) => {
      if (this.hud) {
        this.hud.updateHealth(health);
      }
    });

    this.gameEngine.setOnSafeZoneUpdate((active: boolean, radius: number) => {
      if (this.hud) {
        this.hud.updateSafeZone(active, radius);
      }
    });

    this.socketClient.onGameEnded((stats: GameStats) => {
      this.gameState = 'gameover';
      this.showGameOver(stats);
    });

    const playerNicknames = new Map<string, string>();
    if (this.currentRoom) {
      for (const p of this.currentRoom.players) {
        playerNicknames.set(p.id, p.nickname);
      }
    }

    this.gameEngine.start(playerNicknames);
  }

  private showGameOver(stats: GameStats): void {
    if (this.gameEngine) {
      this.gameEngine.stop();
    }
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }

    this.gameOver = new GameOver(
      stats,
      () => {
        this.gameState = 'room';
        this.showRoom();
      },
      () => {
        this.gameState = 'lobby';
        this.socketClient.leaveRoom();
        this.showLobby();
      }
    );

    this.container.appendChild(this.gameOver.getElement());
  }

  private startGame(): void {
    this.gameState = 'playing';
    this.showGame();
  }

  private clearContainer(): void {
    if (this.lobby) {
      this.lobby.destroy();
      this.lobby = null;
    }
    if (this.roomView) {
      this.roomView.destroy();
      this.roomView = null;
    }
    if (this.hud) {
      this.hud.destroy();
      this.hud = null;
    }
    if (this.gameOver) {
      this.gameOver.destroy();
      this.gameOver = null;
    }
    if (this.gameEngine) {
      this.gameEngine.destroy();
      this.gameEngine = null;
    }
    this.container.innerHTML = '';
  }
}
