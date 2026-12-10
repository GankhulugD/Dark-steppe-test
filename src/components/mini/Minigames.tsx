'use client';
// Аймшгийн жижиг үйлдлүүд — харанхуй, бодит, тайлбаргүй.
// Бүгд нэг canvas дээр зурагдана: зөвхөн гэрэл тусаж буй хэсэг харагдана, гар чичирнэ, алдвал чимээ гарна.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame, S } from '@/systems/store';
import { hooks, stat, tr } from '@/systems/game';
import { closeMini } from '@/systems/tasks';
import { ITEMS, type T } from '@/data/lore';

const CW = 480, CH = 300;
const BONE = '#b8ae94', DIM = '#4a4440', RUST = '#5a2a1a', EMBER = '#c0521c';
const tx = (mn: string, en: string) => (S().settings.lang === 'mn' ? mn : en);
const shuffle = <V,>(a: V[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const once = () => { let d = false; return (f: () => void) => () => { if (d) return; d = true; f(); }; };
const shakeAmt = () => (1 - S().stats.sanity / 100) * 5 + (S().stats.temp < 30 ? 2 : 0) + 0.6;
const dbg = (o: object) => { if (typeof window !== 'undefined') (window as unknown as { __mst: object }).__mst = o; };
let FIRST = false;
const firstMap = new WeakMap<object, boolean>();
/** Тоглоом бүрийн тайлбар зөвхөн анх удаа тоглоход гарна */
function firstTime(m: object, kind: string) {
  if (firstMap.has(m)) return firstMap.get(m)!;
  let seen: string[] = []; try { seen = JSON.parse(localStorage.getItem('ds_hints') || '[]'); } catch { /* */ }
  const f = !seen.includes(kind);
  if (f) try { localStorage.setItem('ds_hints', JSON.stringify([...seen, kind])); } catch { /* */ }
  firstMap.set(m, f); return f;
}
type P = { win: () => void; lose: () => void };
type Ptr = { x: number; y: number; down: boolean; justDown: boolean; justUp: boolean };

/** Нэгдсэн тайз: canvas, pointer, Space, grain, vignette */
function Stage({ draw, light, cursor = 'none' }: { draw: (g: CanvasRenderingContext2D, dt: number, t: number, p: Ptr, held: boolean) => void; light?: number; cursor?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ptr = useRef<Ptr>({ x: CW / 2, y: CH / 2, down: false, justDown: false, justUp: false });
  const space = useRef(false); const drawRef = useRef(draw); drawRef.current = draw;
  useEffect(() => {
    const cv = ref.current!; const g = cv.getContext('2d')!; let raf = 0, last = performance.now(), t = 0;
    const kd = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); if (!e.repeat) { space.current = true; ptr.current.justDown = true; } } };
    const ku = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'KeyE') { space.current = false; ptr.current.justUp = true; } };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    const tick = (n: number) => {
      const dt = Math.min(0.05, (n - last) / 1000); last = n; t += dt;
      const p = ptr.current; const sh = shakeAmt();
      const jp = { ...p, x: p.x + Math.sin(t * 9.1) * sh + Math.sin(t * 23) * sh * 0.4, y: p.y + Math.cos(t * 7.7) * sh + Math.cos(t * 19) * sh * 0.4 };
      g.save(); drawRef.current(g, dt, t, jp, p.down || space.current); g.restore();
      // гар чийдэнгийн тойрог
      if (light) {
        const gr = g.createRadialGradient(jp.x, jp.y, light * 0.2, jp.x, jp.y, light);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.96)');
        g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
      }
      // grain + vignette
      for (let i = 0; i < 380; i++) { const v = Math.random() * 255; g.fillStyle = `rgba(${v},${v},${v},0.06)`; g.fillRect(Math.random() * CW, Math.random() * CH, 1, 1); }
      const vg = g.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CW * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.75)'); g.fillStyle = vg; g.fillRect(0, 0, CW, CH);
      p.justDown = false; p.justUp = false;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [light]);
  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); ptr.current.x = ((e.clientX - r.left) / r.width) * CW; ptr.current.y = ((e.clientY - r.top) / r.height) * CH; };
  return (
    <canvas ref={ref} width={CW} height={CH} className="block w-full touch-none select-none" style={{ imageRendering: 'pixelated', cursor, aspectRatio: `${CW}/${CH}` }}
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); pos(e); ptr.current.down = true; ptr.current.justDown = true; }}
      onPointerMove={pos} onPointerUp={() => { ptr.current.down = false; ptr.current.justUp = true; }} onPointerCancel={() => { ptr.current.down = false; }} />
  );
}

// ---------------- зурах туслахууд ----------------
const noiseRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: [number, number, number], amt: number, seed = 1) => {
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let yy = y; yy < y + h; yy += 3) for (let xx = x; xx < x + w; xx += 3) { const k = 1 - amt / 2 + r() * amt; g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; g.fillRect(xx, yy, 3, 3); }
};
const sub = (g: CanvasRenderingContext2D, text: string, y = CH - 18, a = 0.75, col = BONE) => { g.font = '11px "Courier New", monospace'; g.textAlign = 'center'; g.fillStyle = col; g.globalAlpha = a; g.fillText(text, CW / 2, y); g.globalAlpha = 1; };

