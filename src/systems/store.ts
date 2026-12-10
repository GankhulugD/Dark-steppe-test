import { create } from 'zustand';
import type { Lang, T } from '@/data/lore';

export interface Stats { health: number; temp: number; hunger: number; energy: number; sanity: number; battery: number }
export interface Kid { warmth: number; calm: number; lost: boolean; crisis: number; cd: number }
export interface Choice { text: T; run?: () => void; disabled?: boolean; note?: T }
export interface Line { who?: string; text: T; choices?: Choice[]; run?: () => void }
export interface Dialogue { lines: Line[]; idx: number; onEnd?: () => void }
export interface Feed { id: number; item: string; n: number }
export interface Toast { id: number; text: string; kind: 'info' | 'item' | 'voice' | 'warn' | 'task' }
export type Panel = null | 'bag' | 'pause' | 'keypad' | 'lock';
export type Scene = 'title' | 'intro' | 'play' | 'ending' | 'dead';
export interface Settings { lang: Lang; sens: number; pixel: number; volume: number }

export interface TaskState { id: string; done: boolean; t: number; failed?: boolean }
export type MiniKind = 'wires' | 'chop' | 'match' | 'fan' | 'tune' | 'hammer' | 'lullaby' | 'breath' | 'ice' | 'search';
export interface MiniState {
  kind: MiniKind; title: T; cancellable: boolean; n?: number; loot?: [string, number][]; msg?: T;
  secret?: { freq: number; msg: T; onHear: () => void };
  onWin?: () => void; onLose?: () => void; onCancel?: () => void;
}
export interface PromptNeed { id: string; have: number; need: number }
export interface Prompt { text: string; needs: PromptNeed[]; task: 0 | 1 | 2 }

export interface Snapshot {
  chapter: number; inv: Record<string, number>; clues: string[]; deductions: string[];
  flags: Record<string, number | boolean | string>; kids: Kid[]; stats: Stats; day: number;
}

export interface GameState {
  scene: Scene; settings: Settings;
  chapter: number; obj: string; room: string; chapterCard: number;
  stats: Stats; time: number; day: number; timeScale: number;
  inv: Record<string, number>; clues: string[]; deductions: string[];
  flags: Record<string, number | boolean | string>;
  mom: boolean; kids: Kid[]; fuel: number; power: boolean; flashlight: boolean;
  tasks: TaskState[]; mini: MiniState | null;
  panel: Panel; dialogue: Dialogue | null; toasts: Toast[]; feed: Feed[]; missing: { ids: string[]; at: number } | null; prompt: Prompt | null;
  ending: string | null; endingsSeen: string[];
  fx: { hurt: number; scare: number; fade: number };
  locked: boolean; freeLook: boolean; isTouch: boolean; inspect: string | null;
  keypadCode: string;
}

export const freshStats = (): Stats => ({ health: 100, temp: 80, hunger: 85, energy: 100, sanity: 100, battery: 100 });
export const freshKids = (): Kid[] => [
  { warmth: 80, calm: 80, lost: false, crisis: 0, cd: 0 },
  { warmth: 80, calm: 70, lost: false, crisis: 0, cd: 0 },
];

const loadJSON = <V,>(k: string, d: V): V => {
  if (typeof window === 'undefined') return d;
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as V) : d; } catch { return d; }
};
export const saveJSON = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };

export const useGame = create<GameState>(() => ({
  scene: 'title',
  settings: loadJSON<Settings>('ds_settings', { lang: 'mn', sens: 1, pixel: 1, volume: 0.8 }),
  chapter: 0, obj: '', room: 'yard', chapterCard: 0,
  stats: freshStats(), time: 19 * 60, day: 1, timeScale: 0,
  inv: {}, clues: [], deductions: [], flags: {},
  mom: true, kids: freshKids(), fuel: 0, power: true, flashlight: false,
  tasks: [], mini: null,
  panel: null, dialogue: null, toasts: [], feed: [], missing: null, prompt: null,
  ending: null, endingsSeen: loadJSON<string[]>('ds_endings', []),
  fx: { hurt: 0, scare: 0, fade: 0 },
  locked: false, freeLook: false, isTouch: false, inspect: null, keypadCode: '',
}));

export const S = () => useGame.getState();
export const set = (p: Partial<GameState> | ((s: GameState) => Partial<GameState>)) => useGame.setState(p);

export const loadCheckpoint = () => loadJSON<Snapshot | null>('ds_checkpoint_v2', null);
export const saveCheckpoint = () => {
  const s = S();
  const snap: Snapshot = { chapter: s.chapter, inv: { ...s.inv }, clues: [...s.clues], deductions: [...s.deductions], flags: { ...s.flags }, kids: s.kids.map((k) => ({ ...k })), stats: { ...s.stats }, day: s.day };
  saveJSON('ds_checkpoint_v2', snap);
};
export const saveSettings = () => saveJSON('ds_settings', S().settings);
