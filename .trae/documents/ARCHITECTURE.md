## 1. 架构设计

```mermaid
graph TD
    subgraph Client["客户端 (Browser)"]
        UI["UI 层 (DOM/CSS)<br/>大厅/房间/HUD"]
        Render["渲染层 (Pixi.js)<br/>2D 像素渲染/插值"]
        NetClient["网络层 (Socket.IO Client)<br/>输入发送/状态接收"]
        Interpol["插值管理器<br/>状态缓冲/平滑渲染"]
    end

    subgraph Server["服务器 (Node.js + TypeScript)"]
        NetServer["网络层 (Socket.IO Server)<br/>连接管理/消息路由"]
        GameLoop["游戏循环 (30Hz)<br/>Tick 调度/状态更新"]
        RoomMgr["房间管理器<br/>房间创建/生命周期"]
        Physics["物理/碰撞检测<br/>移动/弹道/碰撞"]
        ZombieAI["丧尸 AI 系统<br/>寻路/追踪/攻击"]
        StateSync["状态同步器<br/>状态压缩/广播"]
    end

    NetClient <-->|"Socket.IO<br/>双向通信"| NetServer
    UI -->|"玩家输入"| NetClient
    NetClient -->|"状态数据"| Interpol
    Interpol -->|"插值后数据"| Render
    NetServer -->|"输入事件"| GameLoop
    GameLoop -->|"更新"| Physics
    GameLoop -->|"更新"| ZombieAI
    GameLoop -->|"房间状态"| StateSync
    StateSync -->|"压缩状态"| NetServer
    RoomMgr -->|"管理"| GameLoop
```

## 2. 技术选型

| 层级 | 技术栈 | 说明 |
|------|--------|------|
| 前端渲染 | Pixi.js v7 | 2D WebGL 渲染引擎，高性能像素渲染 |
| 前端构建 | Vite | 快速开发构建工具 |
| 前端语言 | TypeScript | 类型安全 |
| 后端运行 | Node.js | JavaScript 运行时 |
| 后端语言 | TypeScript | 类型安全 |
| 网络通信 | Socket.IO v4 | 双向实时通信，自动重连 |
| 后端框架 | Express | HTTP 服务器，静态文件服务 |

## 3. 项目结构

```
j5/
├── client/                          # 客户端模块
│   ├── src/
│   │   ├── game/                    # 游戏核心逻辑
│   │   │   ├── GameEngine.ts        # 游戏引擎
│   │   │   ├── Interpolation.ts     # 插值管理器
│   │   │   ├── InputManager.ts      # 输入管理
│   │   │   └── entities/            # 游戏实体
│   │   │       ├── PlayerSprite.ts  # 玩家精灵
│   │   │       ├── ZombieSprite.ts  # 丧尸精灵
│   │   │       └── BulletSprite.ts  # 子弹精灵
│   │   ├── network/                 # 网络层
│   │   │   └── SocketClient.ts      # Socket.IO 客户端
│   │   ├── ui/                      # UI 层
│   │   │   ├── Lobby.ts             # 大厅
│   │   │   ├── Room.ts              # 房间
│   │   │   └── HUD.ts               # 游戏内 HUD
│   │   ├── types/                   # 类型定义
│   │   │   └── shared.ts            # 共享类型
│   │   ├── App.ts                   # 应用入口
│   │   └── main.ts                  # 主入口
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
│
├── server/                          # 服务端模块
│   ├── src/
│   │   ├── game/                    # 游戏核心
│   │   │   ├── GameLoop.ts          # 游戏循环 (30Hz)
│   │   │   ├── Room.ts              # 房间实例
│   │   │   ├── RoomManager.ts       # 房间管理器
│   │   │   ├── Physics.ts           # 物理碰撞
│   │   │   └── ZombieAI.ts          # 丧尸 AI
│   │   ├── network/                 # 网络层
│   │   │   ├── SocketServer.ts      # Socket.IO 服务端
│   │   │   └── Protocol.ts          # 协议定义
│   │   ├── types/                   # 类型定义
│   │   │   └── shared.ts            # 共享类型
│   │   └── index.ts                 # 服务入口
│   ├── package.json
│   └── tsconfig.json
│
└── shared/                          # 共享代码
    └── types.ts                     # 共享类型定义
```

## 4. 网络协议定义

### 4.1 客户端 → 服务器

| 事件名 | 数据结构 | 说明 |
|--------|----------|------|
| `player:join` | `{ nickname: string }` | 玩家加入大厅 |
| `room:create` | `{ name: string, maxPlayers: number }` | 创建房间 |
| `room:join` | `{ roomId: string }` | 加入房间 |
| `room:leave` | `{}` | 离开房间 |
| `room:ready` | `{ ready: boolean }` | 切换准备状态 |
| `game:start` | `{}` | 房主开始游戏 |
| `input:update` | `{ tick: number, keys: string[], mouseX: number, mouseY: number, shooting: boolean }` | 输入状态更新 |

### 4.2 服务器 → 客户端

