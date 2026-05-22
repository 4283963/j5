import * as PIXI from 'pixi.js';
import { GAME_CONFIG } from '@shared/types.js';
import { InterpolationBuffer, type InterpolatedState } from './Interpolation.js';
import { InputManager } from './InputManager.js';
import { PlayerSprite } from './entities/PlayerSprite.js';
import { ZombieSprite } from './entities/ZombieSprite.js';
import { BulletSprite } from './entities/BulletSprite.js';
import type { SocketClient, GameEventReceiver } from '../network/SocketClient.js';
import type { CompressedState, PlayerState } from '@shared/types.js';

export class GameEngine {
  private app: PIXI.Application;
  private canvas: HTMLCanvasElement;
  private socketClient: SocketClient;
  private eventReceiver: GameEventReceiver;
  private interpolationBuffer: InterpolationBuffer;
  private inputManager: InputManager;
  private worldContainer: PIXI.Container;
  private safeZoneContainer: PIXI.Container;
  private safeZoneInner: PIXI.Graphics;
  private safeZoneOuter: PIXI.Graphics;
  private safeZoneBorder: PIXI.Graphics;
  private mapBackground: PIXI.TilingSprite | null = null;
  private players: Map<string, PlayerSprite> = new Map();
  private zombies: Map<number, ZombieSprite> = new Map();
  private bullets: Map<number, BulletSprite> = new Map();
  private localPlayerId: string;
  private playerNicknames: Map<string, string> = new Map();
  private isRunning: boolean = false;
  private animationFrameId: number | null = null;
  private lastInputSendTime: number = 0;
  private onScoreUpdate: ((score: number, wave: number) => void) | null = null;
  private onHealthUpdate: ((health: number) => void) | null = null;
  private onSafeZoneUpdate: ((active: boolean, radius: number) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, socketClient: SocketClient, localPlayerId: string) {
    this.canvas = canvas;
    this.socketClient = socketClient;
    this.eventReceiver = socketClient.getEventReceiver();
    this.localPlayerId = localPlayerId;
    this.interpolationBuffer = new InterpolationBuffer();
    this.inputManager = new InputManager(canvas);

    this.app = new PIXI.Application();
    this.worldContainer = new PIXI.Container();
    this.safeZoneContainer = new PIXI.Container();
    this.safeZoneInner = new PIXI.Graphics();
    this.safeZoneOuter = new PIXI.Graphics();
    this.safeZoneBorder = new PIXI.Graphics();
  }

