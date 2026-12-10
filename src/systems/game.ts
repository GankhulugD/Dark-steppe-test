// Тоглоомын нэгдсэн API — өрөө, түүх, директор, mini-game бүгд эндээс дуудна.
import { CLUES, DEDUCTIONS, ITEMS, SPEAKERS, UI, type T } from '@/data/lore';
import { S, set, type Line, type Stats } from './store';
import type { ProceduralAudio } from '@/audio/ProceduralAudio';

export interface Hooks {
  loadRoom: (id: string, spawn?: string) => void;
  audio: ProceduralAudio | null;
  spawnShadow: (dist?: number, life?: number, at?: [number, number]) => void;
  spawnShades: (n: number) => void;
  refreshRoom: () => void;
  onStory: (ev: string, arg?: string) => void;
  lock: () => void;
  intrude: (on: boolean) => void;
  caught: () => void;
}
export const hooks: Hooks = {
  loadRoom: () => {}, audio: null, spawnShadow: () => {}, spawnShades: () => {}, refreshRoom: () => {}, onStory: () => {}, lock: () => {}, intrude: () => {}, caught: () => {},
};

export const tr = (x: T | string | undefined): string => (x === undefined ? '' : typeof x === 'string' ? x : x[S().settings.lang]);
export const ui = (k: keyof typeof UI | string) => tr(UI[k as string] ?? k);

let toastId = 1;
export function toast(text: T | string, kind: 'info' | 'item' | 'voice' | 'warn' | 'task' = 'info', ms = 3800) {
  const id = toastId++;
  set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text: tr(text), kind }] }));
  setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), ms);
}

export const count = (id: string) => S().inv[id] ?? 0;
export const has = (id: string, n = 1) => count(id) >= n;
let feedId = 1;
/** Эд зүйл нэмэгдэх/хасагдахыг дүрсээр харуулна (+2 ▲, −1 ▲) */
export function feed(item: string, n: number) {
  const id = feedId++;
  set((s) => ({ feed: [...s.feed.slice(-4), { id, item, n }] }));
  setTimeout(() => set((s) => ({ feed: s.feed.filter((x) => x.id !== id) })), 2600);
}
export function give(id: string, n = 1, silent = false) {
  set((s) => ({ inv: { ...s.inv, [id]: (s.inv[id] ?? 0) + n } }));
  const def = ITEMS[id];
  if (!silent && def) { feed(id, n); hooks.audio?.pickup(); }
  if (def?.kind === 'clue') addClue(id);
  hooks.onStory('item', id);
}
export function take(id: string, n = 1) {
  if (!has(id, n)) return false;
  set((s) => { const inv = { ...s.inv }; inv[id] -= n; if (inv[id] <= 0) delete inv[id]; return { inv }; });
  if (ITEMS[id]?.kind !== 'clue') feed(id, -n);
  return true;
}
/** Шаардлагатай эд зүйлс бүрэн эсэхийг шалгаж, дутвал хаанаас олохыг хэлнэ */
export function need(list: [string, number][]): boolean {
  const miss = list.find(([id, n]) => !has(id, n));
  if (!miss) return true;
  const at = Date.now(); set({ missing: { ids: list.filter(([id, n]) => !has(id, n)).map(([id]) => id), at } });
  setTimeout(() => { if (S().missing?.at === at) set({ missing: null }); }, 2200);
  hooks.audio?.fail();
  return false;
}
/** Хэрэглэгдэх эд зүйлсийг (tool биш) хасна */
export function consume(list: [string, number][]) { list.forEach(([id, n]) => { if (ITEMS[id]?.kind !== 'tool') take(id, n); }); }

export function addClue(id: string) {
  if (S().clues.includes(id) || !CLUES[id]) return;
  set((s) => ({ clues: [...s.clues, id] }));
  hooks.audio?.journal();
  hooks.onStory('clue', id);
}
export function tryConnect(a: string, b: string): string | null {
  const d = DEDUCTIONS.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  if (!d) return null;
  if (S().deductions.includes(d.id)) return d.id;
  set((s) => ({ deductions: [...s.deductions, d.id] }));
  hooks.audio?.insight();
  stat('sanity', -4);
  hooks.onStory('deduction', d.id);
  return d.id;
}

export const flag = (k: string) => S().flags[k];
export const setFlag = (k: string, v: number | boolean | string = true) => set((s) => ({ flags: { ...s.flags, [k]: v } }));
export const incFlag = (k: string, n = 1) => setFlag(k, (Number(S().flags[k]) || 0) + n);

export function stat(k: keyof Stats, d: number) {
  set((s) => ({ stats: { ...s.stats, [k]: Math.max(0, Math.min(100, s.stats[k] + d)) } }));
  if (d < -8 && (k === 'health' || k === 'sanity')) set((s) => ({ fx: { ...s.fx, hurt: Math.min(1, s.fx.hurt + 0.6) } }));
}
export const scare = (v = 1) => set((s) => ({ fx: { ...s.fx, scare: Math.min(1, s.fx.scare + v) } }));

export function say(lines: Line[], onEnd?: () => void) {
  if (typeof document !== 'undefined' && document.pointerLockElement) document.exitPointerLock();
  set({ dialogue: { lines, idx: 0, onEnd } });
  lines[0]?.run?.();
}
export const L = (who: keyof typeof SPEAKERS | undefined, mn: string, en: string, extra: Partial<Line> = {}): Line => ({ who, text: { mn, en }, ...extra });

export function setObj(o: string) { set({ obj: o }); hooks.audio?.blip(330); }
export const phase = (min: number) => { const h = (min / 60) % 24; return h >= 6 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'evening' : 'night'; };
export const isNight = () => phase(S().time) === 'night';
export const clock = (min: number) => { const m = Math.floor(min) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const absTime = () => S().day * 1440 + S().time;

// ---- Яриа удирдах ----
export function advanceDialogue() {
  const d = S().dialogue; if (!d) return;
  const line = d.lines[d.idx]; if (line?.choices) return;
  if (d.idx + 1 < d.lines.length) { const nd = { ...d, idx: d.idx + 1 }; set({ dialogue: nd }); nd.lines[nd.idx].run?.(); hooks.audio?.blip(300); }
  else { set({ dialogue: null }); d.onEnd?.(); }
}
export function pickChoice(i: number) {
  const d = S().dialogue; if (!d) return; const c = d.lines[d.idx]?.choices?.[i]; if (!c || c.disabled) return;
  set({ dialogue: null }); hooks.audio?.blip(500); c.run?.(); if (!S().dialogue) d.onEnd?.();
}
