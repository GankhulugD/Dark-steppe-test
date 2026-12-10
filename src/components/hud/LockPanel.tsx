'use client';
import { useEffect, useState } from 'react';
import { set } from '@/systems/store';
import { hooks, tr, ui } from '@/systems/game';
import { LOCK_ANIMALS, tryChest } from '@/systems/actions';
import { input } from '@/engine/Input';

/** Ээжийн будагт авдрын 4 дугуйтай цоож. Ямар ч заавар байхгүй. */
export function LockPanel() {
  const [code, setCode] = useState([3, 3, 3, 3]); const [shake, setShake] = useState(false);
  const turn = (i: number, d: number) => { const c = [...code]; c[i] = (c[i] + d + LOCK_ANIMALS.length) % LOCK_ANIMALS.length; setCode(c); hooks.audio?.blip(260 + i * 40); };
  const tryOpen = () => { if (!tryChest(code)) { setShake(true); setTimeout(() => setShake(false), 300); } };
  const close = () => { input.actions = []; set({ panel: null }); hooks.lock(); };
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.code === 'Escape') close(); if (e.code === 'Enter') tryOpen(); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); });
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/85">
      <div className="fadein w-[min(94vw,420px)] border-2 border-[#3a2a1a] bg-[#120c08] p-5 font-mono shadow-[0_0_60px_#000]">
        <div className={`flex justify-center gap-2 ${shake ? 'shake' : ''}`}>
          {code.map((v, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <button className="px-btn h-8 w-20 text-xs" onClick={() => turn(i, -1)}>▲</button>
              <div className="flex h-12 w-20 items-center justify-center border-2 border-[#5a4020] bg-[#2a1a0e] text-[11px] tracking-wider text-[#c8a060] [text-shadow:0_1px_0_#000]">{tr(LOCK_ANIMALS[v])}</div>
              <button className="px-btn h-8 w-20 text-xs" onClick={() => turn(i, 1)}>▼</button>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <button className="px-btn flex-1 py-2 text-[11px] tracking-[0.3em]" onClick={tryOpen}>⚿</button>
          <button className="px-btn flex-1 py-2 text-[11px] tracking-[0.3em]" onClick={close}>{ui('close')}</button>
        </div>
      </div>
    </div>
  );
}
