// Бодит харьцаатай PS1 маягийн хүмүүс ба биетүүд (Silent Hill мэдрэмж).
// Нүүр нь сүүдэрт, хөдөлгөөн нь удаан, Дуурайгч нь хэт урт хүзүүтэй, толгой нь хазайсан.
import * as THREE from 'three';
import { ps1, rng } from './textures';

export type CharKind = 'player' | 'mom' | 'oldman' | 'bilguun' | 'nomin' | 'girl' | 'mimic';
type Kind = CharKind | 'shade' | 'watcher';
interface Look { h: number; coat: number; coat2: number; skin: number; hair: number; pants: number; robe?: boolean; bun?: boolean; longHair?: boolean; hat?: number; beard?: boolean; ribbon?: boolean; fem?: boolean; face: 'adult' | 'old' | 'child' | 'hollow' | 'none'; limbs?: number }
const LOOK: Record<Kind, Look> = {
  player: { h: 1.72, coat: 0x2a3440, coat2: 0x1a2028, skin: 0xb89478, hair: 0x14100e, pants: 0x1e1e22, face: 'adult' },
  mom: { h: 1.62, coat: 0x34262c, coat2: 0x1c1618, skin: 0xc4a690, hair: 0x0a0808, pants: 0x161214, robe: true, bun: true, fem: true, face: 'adult' },
  oldman: { h: 1.56, coat: 0x3e3022, coat2: 0x6a5228, skin: 0x9a7a5e, hair: 0x9a9890, pants: 0x1a1410, robe: true, hat: 0x2a2420, beard: true, face: 'old' },
  bilguun: { h: 1.3, coat: 0x2a3e5a, coat2: 0x1e2c40, skin: 0xc09a7a, hair: 0x14100e, pants: 0x1e1e24, face: 'child' },
  nomin: { h: 1.06, coat: 0x4a2c34, coat2: 0x2e1c22, skin: 0xcaa88c, hair: 0x120c0a, pants: 0x2a1e22, fem: true, face: 'child' },
  girl: { h: 1.52, coat: 0x1e1e26, coat2: 0x141418, skin: 0xb8bcc4, hair: 0x050506, pants: 0x101014, longHair: true, ribbon: true, face: 'none' },
  mimic: { h: 2.05, coat: 0x2a1e22, coat2: 0x141012, skin: 0x8a7c7a, hair: 0x050505, pants: 0x0a0808, robe: true, bun: true, fem: true, face: 'hollow', limbs: 1.35 },
  shade: { h: 2.0, coat: 0x000000, coat2: 0x000000, skin: 0x000000, hair: 0x000000, pants: 0x000000, face: 'none', limbs: 1.2 },
  watcher: { h: 2.75, coat: 0x000000, coat2: 0x000000, skin: 0x000000, hair: 0x000000, pants: 0x000000, face: 'none', limbs: 1.6 },
};

