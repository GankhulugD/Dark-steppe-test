import type { T } from '@/data/lore';
export type V3 = [number, number, number];
export type Surface = 'snow' | 'wood' | 'stone';

export interface Box { p: V3; s: V3; tex?: string; rep?: [number, number]; color?: number; emissive?: number; collide?: boolean; rotY?: number; id?: string; sign?: string; show?: () => boolean; model?: string }
export interface LightDef { p: V3; color: number; i: number; d: number; kind?: 'static' | 'house' | 'stove' | 'bulb' | 'window' | 'flicker' | 'candle' | 'gen' | 'ncandle' }
export interface DoorDef { id: string; p: [number, number]; to: string; spawn: string; label?: T | (() => T); lock?: () => T | null; onUse?: () => boolean }
export interface Inter {
  id: string; p: V3; r?: number; item?: string;
  label: () => T | string | null; act: () => void; show?: () => boolean;
  needs?: () => [string, number][] | null;
}
export interface Npc { id: string; kind: 'mom' | 'oldman' | 'bilguun' | 'nomin' | 'girl' | 'bilguun_bed' | 'nomin_bed'; p: V3; yaw?: number; face?: boolean; near?: number }
export interface RoomDef {
  id: string; name: T; size: [number, number]; h: number; outdoor: boolean;
  floor: string; wall?: string; ceil?: string; surface: Surface;
  fog: number; fogNight?: number; bg?: number; ambient: number; ambientI: number;
  boxes: Box[]; lights: LightDef[]; doors: DoorDef[]; spawns: Record<string, [number, number, number]>;
  inters: Inter[]; npcs?: () => Npc[];
  edge?: 'fence' | 'trees' | 'none'; scatter?: { n: number; seed: number; avoid: [number, number, number][]; ring?: boolean; pathX?: number };
  temp: () => number; lit?: () => boolean; watcher?: [number, number]; snow?: boolean; wind?: number;
  windows?: { p: V3; n: [number, number] }[];
}
