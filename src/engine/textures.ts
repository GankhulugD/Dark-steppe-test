// Silent Hill / PS1 маягийн бохир, хуучирсан procedural текстур + vertex jitter.
import * as THREE from 'three';

export const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
type Painter = (g: CanvasRenderingContext2D, r: () => number, N: number) => void;
const N = 64;

const px = (g: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const rgb = (hex: string, k: number, a = 1) => { const n = parseInt(hex.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgba(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)},${a})`; };
/** суурь өнгө + нарийн шуугиан */
const base = (g: CanvasRenderingContext2D, r: () => number, c: string, amt: number) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(g, x, y, rgb(c, 1 - amt / 2 + r() * amt)); };
/** толбо (хөө, чийг, бохир) */
const stains = (g: CanvasRenderingContext2D, r: () => number, c: string, n: number, s: number, a = 0.25) => { for (let i = 0; i < n; i++) { const x = r() * N, y = r() * N, rr = s * (0.5 + r()); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, rgb(c, 1, a)); gr.addColorStop(1, rgb(c, 1, 0)); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } };
/** зураас, ан цав */
const cracks = (g: CanvasRenderingContext2D, r: () => number, c: string, n: number, len: number) => { for (let i = 0; i < n; i++) { let x = r() * N, y = r() * N; for (let k = 0; k < len; k++) { px(g, x, y, c); x += r() < 0.5 ? 1 : r() < 0.5 ? -1 : 0; y += r() < 0.7 ? 1 : 0; } } };
/** доороосоо дээш гарсан чийг/хөө */
const grime = (g: CanvasRenderingContext2D, c: string, a: number) => { const gr = g.createLinearGradient(0, N, 0, N * 0.4); gr.addColorStop(0, rgb(c, 1, a)); gr.addColorStop(1, rgb(c, 1, 0)); g.fillStyle = gr; g.fillRect(0, 0, N, N); };

const P: Record<string, Painter> = {
  planks: (g, r) => { for (let y = 0; y < N; y += 16) { base2(g, r, 0, y, N, 16, '#5a4230', 0.22); px(g, 0, y + 15, '#1e140c', N, 1); px(g, Math.floor(r() * N), y, '#1e140c', 1, 16); for (let i = 0; i < 6; i++) px(g, Math.floor(r() * N), y + 2 + Math.floor(r() * 12), '#3a2a1c', 4 + Math.floor(r() * 8), 1); } stains(g, r, '#140c08', 4, 10, 0.3); },
  logs: (g, r) => { for (let y = 0; y < N; y += 16) { for (let i = 0; i < 16; i++) { const k = 0.55 + Math.sin((i / 15) * Math.PI) * 0.5; for (let x = 0; x < N; x++) px(g, x, y + i, rgb('#5e4430', k * (0.88 + r() * 0.24))); } px(g, 0, y + 15, '#120a06', N, 1); } cracks(g, r, '#22160e', 6, 10); stains(g, r, '#0a0604', 5, 12, 0.35); },
  felt: (g, r) => { base(g, r, '#a89c84', 0.14); stains(g, r, '#5a4a38', 5, 12, 0.25); for (let i = 4; i < N; i += 8) px(g, 0, i, 'rgba(70,60,50,0.25)', N, 1); },
  snow: (g, r) => { base(g, r, '#c8ced6', 0.1); for (let i = 0; i < 30; i++) px(g, Math.floor(r() * N), Math.floor(r() * N), '#e8ecf2', 2, 1); stains(g, r, '#8a94a4', 4, 14, 0.25); },
  plaster: (g, r) => { base(g, r, '#7a8a80', 0.12); g.fillStyle = '#3e4c46'; g.fillRect(0, N * 0.55, N, N * 0.45); base2(g, r, 0, N * 0.55, N, N * 0.45, '#3e4c46', 0.15); px(g, 0, N * 0.55, '#1e2622', N, 2); for (let i = 0; i < 5; i++) { const x = r() * N, y = r() * N * 0.5; g.fillStyle = '#b8b0a0'; g.fillRect(x, y, 3 + r() * 8, 2 + r() * 5); } cracks(g, r, '#2a302c', 5, 14); grime(g, '#1a1410', 0.5); },
  wallpaper: (g, r) => { base(g, r, '#6a5640', 0.1); for (let x = 4; x < N; x += 16) for (let y = 4; y < N; y += 16) { px(g, x + 2, y, '#8a7050', 4, 1); px(g, x, y + 1, '#8a7050', 8, 3); px(g, x + 2, y + 4, '#8a7050', 4, 1); } for (let i = 0; i < 3; i++) { const x = r() * N; g.fillStyle = 'rgba(30,20,12,0.5)'; g.fillRect(x, r() * N, 2, 10 + r() * 20); } stains(g, r, '#2a1a0e', 5, 12, 0.35); grime(g, '#140c06', 0.45); },
  brick: (g, r) => { for (let y = 0; y < N; y += 8) for (let x = 0; x < N + 16; x += 16) { const o = (y / 8) % 2 ? 8 : 0; base2(g, r, x - o + 1, y + 1, 14, 6, '#6a3426', 0.3); } px(g, 0, 0, 'rgba(0,0,0,0)'); stains(g, r, '#0a0606', 6, 14, 0.35); },
  concrete: (g, r) => { base(g, r, '#5a5c5a', 0.2); cracks(g, r, '#2a2c2a', 8, 18); stains(g, r, '#3a2a1a', 4, 12, 0.35); stains(g, r, '#101010', 3, 16, 0.3); },
  bark: (g, r) => { base(g, r, '#3a2c22', 0.3); for (let x = 0; x < N; x += 4 + Math.floor(r() * 5)) px(g, x, 0, '#140c08', 1, N); },
  pine: (g, r) => { base(g, r, '#1c2a22', 0.35); for (let i = 0; i < 50; i++) px(g, Math.floor(r() * N), Math.floor(r() * N), '#c0c8d0', 2, 1); },
  rug: (g, r) => { base(g, r, '#5e1c1a', 0.18); g.strokeStyle = '#8a6a2a'; g.lineWidth = 3; g.strokeRect(4, 4, N - 8, N - 8); g.fillStyle = '#8a6a2a'; g.beginPath(); g.moveTo(N / 2, 14); g.lineTo(N - 14, N / 2); g.lineTo(N / 2, N - 14); g.lineTo(14, N / 2); g.fill(); px(g, N / 2 - 4, N / 2 - 4, '#1c2a4a', 8, 8); stains(g, r, '#140806', 6, 12, 0.4); },
  metal: (g, r) => { base(g, r, '#3a3e44', 0.22); stains(g, r, '#5a3018', 7, 8, 0.45); px(g, 0, 0, '#5a5e64', N, 1); cracks(g, r, '#1a1c20', 4, 8); },
  ice: (g, r) => { base(g, r, '#5a7488', 0.14); for (let i = 0; i < 7; i++) { let x = r() * N, y = r() * N; for (let k = 0; k < 18; k++) { px(g, x % N, y % N, '#a8c0d0'); x += 1; y += r() < 0.4 ? 1 : 0; } } },
  ground: (g, r) => { base(g, r, '#221c1e', 0.35); stains(g, r, '#3a1010', 5, 14, 0.3); },
  tile: (g, r) => { base(g, r, '#8a948e', 0.1); for (let i = 0; i < N; i += 16) { px(g, i, 0, '#4a524c', 1, N); px(g, 0, i, '#4a524c', N, 1); } stains(g, r, '#4a3a1a', 6, 10, 0.4); cracks(g, r, '#3a403c', 4, 10); },
  board: (g, r) => { base(g, r, '#1a241c', 0.12); for (let i = 0; i < 5; i++) px(g, 6 + Math.floor(r() * 20), 8 + i * 11, 'rgba(200,200,190,0.6)', 10 + Math.floor(r() * 26), 2); stains(g, r, '#c8c8c0', 3, 10, 0.12); },
  roof: (g, r) => { base(g, r, '#3a3e44', 0.2); for (let y = 0; y < N; y += 8) px(g, 0, y, '#1e2024', N, 1); for (let i = 0; i < 60; i++) px(g, Math.floor(r() * N), Math.floor(r() * N), '#c8ced6', 3, 1); },
  door: (g, r) => { base(g, r, '#3e2c1c', 0.2); g.strokeStyle = '#1a1008'; g.lineWidth = 3; g.strokeRect(6, 6, N - 12, N - 12); px(g, N - 14, N / 2, '#8a7a40', 4, 4); stains(g, r, '#0a0604', 4, 12, 0.4); },
  chest: (g, r) => { base(g, r, '#7a2c18', 0.18); g.strokeStyle = '#8a6a2a'; g.lineWidth = 3; g.strokeRect(3, 3, N - 6, N - 6); for (let x = 10; x < N - 8; x += 8) px(g, x, N / 2 + Math.round(Math.sin(x) * 6), '#1a3a5a', 4, 4); stains(g, r, '#140806', 5, 10, 0.4); },
  // ---- орчны дэлгэрэнгүй ----
  paper: (g, r) => { base(g, r, '#b8ae94', 0.08); for (let i = 8; i < N; i += 7) px(g, 6, i, 'rgba(40,40,60,0.55)', 20 + Math.floor(r() * 30), 1); stains(g, r, '#6a5030', 3, 12, 0.35); },
  stain: (g, r) => { g.clearRect(0, 0, N, N); stains(g, r, '#140806', 7, 20, 0.55); },
  wet: (g, r) => { g.clearRect(0, 0, N, N); for (let i = 0; i < 3; i++) { const x = 20 + r() * 20, y = 10 + i * 18; g.fillStyle = 'rgba(10,14,20,0.6)'; g.beginPath(); g.ellipse(x, y, 5, 9, 0, 0, 7); g.fill(); } },
  frost: (g, r) => { g.clearRect(0, 0, N, N); for (let i = 0; i < 40; i++) { let x = r() < 0.5 ? 0 : N, y = r() * N; g.strokeStyle = 'rgba(220,235,250,0.5)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (x < N / 2 ? 1 : -1) * r() * 8; y += (r() - 0.5) * 8; g.lineTo(x, y); } g.stroke(); } },
  tally: (g, r) => { base(g, r, '#4a4c4a', 0.15); for (let c = 0; c < 6; c++) for (let k = 0; k < 4; k++) px(g, 6 + c * 10 + k * 2, 10 + (c % 2) * 26, '#d8d0c0', 1, 14); for (let c = 0; c < 6; c++) { g.strokeStyle = '#d8d0c0'; g.beginPath(); g.moveTo(5 + c * 10, 22 + (c % 2) * 26); g.lineTo(14 + c * 10, 12 + (c % 2) * 26); g.stroke(); } },
  drawing: (g) => {
    g.fillStyle = '#e8e0cc'; g.fillRect(0, 0, N, N);
    const crayon = (c: string, pts: number[]) => { g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    crayon('#5a3a2a', [6, 40, 20, 26, 34, 40, 34, 58, 6, 58, 6, 40]); // байшин
    crayon('#c03030', [14, 58, 14, 50, 20, 50]); // хаалга
    crayon('#202020', [24, 44, 24, 54, 22, 58, 24, 54, 26, 58]); // гэрт байгаа ээж
    g.fillStyle = '#202020'; g.beginPath(); g.arc(24, 42, 2, 0, 7); g.fill();
    crayon('#101010', [48, 36, 48, 56, 44, 62, 48, 56, 52, 62]); // гадаа хар ээж
    g.beginPath(); g.arc(48, 33, 3, 0, 7); g.fill(); crayon('#101010', [42, 44, 54, 44]);
    crayon('#a07030', [4, 8, 10, 4, 16, 8, 12, 14, 6, 14, 4, 8]); // тэмээ
    crayon('#606060', [20, 10, 26, 6, 30, 10, 26, 14, 20, 10]); // чоно
    crayon('#d8d8d8', [34, 10, 38, 4, 40, 10, 38, 14, 34, 10]); // туулай
    crayon('#4060a0', [46, 8, 52, 4, 58, 8, 54, 10]); // шувуу
  },
  window: (g, r) => { base(g, r, '#2a3a4a', 0.1); },
};
function base2(g: CanvasRenderingContext2D, r: () => number, x0: number, y0: number, w: number, h: number, c: string, amt: number) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) px(g, (x + N) % N, y, rgb(c, 1 - amt / 2 + r() * amt)); }

const cache = new Map<string, THREE.CanvasTexture>();
export function texture(name: string): THREE.CanvasTexture {
  let t = cache.get(name);
  if (t) return t;
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d')!;
  (P[name] ?? P.concrete)(g, rng(name.length * 7919 + name.charCodeAt(0)), N);
  t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  cache.set(name, t); return t;
}

/** PS1 маягийн vertex snapping — цэгүүд бага нягтралын тор руу "чичирч" буудна */
export function ps1<Mt extends THREE.Material>(m: Mt): Mt {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec2 snapRes = vec2(200.0, 112.0); vec4 p = gl_Position; p.xyz /= p.w; p.xy = floor(p.xy * snapRes + 0.5) / snapRes; p.xyz *= p.w; gl_Position = p; }`);
  };
  m.customProgramCacheKey = () => 'ps1';
  return m;
}