// ===================== ГАЛ ХАМГААЛАГЧ / ГЕНЕРАТОР — УТАС =====================
const WCOL = ['#6a2620', '#26364e', '#7a6a32', '#2e4a2e', '#5a3a5a'];
function Wires({ n, win }: P & { n: number }) {
  const right = useMemo(() => shuffle(Array.from({ length: n }, (_, i) => i)), [n]);
  const done = useRef<boolean[]>(Array(n).fill(false)); const drag = useRef<number | null>(null);
  const spark = useRef(0); const fin = useMemo(once, []); const flash = useRef(0);
  const ly = (i: number) => 60 + i * ((CH - 110) / Math.max(1, n - 1));
  return <Stage light={95} draw={(g, dt, t, p) => {
    noiseRect(g, 0, 0, CW, CH, [30, 30, 32], 0.35, 7);
    g.fillStyle = '#1a1a1c'; g.fillRect(70, 30, 340, CH - 60); g.strokeStyle = '#0a0a0a'; g.lineWidth = 4; g.strokeRect(70, 30, 340, CH - 60);
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(90,40,20,0.35)'; g.beginPath(); g.ellipse(90 + ((i * 97) % 300), 50 + ((i * 53) % 200), 14, 6, 0, 0, 7); g.fill(); }
    // клемм
    for (let i = 0; i < n; i++) for (const [x, c] of [[100, WCOL[i]], [380, WCOL[right[i]]]] as [number, string][]) {
      g.fillStyle = '#6a5a3a'; g.beginPath(); g.arc(x, ly(i), 7, 0, 7); g.fill(); g.strokeStyle = '#2a2014'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, ly(i)); g.lineTo(x + 4, ly(i)); g.stroke();
      g.fillStyle = c; g.fillRect(x + (x < 200 ? -26 : 14), ly(i) - 3, 12, 6);
    }
    // утас
    const cable = (x1: number, y1: number, x2: number, y2: number, c: string) => { g.strokeStyle = '#050505'; g.lineWidth = 7; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 40, x2, y2); g.stroke(); g.strokeStyle = c; g.lineWidth = 4; g.stroke(); };
    for (let i = 0; i < n; i++) {
      if (done.current[i]) cable(100, ly(i), 380, ly(right.indexOf(i)), WCOL[i]);
      else if (drag.current !== i) { g.strokeStyle = WCOL[i]; g.lineWidth = 4; g.beginPath(); g.moveTo(100, ly(i)); g.quadraticCurveTo(120, ly(i) + 30, 128 + Math.sin(t * 2 + i) * 2, ly(i) + 40); g.stroke(); g.fillStyle = '#c8a070'; g.fillRect(126, ly(i) + 38, 4, 4); }
    }
    if (drag.current !== null) cable(100, ly(drag.current), p.x, p.y, WCOL[drag.current]);
    if (p.justDown) { const i = Array.from({ length: n }, (_, k) => k).find((k) => !done.current[k] && Math.hypot(p.x - 120, p.y - ly(k) - 25) < 34); if (i !== undefined) drag.current = i; }
    if (p.justUp && drag.current !== null) {
      const j = right.findIndex((_, k) => Math.hypot(p.x - 380, p.y - ly(k)) < 24);
      if (j >= 0 && right[j] === drag.current) { done.current[drag.current] = true; hooks.audio?.blip(200); if (done.current.every(Boolean)) { flash.current = 1; hooks.audio?.powerUp(); setTimeout(fin(win), 700); } }
      else if (j >= 0) { spark.current = 1; hooks.audio?.spark(); hooks.audio?.fail(); stat('sanity', -2); }
      drag.current = null;
    }
    if (spark.current > 0) { spark.current -= dt * 3; g.fillStyle = `rgba(255,230,180,${spark.current * 0.6})`; g.fillRect(0, 0, CW, CH); }
    if (flash.current > 0) { flash.current -= dt; g.fillStyle = `rgba(255,240,200,${Math.max(0, flash.current) * (Math.random() < 0.5 ? 0.7 : 0.2)})`; g.fillRect(0, 0, CW, CH); }
  }} />;
}

// ===================== ТҮЛЭЭ ХАГАЛАХ =====================
function Chop({ win, lose }: P) {
  const st = useRef({ hits: 0, miss: 0, crack: 0.3 + Math.random() * 0.4, swing: 0, split: 0, eyes: 0 });
  const fin = useMemo(once, []);
  return <Stage draw={(g, dt, t, p) => {
    const s = st.current; dbg(s);
    g.fillStyle = '#07080a'; g.fillRect(0, 0, CW, CH);
    for (let i = 0; i < 9; i++) { g.fillStyle = '#0d1012'; const x = i * 60 + 10; g.beginPath(); g.moveTo(x, 110); g.lineTo(x + 24, 20 + (i % 3) * 15); g.lineTo(x + 48, 110); g.fill(); }
    if (Math.random() < dt * 0.15) s.eyes = 1.4; if (s.eyes > 0) { s.eyes -= dt; const ex = 300 + Math.sin(t) * 40; g.fillStyle = `rgba(200,210,220,${Math.min(1, s.eyes) * 0.6})`; g.fillRect(ex, 88, 2, 1); g.fillRect(ex + 6, 88, 2, 1); }
    noiseRect(g, 0, 150, CW, CH - 150, [70, 74, 80], 0.25, 3);
    // хожуул + дүнз
    g.fillStyle = '#2a1e14'; g.fillRect(160, 210, 160, 70);
    const lx = 175, lw = 130;
    g.fillStyle = '#4a3624'; g.beginPath(); g.ellipse(240, 200, 70, 22, 0, 0, 7); g.fill();
    g.strokeStyle = '#2a1c10'; g.lineWidth = 1.5; for (let r = 10; r < 70; r += 12) { g.beginPath(); g.ellipse(240, 200, r, r * 0.31, 0, 0, 7); g.stroke(); }
    const cx = lx + s.crack * lw; g.strokeStyle = '#0a0604'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, 184); g.lineTo(cx + 3, 200); g.lineTo(cx - 2, 216); g.stroke();
    if (s.split > 0) { s.split -= dt; g.fillStyle = '#000'; g.fillRect(cx - (1 - s.split) * 20, 180, (1 - s.split) * 40, 40); }
    // гарны савлалт — бүдэг зураас
    const sp = 1.6 + s.hits * 0.5; const ax = lx + ((Math.sin(t * sp) + 1) / 2) * lw; Object.assign(s, { ax, cx });
    g.strokeStyle = 'rgba(200,190,170,0.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ax, 170); g.lineTo(ax, 230); g.stroke();
    // сүх
    if (s.swing > 0) { s.swing -= dt * 4; const y = 40 + (1 - s.swing) * 150; g.fillStyle = '#1a1410'; g.fillRect(ax - 3, y - 90, 6, 90); g.fillStyle = '#5a5a5e'; g.beginPath(); g.moveTo(ax - 18, y); g.lineTo(ax + 4, y - 22); g.lineTo(ax + 4, y + 4); g.fill(); }
    if (p.justDown && s.swing <= 0 && s.hits < 3 && s.miss < 3) {
      s.swing = 1;
      if (Math.abs(ax - cx) < 9 - s.hits) { s.hits++; s.split = 1; hooks.audio?.thunk(); s.crack = 0.2 + Math.random() * 0.6; if (s.hits >= 3) setTimeout(fin(win), 500); }
      else { s.miss++; hooks.audio?.knock(1, 0, 1.1); hooks.audio?.fail(); if (s.miss >= 3) setTimeout(fin(lose), 500); }
    }
    for (let i = 0; i < s.miss; i++) { g.fillStyle = '#6a0c0c'; g.fillRect(16 + i * 10, 16, 6, 2); }
  }} />;
}