  async init(): Promise<void> {
    this.app = new PIXI.Application({
      view: this.canvas,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: 0x0f0f1a,
      antialias: false,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    this.createMapBackground();
    this.app.stage.addChild(this.worldContainer);

    this.safeZoneContainer.addChild(this.safeZoneOuter);
    this.safeZoneContainer.addChild(this.safeZoneInner);
    this.safeZoneContainer.addChild(this.safeZoneBorder);
    this.safeZoneContainer.visible = false;
    this.app.stage.addChild(this.safeZoneContainer);

    this.eventReceiver.on<CompressedState>('state', (state: CompressedState) => {
      this.interpolationBuffer.addState(state);
    });

    window.addEventListener('resize', this.handleResize.bind(this));
  }

  private createMapBackground(): void {
    const texture = this.createGridTexture();
    this.mapBackground = new PIXI.TilingSprite(
      texture,
      GAME_CONFIG.MAP_WIDTH,
      GAME_CONFIG.MAP_HEIGHT
    );
    this.worldContainer.addChild(this.mapBackground);

    const border = new PIXI.Graphics();
    border.lineStyle(4, 0xe94560);
    border.drawRect(0, 0, GAME_CONFIG.MAP_WIDTH, GAME_CONFIG.MAP_HEIGHT);
    this.worldContainer.addChild(border);
  }

  private createGridTexture(): PIXI.Texture {
    const graphics = new PIXI.Graphics();
    const gridSize = 40;

    graphics.beginFill(0x1a1a2e);
    graphics.drawRect(0, 0, gridSize * 4, gridSize * 4);
    graphics.endFill();

    graphics.lineStyle(1, 0x2a2a4e, 0.5);
    for (let i = 0; i <= 4; i++) {
      graphics.moveTo(i * gridSize, 0);
      graphics.lineTo(i * gridSize, gridSize * 4);
      graphics.moveTo(0, i * gridSize);
      graphics.lineTo(gridSize * 4, i * gridSize);
    }

    return this.app.renderer.generateTexture(graphics);
  }

  start(playerNicknames: Map<string, string>): void {
    this.playerNicknames = playerNicknames;
    this.isRunning = true;
    this.interpolationBuffer.clear();
    this.players.clear();
    this.zombies.clear();
    this.bullets.clear();
    this.safeZoneContainer.visible = false;
    this.gameLoop();
  }

  stop(): void {
    this.isRunning = false;
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private gameLoop(): void {
    if (!this.isRunning) return;

    this.update();
    this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
  }

  private update(): void {
    const now = Date.now();
    if (now - this.lastInputSendTime > 33) {
      const inputState = this.inputManager.getInputState();
      this.socketClient.sendInput(inputState);
      this.lastInputSendTime = now;
    }

    this.eventReceiver.processEvents();

    const interpolatedState = this.interpolationBuffer.getInterpolatedState();
    if (interpolatedState) {
      this.renderState(interpolatedState);
      this.updateCamera(interpolatedState);
    }
  }

  private renderState(state: InterpolatedState): void {
    for (const [playerId, playerState] of state.players) {
      let playerSprite = this.players.get(playerId);
      if (!playerSprite) {
        const nickname = this.playerNicknames.get(playerId) || playerId;
        const isLocal = playerId === this.localPlayerId;
        playerSprite = new PlayerSprite(playerId, nickname, isLocal);
        this.players.set(playerId, playerSprite);
        this.worldContainer.addChild(playerSprite.getContainer());
      }
      playerSprite.update(playerState);

      if (playerId === this.localPlayerId && this.onHealthUpdate) {
        this.onHealthUpdate(playerState.health);
      }
    }

    for (const [playerId, playerSprite] of this.players) {
      if (!state.players.has(playerId)) {
        this.worldContainer.removeChild(playerSprite.getContainer());
        playerSprite.destroy();
        this.players.delete(playerId);
      }
    }

    for (const [zombieId, zombieState] of state.zombies) {
      let zombieSprite = this.zombies.get(zombieId);
      if (!zombieSprite) {
        zombieSprite = new ZombieSprite(zombieId);
        this.zombies.set(zombieId, zombieSprite);
        this.worldContainer.addChild(zombieSprite.getContainer());
      }
      zombieSprite.update(zombieState);
    }

    for (const [zombieId, zombieSprite] of this.zombies) {
      if (!state.zombies.has(zombieId)) {
        this.worldContainer.removeChild(zombieSprite.getContainer());
        zombieSprite.destroy();
        this.zombies.delete(zombieId);
      }
    }

    for (const [bulletId, bulletState] of state.bullets) {
      let bulletSprite = this.bullets.get(bulletId);
      if (!bulletSprite) {
        bulletSprite = new BulletSprite(bulletId);
        this.bullets.set(bulletId, bulletSprite);
        this.worldContainer.addChild(bulletSprite.getContainer());
      }
      bulletSprite.update(bulletState);
    }

    for (const [bulletId, bulletSprite] of this.bullets) {
      if (!state.bullets.has(bulletId)) {
        this.worldContainer.removeChild(bulletSprite.getContainer());
        bulletSprite.destroy();
        this.bullets.delete(bulletId);
      }
    }

    if (this.onScoreUpdate) {
      this.onScoreUpdate(state.score, state.wave);
    }

    this.renderSafeZone(state);
  }

  private updateCamera(state: InterpolatedState): void {
    const localPlayer = state.players.get(this.localPlayerId);
    if (localPlayer) {
      const targetX = localPlayer.x - this.app.screen.width / 2;
      const targetY = localPlayer.y - this.app.screen.height / 2;

      this.worldContainer.x = -targetX;
      this.worldContainer.y = -targetY;
      this.safeZoneContainer.x = -targetX;
      this.safeZoneContainer.y = -targetY;

      this.inputManager.setCameraOffset(targetX, targetY);
      this.inputManager.setScale(1);
    }
  }

  private renderSafeZone(state: InterpolatedState): void {
    const safeZone = state.safeZone;

    if (this.onSafeZoneUpdate) {
      this.onSafeZoneUpdate(safeZone.active, safeZone.radius);
    }

    if (!safeZone.active) {
      this.safeZoneContainer.visible = false;
      return;
    }

    this.safeZoneContainer.visible = true;

    this.safeZoneOuter.clear();
    this.safeZoneOuter.beginFill(0x1a0a0a, 0.85);
    this.safeZoneOuter.drawRect(0, 0, GAME_CONFIG.MAP_WIDTH, GAME_CONFIG.MAP_HEIGHT);
    this.safeZoneOuter.endFill();
    this.safeZoneOuter.beginHole();
    this.safeZoneOuter.drawCircle(safeZone.x, safeZone.y, safeZone.radius);
    this.safeZoneOuter.endHole();

    this.safeZoneInner.clear();
    this.safeZoneInner.lineStyle(4, 0x00ff88, 0.6);
    this.safeZoneInner.drawCircle(safeZone.x, safeZone.y, safeZone.radius);

    this.safeZoneBorder.clear();
    const pulseScale = 1 + Math.sin(Date.now() / 200) * 0.02;
    this.safeZoneBorder.lineStyle(2, 0x00ff88, 0.3 + Math.sin(Date.now() / 300) * 0.2);
    this.safeZoneBorder.drawCircle(safeZone.x, safeZone.y, safeZone.radius * pulseScale);
  }

  private handleResize(): void {
    this.app.renderer.resize(window.innerWidth, window.innerHeight);
  }

  setOnScoreUpdate(callback: (score: number, wave: number) => void): void {
    this.onScoreUpdate = callback;
  }

  setOnHealthUpdate(callback: (health: number) => void): void {
    this.onHealthUpdate = callback;
  }

  setOnSafeZoneUpdate(callback: (active: boolean, radius: number) => void): void {
    this.onSafeZoneUpdate = callback;
  }

  getLocalPlayerState(): PlayerState | null {
    const state = this.interpolationBuffer.getInterpolatedState();
    if (!state) return null;
    return state.players.get(this.localPlayerId) || null;
  }

  destroy(): void {
    this.stop();
    window.removeEventListener('resize', this.handleResize.bind(this));
    this.app.destroy(true, { children: true, texture: true, baseTexture: true });
  }
}
