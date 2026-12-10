// Voxel маягийн дүрүүд — boxes-оор угсарна. Isaac/Mewgenics шиг энгийн, уран сайхны хэлбэр.
import * as THREE from 'three';
import { flat } from './textures';

export interface FigOpts { h?: number; coat?: number; head?: number; hair?: number; pants?: number; ribbon?: boolean; eyes?: number; dark?: boolean; deel?: boolean; hat?: number; beard?: boolean }

const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b;
};

export function makeFigure(o: FigOpts = {}): THREE.Group {
  const H = o.h ?? 1.7, s = H / 1.7; const g = new THREE.Group();
  const coat = o.dark ? flat(0x050506) : flat(o.coat ?? 0x3a4a5a);
  const skin = o.dark ? flat(0x020203) : flat(o.head ?? 0xc89a74);
  const pants = o.dark ? coat : flat(o.pants ?? 0x23262b);
  const hair = o.dark ? coat : flat(o.hair ?? 0x14110f);
  // хөл
  if (!o.deel) { g.add(box(0.16 * s, 0.8 * s, 0.18 * s, pants, -0.1 * s, 0.4 * s, 0)); g.add(box(0.16 * s, 0.8 * s, 0.18 * s, pants, 0.1 * s, 0.4 * s, 0)); }
  else g.add(box(0.46 * s, 0.85 * s, 0.32 * s, coat, 0, 0.43 * s, 0));
  // их бие
  const torso = box(0.44 * s, 0.62 * s, 0.26 * s, coat, 0, 1.1 * s, 0); g.add(torso);
  if (o.deel) g.add(box(0.06 * s, 0.05 * s, 0.28 * s, flat(0xc98a2b), 0, 0.88 * s, 0.0)); // бүс
  // гар
  g.add(box(0.12 * s, 0.6 * s, 0.14 * s, coat, -0.29 * s, 1.08 * s, 0));
  g.add(box(0.12 * s, 0.6 * s, 0.14 * s, coat, 0.29 * s, 1.08 * s, 0));
  // толгой
  const head = box(0.3 * s, 0.32 * s, 0.3 * s, skin, 0, 1.58 * s, 0); head.name = 'head'; g.add(head);
  g.add(box(0.32 * s, 0.1 * s, 0.32 * s, hair, 0, 1.75 * s, 0));
  g.add(box(0.32 * s, 0.22 * s, 0.06 * s, hair, 0, 1.62 * s, 0.13 * s));
  if (o.hat !== undefined) { g.add(box(0.38 * s, 0.14 * s, 0.38 * s, flat(o.hat), 0, 1.8 * s, 0)); g.add(box(0.1 * s, 0.1 * s, 0.1 * s, flat(0xb02020), 0, 1.91 * s, 0)); }
  if (o.beard) g.add(box(0.22 * s, 0.12 * s, 0.05 * s, flat(0xd8d8d0), 0, 1.45 * s, -0.16 * s));
  if (o.ribbon) { g.add(box(0.2 * s, 0.08 * s, 0.06 * s, flat(0xc0262b, 0x300000), 0, 1.76 * s, 0.18 * s)); }
  // нүд (нүүр -Z тал руу)
  const eye = flat(o.eyes ?? 0x111111, o.eyes ? o.eyes : 0);
  g.add(box(0.05 * s, 0.04 * s, 0.02 * s, eye, -0.07 * s, 1.6 * s, -0.155 * s));
  g.add(box(0.05 * s, 0.04 * s, 0.02 * s, eye, 0.07 * s, 1.6 * s, -0.155 * s));
  g.traverse((m) => { (m as THREE.Mesh).matrixAutoUpdate = true; });
  return g;
}

/** Хэвтэж буй хүүхэд — хөнжилд ороосон */
export function makeSleeper(h: number, blanket: number, hair: number): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.5, 0.22, h * 0.8, flat(blanket), 0, 0.11, 0.1));
  g.add(box(0.26, 0.24, 0.26, flat(0xc89a74), 0, 0.14, -h * 0.35));
  g.add(box(0.28, 0.1, 0.28, flat(hair), 0, 0.27, -h * 0.35));
  return g;
}

/** Сүүдэр / Ажиглагч — урт, нарийн, гэрэлтэй нүдтэй */
export function makeEntity(kind: 'shadow' | 'watcher'): THREE.Group {
  const g = makeFigure({ h: kind === 'shadow' ? 2.3 : 2.05, dark: true, eyes: kind === 'shadow' ? 0xffffff : 0xd02020 });
  g.scale.x = 0.8; return g;
}
