'use client';
import { useEffect, useState } from 'react';
import { useGame, set } from '@/systems/store';
import { hooks, ui } from '@/systems/game';
import { enterHatch } from '@/systems/story';

export function Keypad() {
  const code = useGame((s) => s.keypadCode); useGame((s) => s.settings.lang);
  const [err, setErr] = useState(false);
  const push = (d: string) => { setErr(false); if (code.length < 3) set({ keypadCode: code + d }); };
  const submit = () => { if (code.length < 3) return; if (!enterHatch(code)) { setErr(true); set({ keypadCode: '' }); } };
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (/^[0-9]$/.test(e.key)) push(e.key); if (e.code === 'Backspace') set({ keypadCode: code.slice(0, -1) }); if (e.code === 'Enter') submit(); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="px-panel fadein w-[260px] p-4 font-mono">
        <div className="mb-3 text-center text-[11px] tracking-[0.3em] text-ember">{ui('keypad')}</div>
        <div className={`mb-3 flex justify-center gap-2 ${err ? 'shake' : ''}`}>
          {[0, 1, 2].map((i) => <div key={i} className="flex h-12 w-10 items-center justify-center border-2 border-[#3b3f47] bg-black text-2xl text-[#c8b840]">{code[i] ?? '·'}</div>)}
        </div>
        {err && <div className="mb-2 text-center text-[11px] text-blood">{ui('wrong')}</div>}
        <div className="grid grid-cols-3 gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} className="px-btn py-2.5 text-sm" onClick={() => push(d)}>{d}</button>)}
          <button className="px-btn py-2.5 text-xs" onClick={() => set({ keypadCode: '' })}>C</button>
          <button className="px-btn py-2.5 text-sm" onClick={() => push('0')}>0</button>
          <button className="px-btn py-2.5 text-xs text-ember" onClick={submit}>OK</button>
        </div>
        <button className="px-btn mt-2 w-full py-2 text-[10px] tracking-[0.3em]" onClick={() => { set({ panel: null }); hooks.lock(); }}>{ui('close')}</button>
      </div>
    </div>
  );
}
