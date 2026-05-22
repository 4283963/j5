import type { InputState } from '@shared/types.js';

export class InputManager {
  private keys: Set<string> = new Set();
  private mouseX: number = 0;
  private mouseY: number = 0;
  private shooting: boolean = false;
  private tick: number = 0;
  private canvas: HTMLCanvasElement;
  private cameraOffset: { x: number; y: number } = { x: 0, y: 0 };
  private scale: number = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key.toLowerCase());
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouseY = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.shooting = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.shooting = false;
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  setCameraOffset(x: number, y: number): void {
    this.cameraOffset = { x, y };
  }

  setScale(scale: number): void {
    this.scale = scale;
  }

  getWorldMousePosition(): { x: number; y: number } {
    return {
      x: (this.mouseX / this.scale) + this.cameraOffset.x,
      y: (this.mouseY / this.scale) + this.cameraOffset.y,
    };
  }

  getInputState(): InputState {
    const mouseWorld = this.getWorldMousePosition();
    return {
      tick: this.tick++,
      keys: Array.from(this.keys),
      mouseX: mouseWorld.x,
      mouseY: mouseWorld.y,
      shooting: this.shooting,
    };
  }

  isKeyPressed(key: string): boolean {
    return this.keys.has(key.toLowerCase());
  }

  reset(): void {
    this.keys.clear();
    this.shooting = false;
  }
}
