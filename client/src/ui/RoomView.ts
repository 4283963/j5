import type { Room, Player, SocketClient } from '../network/SocketClient.js';

export class RoomView {
  private container: HTMLDivElement;
  private socketClient: SocketClient;
  private room: Room;
  private onStartGame: () => void;
  private onLeaveRoom: () => void;
  private playerListContainer: HTMLDivElement | null = null;
  private isReady: boolean = false;

  constructor(
    socketClient: SocketClient,
    room: Room,
    onStartGame: () => void,
    onLeaveRoom: () => void
  ) {
    this.socketClient = socketClient;
    this.room = room;
    this.onStartGame = onStartGame;
    this.onLeaveRoom = onLeaveRoom;
    this.container = document.createElement('div');
    this.container.style.cssText = `
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%);
      position: relative;
    `;

    this.render();
    this.setupSocketListeners();
  }

  private setupSocketListeners(): void {
    this.socketClient.onPlayerJoined((player: Player) => {
      this.room.players.push(player);
      this.updatePlayerList();
    });

    this.socketClient.onPlayerLeft((playerId: string) => {
      this.room.players = this.room.players.filter((p: Player) => p.id !== playerId);
      if (playerId === this.room.hostId && this.room.players.length > 0) {
        this.room.hostId = this.room.players[0].id;
        this.room.players[0].isHost = true;
      }
      this.updatePlayerList();
    });

    this.socketClient.onReadyUpdate((playerId: string, ready: boolean) => {
      const player = this.room.players.find((p: Player) => p.id === playerId);
      if (player) player.ready = ready;
      this.updatePlayerList();
    });
  }

  private render(): void {
    const title = document.createElement('h1');
    title.className = 'pixel-font';
    title.textContent = this.room.name;
    title.style.cssText = `
      font-size: 32px;
      color: #e94560;
      margin-bottom: 30px;
      text-shadow: 3px 3px 0 #8b2340;
      letter-spacing: 2px;
    `;
    this.container.appendChild(title);

    const panel = document.createElement('div');
    panel.className = 'pixel-border';
    panel.style.cssText = `
      background: rgba(26, 26, 46, 0.95);
      padding: 30px;
      min-width: 450px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    `;
    this.container.appendChild(panel);

    const roomInfo = document.createElement('div');
    roomInfo.className = 'retro-font';
    roomInfo.style.cssText = `
      display: flex;
      justify-content: space-between;
      color: #888;
      font-size: 20px;
    `;
    roomInfo.innerHTML = `
      <span>👥 ${this.room.players.length}/${this.room.maxPlayers} 玩家</span>
      <span>房主: ${this.room.players.find((p: Player) => p.id === this.room.hostId)?.nickname || '未知'}</span>
    `;
    panel.appendChild(roomInfo);

    this.playerListContainer = document.createElement('div');
    this.playerListContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-height: 200px;
    `;
    panel.appendChild(this.playerListContainer);
    this.updatePlayerList();

    const buttonRow = document.createElement('div');
    buttonRow.style.cssText = `
      display: flex;
      gap: 12px;
      margin-top: 10px;
    `;
    panel.appendChild(buttonRow);

    const leaveBtn = document.createElement('button');
    leaveBtn.className = 'pixel-btn';
    leaveBtn.textContent = '离开房间';
    leaveBtn.style.cssText = `
      flex: 1;
      background: linear-gradient(180deg, #4b5563 0%, #374151 100%);
      box-shadow: 0 4px 0 #1f2937, 0 6px 10px rgba(0,0,0,0.4);
    `;
    leaveBtn.onclick = () => {
      this.socketClient.leaveRoom();
      this.onLeaveRoom();
    };
    buttonRow.appendChild(leaveBtn);

    const localPlayer = this.room.players.find((p: Player) => p.id === this.socketClient.getPlayerId());
    const isHost = localPlayer?.isHost || false;

    if (isHost) {
      const startBtn = document.createElement('button');
      startBtn.className = 'pixel-btn';
      startBtn.textContent = '开始游戏';
      startBtn.style.cssText = `flex: 2;`;
      startBtn.onclick = () => {
        this.socketClient.startGame();
        this.onStartGame();
      };
      buttonRow.appendChild(startBtn);
    } else {
      const readyBtn = document.createElement('button');
      readyBtn.className = 'pixel-btn';
      readyBtn.textContent = this.isReady ? '取消准备' : '准备';
      readyBtn.style.cssText = `flex: 2;`;
      readyBtn.onclick = () => {
        this.isReady = !this.isReady;
        this.socketClient.setReady(this.isReady);
        readyBtn.textContent = this.isReady ? '取消准备' : '准备';
        if (this.isReady) {
          readyBtn.style.background = 'linear-gradient(180deg, #4ade80 0%, #22c55e 100%)';
          readyBtn.style.boxShadow = '0 4px 0 #15803d, 0 6px 10px rgba(0,0,0,0.4)';
        } else {
          readyBtn.style.background = '';
          readyBtn.style.boxShadow = '';
        }
      };
      buttonRow.appendChild(readyBtn);
    }
  }

  private updatePlayerList(): void {
    if (!this.playerListContainer) return;

    this.playerListContainer.innerHTML = '';

    for (const player of this.room.players) {
      const playerCard = document.createElement('div');
      playerCard.style.cssText = `
        background: rgba(42, 42, 78, 0.5);
        border: 2px solid ${player.ready ? '#4ade80' : '#3a3a5e'};
        padding: 12px 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        transition: all 0.2s;
      `;

      const playerInfo = document.createElement('div');
      playerInfo.style.cssText = `
        display: flex;
        align-items: center;
        gap: 12px;
      `;

      const crown = document.createElement('span');
      crown.textContent = player.isHost ? '👑' : '';
      crown.style.cssText = `font-size: 20px;`;
      playerInfo.appendChild(crown);

      const name = document.createElement('span');
      name.className = 'retro-font';
      name.textContent = player.nickname;
      name.style.cssText = `
        color: #fff;
        font-size: 22px;
      `;
      playerInfo.appendChild(name);

      const isLocal = player.id === this.socketClient.getPlayerId();
      if (isLocal) {
        const youLabel = document.createElement('span');
        youLabel.className = 'retro-font';
        youLabel.textContent = '(你)';
        youLabel.style.cssText = `
          color: #4ade80;
          font-size: 18px;
        `;
        playerInfo.appendChild(youLabel);
      }

      const status = document.createElement('span');
      status.className = 'retro-font';
      status.textContent = player.ready ? '✅ 已准备' : '⏳ 未准备';
      status.style.cssText = `
        color: ${player.ready ? '#4ade80' : '#888'};
        font-size: 18px;
      `;

      playerCard.appendChild(playerInfo);
      playerCard.appendChild(status);
      this.playerListContainer.appendChild(playerCard);
    }
  }

  getElement(): HTMLDivElement {
    return this.container;
  }

  destroy(): void {
    this.container.remove();
  }
}
