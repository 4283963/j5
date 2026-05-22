import type { GameStats } from '@shared/types.js';

export class GameOver {
  private container: HTMLDivElement;
  private onRestart: () => void;
  private onBackToLobby: () => void;

  constructor(
    stats: GameStats,
    onRestart: () => void,
    onBackToLobby: () => void
  ) {
    this.onRestart = onRestart;
    this.onBackToLobby = onBackToLobby;
    this.container = document.createElement('div');
    this.container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.9);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      animation: fadeIn 0.5s ease-out;
    `;

    this.render(stats);
  }

  private render(stats: GameStats): void {
    const title = document.createElement('h1');
    title.className = 'pixel-font';
    title.textContent = 'GAME OVER';
    title.style.cssText = `
      font-size: 64px;
      color: #e94560;
      text-shadow: 
        4px 4px 0 #8b2340,
        8px 8px 30px rgba(233, 69, 96, 0.8);
      margin-bottom: 10px;
      letter-spacing: 4px;
      animation: pulse 2s infinite;
    `;
    this.container.appendChild(title);

    const subtitle = document.createElement('p');
    subtitle.className = 'retro-font';
    subtitle.textContent = '你们都被感染了...';
    subtitle.style.cssText = `
      font-size: 28px;
      color: #888;
      margin-bottom: 40px;
    `;
    this.container.appendChild(subtitle);

    const panel = document.createElement('div');
    panel.className = 'pixel-border';
    panel.style.cssText = `
      background: rgba(26, 26, 46, 0.95);
      padding: 40px;
      min-width: 500px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    `;
    this.container.appendChild(panel);

    const statsGrid = document.createElement('div');
    statsGrid.style.cssText = `
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 20px;
      margin-bottom: 20px;
    `;
    panel.appendChild(statsGrid);

    this.addStatCard(statsGrid, '存活时间', `${Math.floor(stats.survivalTime)}秒`, '#4ade80');
    this.addStatCard(statsGrid, '总击杀', Math.floor(stats.totalKills).toString(), '#ef4444');
    this.addStatCard(statsGrid, '到达波次', stats.wave.toString(), '#fbbf24');

    const rankingTitle = document.createElement('h3');
    rankingTitle.className = 'pixel-font';
    rankingTitle.textContent = '击杀排行';
    rankingTitle.style.cssText = `
      font-size: 14px;
      color: #e94560;
      margin-bottom: 12px;
    `;
    panel.appendChild(rankingTitle);

    const rankingList = document.createElement('div');
    rankingList.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 200px;
      overflow-y: auto;
    `;
    panel.appendChild(rankingList);

    const sortedPlayers = [...stats.survivors].sort((a, b) => b.kills - a.kills);
    for (let i = 0; i < sortedPlayers.length; i++) {
      const player = sortedPlayers[i];
      const row = document.createElement('div');
      row.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 16px;
        background: rgba(42, 42, 78, 0.5);
        border-left: 4px solid ${i === 0 ? '#fbbf24' : i === 1 ? '#9ca3af' : '#78716c'};
      `;

      const playerInfo = document.createElement('div');
      playerInfo.style.cssText = `
        display: flex;
        align-items: center;
        gap: 12px;
      `;

      const rank = document.createElement('span');
      rank.className = 'pixel-font';
      rank.textContent = `#${i + 1}`;
      rank.style.cssText = `
        color: ${i === 0 ? '#fbbf24' : i === 1 ? '#9ca3af' : '#78716c'};
        font-size: 12px;
        width: 40px;
      `;
      playerInfo.appendChild(rank);

      const name = document.createElement('span');
      name.className = 'retro-font';
      name.textContent = player.nickname;
      name.style.cssText = `
        color: #fff;
        font-size: 20px;
      `;
      playerInfo.appendChild(name);

      const kills = document.createElement('span');
      kills.className = 'retro-font';
      kills.textContent = `${player.kills} 击杀`;
      kills.style.cssText = `
        color: #ef4444;
        font-size: 20px;
      `;

      row.appendChild(playerInfo);
      row.appendChild(kills);
      rankingList.appendChild(row);
    }

    const buttonRow = document.createElement('div');
    buttonRow.style.cssText = `
      display: flex;
      gap: 12px;
      margin-top: 20px;
    `;
    panel.appendChild(buttonRow);

    const backBtn = document.createElement('button');
    backBtn.className = 'pixel-btn';
    backBtn.textContent = '返回大厅';
    backBtn.style.cssText = `
      flex: 1;
      background: linear-gradient(180deg, #4b5563 0%, #374151 100%);
      box-shadow: 0 4px 0 #1f2937, 0 6px 10px rgba(0,0,0,0.4);
    `;
    backBtn.onclick = this.onBackToLobby;
    buttonRow.appendChild(backBtn);

    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.02); }
      }
    `;
    this.container.appendChild(style);
  }

  private addStatCard(container: HTMLDivElement, label: string, value: string, color: string): void {
    const card = document.createElement('div');
    card.style.cssText = `
      text-align: center;
      padding: 16px;
      background: rgba(42, 42, 78, 0.5);
      border: 2px solid #3a3a5e;
    `;

    const labelEl = document.createElement('div');
    labelEl.className = 'pixel-font';
    labelEl.textContent = label;
    labelEl.style.cssText = `
      color: #888;
      font-size: 10px;
      margin-bottom: 8px;
    `;
    card.appendChild(labelEl);

    const valueEl = document.createElement('div');
    valueEl.className = 'pixel-font';
    valueEl.textContent = value;
    valueEl.style.cssText = `
      color: ${color};
      font-size: 24px;
    `;
    card.appendChild(valueEl);

    container.appendChild(card);
  }

  getElement(): HTMLDivElement {
    return this.container;
  }

  destroy(): void {
    this.container.remove();
  }
}
