// Аймшгийн биетүүд (1-р хүн):
//  • Сүүдэр — чам руу мөлхөнө. Гар чийдэнгийн туяанд шатаж алга болно. Хүрвэл ухаан, эрүүл мэнд буурна.
//  • Цонхны сүүдэр — шууд харвал алга болно.
//  • Ажиглагч — гэрэл тусгавал хөшнө, харанхуйд ойртоно (ой, газар доор).
//  • Дуурайгч — гэрт орж ирээд хөөнө. Гэрэл түүнийг удаашруулна. Шүүгээнд нуугдах ёстой.
import * as THREE from 'three';
import type { Player } from './Player';
import type { RoomDef } from '@/world/types';
import { S, set } from '@/systems/store';
import { hooks, isNight, scare, stat, toast } from '@/systems/game';
import { HOME } from '@/systems/director';
import { t } from '@/data/lore';
import { CharSprite, ShadeSprite, WatcherSprite } from './sprites';

interface Shade { spr: ShadeSprite; x: number; z: number; life: number; hp: number; chase: boolean; burn: number; seen: number }
const tmp = new THREE.Vector3(), fwd = new THREE.Vector3();
const BEAM_COS = Math.cos(0.36);

export class Entities {
  scene: THREE.Scene; shades: Shade[] = [];
  watcher = new WatcherSprite(); wActive = false; wDelay = 0; wCooldown = 0; wHome = new THREE.Vector2();
  intruder = new CharSprite('mimic'); iOn = false;
  closeness = 0; room: RoomDef | null = null; half: [number, number] = [5, 5];

  constructor(scene: THREE.Scene) {
    this.scene = scene; this.watcher.mesh.visible = false; this.intruder.mesh.visible = false;
    scene.add(this.watcher.mesh, this.intruder.mesh);
  }
  private clearShades() { for (const s of this.shades) { this.scene.remove(s.spr.mesh); s.spr.dispose(); } this.shades = []; }

  onRoom(room: RoomDef, half: [number, number], p: Player) {
    this.room = room; this.half = half; this.clearShades();
    this.wActive = !!room.watcher && S().chapter >= 3; this.watcher.mesh.visible = this.wActive; this.wDelay = 9; this.wCooldown = 0;
    if (room.watcher) { this.wHome.set(room.watcher[0], room.watcher[1]); this.watcher.mesh.position.set(room.watcher[0], 0, room.watcher[1]); }
    if (this.iOn) this.placeIntruder(p); else this.intruder.mesh.visible = false;
  }
  setIntruder(on: boolean, p: Player) { this.iOn = on; if (on) this.placeIntruder(p); else this.intruder.mesh.visible = false; }
  private placeIntruder(p: Player) {
    const room = this.room; if (!room || !HOME.includes(room.id)) { this.intruder.mesh.visible = false; return; }
    let best: [number, number] = [0, 0], bd = -1;
    for (const d of room.doors) { const dd = Math.hypot(d.p[0] - p.pos.x, d.p[1] - p.pos.z); if (dd > bd) { bd = dd; best = d.p; } }
    const [hw, hd] = this.half;
    this.intruder.mesh.position.set(Math.max(-hw + 0.5, Math.min(hw - 0.5, best[0])), 0, Math.max(-hd + 0.5, Math.min(hd - 0.5, best[1])));
    this.intruder.mesh.visible = true;
  }

  private add(x: number, z: number, life: number, chase: boolean) {
    const [hw, hd] = this.half; const spr = new ShadeSprite();
    const sh: Shade = { spr, x: Math.max(-hw + 0.4, Math.min(hw - 0.4, x)), z: Math.max(-hd + 0.4, Math.min(hd - 0.4, z)), life, hp: 1, chase, burn: 0, seen: 0 };
    spr.mesh.position.set(sh.x, 0, sh.z); this.scene.add(spr.mesh); this.shades.push(sh);
  }
  spawnShadow(p: Player, room: RoomDef, dist = 10, life = 7, at?: [number, number]) {
    if (at) { this.add(at[0], at[1], life, false); return; }
    if (dist <= 0 && room.windows?.length) { const w = room.windows[Math.floor(Math.random() * room.windows.length)]; this.add(w.p[0] + w.n[0] * 1.1, w.p[2] + w.n[1] * 1.1, life, false); return; }
    const a = p.yaw + Math.PI + (Math.random() - 0.5) * 2.2; const d = Math.max(3, dist);
    this.add(p.pos.x - Math.sin(a) * d, p.pos.z - Math.cos(a) * d, Math.max(life, 7), life >= 7);
  }
  /** Чам руу мөлхөх сүүдрүүд (ихэвчлэн ард чинь гарна) */
  spawnShades(p: Player, n: number) {
    if (!S().flags.hint_shade) { set((s) => ({ flags: { ...s.flags, hint_shade: 1 } })); toast(t('...Ард чинь ямар нэг юм хөдлөв.', '...Something moved behind you.'), 'warn', 4000); }
    for (let i = 0; i < n; i++) { const a = p.yaw + Math.PI + (Math.random() - 0.5) * 2.6; const d = 3.5 + Math.random() * 3; this.add(p.pos.x - Math.sin(a) * d, p.pos.z - Math.cos(a) * d, 20, true); }
  }

