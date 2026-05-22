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
  id: string;
  health: number;
  angle: number;
  ammo: number;
  kills: number;
}

export interface ZombieState extends GameEntity {
  id: number;
  health: number;
  speed: number;
}

export interface BulletState extends GameEntity {
  id: number;
  damage: number;
  ownerId: string;
}

export interface SafeZone {
  x: number;
  y: number;
  radius: number;
  active: boolean;
}

export interface CompressedState {
  t: number;
  p: CompressedPlayer[];
  z: CompressedZombie[];
  b: CompressedBullet[];
  s: number;
  w: number;
  sz: CompressedSafeZone;
}

export interface CompressedSafeZone {
  x: number;
  y: number;
  r: number;
  a: number;
}

export interface CompressedPlayer {
  i: string;
  x: number;
  y: number;
  a: number;
  h: number;
  k: number;
}

export interface CompressedZombie {
  i: number;
  x: number;
  y: number;
  h: number;
}

export interface CompressedBullet {
  i: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface InputState {
  tick: number;
  keys: string[];
  mouseX: number;
  mouseY: number;
  shooting: boolean;
}

export interface GameStats {
  survivors: { playerId: string; nickname: string; kills: number }[];
  totalKills: number;
  wave: number;
  survivalTime: number;
}

export const GAME_CONFIG = {
  MAP_WIDTH: 2000,
  MAP_HEIGHT: 1500,
  PLAYER_SIZE: 24,
  PLAYER_SPEED: 200,
  PLAYER_MAX_HEALTH: 100,
  ZOMBIE_SIZE: 20,
  ZOMBIE_SPEED: 80,
  ZOMBIE_DAMAGE: 10,
  BULLET_SPEED: 600,
  BULLET_DAMAGE: 25,
  BULLET_SIZE: 6,
  MAX_AMMO: 30,
  RELOAD_TIME: 2000,
  TICK_RATE: 30,
  ZOMBIE_SPAWN_INTERVAL: 3000,
  MAX_ZOMBIES: 50,
  SAFE_ZONE_DELAY: 180000,
  SAFE_ZONE_INITIAL_RADIUS: 700,
  SAFE_ZONE_MIN_RADIUS: 100,
  SAFE_ZONE_SHRINK_RATE: 1.5,
  SAFE_ZONE_DAMAGE: 10,
  SAFE_ZONE_DAMAGE_INTERVAL: 1000,
} as const;