// ===================== ШҮДЭНЗ — ГАЛ АСААХ =====================
function Match({ win, lose }: P) {
  const st = useRef({ phase: 'strike' as 'strike' | 'flame', tries: 0, sx: 0, st: 0, dist: 0, flame: 0.6, gust: 0, gustT: 2.5, warn: 0, alive: 0, sparks: 0 });
  const fin = useMemo(once, []);
  return <Stage draw={(g, dt, t, p, held) => {
    const s = st.current; dbg(s);
    g.fillStyle = '#030303'; g.fillRect(0, 0, CW, CH);
    if (s.phase === 'strike') {
      // хайрцагны үрэлтэй тал
      noiseRect(g, 120, 200, 240, 34, [60, 28, 18], 0.5, 9); g.fillStyle = '#1a120c'; g.fillRect(120, 234, 240, 20);
      if (p.justDown) { s.sx = p.x; s.st = t; s.dist = 0; }
      if (held) s.dist = Math.max(s.dist, Math.abs(p.x - s.sx));
      // шүдэнз
      g.save(); g.translate(p.x, p.y); g.rotate(-0.5); g.fillStyle = '#c8b090'; g.fillRect(-2, 0, 4, 60); g.fillStyle = '#5a1a14'; g.beginPath(); g.ellipse(0, -2, 4, 5, 0, 0, 7); g.fill(); g.restore();
      if (s.sparks > 0) { s.sparks -= dt * 4; for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,${180 + Math.random() * 60},80,${s.sparks})`; g.fillRect(p.x + (Math.random() - 0.5) * 30, p.y + (Math.random() - 0.5) * 20, 2, 2); } }
      if (p.justUp && s.dist > 60) {
        const speed = s.dist / Math.max(0.05, t - s.st); s.sparks = 1; hooks.audio?.spark();
        if (speed > 450 && Math.random() < 0.75) { s.phase = 'flame'; hooks.audio?.fireWhoomp(); }
        else if (++s.tries >= 3) fin(lose)();
      }
      if (FIRST) sub(g, '⟵ ⟶', 190, 0.25);
      return;
    }
    // гал — салхинаас алгаар хамгаалах
    s.gustT -= dt; if (s.gustT < 0.6 && s.gustT > 0 && s.warn <= 0) { s.warn = 0.6; hooks.audio?.whoosh(); }
    if (s.warn > 0) s.warn -= dt;
    if (s.gustT <= 0) { s.gust = 0.9 + Math.random() * 0.5; s.gustT = 1.8 + Math.random() * 2.2; }
    if (s.gust > 0) s.gust -= dt;
    const gusting = s.gust > 0;
    s.flame += (gusting ? (held ? 0.05 : -0.9) : held ? -0.18 : 0.25) * dt; s.flame = Math.min(1, s.flame);
    if (s.flame <= 0.02) { fin(lose)(); return; }
    s.alive += dt; if (s.alive > 5) { hooks.audio?.fireWhoomp(); fin(win)(); return; }
    if (FIRST && s.alive < 2) sub(g, tx('...салхи.', '...the wind.'), 40, (2 - s.alive) / 2 * 0.6);
    const fx = CW / 2, fy = 190; const lean = gusting ? (held ? 4 : 18) : Math.sin(t * 7) * 2; const L = 26 * s.flame + 6;
    const lg = g.createRadialGradient(fx, fy - 10, 2, fx, fy - 10, 60 + 160 * s.flame); lg.addColorStop(0, `rgba(255,170,80,${0.35 * s.flame + 0.1})`); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(0, 0, CW, CH);
    // зуухны хүүдий, модод
    g.fillStyle = `rgba(40,28,20,${0.4 + s.flame * 0.5})`; for (let i = 0; i < 5; i++) g.fillRect(150 + i * 38, 215 + (i % 2) * 6, 30, 10);
    g.fillStyle = '#c8b090'; g.fillRect(fx - 2, fy, 4, 50);
    g.fillStyle = '#ffdca0'; g.beginPath(); g.moveTo(fx - 5, fy); g.quadraticCurveTo(fx + lean * 0.5, fy - L * 0.6, fx + lean, fy - L); g.quadraticCurveTo(fx + lean * 0.2 + 5, fy - L * 0.4, fx + 5, fy); g.fill();
    g.fillStyle = 'rgba(255,120,40,0.8)'; g.beginPath(); g.ellipse(fx + lean * 0.2, fy - 4, 4, 6 * s.flame + 2, 0, 0, 7); g.fill();
    if (held) { g.fillStyle = '#1c1410'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(fx + sx * 34, fy - 10, 18, 40, sx * 0.3, 0, 7); g.fill(); } }
    if (s.warn > 0 || gusting) { g.strokeStyle = 'rgba(160,170,180,0.25)'; for (let i = 0; i < 6; i++) { const y = 60 + i * 30 + Math.sin(t * 3 + i) * 5; g.beginPath(); g.moveTo(0, y); g.lineTo(CW * 0.4 + Math.random() * 60, y + 4); g.stroke(); } }
  }} />;
}

// ===================== ЗУУХНЫ ГАЛ ҮЛЭЭХ =====================
function Fan({ win, lose }: P) {
  // Үлээх бүрт нүүрс улайж, гал аажмаар өндөрсөнө. Хэт удаан үлээвэл амьсгаа тасарч ханиана.
  const st = useRef({ heat: 0.3, ok: 0, cough: 0, cold: 0, crk: 0, breath: 1 }); const fin = useMemo(once, []);
  return <Stage draw={(g, dt, t, p, held) => {
    const s = st.current; dbg(s);
    const blowing = held && s.cough <= 0 && s.breath > 0;
    s.breath = Math.max(0, Math.min(1, s.breath + (blowing ? -0.45 : 0.6) * dt));
    if (held && s.breath <= 0 && s.cough <= 0) { s.cough = 1; hooks.audio?.whoosh(); s.ok = Math.max(0, s.ok - 0.7); }
    if (s.cough > 0) s.cough -= dt;
    s.heat += (blowing ? 0.55 : -0.12) * dt; s.heat = Math.max(0, Math.min(1, s.heat));
    if (s.heat > 0.35) { s.ok += dt * (blowing ? 1 : 0.55); s.crk -= dt; if (s.crk <= 0) { s.crk = 0.35 + Math.random() * 0.4; hooks.audio?.crack(); } }
    else s.ok = Math.max(0, s.ok - dt * 0.35);
    s.cold = s.heat <= 0.02 && s.ok <= 0 ? s.cold + dt : 0;
    if (s.cold > 2.5) { fin(lose)(); return; }
    if (s.ok >= 3.2) { hooks.audio?.fireWhoomp(); fin(win)(); return; }
    const prog = Math.min(1, s.ok / 3.2), h = s.heat;
    g.fillStyle = '#040303'; g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#121010'; g.fillRect(90, 60, 300, 190); g.fillStyle = '#060404'; g.fillRect(110, 80, 260, 150);
    // нүүрс
    for (let i = 0; i < 40; i++) { const x = 125 + ((i * 53) % 230), y = 196 + ((i * 29) % 28); const fl = 0.55 + Math.sin(t * 5 + i * 1.7) * 0.45;
      g.fillStyle = `rgba(${(110 + h * 145) | 0},${(18 + h * 120) | 0},${(h * 30) | 0},${(0.25 + h * 0.75) * fl})`; g.fillRect(x, y, 6, 4); }
    // гал — үлээх тусам өндөрсөнө (энэ нь ахиц)
    const n = 3 + Math.floor(prog * 9);
    for (let i = 0; i < n; i++) {
      const x = 140 + (i / Math.max(1, n - 1)) * 200 + Math.sin(t * 3 + i) * 4; const H = (14 + prog * 90) * (0.6 + 0.4 * Math.sin(t * 9 + i * 2.1)) * (0.5 + h * 0.5);
      const gr = g.createLinearGradient(0, 200, 0, 200 - H); gr.addColorStop(0, `rgba(255,${(120 + h * 90) | 0},40,${0.35 + prog * 0.6})`); gr.addColorStop(1, 'rgba(120,20,0,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - 9, 202); g.quadraticCurveTo(x + Math.sin(t * 6 + i) * 6, 200 - H * 0.6, x, 200 - H); g.quadraticCurveTo(x + 6, 200 - H * 0.4, x + 9, 202); g.fill();
    }
    const lg = g.createRadialGradient(240, 190, 10, 240, 190, 70 + (h * 0.5 + prog) * 160); lg.addColorStop(0, `rgba(255,120,40,${0.08 + h * 0.15 + prog * 0.25})`); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(0, 0, CW, CH);
    if (blowing) { g.fillStyle = 'rgba(200,200,210,0.05)'; g.beginPath(); g.moveTo(240, CH); g.lineTo(160, 205); g.lineTo(320, 205); g.fill(); }
    // амьсгаа — дэлгэцийн доод ирмэг бүдгэрнэ
    if (s.breath < 0.6) { g.fillStyle = `rgba(0,0,0,${(0.6 - s.breath) * 0.9})`; g.fillRect(0, CH - 40, CW, 40); }
    if (s.cough > 0) for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(120,110,100,${s.cough * 0.3})`; g.fillRect(200 + (Math.random() - 0.5) * 220, 160 - (1 - s.cough) * 90 + Math.random() * 40, 3, 3); }
    if (FIRST && t < 3) sub(g, tx('...үлээ.', '...blow.'), 40, (3 - t) / 3 * 0.6);
    void p;
  }} />;
}