  update(dt: number, p: Player, eye: THREE.Vector3) {
    p.forward(fwd); const light = S().flashlight;
    const lookAt = (x: number, z: number, y: number) => { tmp.set(x, y, z).sub(eye); const d = tmp.length(); tmp.normalize(); return { d, dot: fwd.dot(tmp) }; };
    // ---- сүүдэр ----
    for (const sh of this.shades) {
      sh.life -= dt;
      const { d, dot } = lookAt(sh.x, sh.z, 1.2);
      const lit = light && dot > BEAM_COS && d < 9;
      sh.burn = lit ? Math.min(1, sh.burn + dt * 3) : Math.max(0, sh.burn - dt * 2);
      if (sh.chase) {
        if (lit) { sh.hp -= dt * 1.35; if (Math.random() < dt * 8) hooks.audio?.spark(); }
        else { const dx = p.pos.x - sh.x, dz = p.pos.z - sh.z; const l = Math.hypot(dx, dz) || 1; const sp = (isNight() ? 0.95 : 0.7) * dt; sh.x += (dx / l) * sp; sh.z += (dz / l) * sp; }
        if (sh.hp <= 0) { sh.life = -1; hooks.audio?.whoosh(); stat('sanity', 3); }
        else if (d < 0.75) { sh.life = -1; hooks.audio?.stinger(0.7); scare(0.8); stat('sanity', -14); stat('health', -6);  }
      } else {
        if (dot > 0.955 && d < 18) sh.seen += dt * (light ? 2.5 : 1);
        if (sh.seen > 0.35) { sh.life = -1; hooks.audio?.stinger(0.6); stat('sanity', -6); scare(0.6); }
      }
      if (d < 4) stat('sanity', -0.8 * dt);
      sh.spr.mesh.position.set(sh.x, 0, sh.z);
      sh.spr.update(dt, eye, sh.burn, Math.min(1, Math.max(0, sh.life)) * (0.45 + sh.hp * 0.55));
    }
    for (const sh of this.shades) if (sh.life <= 0) { this.scene.remove(sh.spr.mesh); sh.spr.dispose(); }
    this.shades = this.shades.filter((s) => s.life > 0);
    this.closeness = 0;
    for (const sh of this.shades) if (sh.chase) this.closeness = Math.max(this.closeness, 1 - Math.hypot(p.pos.x - sh.x, p.pos.z - sh.z) / 6);
    // ---- Дуурайгч ----
    const im = this.intruder.mesh;
    if (this.iOn && im.visible) {
      const dx = p.pos.x - im.position.x, dz = p.pos.z - im.position.z; const d = Math.hypot(dx, dz) || 1;
      const { dot } = lookAt(im.position.x, im.position.z, 1.4); const lit = light && dot > BEAM_COS && d < 9;
      const sp = (lit ? 0.35 : 1.0) * dt; im.position.x += (dx / d) * sp; im.position.z += (dz / d) * sp;
      this.intruder.update(dt, eye, true);
      this.closeness = Math.max(this.closeness, 1 - d / 6);
      if (d < 4) stat('sanity', -2 * dt);
      if (d < 0.8) hooks.caught();
    }
    // ---- Ажиглагч ----
    if (!this.wActive) return;
    const wm = this.watcher.mesh; this.watcher.update(dt, eye);
    if (this.wDelay > 0) { this.wDelay -= dt; return; }
    if (this.wCooldown > 0) { this.wCooldown -= dt; if (this.wCooldown <= 0) wm.visible = true; return; }
    const { d, dot } = lookAt(wm.position.x, wm.position.z, 1.6);
    this.closeness = Math.max(this.closeness, 1 - d / 14);
    const frozen = (light && dot > BEAM_COS - 0.04 && d < 14) || (!isNight() && this.room?.outdoor && dot > 0.75);
    if (!frozen) {
      const sp = (isNight() || this.room?.id === 'under' ? 2.2 : 1.5) * dt; const dx = p.pos.x - wm.position.x, dz = p.pos.z - wm.position.z; const l = Math.hypot(dx, dz) || 1;
      wm.position.x += (dx / l) * sp; wm.position.z += (dz / l) * sp;
      if (d < 9 && Math.random() < dt * 0.6) hooks.audio?.step('snow');
    } else if (d < 10) stat('sanity', -0.9 * dt);
    if (d < 1.3) {
      hooks.audio?.stinger(1.3); scare(1); stat('health', -18); stat('sanity', -20);
      
      wm.visible = false; this.wCooldown = 5;
      const [hw, hd] = this.half; const c: [number, number][] = [[this.wHome.x, this.wHome.y], [-hw + 2, -hd + 2], [hw - 2, -hd + 2], [-hw + 2, hd - 2], [hw - 2, hd - 2]];
      c.sort((a, b) => Math.hypot(b[0] - p.pos.x, b[1] - p.pos.z) - Math.hypot(a[0] - p.pos.x, a[1] - p.pos.z));
      wm.position.set(c[0][0], 0, c[0][1]);
    }
  }
}
