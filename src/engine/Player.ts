import * as THREE from 'three';
import { input } from './Input';

export interface AABB { minX: number; maxX: number; minZ: number; maxZ: number }

export class Player {
  pos = new THREE.Vector3(0, 0, 0);
  yaw = 0; pitch = 0;
  radius = 0.28; eye = 1.62;
  bob = 0; stepAcc = 0; speed = 0;
  moving = false; running = false;

  /** dt, colliders, speedMul → алхам хийсэн бол true буцаана */
  update(dt: number, cols: AABB[], canMove: boolean, sens: number, speedMul: number, canRun: boolean): boolean {
    const look = input.takeLook();
    if (canMove) {
      this.yaw -= look.x * 0.0022 * sens;
      this.pitch -= look.y * 0.0022 * sens;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
    }
    const ax = canMove ? input.axis() : { x: 0, y: 0 };
    this.running = canRun && input.sprint() && ax.y > 0.2;
    const base = (this.running ? 4.6 : 2.3) * speedMul;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const vx = (fx * ax.y + rx * ax.x) * base, vz = (fz * ax.y + rz * ax.x) * base;
    this.moving = Math.abs(vx) + Math.abs(vz) > 0.05;
    this.speed = Math.hypot(vx, vz);
    this.pos.x += vx * dt; this.resolve(cols, 'x');
    this.pos.z += vz * dt; this.resolve(cols, 'z');
    let stepped = false;
    if (this.moving) {
      this.bob += dt * (this.running ? 13 : 8.5);
      this.stepAcc += this.speed * dt;
      const stride = this.running ? 1.25 : 0.95;
      if (this.stepAcc > stride) { this.stepAcc = 0; stepped = true; }
    } else this.bob += (Math.round(this.bob / Math.PI) * Math.PI - this.bob) * Math.min(1, dt * 6);
    return stepped;
  }

  private resolve(cols: AABB[], axis: 'x' | 'z') {
    const r = this.radius, p = this.pos;
    for (const c of cols) {
      const cx = Math.max(c.minX, Math.min(p.x, c.maxX)); const cz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
      const dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
      else if (axis === 'x') p.x = p.x - c.minX < c.maxX - p.x ? c.minX - r : c.maxX + r;
      else p.z = p.z - c.minZ < c.maxZ - p.z ? c.minZ - r : c.maxZ + r;
    }
  }

  applyCamera(cam: THREE.PerspectiveCamera, shake: number) {
    const bobY = Math.sin(this.bob) * (this.running ? 0.06 : 0.035);
    const bobX = Math.cos(this.bob * 0.5) * (this.running ? 0.04 : 0.02);
    cam.position.set(this.pos.x + Math.cos(this.yaw) * bobX, this.eye + bobY, this.pos.z - Math.sin(this.yaw) * bobX);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(this.pitch + (Math.random() - 0.5) * shake * 0.03, this.yaw + (Math.random() - 0.5) * shake * 0.03, (Math.random() - 0.5) * shake * 0.02);
  }
  forward(v = new THREE.Vector3()) { return v.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
}