type Mat = THREE.MeshLambertMaterial;
const matCache = new Map<string, Mat>();
export function mat(name: string, rx = 1, ry = 1, color = 0xffffff, emissive = 0): Mat {
  const key = `${name}|${rx.toFixed(2)}|${ry.toFixed(2)}|${color}|${emissive}`;
  const m = matCache.get(key);
  if (m) return m;
  const nm = ps1(new THREE.MeshLambertMaterial({ color, emissive }));
  if (name !== 'none') { const tx = texture(name).clone(); tx.needsUpdate = true; tx.repeat.set(rx, ry); nm.map = tx; if (['stain', 'wet', 'frost', 'drawing'].includes(name)) { nm.transparent = true; nm.depthWrite = false; } }
  matCache.set(key, nm); return nm;
}
export const flat = (color: number, emissive = 0) => mat('none', 1, 1, color, emissive);
/** Тус бүрдээ өнгө өөрчлөгддөг (гэрэлтэх) материал */
export const glowMat = (color: number, emissive = 0) => ps1(new THREE.MeshLambertMaterial({ color, emissive }));
export const INK3 = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide });
/** Хүрээ — Silent Hill хувилбарт ашиглахгүй (бодит харагдац) */
export function outline(_mesh: THREE.Mesh, _thick = 0) { return null; }

const signCache = new Map<string, THREE.MeshLambertMaterial>();
/** Кирилл бичигтэй хуучин самбар — "|" мөр таслана */
export function signMat(text: string): THREE.MeshLambertMaterial {
  const c = signCache.get(text); if (c) return c;
  const lines = text.split('|'); const W = 128, H = 32 * Math.max(1, lines.length);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  g.fillStyle = '#1a1816'; g.fillRect(0, 0, W, H); g.strokeStyle = '#4a4238'; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, H - 2);
  g.fillStyle = /ОБЪЕКТ|ХАР ТАЛ|БҮҮ|✚/.test(text) ? '#8a1c1c' : '#b0a890';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { let fs = 20; g.font = `bold ${fs}px monospace`; while (g.measureText(l).width > W - 10 && fs > 8) { fs--; g.font = `bold ${fs}px monospace`; } g.fillText(l, W / 2, 16 + i * 32); });
  const r = rng(text.length * 31); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.5})`; g.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 3); }
  const tx = new THREE.CanvasTexture(cv); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.colorSpace = THREE.SRGBColorSpace;
  const m = ps1(new THREE.MeshLambertMaterial({ map: tx })); signCache.set(text, m); return m;
}
