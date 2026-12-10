// RoomDef → Three.js объект. Хана, шал, гэрэл, мод, хаалга, авах эд зүйлс.
import * as THREE from 'three';
import type { AABB } from '@/engine/Player';
import { flat, glowMat, mat, ps1, rng, signMat } from '@/engine/textures';
import { MODELS } from '@/engine/furniture';
import { ITEMS } from '@/data/lore';
import type { Box, DoorDef, Inter, LightDef, RoomDef } from './types';

export interface BuiltLight { light: THREE.PointLight; def: LightDef }
export interface Built {
  group: THREE.Group; colliders: AABB[];
  lights: BuiltLight[]; ids: Record<string, THREE.Mesh>;
  showBoxes: { mesh: THREE.Object3D; box: Box }[];
  pickups: { mesh: THREE.Object3D; inter: Inter }[];
  doorInters: (Inter & { door: DoorDef })[];
  half: [number, number];
}

export const windowMat = new THREE.MeshBasicMaterial({ color: 0x9fb7d6, transparent: true, opacity: 0.55, fog: true });
void ps1;
const geoCache = new Map<string, THREE.BoxGeometry>();
const boxGeo = (w: number, h: number, d: number) => { const k = `${w}|${h}|${d}`; let g = geoCache.get(k); if (!g) { g = new THREE.BoxGeometry(w, h, d); geoCache.set(k, g); } return g; };