// ===================== РАДИО / ХАЛЬС =====================
function Tune({ win, msg, secret }: P & { msg?: T; secret?: { freq: number; msg: T; onHear: () => void } }) {
  const target = useMemo(() => 30 + Math.random() * 60, []);
  const st = useRef({ d: target > 50 ? 8 : 92, acc: 0, sAcc: 0, drag: false });
  const fin = useMemo(once, []);
  useEffect(() => () => hooks.audio?.setRadio(0), []);
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') st.current.d = Math.max(0, st.current.d - 1); if (e.code === 'ArrowRight' || e.code === 'KeyD') st.current.d = Math.min(100, st.current.d + 1); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);
  return <Stage cursor="ew-resize" draw={(g, dt, t, p, held) => {
    const s = st.current; dbg(s);
    (s as Record<string, unknown>).tg = target;
    if (held && p.y > 90 && p.y < 200) s.d = Math.max(0, Math.min(100, ((p.x - 60) / 360) * 100));
    const freq = 66 + s.d * 0.4; const sDist = secret ? Math.abs(freq - secret.freq) : 99; const onSecret = sDist < 0.3;
    const dist = Math.abs(s.d - target); const sig = Math.max(Math.exp(-((dist / 7) ** 2)), secret ? Math.exp(-((sDist / 0.35) ** 2)) : 0);
    hooks.audio?.setRadio(0.15 + 0.85 * (1 - sig));
    if (onSecret && secret) { s.sAcc += dt; if (Math.random() < dt * 2) hooks.audio?.voice(0.9, 0.08, 1.15); if (s.sAcc >= 2.2) { hooks.audio?.setRadio(0); secret.onHear(); fin(win)(); return; } }
    if (dist < 3) s.acc += dt; else s.acc = Math.max(0, s.acc - dt * 0.5);
    if (s.acc >= 2) { hooks.audio?.setRadio(0); fin(win)(); return; }
    // радионы нүүр
    noiseRect(g, 0, 0, CW, CH, [34, 24, 16], 0.3, 5);
    g.fillStyle = '#0c0805'; g.fillRect(40, 70, 400, 150);
    const lamp = 0.25 + sig * 0.6 + (Math.random() - 0.5) * 0.1;
    const dg = g.createLinearGradient(0, 90, 0, 200); dg.addColorStop(0, `rgba(${200 * lamp | 0},${130 * lamp | 0},${50 * lamp | 0},1)`); dg.addColorStop(1, `rgba(${120 * lamp | 0},${70 * lamp | 0},${25 * lamp | 0},1)`);
    g.fillStyle = dg; g.fillRect(60, 90, 360, 110);
    g.fillStyle = 'rgba(20,10,4,0.85)'; g.font = '10px monospace'; g.textAlign = 'center';
    for (let f = 66; f <= 106; f += 4) { const x = 60 + ((f - 66) / 40) * 360; g.fillRect(x, 92, 1, 12); g.fillText(String(f), x, 116); }
    for (let f = 66; f <= 106; f += 1) { const x = 60 + ((f - 66) / 40) * 360; g.fillRect(x, 92, 1, 6); }
    g.fillText('УКВ', 80, 190); g.fillText('Рига-104', 380, 190);
    const nx = 60 + (s.d / 100) * 360; g.fillStyle = '#5a0a06'; g.fillRect(nx - 1, 88, 3, 116);
    // шуугиан
    for (let i = 0; i < 260 * (1 - sig); i++) { g.fillStyle = `rgba(255,240,220,${Math.random() * 0.12})`; g.fillRect(60 + Math.random() * 360, 120 + Math.random() * 60, 2, 1); }
    const text = onSecret && secret ? tr(secret.msg) : msg ? tr(msg) : '';
    sub(g, text.split('').map((c) => (c === ' ' || Math.random() < sig * 1.1 ? c : '░▒▓'[Math.floor(Math.random() * 3)])).join(''), 250, 0.4 + sig * 0.5);
    void t;
  }} />;
}

