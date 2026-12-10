// Үндсэн хөдөлгүүр: бага нягтралын render target → dither/pixel post-process.
import * as THREE from 'three';
import { Player } from './Player';
import { input } from './Input';
import { Entities } from './Entities';
import { CharSprite, SleeperSprite } from './sprites';
import { buildRoom, windowMat, type Built } from '@/world/build';
import { ROOMS } from '@/world/rooms';
import type { Inter, RoomDef, DoorDef, Npc } from '@/world/types';
import { S, set, type Prompt } from '@/systems/store';
import { flag, hooks, phase, tr, toast } from '@/systems/game';
import { lockedMsg, useItem } from '@/systems/actions';
import { survivalTick } from '@/systems/survival';
import { addNoise, directorTick, night, HOME } from '@/systems/director';
import { storyTick } from '@/systems/story';
import { TASKS, taskAt, taskTick } from '@/systems/tasks';
import { HOTBAR } from '@/data/lore';
import type { ProceduralAudio } from '@/audio/ProceduralAudio';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform sampler2D tDiffuse; uniform vec2 res; uniform float time, insanity, hurt, scare, fade, cold;
varying vec2 vUv;
float bayer(vec2 p){ int x=int(p.x), y=int(p.y); int i = x + y*4;
  float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  float v=0.; for(int k=0;k<16;k++){ if(k==i) v=m[k]; } return v/16.; }