const lm = (c: number) => ps1(new THREE.MeshLambertMaterial({ color: c }));
/** Толгойн бөмбөрцөгт ороох текстур (128×64). u=0.25 нь нүүр (+z). */
function headTex(L: Look, kind: Kind, sleep: boolean, seed: number) {
  const W = 128, H = 64; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const sk = new THREE.Color(L.skin), hr = new THREE.Color(L.hair);
  const col = (c: THREE.Color, k: number, a = 1) => `rgba(${Math.round(Math.min(1, c.r * k) * 255)},${Math.round(Math.min(1, c.g * k) * 255)},${Math.round(Math.min(1, c.b * k) * 255)},${a})`;
  const r = rng(seed);
  // арьс — нүүрнээс хол болох тусам бараан
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = Math.min(Math.abs(x - 32), W - Math.abs(x - 32)) / 64; g.fillStyle = col(sk, 1.02 - dx * 0.35 - Math.max(0, y - 40) / 90 + (r() - 0.5) * 0.06); g.fillRect(x, y, 1, 1); }
  const P = (x: number, y: number, c: string, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const child = L.face === 'child', old = L.face === 'old', hollow = L.face === 'hollow';
  // нүдний хонхор, хацрын сүүдэр
  P(23, 28, col(sk, 0.78), 7, 4); P(34, 28, col(sk, 0.78), 7, 4); P(22, 36, col(sk, 0.9), 4, 6); P(38, 36, col(sk, 0.9), 4, 6);
  P(30, 30, col(sk, 0.85), 1, 7); P(33, 37, col(sk, 0.7), 2, 1); P(30, 37, col(sk, 0.7), 1, 1); P(29, 38, col(sk, 0.75), 6, 1);
  P(24, 45, col(sk, 0.82), 16, 3);
  if (hollow) {
    P(23, 27, '#000', 7, 6); P(34, 27, '#000', 7, 6); P(21, 41, '#000', 22, 2); for (let x = 22; x < 42; x += 2) P(x, 40 + (x % 4 ? 0 : 1), '#000'); P(22, 42, '#3a0606', 20, 1);
  } else {
    // хөмсөг
    const brow = col(hr, old ? 1.2 : 0.7);
    if (L.fem) { P(24, 25, brow, 5, 1); P(23, 26, brow, 1, 1); P(29, 26, brow, 1, 1); P(35, 25, brow, 5, 1); P(34, 26, brow, 1, 1); P(40, 26, brow, 1, 1); }
    else { P(23, 25, brow, 6, 2); P(35, 25, brow, 6, 2); }
    if (sleep) { for (const ex of [26, 38]) { P(ex - 3, 30, col(sk, 0.35), 6, 1); P(ex - 2, 31, col(sk, 0.55), 4, 1); } }
    else {
      const ew = child ? 4 : 3, eh = child ? 2 : 1;
      for (const ex of [26, 38]) { P(ex - 3, 29, col(sk, 0.4), 6, 1); P(ex - 2, 30, '#bdb4aa', 4, 2); P(ex - 1, 30, '#140c08', 2, 2); P(ex - 2, 32, col(sk, 0.7), 4, 1);
        if (L.fem) { P(ex - 3, 29, '#0a0606', 6, 1); P(ex < 32 ? ex - 4 : ex + 3, 28, '#0a0606', 1, 1); } }
    }
    // уруул
    const lip = `rgba(${Math.round(sk.r * 200 + 30)},${Math.round(sk.g * 140)},${Math.round(sk.b * 140)},1)`;
    if (L.fem) { const lr = `rgba(${Math.round(sk.r * 170 + 30)},${Math.round(sk.g * 95)},${Math.round(sk.b * 95)},1)`; P(29, 40, lip, 6, 1); P(28, 41, lr, 8, 1); P(29, 42, lr, 6, 1); P(30, 43, col(sk, 0.8), 4, 1); P(22, 38, `rgba(160,80,70,0.18)`, 4, 3); P(38, 38, `rgba(160,80,70,0.18)`, 4, 3); }
    else { P(28, 41, lip, 8, 1); P(29, 42, col(sk, 0.75), 6, 1); P(28, 41, col(sk, 0.6), 1, 1); P(35, 41, col(sk, 0.6), 1, 1); }
    if (old) { for (const y of [20, 22]) P(25, y, col(sk, 0.75), 14, 1); P(24, 37, col(sk, 0.7), 1, 5); P(40, 37, col(sk, 0.7), 1, 5); P(21, 30, col(sk, 0.72), 2, 1); P(41, 30, col(sk, 0.72), 2, 1); }
  }
  // үс
  const hairline = child ? 20 : L.face === 'old' ? 14 : 21;
  for (let x = 0; x < W; x++) {
    const dx = Math.min(Math.abs(x - 32), W - Math.abs(x - 32));
    let bottom = hairline + Math.max(0, (dx - 12)) * (L.longHair || L.bun ? 0.9 : 0.4);
    if (dx > 40) bottom = Math.max(bottom, L.longHair || L.bun ? 60 : child ? 42 : 38);
    if (L.face === 'old') bottom = dx > 30 ? 34 : 12;
    if (L.fem && !hollow) bottom = dx <= 11 ? 18 + dx * 0.35 + (dx < 2 ? -2 : 0) : dx <= 14 ? 34 + (dx - 11) * 6 : H;
    for (let y = 0; y < Math.min(H, bottom); y++) { g.fillStyle = col(hr, 0.85 + r() * 0.3); g.fillRect(x, y, 1, 1); }
  }
  if (L.fem && !hollow) for (let y = 0; y < 17; y++) P(32, y, col(hr, 1.8 + y * 0.05));
  if (L.longHair) for (let x = 20; x < 46; x++) for (let y = 18; y < 52; y++) if (x < 30 || x > 33 || y < 26) { g.fillStyle = col(hr, 0.8 + r() * 0.3); g.fillRect(x, y, 1, 1); }
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function limb(len: number, r0: number, r1: number, m: THREE.Material) {
  const g = new THREE.CylinderGeometry(r0, r1, len, 6); g.translate(0, -len / 2, 0); const piv = new THREE.Group(); piv.add(new THREE.Mesh(g, m)); return piv;
}

export class Humanoid {
  mesh = new THREE.Group(); kind: Kind; L: Look; t = Math.random() * 10;
  head = new THREE.Group(); torso = new THREE.Group(); armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group;
  mats: THREE.Material[] = []; twitch = 0; yaw = 0;
  constructor(kind: Kind, sleep = false) {
    this.kind = kind; const L = (this.L = LOOK[kind]); const H = L.h; const s = H / 1.7; const lim = L.limbs ?? 1;
    const dark = kind === 'shade' || kind === 'watcher';
    const mk = (c: number) => { const m = dark ? new THREE.MeshBasicMaterial({ color: 0x000000, transparent: kind === 'shade', opacity: 0.88, fog: true }) : lm(c); this.mats.push(m); return m; };
    const coat = mk(L.coat), coat2 = mk(L.coat2), skin = mk(L.skin), hair = mk(L.hair), pants = mk(L.pants);
    const hipY = H * 0.5;
    // хөл
    this.legL = limb(H * 0.48, 0.075 * s, 0.05 * s, pants); this.legR = limb(H * 0.48, 0.075 * s, 0.05 * s, pants);
    this.legL.position.set(-0.08 * s, hipY, 0); this.legR.position.set(0.08 * s, hipY, 0); this.mesh.add(this.legL, this.legR);
    if (L.robe) { const rg = new THREE.CylinderGeometry(0.17 * s, 0.27 * s, H * 0.52, 8); const robe = new THREE.Mesh(rg, coat); robe.position.y = H * 0.27; this.mesh.add(robe); const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175 * s, 0.175 * s, 0.05 * s, 8), coat2); belt.position.y = H * 0.53; this.mesh.add(belt); }
    // их бие
    this.torso.position.y = hipY; this.mesh.add(this.torso);
    const tg = new THREE.CylinderGeometry((L.fem ? 0.145 : 0.17) * s, (L.fem ? 0.12 : 0.14) * s, H * 0.3, 8); tg.translate(0, H * 0.15, 0); const tm = new THREE.Mesh(tg, coat); tm.scale.z = 0.72; this.torso.add(tm);
    const neckM = dark ? skin : lm(new THREE.Color(L.skin).multiplyScalar(0.62).getHex()); if (!dark) this.mats.push(neckM);
    const nl = (kind === 'mimic' ? 0.24 : 0.05) * H;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.048 * s, nl, 6), neckM); neck.position.y = H * 0.3 + nl / 2; this.torso.add(neck);
    if (!dark) { const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.11 * s, 0.07 * H, 8), L.robe ? coat2 : coat); collar.position.y = H * 0.3 + 0.01 * H; collar.scale.z = 0.8; this.torso.add(collar); }
    // гар
    const aLen = H * 0.36 * lim;
    this.armL = limb(aLen, 0.05 * s, 0.035 * s, coat); this.armR = limb(aLen, 0.05 * s, 0.035 * s, coat);
    const shX = (L.fem ? 0.17 : 0.2) * s; this.armL.position.set(-shX, H * 0.28, 0); this.armR.position.set(shX, H * 0.28, 0);
    if (L.robe && !dark) { const enger = new THREE.Mesh(new THREE.BoxGeometry(0.025 * s, H * 0.17, 0.012), coat2); enger.position.set(0.045 * s, H * 0.22, 0.105 * s); enger.rotation.z = 0.55; this.torso.add(enger); } this.torso.add(this.armL, this.armR);
    for (const a of [this.armL, this.armR]) { const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04 * s, 5, 4), skin); hand.position.y = -aLen; a.add(hand); }
    // толгой
    const hr = 0.118 * s * (L.face === 'child' ? 1.12 : 1);
    this.head.position.y = H * 0.3 + (kind === 'mimic' ? 0.24 : 0.05) * H + hr * 0.92; this.torso.add(this.head);
    const headMat = dark ? skin : ps1(new THREE.MeshLambertMaterial({ map: headTex(L, kind, sleep, kind.length * 13 + (sleep ? 7 : 0)) }));
    if (!dark) this.mats.push(headMat);
    const hm = new THREE.Mesh(new THREE.SphereGeometry(hr, 16, 12), headMat); if (L.fem && L.face === 'adult') hm.scale.set(0.8, 1.1, 0.92); else hm.scale.set(0.86, 1.08, 0.94); this.head.add(hm);
    if (L.fem && !dark) {
      const adult = L.face !== 'child';
      for (const sx of [-1, 1]) { // нүүрийг хүрээлсэн үс, мөр хүртэл
        const side = new THREE.Mesh(new THREE.BoxGeometry(hr * 0.22, hr * (adult ? 1.9 : 1.1), hr * 1.1), hair); side.position.set(sx * hr * 0.74, -hr * (adult ? 0.55 : 0.2), -hr * 0.1); side.rotation.z = sx * 0.06; this.head.add(side);
      }
      const back = new THREE.Mesh(new THREE.BoxGeometry(hr * 1.55, hr * (adult ? 2.1 : 1.2), hr * 0.5), hair); back.position.set(0, -hr * (adult ? 0.65 : 0.25), -hr * 0.62); this.head.add(back);
      if (!adult) for (const sx of [-1, 1]) { const pt = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.26, 5, 4), hair); pt.scale.y = 1.6; pt.position.set(sx * hr * 0.9, -hr * 0.6, -hr * 0.3); this.head.add(pt); }
    }
    if (!dark && L.face !== 'old') { const cap = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.04, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.3), hair); cap.scale.set(0.88, 1.08, 0.96); this.head.add(cap); }
    for (const sx of [-1, 1]) if (!dark && !L.longHair && !L.fem) { const ear = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.2, 5, 4), skin); ear.scale.set(0.5, 1, 0.8); ear.position.set(sx * hr * 0.86, -hr * 0.05, 0); this.head.add(ear); }
    if (L.bun && !L.fem) { const b = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.45, 6, 5), hair); b.position.set(0, hr * 0.6, -hr * 0.75); this.head.add(b); }
    if (L.longHair) {
      const hg = new THREE.BoxGeometry(hr * 2.0, H * 0.32, hr * 0.5); const back = new THREE.Mesh(hg, hair); back.position.set(0, -H * 0.12, -hr * 0.6); this.head.add(back);
      const front = new THREE.Mesh(new THREE.BoxGeometry(hr * 0.9, H * 0.2, 0.03), hair); front.position.set(-hr * 0.3, -H * 0.06, hr * 0.92); this.head.add(front); // нүүрийн хагасыг далдалсан үс
    }
    if (L.ribbon) { const rb = new THREE.Mesh(new THREE.BoxGeometry(hr * 0.7, hr * 0.3, hr * 0.2), lm(0x8a1418)); rb.position.set(hr * 0.5, hr * 0.85, -hr * 0.3); this.head.add(rb); }
    if (L.hat !== undefined) { const hat = new THREE.Mesh(new THREE.CylinderGeometry(hr * 1.0, hr * 1.15, hr * 0.7, 8), lm(L.hat)); hat.position.y = hr * 0.75; this.head.add(hat); const k = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.18, 5, 4), lm(0x6a1414)); k.position.y = hr * 1.15; this.head.add(k); }
    if (L.beard) { const bd = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.55, hr * 1.0, 6), hair); bd.rotation.x = Math.PI; bd.position.set(0, -hr * 0.95, hr * 0.55); this.head.add(bd); }
    if (dark) { // гэрэлтэх цэгэн нүд
      const em = new THREE.MeshBasicMaterial({ color: kind === 'watcher' ? 0xff1a1a : 0xd8e0ff, fog: false }); this.mats.push(em);
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.1, 4, 3), em); e.position.set(sx * hr * 0.35, hr * 0.1, hr * 0.85); this.head.add(e); }
    }
    if (kind === 'mimic') { this.head.rotation.z = 1.15; }
    this.mesh.traverse((o) => { (o as THREE.Mesh).frustumCulled = true; });
  }

  update(dt: number, cam: THREE.Vector3, moving: boolean | number = false, alpha = 1) {
    void alpha; this.t += dt; const t = this.t; const L = this.L;
    // бүх биеэрээ чам руу аажмаар эргэнэ
    const target = Math.atan2(cam.x - this.mesh.position.x, cam.z - this.mesh.position.z);
    let dy = target - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const turn = this.kind === 'mimic' || this.kind === 'watcher' ? 0.9 : 1.6;
    this.yaw += Math.max(-turn * dt, Math.min(turn * dt, dy)); this.mesh.rotation.y = this.yaw;
    const breath = Math.sin(t * 1.4) * 0.012; this.torso.scale.y = 1 + breath;
    const sw = moving ? Math.sin(t * (this.kind === 'mimic' ? 5 : 7)) : 0;
    if (!L.robe) { this.legL.rotation.x = sw * 0.5; this.legR.rotation.x = -sw * 0.5; }
    this.armL.rotation.x = -sw * 0.35 + Math.sin(t * 0.9) * 0.03; this.armR.rotation.x = sw * 0.35 - Math.sin(t * 0.9 + 1) * 0.03;
    this.armL.rotation.z = -0.06; this.armR.rotation.z = 0.06;
    if (this.kind === 'mimic') {
      this.twitch -= dt; if (this.twitch < -1.5 - Math.random() * 2) { this.twitch = 0.12; }
      this.head.rotation.z = 1.15 + (this.twitch > 0 ? (Math.random() - 0.5) * 0.9 : Math.sin(t * 0.7) * 0.08);
      this.head.rotation.x = Math.sin(t * 0.5) * 0.15;
    } else if (this.kind === 'shade') {
      this.mesh.position.y = Math.sin(t * 2) * 0.03; this.mesh.scale.x = 1 + (Math.random() - 0.5) * 0.06; this.head.rotation.z = Math.sin(t * 0.8) * 0.3;
    } else if (this.kind === 'watcher') {
      this.head.rotation.z = 0.35 + Math.sin(t * 0.3) * 0.1; this.armL.rotation.z = -0.02; this.armR.rotation.z = 0.02;
    } else {
      this.head.rotation.x = -0.08 + Math.sin(t * 0.6) * 0.03; this.head.rotation.z = Math.sin(t * 0.37) * 0.04;
    }
  }
  dispose() { this.mats.forEach((m) => m.dispose()); this.mesh.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.()); }
}

