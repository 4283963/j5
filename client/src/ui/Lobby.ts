import type { Room, Player, SocketClient } from '../network/SocketClient.js';

export class Lobby {
  private container: HTMLDivElement;
  private socketClient: SocketClient;
  private onJoinRoom: (room: Room) => void;
  private rooms: Room[] = [];

  constructor(socketClient: SocketClient, onJoinRoom: (room: Room) => void) {
    this.socketClient = socketClient;
    this.onJoinRoom = onJoinRoom;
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
      overflow: hidden;
    `;

    this.createBackgroundEffect();
    this.render();
  }

  private createBackgroundEffect(): void {
    const bg = document.createElement('div');
    bg.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-image: 
        radial-gradient(circle at 20% 80%, rgba(233, 69, 96, 0.1) 0%, transparent 50%),
        radial-gradient(circle at 80% 20%, rgba(233, 69, 96, 0.1) 0%, transparent 50%);
      pointer-events: none;
    `;
    this.container.appendChild(bg);

    const grid = document.createElement('div');
    grid.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-image: 
        linear-gradient(rgba(233, 69, 96, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(233, 69, 96, 0.03) 1px, transparent 1px);
      background-size: 40px 40px;
      pointer-events: none;
    `;
    this.container.appendChild(grid);
  }

  private render(): void {
    const title = document.createElement('h1');
    title.className = 'pixel-font';
    title.textContent = 'ZOMBIE SURVIVAL';
    title.style.cssText = `
      font-size: 48px;
      color: #e94560;
      text-shadow: 
        4px 4px 0 #8b2340,
        8px 8px 20px rgba(233, 69, 96, 0.5);
      margin-bottom: 8px;
      letter-spacing: 4px;
      position: relative;
      z-index: 10;
    `;
    this.container.appendChild(title);

    const subtitle = document.createElement('p');
    subtitle.className = 'retro-font';
    subtitle.textContent = '像素丧尸生存射击';
    subtitle.style.cssText = `
      font-size: 24px;
      color: #888;
      margin-bottom: 40px;
      position: relative;
      z-index: 10;
    `;
    this.container.appendChild(subtitle);

    const panel = document.createElement('div');
    panel.className = 'pixel-border';
    panel.style.cssText = `
      background: rgba(26, 26, 46, 0.95);
      padding: 40px;
      min-width: 500px;
      max-width: 800px;
      max-height: 60vh;
      display: flex;
      flex-direction: column;
      gap: 20px;
      position: relative;
      z-index: 10;
    `;
    this.container.appendChild(panel);

    const createSection = this.createRoomSection();
    panel.appendChild(createSection);

    const divider = document.createElement('div');
    divider.style.cssText = `
      height: 2px;
      background: linear-gradient(90deg, transparent, #e94560, transparent);
      margin: 10px 0;
    `;
    panel.appendChild(divider);

    const roomListSection = this.createRoomListSection();
    panel.appendChild(roomListSection);

    const controls = document.createElement('div');
    controls.className = 'retro-font';
    controls.style.cssText = `
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      color: #666;
      font-size: 18px;
      text-align: center;
      z-index: 10;
    `;
    controls.innerHTML = `
      <div>操作说明：WASD移动 | 鼠标瞄准 | 左键射击</div>
    `;
    this.container.appendChild(controls);
  }

  private createRoomSection(): HTMLDivElement {
    const section = document.createElement('div');
    section.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 12px;
    `;

    const label = document.createElement('h2');
    label.className = 'pixel-font';
    label.textContent = '创建房间';
    label.style.cssText = `
      font-size: 16px;
      color: #e94560;
      margin-bottom: 8px;
    `;
    section.appendChild(label);

    const inputRow = document.createElement('div');
    inputRow.style.cssText = `
      display: flex;
      gap: 12px;
      align-items: center;
    `;
    section.appendChild(inputRow);

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'input-field';
    nameInput.placeholder = '输入房间名称...';
    nameInput.maxLength = 20;
    nameInput.style.cssText = `
      flex: 1;
    `;
    inputRow.appendChild(nameInput);

    const maxPlayersSelect = document.createElement('select');
    maxPlayersSelect.className = 'input-field';
    maxPlayersSelect.style.cssText = `
      width: 100px;
    `;
    for (let i = 2; i <= 8; i++) {
      const option = document.createElement('option');
      option.value = i.toString();
      option.textContent = `${i}人`;
      if (i === 4) option.selected = true;
      maxPlayersSelect.appendChild(option);
    }
    inputRow.appendChild(maxPlayersSelect);

    const createBtn = document.createElement('button');
    createBtn.className = 'pixel-btn';
    createBtn.textContent = '创建';
    createBtn.onclick = () => {
      const name = nameInput.value.trim() || `${this.socketClient.getNickname()}的房间`;
      const maxPlayers = parseInt(maxPlayersSelect.value);
      this.socketClient.createRoom(name, maxPlayers);
    };
    inputRow.appendChild(createBtn);

    return section;
  }

  private createRoomListSection(): HTMLDivElement {
    const section = document.createElement('div');
    section.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 12px;
      flex: 1;
      min-height: 0;
    `;

    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;
    section.appendChild(header);

    const label = document.createElement('h2');
    label.className = 'pixel-font';
    label.textContent = '房间列表';
    label.style.cssText = `
      font-size: 16px;
      color: #e94560;
    `;
    header.appendChild(label);

    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'retro-font';
    refreshBtn.textContent = '🔄 刷新';
    refreshBtn.style.cssText = `
      background: none;
      border: none;
      color: #888;
      cursor: pointer;
      font-size: 18px;
      padding: 4px 8px;
    `;
    refreshBtn.onclick = () => this.socketClient.requestRoomList();
    header.appendChild(refreshBtn);

    const roomList = document.createElement('div');
    roomList.id = 'room-list';
    roomList.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 8px;
      overflow-y: auto;
      flex: 1;
      min-height: 200px;
      padding-right: 8px;
    `;
    section.appendChild(roomList);

    this.socketClient.onRoomList((rooms: Room[]) => {
      this.rooms = rooms;
      this.updateRoomList(roomList);
    });

    this.socketClient.requestRoomList();

    return section;
  }

  private updateRoomList(container: HTMLDivElement): void {
    container.innerHTML = '';

    if (this.rooms.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'retro-font';
      empty.textContent = '暂无房间，创建一个吧！';
      empty.style.cssText = `
        color: #666;
        text-align: center;
        padding: 40px;
        font-size: 20px;
      `;
      container.appendChild(empty);
      return;
    }

    for (const room of this.rooms) {
      const roomCard = document.createElement('div');
      roomCard.style.cssText = `
        background: rgba(42, 42, 78, 0.5);
        border: 2px solid #3a3a5e;
        padding: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        transition: all 0.2s;
        cursor: pointer;
      `;
      roomCard.onmouseenter = () => {
        roomCard.style.borderColor = '#e94560';
        roomCard.style.background = 'rgba(233, 69, 96, 0.1)';
      };
      roomCard.onmouseleave = () => {
        roomCard.style.borderColor = '#3a3a5e';
        roomCard.style.background = 'rgba(42, 42, 78, 0.5)';
      };
      roomCard.onclick = () => {
        this.socketClient.joinRoom(room.id);
      };

      const info = document.createElement('div');
      info.style.cssText = `
        display: flex;
        flex-direction: column;
        gap: 4px;
      `;

      const roomName = document.createElement('div');
      roomName.className = 'retro-font';
      roomName.textContent = room.name;
      roomName.style.cssText = `
        color: #fff;
        font-size: 22px;
      `;
      info.appendChild(roomName);

      const roomMeta = document.createElement('div');
      roomMeta.className = 'retro-font';
      roomMeta.innerHTML = `
        <span style="color: #888;">👥 ${room.players.length}/${room.maxPlayers}</span>
        <span style="color: #666; margin-left: 16px;">房主: ${room.players.find((p: Player) => p.id === room.hostId)?.nickname || '未知'}</span>
      `;
      info.appendChild(roomMeta);

      const joinBtn = document.createElement('button');
      joinBtn.className = 'pixel-btn';
      joinBtn.textContent = '加入';
      joinBtn.style.cssText = `
        font-size: 10px;
        padding: 8px 16px;
      `;
      joinBtn.onclick = (e) => {
        e.stopPropagation();
        this.socketClient.joinRoom(room.id);
      };

      roomCard.appendChild(info);
      roomCard.appendChild(joinBtn);
      container.appendChild(roomCard);
    }
  }

  getElement(): HTMLDivElement {
    return this.container;
  }

  destroy(): void {
    this.container.remove();
  }
}
