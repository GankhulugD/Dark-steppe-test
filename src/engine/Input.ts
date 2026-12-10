// Keyboard/Mouse + Touch оролт нэг дор. Үйлдлүүд queue-д орж engine нэг фрэймд боловсруулна.
export type Action = 'interact' | 'flashlight' | 'bag' | 'pause' | 'h0' | 'h1' | 'h2' | 'h3';

import { S } from '@/systems/store';

class InputState {
  keys = new Set<string>();
  lookDX = 0; lookDY = 0;
  joyX = 0; joyY = 0;
  touchSprint = false;
  actions: Action[] = [];
  private bound = false;

  bind(canvas: HTMLCanvasElement) {
    if (this.bound) return; this.bound = true;
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'KeyE') this.actions.push('interact');
      if (e.code === 'KeyF') this.actions.push('flashlight');
      if (e.code === 'Tab' || e.code === 'KeyJ' || e.code === 'KeyI') { e.preventDefault(); this.actions.push('bag'); }
      if (e.code === 'Escape' || e.code === 'KeyP') this.actions.push('pause');
      const dg = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (dg >= 0) this.actions.push(('h' + dg) as Action);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    // Pointer lock ажиллахгүй орчинд (зарим хөтөч, iframe) хулганаа чирж харна, товшвол харилцана.
    let drag: { x: number; y: number; moved: number } | null = null;
    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === canvas) { this.lookDX += e.movementX; this.lookDY += e.movementY; return; }
      if (drag && S().freeLook) { this.lookDX += e.movementX * 1.4; this.lookDY += e.movementY * 1.4; drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY); }
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (document.pointerLockElement === canvas) this.actions.push('interact');
      else if (S().freeLook) drag = { x: e.clientX, y: e.clientY, moved: 0 };
    });
    window.addEventListener('mouseup', () => { if (drag && drag.moved < 6) this.actions.push('interact'); drag = null; });
  }
  pressed(...codes: string[]) { return codes.some((c) => this.keys.has(c)); }
  axis() {
    let x = 0, y = 0;
    if (this.pressed('KeyW', 'ArrowUp')) y += 1;
    if (this.pressed('KeyS', 'ArrowDown')) y -= 1;
    if (this.pressed('KeyA', 'ArrowLeft')) x -= 1;
    if (this.pressed('KeyD', 'ArrowRight')) x += 1;
    x += this.joyX; y += this.joyY;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
  sprint() { return this.pressed('ShiftLeft', 'ShiftRight') || this.touchSprint; }
  takeLook() { const r = { x: this.lookDX, y: this.lookDY }; this.lookDX = 0; this.lookDY = 0; return r; }
  takeActions() { const a = this.actions; this.actions = []; return a; }
  reset() { this.keys.clear(); this.joyX = this.joyY = 0; this.lookDX = this.lookDY = 0; this.touchSprint = false; this.actions = []; }
}
export const input = new InputState();