// ===================== ЦОНХ ХАДАХ =====================
function Hammer({ win, lose }: P) {
  const st = useRef({ nail: 0, miss: 0, r: 1, hand: 0, struck: 0 }); const fin = useMemo(once, []);
  const xs = [150, 240, 330];
  return <Stage draw={(g, dt, t, p) => {
    const s = st.current; dbg(s);
    g.fillStyle = '#020306'; g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#0c1018'; g.fillRect(100, 40, 280, 220); // гадаах харанхуй
    if (s.hand > 0) { s.hand -= dt * 0.4; g.fillStyle = `rgba(150,140,135,${Math.min(1, s.hand) * 0.7})`; g.beginPath(); g.ellipse(270, 90, 22, 30, 0.2, 0, 7); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(255 + i * 9, 40, 6, 40); }
    g.strokeStyle = '#2a1c10'; g.lineWidth = 14; g.strokeRect(100, 40, 280, 220); g.lineWidth = 6; g.beginPath(); g.moveTo(240, 40); g.lineTo(240, 260); g.moveTo(100, 150); g.lineTo(380, 150); g.stroke();
    noiseRect(g, 60, 128, 360, 44, [92, 70, 48], 0.4, 4); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(60, 166, 360, 6);
    for (let i = 0; i < 3; i++) { if (i < s.nail) { g.fillStyle = '#5a5a5e'; g.beginPath(); g.arc(xs[i], 150, 4, 0, 7); g.fill(); } }
    if (s.nail < 3) {
      s.r -= dt * (0.85 + s.nail * 0.3); if (s.r < 0) s.r = 1;
      const x = xs[s.nail]; g.fillStyle = '#8a8a8e'; g.fillRect(x - 1, 136, 3, 14); g.beginPath(); g.arc(x, 136, 3, 0, 7); g.fill();
      g.strokeStyle = 'rgba(184,174,148,0.18)'; g.lineWidth = 1; g.beginPath(); g.arc(x, 140, 12, 0, 7); g.stroke();
      g.strokeStyle = `rgba(184,174,148,${0.35 + (1 - s.r) * 0.4})`; g.beginPath(); g.arc(x, 140, 6 + s.r * 70, 0, 7); g.stroke();
    }
    if (s.struck > 0) { s.struck -= dt * 5; g.fillStyle = `rgba(255,255,255,${s.struck * 0.15})`; g.fillRect(0, 0, CW, CH); }
    if (p.justDown && s.nail < 3 && s.miss < 3) {
      const ok = s.r * 70 + 6 < 20; s.struck = 1;
      if (ok) { hooks.audio?.knock(1, 0, 0.7); s.nail++; s.r = 1; if (s.nail === 2) { s.hand = 1.6; hooks.audio?.stinger(0.5); stat('sanity', -3); } if (s.nail >= 3) setTimeout(fin(win), 400); }
      else { hooks.audio?.knock(1, 0, 1.3); hooks.audio?.fail(); s.miss++; s.r = 1; if (s.miss >= 3) setTimeout(fin(lose), 400); }
    }
    for (let i = 0; i < s.miss; i++) { g.fillStyle = '#6a0c0c'; g.fillRect(16 + i * 10, 16, 6, 2); }
    void t;
  }} />;
}

