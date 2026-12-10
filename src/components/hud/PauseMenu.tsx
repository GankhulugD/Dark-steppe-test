'use client';
import { useGame, set, saveSettings, S } from '@/systems/store';
import { ui } from '@/systems/game';
import { restartChapter, clearTimers } from '@/systems/story';
import { hooks } from '@/systems/game';

export function SettingsBlock() {
  const st = useGame((s) => s.settings);
  const upd = (p: Partial<typeof st>) => { set({ settings: { ...S().settings, ...p } }); saveSettings(); };
  return (
    <div className="space-y-3 text-[11px] text-bone/80">
      <div className="flex items-center justify-between gap-3">
        <span>{ui('language')}</span>
        <div className="flex gap-1">
          {(['mn', 'en'] as const).map((l) => <button key={l} className={`px-btn px-3 py-1 ${st.lang === l ? 'text-ember' : ''}`} onClick={() => upd({ lang: l })}>{l === 'mn' ? 'МОН' : 'ENG'}</button>)}
        </div>
      </div>
      <Slider label={ui('sensitivity')} v={st.sens} min={0.3} max={2.5} step={0.1} on={(v) => upd({ sens: v })} />
      <Slider label={ui('pixel')} v={st.pixel} min={0.6} max={1.6} step={0.1} on={(v) => upd({ pixel: v })} />
      <Slider label={ui('volume')} v={st.volume} min={0} max={1} step={0.05} on={(v) => upd({ volume: v })} />
    </div>
  );
}
function Slider({ label, v, min, max, step, on }: { label: string; v: number; min: number; max: number; step: number; on: (v: number) => void }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="w-28">{label}</span>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => on(parseFloat(e.target.value))} className="flex-1 accent-[#ff7a2f]" />
      <span className="w-8 text-right text-bone/50">{v.toFixed(1)}</span>
    </label>
  );
}

export function PauseMenu({ onResume }: { onResume: () => void }) {
  useGame((s) => s.settings.lang);
  const resume = () => { set({ panel: null }); onResume(); };
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="px-panel fadein w-[min(92vw,380px)] p-5 font-mono">
        <div className="mb-4 text-center text-sm tracking-[0.5em] text-ember">II</div>
        <div className="flex flex-col gap-2">
          <button className="px-btn py-2.5 text-xs tracking-[0.3em]" onClick={resume}>{ui('resume')}</button>
          <button className="px-btn py-2.5 text-xs tracking-[0.3em]" onClick={() => { clearTimers(); restartChapter(); }}>{ui('restartCh')}</button>
          <button className="px-btn py-2.5 text-xs tracking-[0.3em]" onClick={() => { clearTimers(); hooks.audio?.setRadio(0); set({ scene: 'title', panel: null, dialogue: null, inspect: null, toasts: [] }); hooks.loadRoom('yard', 'start'); }}>{ui('quit')}</button>
        </div>
        <div className="mt-5 border-t-2 border-[#2a2d33] pt-4"><SettingsBlock /></div>
        <div className="mt-4 text-center text-[9px] leading-relaxed text-bone/40">{ui(S().isTouch ? 'controlsMobile' : 'controlsPc')}</div>
      </div>
    </div>
  );
}
