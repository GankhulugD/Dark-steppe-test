'use client';
import { useEffect, useState } from 'react';
import { useGame } from '@/systems/store';
import { advanceDialogue, pickChoice, tr } from '@/systems/game';
import { SPEAKERS } from '@/data/lore';
import { input } from '@/engine/Input';

export function DialogueBox({ onAdvanceGesture }: { onAdvanceGesture: () => void }) {
  const d = useGame((s) => s.dialogue);
  useGame((s) => s.settings.lang);
  const line = d?.lines[d.idx];
  const full = line ? tr(line.text) : '';
  const [n, setN] = useState(0);
  useEffect(() => { setN(0); }, [d?.idx, full]);
  useEffect(() => {
    if (n >= full.length) return;
    const id = setTimeout(() => setN((x) => Math.min(full.length, x + 2)), 18);
    return () => clearTimeout(id);
  }, [n, full]);
  const done = n >= full.length;

  const advance = () => {
    if (!d) return;
    if (!done) { setN(full.length); return; }
    if (line?.choices) return;
    const last = d.idx + 1 >= d.lines.length;
    advanceDialogue();
    if (last) onAdvanceGesture();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (['KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); input.actions = []; advance(); }
      const k = parseInt(e.key, 10);
      if (line?.choices && k >= 1 && k <= line.choices.length && !line.choices[k - 1].disabled) { input.actions = []; pickChoice(k - 1); onAdvanceGesture(); }
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  if (!d || !line) return null;
  const who = line.who ? tr(SPEAKERS[line.who]) : null;
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-gradient-to-t from-black/70 via-transparent to-transparent pb-[6vh]" onClick={advance}>
      <div className="px-panel fadein w-[min(94vw,680px)] p-4 font-mono" onClick={(e) => { e.stopPropagation(); advance(); }}>
        {who && <div className="mb-2 text-[11px] tracking-[0.3em] text-ember">{who.toUpperCase()}</div>}
        <div className={`min-h-[3.2em] text-sm leading-relaxed ${line.who ? 'text-bone' : 'italic text-bone/80'}`}>{full.slice(0, n)}<span className="opacity-60">{done ? '' : '▌'}</span></div>
        {done && line.choices && (
          <div className="mt-3 flex flex-col gap-1.5">
            {line.choices.map((c, i) => (
              <button key={i} disabled={c.disabled} className="px-btn px-3 py-2 text-left text-xs" onClick={(e) => { e.stopPropagation(); input.actions = []; pickChoice(i); onAdvanceGesture(); }}>
                <span className="mr-2 text-ember">{i + 1}.</span>{tr(c.text)}
                {c.disabled && c.note && <span className="ml-2 text-[10px] text-blood">— {tr(c.note)}</span>}
              </button>
            ))}
          </div>
        )}
        {done && !line.choices && <div className="mt-2 text-right text-[10px] text-bone/40 flicker">▼</div>}
      </div>
    </div>
  );
}
