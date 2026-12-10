'use client';
import { useEffect, useState } from 'react';
import { useGame, set, loadCheckpoint, S } from '@/systems/store';
import { tr, ui } from '@/systems/game';
import { continueGame, newGame, restartChapter, clearTimers } from '@/systems/story';
import { ENDINGS } from '@/data/lore';
import { SettingsBlock } from './PauseMenu';
import { hooks } from '@/systems/game';

export function TitleScreen({ onStart }: { onStart: () => void }) {
  useGame((s) => s.settings.lang);
  const seen = useGame((s) => s.endingsSeen);
  const [cp, setCp] = useState(false); const [showSet, setShowSet] = useState(false);
  useEffect(() => setCp(!!loadCheckpoint()), []);
  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-gradient-to-b from-black/70 via-black/30 to-black/80 font-mono">
      <div className="fadein text-center">
        <div className="text-[10px] tracking-[0.8em] text-bone/50">{ui('tagline')}</div>
        <h1 className="mt-3 text-5xl font-bold tracking-[0.18em] text-bone [text-shadow:3px_3px_0_#000,0_0_30px_rgba(255,122,47,0.25)] sm:text-7xl">DARK STEPPE</h1>
        <div className="mt-2 text-lg tracking-[0.6em] text-ember flicker sm:text-xl">ХАР ТАЛ НУТАГ</div>
      </div>
      <div className="mt-10 flex w-[min(80vw,280px)] flex-col gap-2">
        <button className="px-btn py-3 text-xs tracking-[0.4em]" onClick={() => { onStart(); set({ scene: 'intro' }); }}>{ui('newGame')}</button>
        {cp && <button className="px-btn py-3 text-xs tracking-[0.4em]" onClick={() => { onStart(); clearTimers(); continueGame(); }}>{ui('cont')}</button>}
        <button className="px-btn py-3 text-xs tracking-[0.4em]" onClick={() => setShowSet((v) => !v)}>{ui('settings')}</button>
      </div>
      {showSet && <div className="px-panel fadein mt-3 w-[min(90vw,360px)] p-4"><SettingsBlock /></div>}
      <div className="absolute bottom-4 text-center text-[9px] leading-relaxed tracking-wider text-bone/40">
        <div>{ui(S().isTouch ? 'controlsMobile' : 'controlsPc')}</div>
        <div className="mt-1">{ui('endingsFound')}: {seen.length}/4 {['freedom', 'lastnight', 'truth', 'unknown'].map((e) => (seen.includes(e) ? '◆' : '◇')).join(' ')}</div>
        <div className="mt-1 text-bone/25">🎧</div>
      </div>
    </div>
  );
}

export function IntroScreen() {
  useGame((s) => s.settings.lang);
  const text = ui('intro'); const [n, setN] = useState(0);
  useEffect(() => { if (n < text.length) { const id = setTimeout(() => setN(n + 1), 28); return () => clearTimeout(id); } }, [n, text]);
  const go = () => { if (n < text.length) { setN(text.length); return; } clearTimers(); newGame(); };
  useEffect(() => { const h = (e: KeyboardEvent) => { if (['Space', 'Enter', 'KeyE'].includes(e.code)) go(); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); });
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/95 p-6 font-mono" onClick={go}>
      <div className="max-w-xl">
        <p className="text-sm leading-loose text-bone/85">{text.slice(0, n)}<span className="flicker">▌</span></p>
        {n >= text.length && <div className="mt-8 text-center text-[10px] tracking-[0.5em] text-ember flicker">▼</div>}
      </div>
    </div>
  );
}

export function EndingScreen() {
  const id = useGame((s) => s.ending); useGame((s) => s.settings.lang);
  const seen = useGame((s) => s.endingsSeen);
  const e = id ? ENDINGS[id] : null; const text = e ? tr(e.text) : '';
  const [n, setN] = useState(0);
  useEffect(() => { if (n < text.length) { const t = setTimeout(() => setN(Math.min(text.length, n + 2)), 30); return () => clearTimeout(t); } }, [n, text]);
  if (!e) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black p-6 font-mono" onClick={() => setN(text.length)}>
      <div className="max-w-xl text-center">
        <div className="text-[10px] tracking-[0.6em] text-bone/40">DARK STEPPE · 1998</div>
        <h2 className="mt-4 text-3xl tracking-[0.4em] text-ember sm:text-4xl">{tr(e.title)}</h2>
        <p className="mt-8 text-left text-sm leading-loose text-bone/85">{text.slice(0, n)}</p>
        {n >= text.length && (
          <div className="fadein mt-10">
            <div className="mb-4 text-[10px] tracking-widest text-bone/40">{ui('endingsFound')}: {seen.length}/4</div>
            <button className="px-btn px-6 py-3 text-xs tracking-[0.4em]" onClick={() => { clearTimers(); set({ scene: 'title', ending: null }); hooks.loadRoom('yard', 'start'); }}>{ui('playAgain')}</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function DeadScreen() {
  useGame((s) => s.settings.lang);
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#120000]/90 font-mono">
      <h2 className="text-4xl tracking-[0.5em] text-blood flicker">{ui('died')}</h2>
      <p className="mt-4 max-w-md px-6 text-center text-xs leading-relaxed text-bone/60">{ui('diedText')}</p>
      <div className="mt-8 flex gap-2">
        <button className="px-btn px-5 py-3 text-xs tracking-[0.3em]" onClick={() => { clearTimers(); restartChapter(); }}>{ui('retry')}</button>
        <button className="px-btn px-5 py-3 text-xs tracking-[0.3em]" onClick={() => { clearTimers(); set({ scene: 'title' }); hooks.loadRoom('yard', 'start'); }}>{ui('quit')}</button>
      </div>
    </div>
  );
}
