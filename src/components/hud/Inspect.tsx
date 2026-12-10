'use client';
import { useEffect } from 'react';
import { useGame, set } from '@/systems/store';
import { hooks, tr, ui } from '@/systems/game';
import { CLUES, ITEMS } from '@/data/lore';
import { input } from '@/engine/Input';

export function Inspect() {
  const id = useGame((s) => s.inspect); useGame((s) => s.settings.lang);
  const close = () => { input.actions = []; set({ inspect: null }); hooks.lock(); };
  useEffect(() => { const h = (e: KeyboardEvent) => { if (['KeyE', 'Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); close(); } }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); });
  if (!id) return null;
  const it = ITEMS[id]; const cl = CLUES[id];
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75" onClick={close}>
      <div className="px-panel fadein w-[min(92vw,460px)] p-5 font-mono" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center border-2 border-[#3b3f47] bg-black text-3xl" style={{ color: it?.color ?? '#e8e2d4', textShadow: `0 0 12px ${it?.color ?? '#fff'}` }}>{it?.glyph ?? '✎'}</div>
          <div>
            <div className="text-[10px] tracking-[0.3em] text-ember">{it?.kind === 'clue' || !it ? ui('clues') : ui('bag')}</div>
            <div className="text-base text-bone">{tr(it?.name ?? cl?.title)}</div>
            {it && <div className="mt-1 text-[11px] text-bone/60">{tr(it.desc)}</div>}
          </div>
        </div>
        {cl && <p className="mt-4 border-l-2 border-ember/60 pl-3 text-sm leading-relaxed text-bone/90">{tr(cl.text)}</p>}
        <button className="px-btn mt-4 w-full py-2 text-xs tracking-[0.3em]" onClick={close}>{ui('close')}</button>
      </div>
    </div>
  );
}