| 事件名 | 数据结构 | 说明 |
|--------|----------|------|
| `player:joined` | `{ playerId: string, nickname: string }` | 玩家加入成功 |
| `room:list` | `Room[]` | 房间列表更新 |
| `room:joined` | `Room` | 加入房间成功 |
| `room:playerJoined` | `Player` | 有玩家加入房间 |
| `room:playerLeft` | `{ playerId: string }` | 有玩家离开房间 |
| `room:readyUpdate` | `{ playerId: string, ready: boolean }` | 玩家准备状态更新 |
| `game:started` | `{ startTime: number }` | 游戏开始 |
| `game:state` | `CompressedState` | 游戏状态快照 (30Hz) |
| `game:ended` | `{ stats: GameStats }` | 游戏结束 |

## 5. 游戏状态同步

### 5.1 状态压缩格式

为了减少带宽占用，服务器发送压缩后的状态：

```typescript
// 压缩后的游戏状态（每 tick 广播）
interface CompressedState {
  t: number;           // tick 序号
  p: PlayerState[];    // 玩家状态
  z: ZombieState[];    // 丧尸状态
  b: BulletState[];    // 子弹状态
  s: number;           // 分数
  w: number;           // 波次
}

interface PlayerState {
  i: string;           // playerId
  x: number;           // x 坐标 (整数)
  y: number;           // y 坐标 (整数)
  a: number;           // 角度 (0-255 映射 0-360°)
  h: number;           // 血量 (0-100)
}

interface ZombieState {
  i: number;           // zombieId (短ID)
  x: number;
  y: number;
  h: number;           // 血量
}

interface BulletState {
  i: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}
```

### 5.2 客户端插值算法

```typescript
// 客户端维护状态缓冲，取前一帧和当前帧进行线性插值
const INTERPOLATION_DELAY = 100; // ms，约 3 个 tick

class InterpolationBuffer {
  private buffer: { tick: number; state: GameState; timestamp: number }[] = [];
  
  addState(tick: number, state: GameState) {
    this.buffer.push({ tick, state, timestamp: Date.now() });
    // 保留最近 1 秒的状态
    while (this.buffer.length > 30) this.buffer.shift();
  }
  
  getInterpolatedState(): GameState | null {
    const now = Date.now() - INTERPOLATION_DELAY;
    // 找到两个相邻的状态帧进行插值
    // ... 线性插值计算
  }
}
```

## 6. 服务器架构

### 6.1 游戏循环 (30Hz)

```typescript
const TICK_RATE = 30;
const TICK_INTERVAL = 1000 / TICK_RATE; // ~33.33ms

class GameLoop {
  private lastTick = Date.now();
  private tick = 0;

  start() {
    setInterval(() => {
      const now = Date.now();
      const deltaTime = (now - this.lastTick) / 1000;
      this.lastTick = now;
      this.tick++;
      
      // 1. 处理玩家输入
      this.processInput();
      // 2. 更新玩家位置
      this.updatePlayers(deltaTime);
      // 3. 更新丧尸 AI
      this.updateZombies(deltaTime);
      // 4. 更新子弹和碰撞检测
      this.updateBullets(deltaTime);
      // 5. 检查游戏结束条件
      this.checkGameOver();
      // 6. 广播状态给所有客户端
      this.broadcastState();
    }, TICK_INTERVAL);
  }
}
```

### 6.2 房间管理器

```mermaid
graph LR
    A["Socket.IO 连接"] --> B["玩家身份验证"]
    B --> C["加入大厅"]
    C --> D["创建房间"]
    C --> E["加入已有房间"]
    D --> F["房间实例"]
    E --> F["房间实例"]
    F --> G["游戏循环启动"]
    G --> H["状态广播"]
    H --> I["游戏结束/结算"]
```

## 7. 数据模型

### 7.1 核心类型定义

```typescript
// shared/types.ts
export interface Vector2 {
  x: number;
  y: number;
}

export interface Player {
  id: string;
  nickname: string;
  roomId: string | null;
  ready: boolean;
  isHost: boolean;
}

export interface Room {
  id: string;
  name: string;
  hostId: string;
  maxPlayers: number;
  players: Player[];
  gameState: 'waiting' | 'playing' | 'ended';
}

export interface GameEntity {
  id: string | number;
  x: number;
  y: number;
  velocity: Vector2;
}

export interface PlayerState extends GameEntity {
  health: number;
  angle: number;
  ammo: number;
  kills: number;
}

export interface ZombieState extends GameEntity {
  health: number;
  speed: number;
}

export interface BulletState extends GameEntity {
  damage: number;
  ownerId: string;
}
```

## 8. 部署与运行

### 8.1 开发模式

1. **启动服务器**：`cd server && npm install && npm run dev`
2. **启动客户端**：`cd client && npm install && npm run dev`
3. 访问 `http://localhost:5173`

### 8.2 生产构建

1. **构建客户端**：`cd client && npm run build`
2. 服务器自动托管 `client/dist` 静态文件
3. 运行服务器：`cd server && npm start`
