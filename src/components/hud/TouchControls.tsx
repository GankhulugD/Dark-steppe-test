'use client';
import { useRef, useState } from 'react';
import { input } from '@/engine/Input';
import { useGame, S } from '@/systems/store';
import { advanceDialogue } from '@/systems/game';

export function TouchControls() {
  const flashlight = useGame((s) => s.flashlight); const hasLight = useGame((s) => !!s.inv.flashlight);
  const prompt = useGame((s) => s.prompt);
  const joyId = useRef<number | null>(null); const joyOrigin = useRef({ x: 0, y: 0 });
  const lookId = useRef<number | null>(null); const lookLast = useRef({ x: 0, y: 0 });
  const [knob, setKnob] = useState<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [sprint, setSprint] = useState(false);
  const R = 52;

  const onStart = (e: React.TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.clientX < window.innerWidth * 0.45 && joyId.current === null) { joyId.current = t.identifier; joyOrigin.current = { x: t.clientX, y: t.clientY }; setKnob({ x: 0, y: 0, ox: t.clientX, oy: t.clientY }); }
      else if (lookId.current === null) { lookId.current = t.identifier; lookLast.current = { x: t.clientX, y: t.clientY }; }
    }
  };
  const onMove = (e: React.TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === joyId.current) {
        let dx = t.clientX - joyOrigin.current.x, dy = t.clientY - joyOrigin.current.y; const l = Math.hypot(dx, dy);
        if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; }
        input.joyX = dx / R; input.joyY = -dy / R; setKnob((k) => (k ? { ...k, x: dx, y: dy } : k));
      } else if (t.identifier === lookId.current) {
        input.lookDX += (t.clientX - lookLast.current.x) * 2.2; input.lookDY += (t.clientY - lookLast.current.y) * 2.2; lookLast.current = { x: t.clientX, y: t.clientY };
      }
    }
  };
  const onEnd = (e: React.TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === joyId.current) { joyId.current = null; input.joyX = 0; input.joyY = 0; setKnob(null); }
      if (t.identifier === lookId.current) lookId.current = null;
    }
  };
  const btn = (fn: () => void) => ({ onTouchStart: (e: React.TouchEvent) => { e.stopPropagation(); fn(); } });

  return (
    <div className="absolute inset-0 z-[25] touch-none" onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onEnd}>
      {knob && (
        <div className="pointer-events-none absolute" style={{ left: knob.ox - R, top: knob.oy - R }}>
          <div className="h-[104px] w-[104px] rounded-full border-2 border-bone/20 bg-black/20" />
          <div className="absolute h-11 w-11 rounded-full border-2 border-bone/50 bg-bone/20" style={{ left: R - 22 + knob.x, top: R - 22 + knob.y }} />
        </div>
      )}
      {!knob && <div className="pointer-events-none absolute bottom-10 left-10 h-24 w-24 rounded-full border-2 border-dashed border-bone/15" />}
      <div className="absolute bottom-6 right-4 grid grid-cols-2 gap-2">
        <button {...btn(() => { input.actions.push('bag'); })} className="px-btn h-14 w-14 text-[10px]">БАГ</button>
        <button {...btn(() => { if (S().dialogue) advanceDialogue(); else input.actions.push('interact'); })} className={`px-btn h-16 w-16 text-xs ${prompt ? 'border-ember text-ember' : ''}`}>E</button>
        <button {...btn(() => { setSprint((v) => { input.touchSprint = !v; return !v; }); })} className={`px-btn h-14 w-14 text-[10px] ${sprint ? 'text-ember border-ember' : ''}`}>≫</button>
        <button disabled={!hasLight} {...btn(() => input.actions.push('flashlight'))} className={`px-btn h-14 w-14 text-[10px] ${flashlight ? 'text-[#c8b840] border-[#c8b840]' : ''}`}>☼</button>
      </div>
      <button {...btn(() => input.actions.push('pause'))} className="px-btn absolute left-1/2 top-2 h-8 w-10 -translate-x-1/2 text-[10px]">II</button>
    </div>
  );
}