// ===================== НОМИНЫ АМЬСГАЛ (бүүвэй) =====================
const LULL: T[] = [
  { mn: 'Бүүвэй, бүүвэй...', en: 'Hush, hush...' }, { mn: '...хөөрхөн охин минь...', en: '...my little girl...' }, { mn: '...харанхуй өнгөрнө...', en: '...the dark will pass...' },
  { mn: '...ээж нь удахгүй...', en: '...mother will soon...' }, { mn: '...бүүвэй...', en: '...hush...' },
];
function Lullaby({ win, lose }: P) {
  const st = useRef({ ph: 0, period: 2.6, ok: 0, miss: 0, lines: [] as { text: string; a: number; red: boolean }[], last: -1, sob: 0 });
  const fin = useMemo(once, []);
  return <Stage draw={(g, dt, t, p) => {
    const s = st.current; dbg(s);
    s.ph += dt / s.period; const wave = Math.cos(s.ph * Math.PI * 2); // 1 = дүүрэн амьсгал, -1 = гаргасан
    const cyc = Math.floor(s.ph);
    if (Math.floor(s.ph - dt / s.period) !== cyc) hooks.audio?.breathe(false);
    g.fillStyle = '#050405'; g.fillRect(0, 0, CW, CH);
    const lg = g.createRadialGradient(240, 170, 10, 240, 170, 220); lg.addColorStop(0, 'rgba(46,40,38,0.4)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(0, 0, CW, CH);
    // дэр, толгой, хөнжил
    g.fillStyle = '#26231f'; g.beginPath(); g.ellipse(240, 110, 90, 34, 0, 0, 7); g.fill();
    g.fillStyle = '#3e322b'; g.beginPath(); g.ellipse(240, 114, 26, 30, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(250, 120, 14, 22, 0, 0, 7); g.fill();
    g.fillStyle = '#0c0807'; g.beginPath(); g.ellipse(240, 100, 32, 20, 0, Math.PI, 0); g.fill(); for (let i = 0; i < 9; i++) { g.fillRect(212 + i * 6, 96, 3, 8 + ((i * 7) % 11)); }
    g.fillStyle = '#2a201c'; g.fillRect(238, 116, 3, 6);
    g.strokeStyle = '#1a1210'; g.lineWidth = 2; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(240 + sx * 14 - 5, 112); g.lineTo(240 + sx * 14 + 5, 112); g.stroke(); }
    if (s.sob > 0) { s.sob -= dt; g.strokeStyle = '#1a1210'; g.beginPath(); g.arc(240, 126, 5, 0, Math.PI); g.stroke(); }
    const rise = (wave + 1) * 7;
    g.fillStyle = '#241a1c'; g.beginPath(); g.moveTo(140, CH); g.quadraticCurveTo(150, 150 - rise, 240, 145 - rise); g.quadraticCurveTo(330, 150 - rise, 340, CH); g.fill();
    // таны гар
    g.fillStyle = '#1e1714'; g.beginPath(); g.ellipse(p.x, p.y + 40, 26, 14, -0.3, 0, 7); g.fill(); g.fillRect(p.x + 8, p.y + 40, 40, 70);
    // амьсгал гаргах үе бүрт нэг удаа товшино
    if (p.justDown) {
      const good = wave < -0.75 && s.last !== cyc;
      if (good) { s.last = cyc; s.ok++; s.period += 0.45; hooks.audio?.note(330 - s.ok * 12, 0.9);
        const red = s.ok === 3; s.lines.push({ text: tr(LULL[Math.min(s.ok - 1, LULL.length - 1)]), a: 1, red });
        if (red) { setTimeout(() => hooks.audio?.voice(1.8, 0.05, 0.9), 600); s.lines.push({ text: tx('...бүүвэй, бүүвэй...', '...hush, hush...'), a: 1.4, red: true }); }
        if (s.ok >= 5) setTimeout(fin(win), 900);
      } else { s.miss++; s.sob = 1.2; hooks.audio?.childCry(); if (s.miss >= 3) setTimeout(fin(lose), 500); }
    }
    if (FIRST && t < 5 && s.ok === 0) sub(g, tx('...түүний амьсгалыг дага.', '...follow her breathing.'), 40, (5 - t) / 5 * 0.6);
    s.lines.forEach((l, i) => { l.a -= dt * 0.25; sub(g, l.text, 230 + (i % 3) * 16 - (s.lines.length > 3 ? 16 : 0), Math.max(0, l.a) * 0.8, l.red ? '#8a2a24' : BONE); });
    s.lines = s.lines.filter((l) => l.a > 0);
  }} />;
}

// ===================== ШҮҮГЭЭНД НУУГДАХ =====================
function Breath({ win, lose }: P) {
  const st = useRef({ t: 0, b: 1, prevHeld: false, ph: -1.2 + Math.random() * 1.5 }); const fin = useMemo(once, []);
  const T = 12;
  return <Stage draw={(g, dt, t, p, held) => {
    const s = st.current; dbg(s); s.t += dt;
    const prox = Math.max(0, Math.min(1, (0.45 + 0.55 * Math.sin(s.t * 0.95 + s.ph) * Math.cos(s.t * 0.31)) * Math.min(1, s.t / 2.5)));
    (s as Record<string, unknown>).prox = prox;
    if (held !== s.prevHeld) { hooks.audio?.breathe(!held); s.prevHeld = held; }
    s.b = Math.max(0, Math.min(1, s.b + (held ? -0.14 : 0.32) * dt));
    if (prox > 0.62 && !held) { fin(lose)(); return; }
    if (s.b <= 0 && prox > 0.35) { fin(lose)(); return; }
    if (Math.random() < prox * dt * 3) hooks.audio?.step('wood');
    if (s.t >= T) { fin(win)(); return; }
    // шүүгээний завсраар
    g.fillStyle = '#030303'; g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#16120f'; g.fillRect(0, 0, CW, CH);
    const fx = 240 + Math.sin(s.t * 0.7 + s.ph) * 160 * (1 - prox); const sc = 0.5 + prox * 1.6;
    g.fillStyle = '#060404'; g.beginPath(); g.ellipse(fx, 190 - 60 * sc, 26 * sc, 34 * sc, 0.3, 0, 7); g.fill(); g.fillRect(fx - 40 * sc, 190 - 30 * sc, 80 * sc, 200 * sc);
    if (prox > 0.55) { g.fillStyle = `rgba(230,230,235,${(prox - 0.55) * 2})`; g.fillRect(fx - 10 * sc, 190 - 64 * sc, 3, 3); g.fillRect(fx + 8 * sc, 190 - 64 * sc, 3, 3); }
    g.fillStyle = '#020101'; for (let x = 0; x < CW; x += 48) g.fillRect(x, 0, 38, CH);
    // амьсгаа давчдах — захаас харанхуй
    const suff = held ? 1 - s.b : 0; const vg = g.createRadialGradient(CW / 2, CH / 2, 40 + (1 - suff) * 160, CW / 2, CH / 2, 280); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.4 + suff * 0.6})`); g.fillStyle = vg; g.fillRect(0, 0, CW, CH);
    if (!held && prox > 0.45) sub(g, '...', 280, (prox - 0.45) * 3, '#8a2a24');
    if (FIRST && s.t < 3.5) sub(g, tx('...амьсгаагаа дар.', '...hold your breath.'), 40, (3.5 - s.t) / 3.5 * 0.6);
    void p; void t;
  }} />;
}

// ===================== МӨС ЦООЛОХ → УС ТАТАХ =====================
function Ice({ win, lose }: P) {
  const st = useRef({ phase: 'crack' as 'crack' | 'pull', taps: 0, frost: 0, cracks: [] as [number, number, number, number][], face: 0, ten: 0.3, depth: 0, slip: 0 });
  const fin = useMemo(once, []);
  return <Stage draw={(g, dt, t, p, held) => {
    const s = st.current; dbg(s);
    if (s.phase === 'crack') {
      s.frost += dt / 8; if (s.frost >= 1) { fin(lose)(); return; }
      noiseRect(g, 0, 0, CW, CH, [52, 66, 78], 0.25, 2);
      g.strokeStyle = 'rgba(200,220,235,0.5)'; g.lineWidth = 1; for (const [a, b, c, d] of s.cracks) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.strokeStyle = 'rgba(10,20,28,0.5)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo((i * 83) % CW, 0); g.bezierCurveTo((i * 41) % CW, 120, (i * 133) % CW, 180, (i * 59) % CW, CH); g.stroke(); }
      g.fillStyle = 'rgba(20,30,40,0.6)'; g.beginPath(); g.ellipse(240, 150, 22, 14, 0, 0, 7); g.fill();
      const hr = s.taps * 4; g.fillStyle = '#05080a'; g.beginPath(); g.ellipse(240, 150, hr, hr * 0.7, 0, 0, 7); g.fill();
      if (s.face > 0) { s.face -= dt * 0.6; g.fillStyle = `rgba(170,175,180,${Math.min(1, s.face) * 0.5})`; g.beginPath(); g.ellipse(300, 120, 26, 34, 0, 0, 7); g.fill(); g.fillStyle = `rgba(0,0,0,${Math.min(1, s.face) * 0.6})`; g.fillRect(290, 112, 5, 4); g.fillRect(306, 112, 5, 4); g.fillRect(292, 134, 18, 3); }
      const fr = g.createRadialGradient(240, 150, 60 + (1 - s.frost) * 220, 240, 150, 300); fr.addColorStop(0, 'rgba(220,235,245,0)'); fr.addColorStop(1, `rgba(220,235,245,${s.frost * 0.8})`); g.fillStyle = fr; g.fillRect(0, 0, CW, CH);
      if (p.justDown) {
        hooks.audio?.crack(); s.taps++;
        for (let i = 0; i < 2; i++) { const a = Math.random() * 7; const r0 = s.taps * 4; s.cracks.push([240 + Math.cos(a) * r0, 150 + Math.sin(a) * r0 * 0.7, 240 + Math.cos(a) * (r0 + 30 + Math.random() * 50), 150 + Math.sin(a) * (r0 + 30) * 0.7]); }
        if (s.taps === 10) { s.face = 1.5; hooks.audio?.stinger(0.6); stat('sanity', -5); }
        if (s.taps >= 15) { s.phase = 'pull'; hooks.audio?.ice(); }
      }
      return;
    }
    // олс татах
    s.ten += (held ? 0.7 : -0.5) * dt + (Math.random() - 0.5) * 0.3 * dt; s.ten = Math.max(0, Math.min(1, s.ten));
    if (s.ten >= 0.97) { s.ten = 0.45; s.depth = Math.max(0, s.depth - 0.3); hooks.audio?.fail(); s.slip = 0.4; }
    if (s.ten > 0.4 && s.ten < 0.85) s.depth += dt / 2.6;
    if (s.depth >= 1) { fin(win)(); return; }
    if (s.slip > 0) s.slip -= dt;
    g.fillStyle = '#020304'; g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#4a5a68'; g.fillRect(0, 0, CW, 40);
    const by = 40 + (1 - s.depth) * 230; const sag = (1 - s.ten) * 30;
    g.strokeStyle = '#8a7a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(240, 0); g.quadraticCurveTo(240 + sag + (s.ten > 0.85 ? (Math.random() - 0.5) * 6 : 0), by / 2, 240, by); g.stroke();
    g.fillStyle = '#5a6a78'; g.beginPath(); g.moveTo(222, by); g.lineTo(258, by); g.lineTo(252, by + 30); g.lineTo(228, by + 30); g.fill();
    if (s.slip > 0) { g.fillStyle = `rgba(255,255,255,${s.slip * 0.2})`; g.fillRect(0, 0, CW, CH); }
    void t;
  }} />;
}

// ===================== НЭГЖИХ =====================
function Search({ win, loot }: P & { loot?: [string, number][] }) {
  const st = useRef({ p: 0 }); const fin = useMemo(once, []);
  useEffect(() => { hooks.audio?.rummage(); const i = setInterval(() => hooks.audio?.rummage(), 450); return () => clearInterval(i); }, []);
  return <Stage light={90} draw={(g, dt, t, p) => {
    const s = st.current; dbg(s); s.p = Math.min(1, s.p + dt / 1.2);
    noiseRect(g, 0, 0, CW, CH, [40, 32, 24], 0.45, 11);
    for (let i = 0; i < 14; i++) { g.fillStyle = ['#2a2420', '#3a3028', '#1a1612'][i % 3]; g.fillRect(40 + ((i * 71) % 380), 40 + ((i * 37) % 200), 30 + (i % 4) * 10, 18 + (i % 3) * 8); }
    if (s.p >= 1) {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, CW, CH);
      const items = loot?.length ? loot.map(([id, n]) => `${tr(ITEMS[id]?.name)}${n > 1 ? ' ×' + n : ''}`) : [tx('...юу ч алга.', '...nothing.')];
      items.forEach((it, i) => sub(g, '— ' + it, 120 + i * 18, 0.9));
      if (p.justDown || s.p >= 1 && t > 2.6) fin(win)();
    }
  }} />;
}

const HINT: Record<string, [string, string]> = {
  wires: ['Гар чийдэнгээр гэрэлтүүлж, утас бүрийг ижил өнгийн баруун клемм рүү чирж холбо.', 'Light it up and drag each wire to the terminal of the same colour.'],
  chop: ['Цайвар зураас дүнзний ан цавтай давхцах мөчид ДАР. 3 удаа оносон бол хагарна, 3 алдвал бүтэлгүйтнэ.', 'Click when the pale line meets the crack. 3 hits split it; 3 misses fail.'],
  match: ['Шүдэнзээ ДАРЖ БАРИАД хажуу тийш хурдан зур. Гал авалцсаны дараа салхи шуугих үед ДАРЖ БАРИЖ халхал — хэт удаан халхалбал унтарна.', 'Hold and swipe fast to strike. Then hold to shield the flame only when the wind rushes in.'],
  fan: ['ДАРЖ БАРИЖ үлээ, амьсгаа дуусахаас өмнө тавь. Гал өндөрсөх хүртэл давт.', 'Hold to blow, release before you run out of breath. Repeat until the fire rises.'],
  tune: ['Шкал дээр чирж (эсвэл ←/→) зүүг хөдөлгө. Шуугиан арилж, гэрэл тод болох газар тогтоо.', 'Drag the dial (or ←/→). Hold where the static clears and the lamp brightens.'],
  hammer: ['Цагираг хадаасны толгой дээр хамгийн жижиг болох үед ДАР. 3 хадаас.', 'Click when the ring shrinks onto the nail head. 3 nails.'],
  lullaby: ['Хөнжил доошлох буюу амьсгаа гаргах бүрт нэг удаа ДАР. 5 удаа тааруул.', 'Click once each time the blanket sinks — on her out-breath. Match 5.'],
  breath: ['Сүүдэр ойртоход ДАРЖ БАРИЖ амьсгаагаа дар. Холдоход тавьж амьсгал — удаан барьвал амьсгаа давчдана.', 'Hold to hold your breath when it comes close. Release when it moves away.'],
  ice: ['Мөсийг олон удаа ДАРЖ цоол. Дараа нь ДАРЖ БАРИЖ олсоо тат — чичирч эхэлбэл суллаад дахин тат.', 'Click to break the ice. Then hold to pull the rope; ease off when it shakes.'],
  search: ['', ''],
};

export function MiniHost() {
  const m = useGame((s) => s.mini); useGame((s) => s.settings.lang);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.code === 'Escape' && S().mini?.cancellable) closeMini('cancel'); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);
  if (!m) return null;
  const win = () => closeMini('win'); const lose = () => closeMini('lose');
  FIRST = firstTime(m, m.kind === 'fan' ? 'fan2' : m.kind);
  const key = m.kind + (m.title.en ?? '');
  let body: React.ReactNode = null;
  switch (m.kind) {
    case 'wires': body = <Wires key={key} n={m.n ?? 4} win={win} lose={lose} />; break;
    case 'chop': body = <Chop key={key} win={win} lose={lose} />; break;
    case 'match': body = <Match key={key} win={win} lose={lose} />; break;
    case 'fan': body = <Fan key={key} win={win} lose={lose} />; break;
    case 'tune': body = <Tune key={key} win={win} lose={lose} msg={m.msg} secret={m.secret} />; break;
    case 'hammer': body = <Hammer key={key} win={win} lose={lose} />; break;
    case 'lullaby': body = <Lullaby key={key} win={win} lose={lose} />; break;
    case 'breath': body = <Breath key={key} win={win} lose={lose} />; break;
    case 'ice': body = <Ice key={key} win={win} lose={lose} />; break;
    case 'search': body = <Search key={key} win={win} lose={lose} loot={m.loot} />; break;
  }
  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/90 p-2">
      <div className="fadein relative font-mono" style={{ width: 'min(96vw, 820px, calc((100vh - 96px) * 1.6))' }}>
        <div className="mb-1 flex items-center justify-between px-1 text-[10px] tracking-[0.35em] text-bone/35">
          <span>{tr(m.title).toUpperCase()}</span>
          {m.cancellable && <button className="px-2 text-bone/40 hover:text-bone/80" onClick={() => closeMini('cancel')}>✕</button>}
        </div>
        <div className="border border-[#1a1614] shadow-[0_0_80px_#000]">{body}</div>
        {FIRST && HINT[m.kind]?.[0] && <div className="mt-2 px-1 text-center text-[11px] leading-snug text-bone/55">{HINT[m.kind][S().settings.lang === 'mn' ? 0 : 1]}<span className="text-bone/30">{m.cancellable ? (S().settings.lang === 'mn' ? '  ·  [Esc] болих' : '  ·  [Esc] give up') : ''}</span></div>}
      </div>
    </div>
  );
}
void DIM; void RUST; void EMBER;
