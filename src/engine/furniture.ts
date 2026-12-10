// Тавилгын загварууд — энгийн хайрцаг биш, хэлбэр дүрстэй, cel-shading + хар хүрээтэй (60 Seconds маяг).
import * as THREE from 'three';
import { flat, glowMat, mat, outline, rng } from './textures';
import type { Box } from '@/world/types';

type M = THREE.Material;
const G = () => new THREE.Group();
const geoC = new Map<string, THREE.BoxGeometry>();
const bg = (w: number, h: number, d: number) => { const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`; let g = geoC.get(k); if (!g) { g = new THREE.BoxGeometry(w, h, d); geoC.set(k, g); } return g; };
function bx(p: THREE.Object3D, w: number, h: number, d: number, m: M, x: number, y: number, z: number, ol = 0.025, name?: string) {
  const me = new THREE.Mesh(bg(w, h, d), m); me.position.set(x, y, z); if (name) me.name = name; p.add(me); if (ol > 0) outline(me, ol); return me;
}
function cyl(p: THREE.Object3D, rt: number, rb: number, h: number, m: M, x: number, y: number, z: number, ol = 0.02, seg = 10) {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); me.position.set(x, y, z); p.add(me); if (ol > 0) outline(me, ol); return me;
}
/** Урд тал руу чиглүүлэх: (fx, fz) — урд талын нормаль */
function orient(g: THREE.Group, fx: number, fz: number) { g.rotation.y = Math.atan2(fx, fz); return g; }
/** Эргүүлсэн үед өргөн/гүн солигдоно */
const dims = (b: Box, fx: number) => (Math.abs(fx) > 0.5 ? [b.s[2], b.s[1], b.s[0]] : [b.s[0], b.s[1], b.s[2]]);

const WOOD = () => mat('planks', 1, 1); const DARKWOOD = () => mat('planks', 1, 1, 0x8a6a50); const METAL = () => mat('metal');
const KNOB = flat(0xc8a040);

export type Builder = (b: Box, fx: number, fz: number) => THREE.Group;

export const MODELS: Record<string, Builder> = {
  stove: (b) => {
    const g = G(); const [w, h, d] = b.s; const y0 = -h / 2; const lh = 0.14;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.08, lh, 0.08, flat(0x1a1a1c), sx * (w / 2 - 0.08), y0 + lh / 2, sz * (d / 2 - 0.08), 0.015);
    bx(g, w, h - lh - 0.05, d, METAL(), 0, y0 + lh + (h - lh - 0.05) / 2, 0);
    bx(g, w + 0.08, 0.05, d + 0.08, flat(0x18181a), 0, h / 2 - 0.025, 0, 0.02);
    bx(g, w * 0.46, h * 0.34, 0.03, glowMat(0x220800), 0, y0 + lh + h * 0.26, d / 2 + 0.01, 0.02, 'stoveGlow');
    bx(g, w * 0.5, 0.04, 0.05, flat(0x8a8a90), 0, y0 + lh + h * 0.46, d / 2 + 0.02, 0.01);
    const ph = 2.6 - (b.p[1] + h / 2); cyl(g, 0.09, 0.09, ph, flat(0x2a2a2e), -w * 0.1, h / 2 + ph / 2, -d * 0.3, 0.02);
    const k = cyl(g, 0.12, 0.14, 0.18, flat(0x7a7a6a), w * 0.22, h / 2 + 0.09, d * 0.1, 0.02); cyl(k, 0.02, 0.03, 0.14, flat(0x7a7a6a), 0.15, 0.02, 0, 0.01).rotation.z = -1.0;
    cyl(g, 0.16, 0.14, 0.16, flat(0x3a2a20), -w * 0.22, h / 2 + 0.08, d * 0.15, 0.02);
    return g;
  },
  bed: (b) => {
    const g = G(); const [w, h, d] = b.s; const y0 = -h / 2; const long = w > d; const L = long ? w : d, S = long ? d : w;
    const ax = (u: number, v: number): [number, number] => (long ? [u, v] : [v, u]);
    const sz = (l: number, s: number): [number, number] => (long ? [l, s] : [s, l]);
    const [fw, fd] = sz(L, S); bx(g, fw, 0.22, fd, DARKWOOD(), 0, y0 + 0.11, 0);
    const [mw, md] = sz(L - 0.08, S - 0.08); bx(g, mw, 0.16, md, mat('felt'), 0, y0 + 0.3, 0);
    const [hx, hz] = ax(-L / 2 + 0.03, 0); const [hw, hd] = sz(0.06, S + 0.04); bx(g, hw, 0.6, hd, DARKWOOD(), hx, y0 + 0.3, hz);
    const [px, pz] = ax(-L / 2 + 0.28, 0); const [pw, pd] = sz(0.34, S * 0.7); bx(g, pw, 0.1, pd, flat(0xece4d4), px, y0 + 0.43, pz, 0.02);
    const [bx2, bz2] = ax(L / 2 - 0.3, 0); const [bw, bd] = sz(0.5, S - 0.04); bx(g, bw, 0.08, bd, flat(b.color ?? 0x8a3a3a), bx2, y0 + 0.42, bz2, 0.02);
    return g;
  },
  table: (b) => {
    const g = G(); const [w, h, d] = b.s; const y0 = -h / 2;
    bx(g, w, 0.07, d, WOOD(), 0, h / 2 - 0.035, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.07, h - 0.07, 0.07, DARKWOOD(), sx * (w / 2 - 0.1), y0 + (h - 0.07) / 2, sz * (d / 2 - 0.1), 0.015);
    bx(g, w * 0.4, 0.01, d + 0.02, mat('rug', 1, 1), 0, h / 2 + 0.006, 0, 0);
    return g;
  },
  stool: (b) => {
    const g = G(); const [w, h] = b.s; const y0 = -h / 2;
    cyl(g, w / 2, w / 2, 0.06, WOOD(), 0, h / 2 - 0.03, 0, 0.02, 12);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const l = cyl(g, 0.025, 0.03, h - 0.06, DARKWOOD(), Math.cos(a) * w * 0.32, y0 + (h - 0.06) / 2, Math.sin(a) * w * 0.32, 0.01, 6); l.rotation.z = Math.cos(a) * 0.08; }
    return g;
  },
  cupboard: (b, fx, fz) => {
    const g = G(); const [w, h, d] = dims(b, fx); const y0 = -h / 2;
    bx(g, w, h, d, WOOD(), 0, 0, 0);
    bx(g, w + 0.06, 0.05, d + 0.06, DARKWOOD(), 0, h / 2, 0, 0.015);
    const doorH = h * 0.55; for (const sx of [-1, 1]) { bx(g, w / 2 - 0.05, doorH, 0.03, DARKWOOD(), sx * w / 4, y0 + 0.08 + doorH / 2, d / 2 + 0.01, 0.015); bx(g, 0.04, 0.04, 0.04, KNOB, sx * 0.06, y0 + 0.08 + doorH * 0.55, d / 2 + 0.04, 0.008); }
    bx(g, w - 0.08, 0.03, d * 0.6, DARKWOOD(), 0, y0 + doorH + 0.25, d * 0.15, 0.01);
    const r = rng(Math.round(b.p[0] * 100 + b.p[2] * 7)); for (let i = 0; i < 4; i++) cyl(g, 0.05, 0.05, 0.1 + r() * 0.1, flat([0xc84a2a, 0x4a7aa0, 0xe0d0a0, 0x7a9a5a][i]), -w / 2 + 0.14 + i * (w - 0.28) / 3, y0 + doorH + 0.32 + 0.05, d * 0.15, 0.012);
    return orient(g, fx, fz);
  },
  wardrobe: (b, fx, fz) => {
    const g = G(); const [w, h, d] = dims(b, fx);
    bx(g, w, h, d, DARKWOOD(), 0, 0, 0);
    bx(g, w + 0.06, 0.06, d + 0.06, WOOD(), 0, h / 2, 0, 0.015);
    for (const sx of [-1, 1]) { bx(g, w / 2 - 0.05, h - 0.2, 0.03, WOOD(), sx * w / 4, 0, d / 2 + 0.01, 0.015); bx(g, 0.03, 0.12, 0.04, KNOB, sx * 0.05, 0.05, d / 2 + 0.04, 0.008); }
    return orient(g, fx, fz);
  },
  cabinet: (b, fx, fz) => {
    const g = G(); const [w, h, d] = dims(b, fx); const y0 = -h / 2;
    bx(g, w, h, d, WOOD(), 0, 0, 0);
    for (let i = 0; i < 2; i++) { bx(g, w - 0.08, h * 0.38, 0.03, DARKWOOD(), 0, y0 + h * 0.25 + i * h * 0.45, d / 2 + 0.01, 0.012); bx(g, 0.12, 0.03, 0.04, KNOB, 0, y0 + h * 0.3 + i * h * 0.45, d / 2 + 0.04, 0.006); }
    return orient(g, fx, fz);
  },
  radio: (b, fx, fz) => {
    const g = G(); const [w, h, d] = dims(b, fx);
    bx(g, w, h, d, mat('planks', 1, 1, 0x6a4a30), 0, 0, 0);
    const sp = cyl(g, h * 0.32, h * 0.32, 0.02, flat(0x2a2220), -w * 0.22, 0.02, d / 2 + 0.01, 0.01, 14); sp.rotation.x = Math.PI / 2;
    bx(g, w * 0.42, h * 0.16, 0.02, glowMat(0x553311), w * 0.2, h * 0.15, d / 2 + 0.01, 0.01, 'radioDial');
    for (const sx of [0.08, 0.32]) { const k = cyl(g, 0.035, 0.035, 0.04, flat(0xd0c8b0), sx * w, -h * 0.22, d / 2 + 0.02, 0.008); k.rotation.x = Math.PI / 2; }
    bx(g, 0.02, 0.5, 0.02, flat(0x909090), w * 0.4, h / 2 + 0.25, -d * 0.3, 0.006).rotation.z = 0.4;
    return orient(g, fx, fz);
  },
  chest: (b, fx, fz) => {
    const g = G(); const [w, h, d] = dims(b, fx);
    bx(g, w, h * 0.8, d, mat('chest'), 0, -h * 0.1, 0);
    bx(g, w + 0.04, h * 0.2, d + 0.04, mat('chest', 1, 1, 0xd88060), 0, h * 0.4, 0, 0.02);
    for (const sx of [-1, 1]) bx(g, 0.04, h * 0.9, 0.02, flat(0xd8a838), sx * (w / 2 - 0.08), -0.02, d / 2 + 0.03, 0.006);
    bx(g, 0.1, 0.08, 0.03, flat(0xd8a838), 0, h * 0.25, d / 2 + 0.03, 0.006);
    return orient(g, fx, fz);
  },
  shelf: (b, fx, fz) => {
    const g = G(); const [w, h, d] = dims(b, fx); const y0 = -h / 2; const r = rng(Math.round(Math.abs(b.p[0] * 131 + b.p[2] * 17)) + 3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.05, h, 0.05, METAL(), sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03), 0.01);
    const COLS = [0xc84a2a, 0x4a7aa0, 0xe0c060, 0x7a9a5a, 0xd0d0c8, 0x8a5a3a];
    for (let i = 0; i < 4; i++) {
      const y = y0 + 0.1 + i * (h - 0.15) / 3; bx(g, w, 0.04, d, METAL(), 0, y, 0, 0.012);
      if (i === 3) continue;
      for (let x = -w / 2 + 0.12; x < w / 2 - 0.1; x += 0.16 + r() * 0.12) {
        if (r() < 0.35) continue;
        const c = COLS[Math.floor(r() * COLS.length)];
        if (r() < 0.5) cyl(g, 0.05, 0.05, 0.12 + r() * 0.08, flat(c), x, y + 0.1, (r() - 0.5) * d * 0.4, 0.01, 8);
        else bx(g, 0.1, 0.1 + r() * 0.12, 0.14, flat(c), x, y + 0.1, (r() - 0.5) * d * 0.4, 0.01);
      }
    }
    return orient(g, fx, fz);
  },
  counter: (b) => {
    const g = G(); const [w, h, d] = b.s;
    bx(g, w, h - 0.05, d, mat('planks', 1, 1, 0x9a7a5a), 0, -0.025, 0);
    bx(g, w + 0.08, 0.05, d + 0.08, DARKWOOD(), 0, h / 2 - 0.025, 0, 0.015);
    return g;
  },
  desk: (b) => {
    const g = G(); const [w, h, d] = b.s; const y0 = -h / 2;
    bx(g, w, 0.05, d, mat('planks', 1, 1, 0xb08a60), 0, h / 2 - 0.025, 0);
    for (const sx of [-1, 1]) bx(g, 0.05, h - 0.05, d * 0.8, METAL(), sx * (w / 2 - 0.06), y0 + (h - 0.05) / 2, 0, 0.012);
    bx(g, w * 0.9, 0.05, 0.3, mat('planks'), 0, y0 + h * 0.45, -d / 2 - 0.25, 0.012);
    return g;
  },
  hbed: (b) => {
    const g = G(); const [w, h, d] = b.s; const y0 = -h / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.025, 0.025, h - 0.15, flat(0xc8c8c8), sx * (w / 2 - 0.05), y0 + (h - 0.15) / 2, sz * (d / 2 - 0.05), 0.008, 6);
    bx(g, w, 0.15, d, flat(0xdadada), 0, h / 2 - 0.075, 0, 0.02);
    bx(g, w * 0.7, 0.08, 0.3, flat(0xf0f0f0), 0, h / 2 + 0.03, -d / 2 + 0.22, 0.012);
    bx(g, w + 0.02, 0.4, 0.04, flat(0xb0b0b0), 0, h / 2 + 0.1, -d / 2, 0.012);
    return g;
  },
  crate: (b) => {
    const g = G(); const [w, h, d] = b.s;
    bx(g, w, h, d, mat('planks', 1, 1, 0xb08a5a), 0, 0, 0);
    for (const sy of [-1, 1]) { bx(g, w + 0.03, 0.06, d + 0.03, DARKWOOD(), 0, sy * (h / 2 - 0.05), 0, 0.01); }
    bx(g, 0.06, h * 1.2, 0.03, DARKWOOD(), 0, 0, d / 2 + 0.01, 0.008).rotation.z = Math.atan2(h, w);
    return g;
  },
  filecab: (b, fx, fz) => {
    const g = G(); const [w, h, d] = dims(b, fx); const y0 = -h / 2;
    bx(g, w, h, d, mat('metal', 1, 1, 0x8a9a8a), 0, 0, 0);
    for (let i = 0; i < 4; i++) { bx(g, w - 0.08, h * 0.2, 0.02, mat('metal', 1, 1, 0x9aaa9a), 0, y0 + 0.15 + i * h * 0.24, d / 2 + 0.01, 0.008); bx(g, 0.14, 0.03, 0.03, flat(0xc8c8c8), 0, y0 + 0.2 + i * h * 0.24, d / 2 + 0.03, 0.005); }
    return orient(g, fx, fz);
  },
  generator: (b) => {
    const g = G(); const [w, h, d] = b.s;
    bx(g, w, h * 0.7, d, mat('metal', 1, 1, 0x6a7a4a), 0, -h * 0.15, 0);
    const c = cyl(g, h * 0.28, h * 0.28, w * 0.8, mat('metal', 1, 1, 0x4a5a3a), 0, h * 0.3, 0, 0.02, 12); c.rotation.z = Math.PI / 2;
    cyl(g, 0.05, 0.05, 0.6, flat(0x2a2a2a), w * 0.35, h * 0.6, -d * 0.3, 0.01, 6);
    bx(g, 0.16, 0.1, 0.03, glowMat(0x400000), -w * 0.3, h * 0.1, d / 2 + 0.01, 0.01, 'genLed');
    return g;
  },
  // ---------- чимэглэл ----------
  carpet: (b, fx, fz) => { const g = G(); const [w, h, d] = dims(b, fx); bx(g, w, h, d, mat('rug', 2, 2), 0, 0, 0, 0.02); return orient(g, fx, fz); },
  lamp: (b) => {
    const g = G(); const cord = 2.6 - b.p[1];
    bx(g, 0.012, cord, 0.012, flat(0x111111), 0, cord / 2, 0, 0);
    cyl(g, 0.16, 0.05, 0.1, flat(0x3a5a3a), 0, 0.07, 0, 0.012, 12);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat(0x333333)); bulb.name = 'bulb'; g.add(bulb);
    return g;
  },
  boots: (b) => { const g = G(); for (const sx of [-1, 1]) { bx(g, 0.12, 0.32, 0.14, flat(0xd8ccb0), sx * 0.08, 0, 0, 0.012); bx(g, 0.12, 0.08, 0.26, flat(0x8a3a2a), sx * 0.08, -0.13, 0.06, 0.012); } void b; return g; },
  coat: (b, fx, fz) => { const g = G(); bx(g, 0.5, 0.05, 0.05, DARKWOOD(), 0, 0.5, 0, 0.01); bx(g, 0.42, 0.9, 0.08, flat(0x4a6a8a), -0.06, 0.02, 0.04, 0.015); bx(g, 0.3, 0.7, 0.08, flat(0x8a3a3a), 0.12, 0.1, 0.08, 0.015); void b; return orient(g, fx, fz); },
  bucket: (b) => { const g = G(); cyl(g, 0.17, 0.13, 0.3, flat(0x8a9aaa), 0, 0, 0, 0.015, 12); cyl(g, 0.15, 0.15, 0.01, flat(0x5a7aa0), 0, 0.14, 0, 0, 12); void b; return g; },
  wallshelf: (b, fx, fz) => {
    const g = G(); const [w] = dims(b, fx); bx(g, w, 0.04, 0.22, WOOD(), 0, 0, 0, 0.012);
    for (let i = 0; i < 4; i++) { const c = cyl(g, 0.07, 0.05, 0.07, flat([0xe8e0d0, 0x4a7aa0, 0xd8b060, 0xe8e0d0][i]), -w / 2 + 0.12 + i * (w - 0.24) / 3, 0.055, 0, 0.01, 10); void c; }
    return orient(g, fx, fz);
  },
  photo: (b, fx, fz) => { const g = G(); const [w, h] = dims(b, fx); bx(g, w, h, 0.03, flat(0x3a2a1a), 0, 0, 0, 0.01); bx(g, w * 0.78, h * 0.78, 0.01, flat(0xb8a888), 0, 0, 0.02, 0); return orient(g, fx, fz); },
};
