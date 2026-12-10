'use client';
import { useEffect, useRef, useState } from 'react';
import { Engine } from '@/engine/Engine';
import { ProceduralAudio } from '@/audio/ProceduralAudio';
import { useGame, S, set } from '@/systems/store';
import { hooks } from '@/systems/game';
import { onStory } from '@/systems/story';
import * as story from '@/systems/story';
import * as actions from '@/systems/actions';
import * as game from '@/systems/game';
import * as tasks from '@/systems/tasks';
import * as director from '@/systems/director';
import { HUD } from './hud/HUD';
import { DialogueBox } from './hud/Dialogue';
import { BagPanel } from './hud/BagPanel';
import { Inspect } from './hud/Inspect';
import { Keypad } from './hud/Keypad';
import { LockPanel } from './hud/LockPanel';
import { MiniHost } from './mini/Minigames';
import { PauseMenu } from './hud/PauseMenu';
import { TitleScreen, IntroScreen, EndingScreen, DeadScreen } from './hud/Screens';
import { TouchControls } from './hud/TouchControls';
import { ui } from '@/systems/game';

export default function GameRoot() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [ready, setReady] = useState(false);
  const scene = useGame((s) => s.scene);
  const panel = useGame((s) => s.panel);
  const dialogue = useGame((s) => s.dialogue);
  const inspect = useGame((s) => s.inspect);
  const mini = useGame((s) => s.mini);
  const locked = useGame((s) => s.locked);
  const isTouch = useGame((s) => s.isTouch);
  useGame((s) => s.settings.lang);
  const pixel = useGame((s) => s.settings.pixel);
  const volume = useGame((s) => s.settings.volume);

  useEffect(() => {
    if (!canvasRef.current) return;
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    set({ isTouch: touch && window.matchMedia('(pointer: coarse)').matches });
    hooks.onStory = onStory;
    const eng = new Engine(canvasRef.current); engineRef.current = eng; setReady(true);
    let lockedAt = 0;
    const onLock = () => {
      const l = document.pointerLockElement === canvasRef.current; set({ locked: l });
      if (l) { lockedAt = performance.now(); return; }
      const s = S(); if (performance.now() - lockedAt > 600 && s.scene === 'play' && !s.panel && !s.dialogue && !s.inspect && !s.mini && !s.isTouch) set({ panel: 'pause' });
    };
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as Record<string, unknown>).__ds = { S, set, hooks, eng, story, actions, game, tasks, director };
    document.addEventListener('pointerlockchange', onLock);
    const onLockErr = () => { if (!S().isTouch) set({ freeLook: true }); };
    document.addEventListener('pointerlockerror', onLockErr);
    const ctx = (e: Event) => e.preventDefault(); window.addEventListener('contextmenu', ctx);
    return () => { document.removeEventListener('pointerlockerror', onLockErr); document.removeEventListener('pointerlockchange', onLock); window.removeEventListener('contextmenu', ctx); eng.dispose(); };
  }, []);

  // аудиог хэрэглэгчийн анхны үйлдлээр асаана
  const [portrait, setPortrait] = useState(false);
  useEffect(() => { const f = () => setPortrait(window.innerHeight > window.innerWidth * 1.05); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const ensureAudio = () => {
    const e = engineRef.current; if (!e) return;
    // Утсан дээр: бүтэн дэлгэц + хэвтээ чиглэл (дэмжвэл)
    if (S().isTouch && !document.fullscreenElement) {
      const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
      try { const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : (el.webkitRequestFullscreen?.(), undefined);
        Promise.resolve(r).then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape')).catch(() => {}); } catch { /* */ }
    }
    if (!e.audio) { try { e.setAudio(new ProceduralAudio(S().settings.volume)); } catch { /* audio unsupported */ } }
    e.audio?.resume();
  };
  const lock = () => { ensureAudio(); engineRef.current?.requestLock(); };

  useEffect(() => { const e = engineRef.current; if (e) e.resize(); }, [pixel]);
  useEffect(() => { engineRef.current?.audio?.setVolume(volume); }, [volume]);

  const freeLook = useGame((s) => s.freeLook);
  const showClick = scene === 'play' && !isTouch && !locked && !freeLook && !panel && !dialogue && !inspect && !mini;
  return (
    <div className="fixed inset-0 bg-ink crt select-none" onPointerDown={ensureAudio}>
      <canvas ref={canvasRef} className={`absolute inset-0 ${freeLook ? 'cursor-crosshair' : ''}`} />
      {ready && scene === 'title' && <TitleScreen onStart={ensureAudio} />}
      {scene === 'intro' && <IntroScreen />}
      {scene === 'play' && <HUD />}
      {scene === 'play' && isTouch && <TouchControls />}
      {scene === 'play' && dialogue && <DialogueBox onAdvanceGesture={lock} />}
      {scene === 'play' && inspect && <Inspect />}
      {scene === 'play' && mini && <MiniHost />}
      {scene === 'play' && panel === 'bag' && <BagPanel />}
      {scene === 'play' && panel === 'keypad' && <Keypad />}
      {scene === 'play' && panel === 'lock' && <LockPanel />}
      {scene === 'play' && panel === 'pause' && <PauseMenu onResume={lock} />}
      {scene === 'ending' && <EndingScreen />}
      {scene === 'dead' && <DeadScreen />}
      {isTouch && portrait && (
        <div className="absolute inset-0 z-[90] flex flex-col items-center justify-center gap-4 bg-black/95 font-mono text-bone/70">
          <div className="rotatehint text-5xl">▯</div>
          <div className="text-xs tracking-[0.3em]">⟲</div>
        </div>
      )}
      {showClick && (
        <button className="absolute inset-0 z-30 flex items-end justify-center pb-[18vh] bg-black/20" onClick={lock}>
          <span className="px-panel px-4 py-2 text-xs tracking-[0.3em] text-bone flicker">{ui('clickToPlay')}</span>
        </button>
      )}
    </div>
  );
}
