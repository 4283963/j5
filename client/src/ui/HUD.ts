export class HUD {
  private container: HTMLDivElement;
  private healthBar: HTMLDivElement;
  private healthText: HTMLDivElement;
  private scoreText: HTMLDivElement;
  private waveText: HTMLDivElement;
  private killsText: HTMLDivElement;
  private safeZoneText: HTMLDivElement;
  private kills: number = 0;

  constructor() {
    this.container = document.createElement('div');
    this.container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      pointer-events: none;
      z-index: 100;
    `;

    this.healthBar = this.createHealthBar();
    this.healthText = this.createHealthText();
    this.scoreText = this.createScoreText();
    this.waveText = this.createWaveText();
    this.killsText = this.createKillsText();
    this.safeZoneText = this.createSafeZoneText();

    this.createCrosshair();
    this.createControlsHint();
  }

  private createHealthBar(): HTMLDivElement {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: absolute;
      top: 20px;
      left: 20px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    `;

    const label = document.createElement('div');
    label.className = 'pixel-font';
    label.textContent = 'HP';
    label.style.cssText = `
      color: #ef4444;
      font-size: 12px;
      text-shadow: 2px 2px 0 #000;
    `;
    wrapper.appendChild(label);

    const barBg = document.createElement('div');
    barBg.style.cssText = `
      width: 200px;
      height: 24px;
      background: rgba(0, 0, 0, 0.7);
      border: 3px solid #1a1a2e;
      position: relative;
      overflow: hidden;
    `;
    wrapper.appendChild(barBg);

    const bar = document.createElement('div');
    bar.style.cssText = `
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, #ef4444 0%, #f87171 100%);
      transition: width 0.2s;
      box-shadow: inset 0 -4px 0 rgba(0,0,0,0.3);
    `;
    barBg.appendChild(bar);

    this.container.appendChild(wrapper);
    return bar;
  }

  private createHealthText(): HTMLDivElement {
    const text = document.createElement('div');
    text.className = 'pixel-font';
    text.textContent = '100/100';
    text.style.cssText = `
      position: absolute;
      top: 42px;
      left: 120px;
      color: #fff;
      font-size: 10px;
      text-shadow: 2px 2px 0 #000;
    `;
    this.container.appendChild(text);
    return text;
  }

  private createScoreText(): HTMLDivElement {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: absolute;
      top: 20px;
      right: 20px;
      text-align: right;
    `;

    const label = document.createElement('div');
    label.className = 'pixel-font';
    label.textContent = 'SCORE';
    label.style.cssText = `
      color: #888;
      font-size: 10px;
      text-shadow: 2px 2px 0 #000;
    `;
    wrapper.appendChild(label);

    const value = document.createElement('div');
    value.className = 'pixel-font';
    value.textContent = '0';
    value.style.cssText = `
      color: #fbbf24;
      font-size: 24px;
      text-shadow: 3px 3px 0 #000;
    `;
    wrapper.appendChild(value);

    this.container.appendChild(wrapper);
    return value;
  }

  private createWaveText(): HTMLDivElement {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: absolute;
      top: 80px;
      right: 20px;
      text-align: right;
    `;

    const label = document.createElement('div');
    label.className = 'pixel-font';
    label.textContent = 'WAVE';
    label.style.cssText = `
      color: #888;
      font-size: 10px;
      text-shadow: 2px 2px 0 #000;
    `;
    wrapper.appendChild(label);

    const value = document.createElement('div');
    value.className = 'pixel-font';
    value.textContent = '1';
    value.style.cssText = `
      color: #e94560;
      font-size: 18px;
      text-shadow: 2px 2px 0 #000;
    `;
    wrapper.appendChild(value);

    this.container.appendChild(wrapper);
    return value;
  }

  private createKillsText(): HTMLDivElement {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: absolute;
      bottom: 20px;
      right: 20px;
      text-align: right;
    `;

    const label = document.createElement('div');
    label.className = 'pixel-font';
    label.textContent = 'KILLS';
    label.style.cssText = `
      color: #888;
      font-size: 10px;
      text-shadow: 2px 2px 0 #000;
    `;
    wrapper.appendChild(label);

    const value = document.createElement('div');
    value.className = 'pixel-font';
    value.textContent = '0';
    value.style.cssText = `
      color: #ef4444;
      font-size: 18px;
      text-shadow: 2px 2px 0 #000;
    `;
    wrapper.appendChild(value);

    this.container.appendChild(wrapper);
    return value;
  }

  private createSafeZoneText(): HTMLDivElement {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      position: absolute;
      top: 130px;
      right: 20px;
      text-align: right;
    `;

    const label = document.createElement('div');
    label.className = 'pixel-font';
    label.textContent = 'SAFE ZONE';
    label.style.cssText = `
      color: #888;
      font-size: 10px;
      text-shadow: 2px 2px 0 #000;
    `;
    wrapper.appendChild(label);

    const value = document.createElement('div');
    value.className = 'pixel-font';
    value.textContent = '等待中...';
    value.style.cssText = `
      color: #666;
      font-size: 14px;
      text-shadow: 2px 2px 0 #000;
    `;
    wrapper.appendChild(value);

    this.container.appendChild(wrapper);
    return value;
  }

  private createCrosshair(): void {
    const crosshair = document.createElement('div');
    crosshair.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 20px;
      height: 20px;
      pointer-events: none;
    `;

    const hLine = document.createElement('div');
    hLine.style.cssText = `
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      height: 2px;
      background: #e94560;
      transform: translateY(-50%);
      box-shadow: 0 0 4px #e94560;
    `;
    crosshair.appendChild(hLine);

    const vLine = document.createElement('div');
    vLine.style.cssText = `
      position: absolute;
      left: 50%;
      top: 0;
      bottom: 0;
      width: 2px;
      background: #e94560;
      transform: translateX(-50%);
      box-shadow: 0 0 4px #e94560;
    `;
    crosshair.appendChild(vLine);

    const dot = document.createElement('div');
    dot.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      width: 4px;
      height: 4px;
      background: #fff;
      border-radius: 50%;
      transform: translate(-50%, -50%);
      box-shadow: 0 0 4px #fff;
    `;
    crosshair.appendChild(dot);

    this.container.appendChild(crosshair);
  }

  private createControlsHint(): void {
    const hint = document.createElement('div');
    hint.className = 'retro-font';
    hint.innerHTML = `
      <div style="color: #666; font-size: 16px;">
        <span style="color: #888;">WASD</span> 移动 | 
        <span style="color: #888;">鼠标</span> 瞄准 | 
        <span style="color: #888;">左键</span> 射击
      </div>
    `;
    hint.style.cssText = `
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      text-align: center;
      pointer-events: none;
    `;
    this.container.appendChild(hint);
  }

  updateHealth(health: number, maxHealth: number = 100): void {
    const percent = Math.max(0, Math.min(100, (health / maxHealth) * 100));
    this.healthBar.style.width = `${percent}%`;
    this.healthText.textContent = `${Math.round(health)}/${maxHealth}`;

    if (percent > 50) {
      this.healthBar.style.background = 'linear-gradient(90deg, #22c55e 0%, #4ade80 100%)';
    } else if (percent > 25) {
      this.healthBar.style.background = 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)';
    } else {
      this.healthBar.style.background = 'linear-gradient(90deg, #dc2626 0%, #ef4444 100%)';
    }
  }

  updateScore(score: number): void {
    this.scoreText.textContent = score.toString();
  }

  updateWave(wave: number): void {
    this.waveText.textContent = wave.toString();
  }

  updateKills(kills: number): void {
    this.kills = kills;
    this.killsText.textContent = kills.toString();
  }

  updateSafeZone(active: boolean, radius: number): void {
    if (!active) {
      this.safeZoneText.textContent = '等待中...';
      this.safeZoneText.style.color = '#666';
    } else {
      this.safeZoneText.textContent = `半径: ${Math.round(radius)}m`;
      this.safeZoneText.style.color = radius < 300 ? '#ef4444' : '#22c55e';
    }
  }

  getElement(): HTMLDivElement {
    return this.container;
  }

  destroy(): void {
    this.container.remove();
  }
}