void main(){
  vec2 uv = vUv;
  uv.x += sin(uv.y*24.0 + time*2.2) * 0.004 * insanity * insanity;
  uv += scare * vec2(sin(time*83.0), cos(time*71.0)) * 0.006;
  vec2 px = floor(uv*res);
  vec2 suv = (px + 0.5)/res;
  vec3 c = texture2D(tDiffuse, suv).rgb;
  if (insanity > 0.45) { float o = (insanity-0.45)*0.012; c.r = texture2D(tDiffuse, suv+vec2(o,0.)).r; c.b = texture2D(tDiffuse, suv-vec2(o,0.)).b; }
  c = pow(max(c, 0.0), vec3(1.0/2.2));
  float l = dot(c, vec3(0.299,0.587,0.114));
  c = mix(c, vec3(l), 0.42 + insanity*0.35);
  c *= vec3(1.02, 0.98, 0.92);
  c = mix(c, c*vec3(0.82,0.94,1.2), cold*0.7);
  c *= 1.08;
  float n = fract(sin(dot(px + floor(time*24.0), vec2(12.9898,78.233)))*43758.5453);
  c += (n-0.5)*0.075;
  c *= 0.96 + 0.04*sin(time*47.0);
  float sl = step(0.997, fract(sin(floor(time*12.0)*91.7 + px.y*0.03)*4375.0)); c += sl*0.05;
  float lv = 18.0;
  float d = bayer(mod(px, 4.0)) - 0.5;
  c = floor(c*lv + d + 0.5)/lv;
  vec2 q = vUv - 0.5; float vig = clamp(1.0 - dot(q,q)*(2.1 + insanity*2.0 + hurt), 0.0, 1.0);
  c *= vig;
  c = mix(c, vec3(0.45,0.0,0.02), hurt*0.45*(1.15-vig));
  c *= 1.0 - fade;
  gl_FragColor = vec4(c, 1.0);
}`;

type Target = Inter & { door?: DoorDef };

export class Engine {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera: THREE.PerspectiveCamera;
  rt!: THREE.WebGLRenderTarget; post: THREE.Mesh; postScene = new THREE.Scene(); postCam = new THREE.Camera(); postMat: THREE.ShaderMaterial;
  player = new Player(); room!: RoomDef; built!: Built; roomGroup = new THREE.Group(); npcGroup = new THREE.Group();
  npcs: { obj: THREE.Object3D; def: Npc; spr: CharSprite | SleeperSprite }[] = [];
  hemi = new THREE.HemisphereLight(0x8090b0, 0x202028, 0.5); amb = new THREE.AmbientLight(0x404050, 0.4);
  flash: THREE.SpotLight; selfLight: THREE.PointLight; torch: THREE.Group; lens: THREE.Mesh;
  snow: THREE.Points; snowVel: Float32Array;
  markers: THREE.Mesh[] = []; markerMat = new THREE.MeshBasicMaterial({ color: 0xd8cca8, fog: false, depthTest: false, transparent: true });
  markerMatU = new THREE.MeshBasicMaterial({ color: 0xc02020, fog: false, depthTest: false, transparent: true });
  ent: Entities; audio: ProceduralAudio | null = null; beam!: THREE.Mesh; dust!: THREE.Points;
  target: Target | null = null; promptKey = '';
  raf = 0; last = 0; t = 0; acc10 = 0; lastPhase = ''; title = true;
  canvas: HTMLCanvasElement; lowH = 270;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    this.renderer.setPixelRatio(1);
    this.camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.05, 90);
    this.scene.add(this.camera, this.hemi, this.amb, this.roomGroup, this.npcGroup);
    this.scene.fog = new THREE.FogExp2(0x0a0d16, 0.06);

    this.flash = new THREE.SpotLight(0xfff0d0, 0, 24, 0.42, 0.5, 1.0);
    this.flash.position.set(0.15, -0.1, 0); this.camera.add(this.flash); this.flash.target.position.set(0, -0.05, -1); this.camera.add(this.flash.target);
    this.selfLight = new THREE.PointLight(0x8090a0, 0.25, 3.5, 1.5); this.camera.add(this.selfLight);
    this.torch = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), new THREE.MeshLambertMaterial({ color: 0x3a4048 }));
    this.lens = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.03), new THREE.MeshBasicMaterial({ color: 0x222222 })); this.lens.position.z = -0.12;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.1), new THREE.MeshLambertMaterial({ color: 0x3a2a24 })); hand.position.set(0.01, -0.03, 0.05);
    this.torch.add(body, this.lens, hand); this.torch.position.set(0.22, -0.2, -0.42); this.camera.add(this.torch);
    // гар чийдэнгийн тоостой туяа
    const bc = document.createElement('canvas'); bc.width = 4; bc.height = 64; const bg = bc.getContext('2d')!; const grd = bg.createLinearGradient(0, 0, 0, 64); grd.addColorStop(0, 'rgba(255,240,210,0.7)'); grd.addColorStop(0.25, 'rgba(255,240,210,0.3)'); grd.addColorStop(1, 'rgba(255,240,210,0)'); bg.fillStyle = grd; bg.fillRect(0, 0, 4, 64);
    const cg = new THREE.ConeGeometry(2.4, 7, 20, 1, true); cg.translate(0, -3.5, 0); cg.rotateX(-Math.PI / 2);
    this.beam = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true }));
    this.beam.position.set(0.18, -0.12, -0.3); this.beam.rotation.x = Math.PI; this.camera.add(this.beam);
    const dn = 160, dp = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) { dp[i * 3] = (Math.random() - 0.5) * 3; dp[i * 3 + 1] = (Math.random() - 0.5) * 2; dp[i * 3 + 2] = -0.5 - Math.random() * 5; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xfff0d8, size: 0.018, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); this.camera.add(this.dust);

    const N = 1500; const pos = new Float32Array(N * 3); this.snowVel = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 30; pos[i * 3 + 1] = Math.random() * 12; pos[i * 3 + 2] = (Math.random() - 0.5) * 30; this.snowVel[i] = 0.6 + Math.random() * 1.2; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe8eef8, size: 1.6, sizeAttenuation: false, fog: true }));
    this.snow.frustumCulled = false; this.scene.add(this.snow);

    // Даалгаврын ◆ тэмдэг (Among Us шиг байрлал заагч)
    const mg = new THREE.OctahedronGeometry(0.06);
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(mg, this.markerMat); m.renderOrder = 999; m.visible = false; this.scene.add(m); this.markers.push(m); }

    this.ent = new Entities(this.scene);
    this.postMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(480, 270) }, time: { value: 0 }, insanity: { value: 0 }, hurt: { value: 0 }, scare: { value: 0 }, fade: { value: 0 }, cold: { value: 0 } }, depthTest: false, depthWrite: false });
    this.post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat); this.post.frustumCulled = false; this.postScene.add(this.post);

    hooks.loadRoom = (id, spawn) => this.loadRoom(id, spawn);
    hooks.refreshRoom = () => this.refresh();
    hooks.lock = () => this.requestLock();
    hooks.spawnShadow = (d, l, at) => this.ent.spawnShadow(this.player, this.room, d ?? 10, l ?? 7, at);
    hooks.spawnShades = (n) => this.ent.spawnShades(this.player, n);
    hooks.intrude = (on) => this.ent.setIntruder(on, this.player);

    this.resize(); window.addEventListener('resize', this.resize);
    input.bind(canvas);
    this.loadRoom('yard', 'start', true);
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
  }

  setAudio(a: ProceduralAudio) { this.audio = a; hooks.audio = a; }

  resize = () => {
    const w = window.innerWidth, h = window.innerHeight; this.renderer.setSize(w, h, false);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    this.lowH = Math.round(380 * (S().settings.pixel || 1)); const lw = Math.round(this.lowH * (w / h));
    this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(lw, this.lowH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    this.postMat.uniforms.tDiffuse.value = this.rt.texture; (this.postMat.uniforms.res.value as THREE.Vector2).set(lw, this.lowH);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  };

  loadRoom(id: string, spawn?: string, silent = false) {
    const def = ROOMS[id]; if (!def) return;
    this.roomGroup.clear();
    this.room = def; this.built = buildRoom(def); this.roomGroup.add(this.built.group);
    const sp = (spawn && def.spawns[spawn]) || Object.values(def.spawns)[0];
    this.player.pos.set(sp[0], 0, sp[1]); this.player.yaw = sp[2]; this.player.pitch = 0;
    this.ent.onRoom(def, this.built.half, this.player);
    this.snow.visible = !!def.snow;
    this.refresh(); this.lastPhase = '';
    set((s) => ({ room: id, fx: { ...s.fx, fade: 1 } }));
    night.shadowNext = 14 + Math.random() * 10;
    if (!silent) { hooks.onStory('room', id); if (!S().flags['seen_' + id]) { set((s) => ({ flags: { ...s.flags, ['seen_' + id]: 1 } })); toast(tr(def.name), 'info', 2200); } }
  }

  refresh() {
    if (!this.built) return;
    this.built.showBoxes.forEach(({ mesh, box }) => (mesh.visible = box.show!()));
    this.built.pickups.forEach(({ mesh, inter }) => (mesh.visible = inter.show ? inter.show() : true));
    for (const n of this.npcs) n.spr.dispose();
    this.npcGroup.clear(); this.npcs = [];
    for (const n of this.room.npcs?.() ?? []) {
      const spr = n.kind === 'bilguun_bed' ? new SleeperSprite(0) : n.kind === 'nomin_bed' ? new SleeperSprite(1) : new CharSprite(n.kind);
      const o = spr.mesh;
      if (spr instanceof SleeperSprite) o.position.set(n.p[0], 0.5, n.p[2] + 0.1); else o.position.set(n.p[0], n.p[1], n.p[2]);
      this.npcGroup.add(o); this.npcs.push({ obj: o, def: n, spr });
    }
  }

  private daylight() { const h = (S().time / 60) % 24; if (h >= 8 && h < 17) return 1; if (h >= 6 && h < 8) return (h - 6) / 2; if (h >= 17 && h < 20) return 1 - (h - 17) / 3; return 0; }

  private updateLights() {
    const s = S(), dl = this.daylight(), def = this.room, fog = this.scene.fog as THREE.FogExp2;
    const ph = phase(s.time);
    if (ph !== this.lastPhase) { this.lastPhase = ph; this.refresh(); }
    if (def.id === 'steppe') { fog.color.setHex(0x1a0506); fog.density = def.fog; this.hemi.color.setHex(0x903030); this.hemi.groundColor.setHex(0x100000); this.hemi.intensity = 0.7; this.amb.color.setHex(0x401010); this.amb.intensity = 0.4; }
    else if (def.outdoor) {
      const nightC = new THREE.Color(0x040507), day = new THREE.Color(0x8a8e92), eve = new THREE.Color(0x2a2628);
      const c = dl > 0.5 ? eve.clone().lerp(day, (dl - 0.5) * 2) : nightC.clone().lerp(eve, dl * 2);
      fog.color.copy(c); fog.density = THREE.MathUtils.lerp((def.fogNight ?? def.fog * 1.5) * 1.15, def.fog * 1.55, dl);
      this.hemi.color.copy(c).lerp(new THREE.Color(0x6a7080), 0.5); this.hemi.groundColor.setHex(0x1a1c20);
      this.hemi.intensity = 0.25 + dl * 1.1 * def.ambientI; this.amb.color.setHex(0x2a3040); this.amb.intensity = 0.12 + dl * 0.35;
    } else {
      fog.color.setHex(def.bg ?? 0x050507); fog.density = def.fog;
      this.hemi.intensity = 0; this.amb.color.setHex(def.ambient); this.amb.intensity = def.ambientI * 0.5 * (0.35 + 0.65 * dl) + 0.03;
    }
    this.scene.background = fog.color;
    windowMat.color.setHex(dl > 0.6 ? 0xb8cce0 : dl > 0.2 ? 0x5a5a78 : 0x0c1220);
    const fl = 0.85 + Math.sin(this.t * 13) * 0.06 + Math.sin(this.t * 31) * 0.05 + (Math.random() - 0.5) * 0.08;
    const fuelK = s.fuel > 0 ? 0.45 + 0.55 * Math.min(1, s.fuel / 40) : 0;
    const haunt = this.ent.iOn && HOME.includes(def.id) && Math.random() < 0.3;
    const genOn = !!flag('gen_on');
    for (const { light, def: l } of this.built.lights) {
      let k = 1;
      switch (l.kind) {
        case 'stove': k = fuelK * fl; break;
        case 'house': k = Math.max(fuelK * fl, s.power ? 0.75 : 0); break;
        case 'bulb': k = s.power && !haunt ? 1 : 0; break;
        case 'window': k = 0.12 + 0.88 * dl; break;
        case 'candle': k = 0.75 + Math.sin(this.t * 9) * 0.12 + Math.random() * 0.08; break;
        case 'ncandle': k = flag('ncandle_' + s.chapter) ? 0.75 + Math.sin(this.t * 9) * 0.12 + Math.random() * 0.08 : 0; break;
        case 'flicker': k = Math.random() < 0.025 ? 0 : (Math.sin(this.t * 50) > 0.97 ? 0.3 : 1); break;
        case 'gen': k = genOn ? (Math.random() < 0.02 ? 0.2 : 1) : 0; break;
      }
      light.intensity = l.i * k * 2.2;
    }
    const ids = this.built.ids;
    if (ids.stoveGlow) (ids.stoveGlow.material as THREE.MeshLambertMaterial).emissive.setRGB(fuelK * fl, fuelK * 0.4 * fl, 0.02 * fuelK);
    if (ids.bulb) (ids.bulb.material as THREE.MeshLambertMaterial).emissive.setHex(s.power && !haunt ? 0xffe0a0 : 0x000000);
    if (ids.radioDial) (ids.radioDial.material as THREE.MeshLambertMaterial).emissive.setHex(night.radioOn ? 0xffaa40 : s.flags.radio_fixed ? 0x553311 : 0x000000);
    if (ids.fuseLed) (ids.fuseLed.material as THREE.MeshLambertMaterial).emissive.setHex(s.power ? 0x00a020 : (Math.sin(this.t * 6) > 0 ? 0xa00000 : 0x200000));
    if (ids.genLed) (ids.genLed.material as THREE.MeshLambertMaterial).emissive.setHex(genOn ? 0x00a020 : (Math.sin(this.t * 6) > 0 ? 0xa00000 : 0x200000));
    if (ids.houseWin) { const hk = Math.max(fuelK * fl, s.power ? 0.75 : 0); (ids.houseWin.material as THREE.MeshBasicMaterial).color.setRGB(0.1 + hk * 0.85, 0.06 + hk * 0.45, 0.03 + hk * 0.12); }
    const hasL = !!s.inv.flashlight; this.torch.visible = hasL;
    const bat = s.stats.battery; const flick = bat < 15 && Math.random() < 0.15 ? 0.2 : 1;
    this.flash.intensity = s.flashlight ? 26 * Math.min(1, 0.35 + bat / 60) * flick : 0;
    (this.lens.material as THREE.MeshBasicMaterial).color.setHex(s.flashlight ? 0xfff0c0 : 0x222222);
    this.selfLight.intensity = def.id === 'steppe' ? 0.6 : 0.35;
  }

  private updateSnow(dt: number) {
    if (!this.snow.visible) return;
    const a = this.snow.geometry.attributes.position as THREE.BufferAttribute; const arr = a.array as Float32Array;
    const px = this.player.pos.x, pz = this.player.pos.z; const wind = (this.room.wind ?? 1) * (1 + Math.sin(this.t * 0.3) * 0.5);
    const still = this.room.id === 'steppe';
    for (let i = 0; i < this.snowVel.length; i++) {
      const j = i * 3;
      if (!still) { arr[j + 1] -= this.snowVel[i] * dt; arr[j] += wind * 1.4 * dt; arr[j + 2] += Math.sin(this.t + i) * 0.3 * dt; }
      if (arr[j + 1] < 0) arr[j + 1] += 12;
      if (arr[j] - px > 15) arr[j] -= 30; else if (arr[j] - px < -15) arr[j] += 30;
      if (arr[j + 2] - pz > 15) arr[j + 2] -= 30; else if (arr[j + 2] - pz < -15) arr[j + 2] += 30;
    }
    a.needsUpdate = true;
  }

  private allInters(): Target[] { return [...this.room.inters, ...this.built.doorInters]; }

  /** Идэвхтэй даалгаврын байрлалд ◆ тэмдэг тавина */
  private updateBeam(dt: number) {
    const s = S(); const on = s.flashlight && !!s.inv.flashlight && s.scene === 'play';
    const k = on ? Math.min(1, 0.35 + s.stats.battery / 60) * (s.stats.battery < 15 && Math.random() < 0.15 ? 0.2 : 1) : 0;
    const dl = this.daylight(); const vis = k * (this.room.outdoor ? 0.025 + (1 - dl) * 0.02 : 0.04);
    (this.beam.material as THREE.MeshBasicMaterial).opacity += (vis - (this.beam.material as THREE.MeshBasicMaterial).opacity) * Math.min(1, dt * 10);
    (this.dust.material as THREE.PointsMaterial).opacity = k * 0.55;
    const a = this.dust.geometry.attributes.position as THREE.BufferAttribute; const arr = a.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) { arr[i] += Math.sin(this.t * 0.7 + i) * 0.002; arr[i + 1] -= 0.003 + Math.sin(this.t + i) * 0.001; if (arr[i + 1] < -1) arr[i + 1] = 1; }
    a.needsUpdate = true;
  }
  private updateMarkers() {
    let k = 0;
    if (S().scene === 'play') {
      for (const it of this.allInters()) {
        if (k >= this.markers.length) break;
        if (it.show && !it.show()) continue;
        const tk = taskAt(this.room.id, it.id); if (!tk) continue;
        const m = this.markers[k++]; m.visible = true;
        m.material = TASKS[tk.id].urgent ? this.markerMatU : this.markerMat;
        m.position.set(it.p[0], it.p[1] + 0.45 + Math.sin(this.t * 3 + k) * 0.05, it.p[2]); m.rotation.y = this.t * 2;
      }
    }
    for (; k < this.markers.length; k++) this.markers[k].visible = false;
    this.markerMat.opacity = 0.35 + Math.sin(this.t * 2.5) * 0.15; this.markerMatU.opacity = 0.45 + Math.abs(Math.sin(this.t * 6)) * 0.45;
  }

  private findTarget(eye: THREE.Vector3) {
    const f = this.player.forward(new THREE.Vector3()); let best: Target | null = null, bs = -1;
    const v = new THREE.Vector3();
    for (const it of this.allInters()) {
      if (it.show && !it.show()) continue;
      v.set(it.p[0], it.p[1], it.p[2]).sub(eye); const d = v.length(); if (d > (it.r ?? 1.8) + 0.2) continue;
      const dot = f.dot(v.normalize()); const need = d < 0.9 ? 0.35 : d < 1.4 ? 0.7 : 0.82; if (dot < need) continue;
      const sc = dot - d * 0.06; if (sc > bs) { if (it.label() === null) continue; bs = sc; best = it; }
    }
    this.target = best;
    let p: Prompt | null = null;
    if (best) {
      const label = tr(best.label() ?? '');
      const tk = taskAt(this.room.id, best.id);
      const inv = S().inv;
      const needs = (best.needs?.() ?? []).map(([id, n]) => ({ id, have: inv[id] ?? 0, need: n }));
      p = { text: (S().isTouch ? '' : '[E] ') + label, needs, task: tk ? (TASKS[tk.id].urgent ? 2 : 1) : 0 };
    }
    const key = JSON.stringify(p);
    if (key !== this.promptKey) { this.promptKey = key; set({ prompt: p }); }
  }

  private interact() {
    const it = this.target; if (!it) return;
    this.audio?.blip(420);
    if (it.door) {
      const d = it.door;
      if (d.onUse?.()) return;
      const lock = d.lock?.(); if (lock) { lockedMsg(lock); return; }
      this.audio?.door(true); addNoise(5); this.loadRoom(d.to, d.spawn); return;
    }
    it.act();
  }

  frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    const s = S();
    const playing = s.scene === 'play';
    const paused = !playing || !!s.panel || !!s.dialogue || !!s.inspect || !!s.mini;
    const eye = this.camera.position;

    for (const a of input.takeActions()) {
      if (!playing || s.mini) continue;
      if (a === 'pause') { if (s.panel) { set({ panel: null }); this.requestLock(); } else if (!s.dialogue && !s.inspect) set({ panel: 'pause' }); continue; }
      if (a === 'bag') { if (s.panel === 'bag') { set({ panel: null }); this.requestLock(); } else if (!s.dialogue && !s.inspect) { if (document.pointerLockElement) document.exitPointerLock(); set({ panel: 'bag' }); } continue; }
      if (paused) continue;
      if (a === 'flashlight') { if (s.inv.flashlight) { if (s.stats.battery <= 0) toast({ mn: 'Батерей хоосон. [3] дарж солино.', en: 'Battery is dead. Press [3] to replace.' }, 'warn'); else { set({ flashlight: !s.flashlight }); this.audio?.flashClick(); } } else toast({ mn: 'Гар чийдэн алга.', en: 'You have no flashlight.' }); }
      if (a === 'interact') this.interact();
      if (a[0] === 'h') useItem(HOTBAR[Number(a[1])]);
    }

    if (this.title && !playing) {
      this.player.pos.set(-3 + Math.sin(this.t * 0.06) * 2.5, 0, 5.5 + Math.cos(this.t * 0.06) * 1.2); this.player.yaw = -0.25 + Math.sin(this.t * 0.06) * 0.25; this.player.pitch = 0.08;
      this.player.applyCamera(this.camera, 0);
    } else if (!paused) {
      this.title = false;
      const st = s.stats; const canRun = st.energy > 5;
      const slow = (st.temp < 20 ? 0.75 : 1) * (st.energy < 5 ? 0.8 : 1) * (st.health < 25 ? 0.85 : 1);
      const stepped = this.player.update(dt, this.built.colliders, true, s.settings.sens, slow, canRun);
      if (stepped) { this.audio?.step(this.room.surface, this.player.running); if (this.player.running) addNoise(3); }
      if (s.timeScale > 0) { let tm = s.time + dt / s.timeScale; let day = s.day; if (tm >= 1440) { tm -= 1440; day++; } set({ time: tm, day }); }
      this.acc10 += dt;
      if (this.acc10 >= 0.1) {
        const d = this.acc10; this.acc10 = 0;
        const st0 = this.room.inters.find((i) => i.id === 'stove');
        const nearStove = !!st0 && Math.hypot(st0.p[0] - this.player.pos.x, st0.p[2] - this.player.pos.z) < 2.4;
        survivalTick(d, { room: this.room, nearStove, sprinting: this.player.running && this.player.moving, moving: this.player.moving, litHere: this.room.lit?.() ?? false });
        taskTick(d);
        directorTick(d, this.room);
        storyTick(d);
        this.findTarget(eye);
      }
      this.ent.update(dt, this.player, eye);
      for (const n of this.npcs) {
        if (n.def.near && Math.hypot(this.player.pos.x - n.obj.position.x, this.player.pos.z - n.obj.position.z) < n.def.near) hooks.onStory('near', n.def.id);
      }
    } else {
      input.takeLook();
    }

    if (!this.title || playing) {
      const st = S(); this.player.applyCamera(this.camera, st.fx.scare * 1.5);
      // амьсгал, айдас, хүйтний чичиргээ
      const cold = st.stats.temp < 25 ? (25 - st.stats.temp) / 25 : 0;
      this.camera.position.y += Math.sin(this.t * 1.3) * 0.012 * (1 + this.ent.closeness * 2);
      this.camera.rotation.z += Math.sin(this.t * 0.6) * 0.004 + (Math.random() - 0.5) * cold * 0.012;
      const fov = 70 + this.ent.closeness * 7 + st.fx.scare * 8 - (1 - st.stats.sanity / 100) * 4;
      if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 4); this.camera.updateProjectionMatrix(); }
    }
    for (const n of this.npcs) { if (n.spr instanceof SleeperSprite) n.spr.update(dt); else n.spr.update(dt, this.camera.position); }
    for (const p of this.built.pickups) if (p.mesh.visible) { p.mesh.rotation.y += dt * 1.6; p.mesh.position.y = p.inter.p[1] + Math.sin(this.t * 2.5 + p.inter.p[0]) * 0.03; }

    this.updateLights(); this.updateSnow(dt); this.updateBeam(dt); this.updateMarkers();

    const fx = S().fx;
    if (fx.hurt > 0.001 || fx.scare > 0.001 || fx.fade > 0.001) set({ fx: { hurt: Math.max(0, fx.hurt - dt * 0.8), scare: Math.max(0, fx.scare - dt * 1.4), fade: Math.max(0, fx.fade - dt * 2.2) } });

    if (this.audio) {
      const st = S();
      this.audio.update();
      if (this.acc10 < dt * 1.5) {
        this.audio.setEnv((this.room.wind ?? (this.room.outdoor ? 1 : 0.5)) * (playing || this.title ? 1 : 0.5), !this.room.outdoor);
        const st0 = this.room.inters.find((i) => i.id === 'stove');
        const dist = st0 ? Math.hypot(st0.p[0] - this.player.pos.x, st0.p[2] - this.player.pos.z) : 99;
        this.audio.setFire(st.fuel > 0 && st0 ? Math.max(0, 1 - dist / 7) * Math.min(1, st.fuel / 25) : HOME.includes(this.room.id) && st.fuel > 0 ? 0.08 : 0);
        const ins = 1 - st.stats.sanity / 100;
        this.audio.setDread(Math.min(1, ins * 0.7 + (phase(st.time) === 'night' ? 0.2 : 0) + this.ent.closeness * 0.6 + (this.room.id === 'under' || this.room.id === 'steppe' ? 0.3 : 0)));
        this.audio.setHeart(Math.max(st.stats.sanity < 35 ? (35 - st.stats.sanity) / 35 : 0, this.ent.closeness));
        // Халаасны радио — аюул ойртоход шуугина (Silent Hill)
        if (st.inv.pocket_radio && !night.radioOn && !st.mini) this.audio.setRadio(Math.min(1, this.ent.closeness * 1.3 + (this.ent.closeness > 0.05 ? 0.08 : 0)));
      }
    }

    const st = S();
    const u = this.postMat.uniforms;
    u.time.value = this.t; u.insanity.value = Math.max(0, 1 - st.stats.sanity / 100) * (playing ? 1 : 0);
    u.hurt.value = st.fx.hurt; u.scare.value = st.fx.scare; u.fade.value = st.fx.fade; u.cold.value = playing ? Math.max(0, 1 - st.stats.temp / 45) : 0.3;
    this.renderer.setRenderTarget(this.rt); this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null); this.renderer.render(this.postScene, this.postCam);
  };

  requestLock() { if (!S().isTouch && this.canvas.requestPointerLock) { try { const r = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined; r?.catch?.(() => {}); } catch { /* ignore */ } } }

  dispose() { cancelAnimationFrame(this.raf); window.removeEventListener('resize', this.resize); this.renderer.dispose(); this.rt.dispose(); }
}