export function buildRoom(def: RoomDef): Built {
  const g = new THREE.Group(); const cols: AABB[] = []; const ids: Record<string, THREE.Mesh> = {};
  const showBoxes: Built['showBoxes'] = []; const pickups: Built['pickups'] = []; const lights: BuiltLight[] = [];
  const [W, Dd] = def.size; const hw = W / 2, hd = Dd / 2;

  // ---- шал ----
  const fw = def.outdoor ? W + 60 : W, fd = def.outdoor ? Dd + 60 : Dd;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), mat(def.floor, fw / 2, fd / 2));
  floor.rotation.x = -Math.PI / 2; g.add(floor);

  if (!def.outdoor) {
    const H = def.h, t = 0.2, wm = (len: number) => mat(def.wall ?? 'plaster', len / 2, H / 2);
    const walls: [number, number, number, number][] = [[0, -hd - t / 2, W + 2 * t, t], [0, hd + t / 2, W + 2 * t, t], [-hw - t / 2, 0, t, Dd], [hw + t / 2, 0, t, Dd]];
    walls.forEach(([x, z, w, d]) => { const m = new THREE.Mesh(boxGeo(w, H, d), wm(Math.max(w, d))); m.position.set(x, H / 2, z); g.add(m); cols.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }); });
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, Dd), mat(def.ceil ?? 'concrete', W / 2, Dd / 2)); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; g.add(ceil);
    // ханын доод хүрээ (Isaac маягийн тод зааг)
    const trim = flat(0x15110d);
    [[0, -hd + 0.03, W, 0.06], [0, hd - 0.03, W, 0.06], [-hw + 0.03, 0, 0.06, Dd], [hw - 0.03, 0, 0.06, Dd]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(boxGeo(w, 0.12, d), trim); m.position.set(x, 0.06, z); g.add(m); });
  } else {
    const o = 1.5; // үл харагдах хил
    cols.push({ minX: -hw - o, maxX: hw + o, minZ: -hd - o, maxZ: -hd }, { minX: -hw - o, maxX: hw + o, minZ: hd, maxZ: hd + o }, { minX: -hw - o, maxX: -hw, minZ: -hd, maxZ: hd }, { minX: hw, maxX: hw + o, minZ: -hd, maxZ: hd });
  }

  // ---- boxes ----
  for (const b of def.boxes) {
    const [w, h, d] = b.s;
    if (b.model && MODELS[b.model]) {
      // урд тал өрөөний төв рүү харна
      const nx = b.p[0] / Math.max(1, hw), nz = b.p[2] / Math.max(1, hd);
      const [fx, fz] = Math.abs(nx) > Math.abs(nz) ? [-Math.sign(b.p[0]) || 1, 0] : [0, -Math.sign(b.p[2]) || 1];
      const grp = MODELS[b.model](b, fx, fz); grp.position.set(b.p[0], b.p[1], b.p[2]); if (b.rotY) grp.rotation.y += b.rotY;
      g.add(grp);
      grp.traverse((o) => { if (o.name && (o as THREE.Mesh).isMesh) ids[o.name] = o as THREE.Mesh; });
      if (b.id && !ids[b.id]) ids[b.id] = grp.children[0] as THREE.Mesh;
      if (b.show) { showBoxes.push({ mesh: grp, box: b }); grp.visible = b.show(); }
      if (b.collide) cols.push({ minX: b.p[0] - w / 2, maxX: b.p[0] + w / 2, minZ: b.p[2] - d / 2, maxZ: b.p[2] + d / 2 });
      continue;
    }
    let m: THREE.Material;
    if (b.sign) m = signMat(b.sign);
    else if (b.tex === 'window') m = b.id === 'houseWin' ? new THREE.MeshBasicMaterial({ color: 0x1a1410, fog: true }) : windowMat;
    else if (b.id) { const gm = glowMat(b.color ?? 0xffffff, b.emissive ?? 0); if (b.tex) gm.map = mat(b.tex).map; m = gm; }
    else if (b.tex) m = mat(b.tex, b.rep?.[0] ?? Math.max(1, Math.round(Math.max(w, d) / 1.6)), b.rep?.[1] ?? Math.max(1, Math.round(h / 1.6)), b.color ?? 0xffffff, b.emissive ?? 0);
    else m = flat(b.color ?? 0x777777, b.emissive ?? 0);
    const mesh = new THREE.Mesh(boxGeo(w, h, d), m);
    mesh.position.set(b.p[0], b.p[1], b.p[2]); if (b.rotY) mesh.rotation.y = b.rotY;
    g.add(mesh);
    if (b.id) ids[b.id] = mesh;
    if (b.show) { showBoxes.push({ mesh, box: b }); mesh.visible = b.show(); }
    if (b.collide) cols.push({ minX: b.p[0] - w / 2, maxX: b.p[0] + w / 2, minZ: b.p[2] - d / 2, maxZ: b.p[2] + d / 2 });
  }

  // ---- хаалганууд ----
  const doorInters: Built['doorInters'] = [];
  for (const dr of def.doors) {
    const [x, z] = dr.p;
    if (!def.outdoor) {
      const onZ = Math.abs(Math.abs(z) - hd) < 0.3;
      const m = new THREE.Mesh(boxGeo(onZ ? 1.05 : 0.08, 2.05, onZ ? 0.08 : 1.05), mat('door'));
      m.position.set(onZ ? x : Math.sign(x) * (hw - 0.03), 1.03, onZ ? Math.sign(z) * (hd - 0.03) : z); g.add(m);
      const fr = new THREE.Mesh(boxGeo(onZ ? 1.25 : 0.1, 2.2, onZ ? 0.1 : 1.25), flat(0x1c140c)); fr.position.copy(m.position); fr.position.y = 1.1; fr.position.add(new THREE.Vector3(onZ ? 0 : Math.sign(x) * 0.02, 0, onZ ? Math.sign(z) * 0.02 : 0)); g.add(fr);
    } else if (Math.abs(Math.abs(x) - hw) < 0.6 || Math.abs(Math.abs(z) - hd) < 0.6) {
      const alongX = Math.abs(Math.abs(z) - hd) < 0.6;
      for (const s of [-1.3, 1.3]) { const p = new THREE.Mesh(boxGeo(0.22, 1.8, 0.22), mat('bark')); p.position.set(x + (alongX ? s : 0), 0.9, z + (alongX ? 0 : s)); g.add(p); }
      const bar = new THREE.Mesh(boxGeo(alongX ? 2.8 : 0.14, 0.14, alongX ? 0.14 : 2.8), mat('bark')); bar.position.set(x, 1.8, z); g.add(bar);
    }
    const inward = new THREE.Vector2(-x, -z).normalize().multiplyScalar(def.outdoor ? 0.8 : 0.35);
    const py = def.outdoor && Math.abs(z) < hd - 1 && Math.abs(x) < hw - 1 ? 1.1 : 1.2;
    doorInters.push({ id: 'door_' + dr.id, door: dr, p: [x + inward.x, py, z + inward.y], r: def.outdoor ? 2.6 : 1.9, label: () => (typeof dr.label === 'function' ? dr.label() : dr.label ?? null), act: () => {} });
  }

  // ---- хашаа ----
  if (def.edge === 'fence') {
    const post = mat('planks', 1, 1, 0x9a8070); const rail = mat('planks', 4, 1, 0x8a7060);
    const gapped = (x: number, z: number) => def.doors.some((d) => Math.hypot(d.p[0] - x, d.p[1] - z) < 1.7);
    for (let i = -hw; i <= hw; i += 2) for (const z of [-hd, hd]) if (!gapped(i, z)) { const p = new THREE.Mesh(boxGeo(0.16, 1.4, 0.16), post); p.position.set(i, 0.7, z); g.add(p); }
    for (let i = -hd; i <= hd; i += 2) for (const x of [-hw, hw]) if (!gapped(x, i)) { const p = new THREE.Mesh(boxGeo(0.16, 1.4, 0.16), post); p.position.set(x, 0.7, i); g.add(p); }
    for (const z of [-hd, hd]) for (let i = -hw; i < hw; i += 2) if (!gapped(i + 1, z)) for (const y of [0.5, 1.1]) { const r = new THREE.Mesh(boxGeo(2, 0.08, 0.05), rail); r.position.set(i + 1, y, z); g.add(r); }
    for (const x of [-hw, hw]) for (let i = -hd; i < hd; i += 2) if (!gapped(x, i + 1)) for (const y of [0.5, 1.1]) { const r = new THREE.Mesh(boxGeo(0.05, 0.08, 2), rail); r.position.set(x, y, i + 1); g.add(r); }
  }

  // ---- мод (InstancedMesh) ----
  const trees: [number, number, number][] = [];
  const r = rng(def.scatter?.seed ?? 5);
  if (def.scatter?.ring || def.edge === 'trees' || def.edge === 'fence') {
    const n = def.scatter?.n ?? 40;
    for (let i = 0; i < n * 2; i++) {
      const side = Math.floor(r() * 4), off = 1.2 + r() * 8, along = (r() - 0.5) * 2;
      const x = side < 2 ? along * (hw + 6) : (side === 2 ? -1 : 1) * (hw + off);
      const z = side < 2 ? (side === 0 ? -1 : 1) * (hd + off) : along * (hd + 6);
      if (def.doors.some((d) => Math.hypot(d.p[0] - x, d.p[1] - z) < 3.5)) continue;
      trees.push([x, z, 0.8 + r() * 0.7]);
    }
  }
  if (def.scatter && !def.scatter.ring) {
    let tries = 0;
    while (trees.length < def.scatter.n + 400 && tries++ < 3000) {
      const x = (r() - 0.5) * (W - 1.5), z = (r() - 0.5) * (Dd - 1.5);
      if (def.scatter.pathX && Math.abs(x) < def.scatter.pathX + Math.sin(z * 0.3) * 0.4 && z > -19) continue;
      if (def.scatter.avoid.some(([ax, az, ar]) => Math.hypot(ax - x, az - z) < ar)) continue;
      if (def.doors.some((d) => Math.hypot(d.p[0] - x, d.p[1] - z) < 3)) continue;
      if (Object.values(def.spawns).some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 2)) continue;
      if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 1.6)) continue;
      trees.push([x, z, 0.8 + r() * 0.7]);
      if (trees.filter(([tx, tz]) => Math.abs(tx) < hw && Math.abs(tz) < hd).length >= def.scatter.n) break;
    }
  }
  if (trees.length) {
    const trunkG = new THREE.BoxGeometry(0.32, 1.6, 0.32); const coneG = new THREE.ConeGeometry(1, 1.6, 6);
    const trunks = new THREE.InstancedMesh(trunkG, mat('bark', 1, 2), trees.length);
    const cones = new THREE.InstancedMesh(coneG, mat('pine', 2, 2), trees.length * 3);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
    trees.forEach(([x, z, s], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (x * 13 + z * 7) % 6);
      m4.compose(pos.set(x, 0.8 * s, z), q, sc.set(s, s, s)); trunks.setMatrixAt(i, m4);
      for (let k = 0; k < 3; k++) { const ks = s * (1.35 - k * 0.32); m4.compose(pos.set(x, s * (1.7 + k * 1.05), z), q, sc.set(ks, s * 1.1, ks)); cones.setMatrixAt(i * 3 + k, m4); }
      if (Math.abs(x) < hw && Math.abs(z) < hd) cols.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 });
    });
    g.add(trunks, cones);
  }

  // ---- гэрэл ----
  for (const l of def.lights) {
    const pl = new THREE.PointLight(l.color, l.i, l.d, 1.2); pl.position.set(l.p[0], l.p[1], l.p[2]); g.add(pl); lights.push({ light: pl, def: l });
  }

  // ---- авах эд зүйлс ----
  for (const it of def.inters) {
    if (!it.item) continue;
    const mesh = new THREE.Sprite(itemSpriteMat(it.item)); mesh.scale.set(0.3, 0.3, 1);
    mesh.position.set(it.p[0], it.p[1] + 0.08, it.p[2]); g.add(mesh); pickups.push({ mesh, inter: it });
  }
  return { group: g, colliders: cols, lights, ids, showBoxes, pickups, doorInters, half: [hw, hd] };
}

export function disposeGroup(g: THREE.Group) {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) { m.geometry.dispose(); }
    if (m.isMesh && m.geometry && !geoCache.has(geoKey(m.geometry))) { /* shared geos kept */ }
  });
}
const geoKey = (gm: THREE.BufferGeometry) => { const p = (gm as THREE.BoxGeometry).parameters; return p ? `${p.width}|${p.height}|${p.depth}` : ''; };

const spriteCache = new Map<string, THREE.SpriteMaterial>();
/** Авах эд зүйл — дугуй дүрс (гараар зурсан бөмбөлөг) */
function itemSpriteMat(id: string) {
  let m = spriteCache.get(id); if (m) return m;
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d')!;
  const d = ITEMS[id];
  g.fillStyle = '#f4ecd8'; g.strokeStyle = '#140d08'; g.lineWidth = 7; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fill(); g.stroke();
  g.fillStyle = d?.color ?? '#888'; g.font = 'bold 52px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d?.glyph ?? '?', 48, 52);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.SpriteMaterial({ map: tx, fog: false, depthTest: true }); spriteCache.set(id, m); return m;
}