/** Engine-тэй нийцэх нэрс */
export class CharSprite extends Humanoid { constructor(kind: CharKind) { super(kind); } }

/** Орон дээр хэвтэж буй хүүхэд — жинхэнэ бие хэвтээ байрлалд, дэрэн дээр толгой, хөнжил нөмөрсөн */
export class SleeperSprite {
  mesh = new THREE.Group(); t = Math.random() * 10; body: Humanoid; blanket: THREE.Mesh; mats: THREE.Material[] = [];
  constructor(kid: 0 | 1) {
    const kind = kid === 0 ? 'bilguun' : 'nomin'; const H = LOOK[kind].h;
    this.body = new Humanoid(kind, true);
    const b = this.body.mesh; b.rotation.x = -Math.PI / 2; b.rotation.z = kid === 0 ? 0.08 : -0.12;
    // толгой дэрэн дээр (локал z ≈ -0.75), бие орны дагуу
    b.position.set(0, -0.06, -0.78 + H * 0.93);
    this.body.head.rotation.z = kid === 0 ? 0.12 : -0.15; // толгойгоо бага зэрэг хазайлгаж унтана
    this.body.armR.rotation.z = 0.5; this.body.armR.rotation.x = -0.3; // нэг гар нь хөнжлийн гадна
    this.mesh.add(b);
    const bm = ps1(new THREE.MeshLambertMaterial({ color: kid === 0 ? 0x2a3646 : 0x4a2830 })); this.mats.push(bm);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, H * 0.66), bm); bl.position.set(0, 0.04, -0.78 + H * 0.93 - H * 0.36); this.blanket = bl; this.mesh.add(bl);
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.16), ps1(new THREE.MeshLambertMaterial({ color: 0xb8ae9a }))); fold.position.set(0, 0.1, bl.position.z - H * 0.33 + 0.06); this.mesh.add(fold);
  }
  update(dt: number) { this.t += dt; const br = Math.sin(this.t * 1.5) * 0.012; this.blanket.scale.y = 1 + br * 6; this.body.torso.scale.y = 1 + br; }
  dispose() { this.mats.forEach((m) => m.dispose()); this.body.dispose(); }
}

/** Сүүдэр — хагас тунгалаг хар хүн дүрс, гэрэлд улайж шатна */
export class ShadeSprite extends Humanoid {
  constructor() { super('shade'); }
  update(dt: number, cam: THREE.Vector3, burnIn: boolean | number = 0, alpha = 1) {
    const burn = Number(burnIn); super.update(dt, cam, true);
    for (const m of this.mats) if ((m as THREE.MeshBasicMaterial).isMeshBasicMaterial && (m as THREE.MeshBasicMaterial).transparent) { const mb = m as THREE.MeshBasicMaterial; mb.opacity = 0.88 * alpha * (0.85 + Math.random() * 0.15); mb.color.setRGB(burn * 0.5, burn * 0.08, 0); }
  }
}
/** Ажиглагч — хэт урт, хар, улаан нүдтэй */
export class WatcherSprite extends Humanoid { constructor() { super('watcher'); } }
