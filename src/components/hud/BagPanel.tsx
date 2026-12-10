'use client';
import { useState } from 'react';
import { useGame, set } from '@/systems/store';
import { hooks, tr, tryConnect, ui } from '@/systems/game';
import { useItem } from '@/systems/actions';
import { CLUES, DEDUCTIONS, HOTBAR, ITEMS } from '@/data/lore';

type Tab = 'bag' | 'clues' | 'insights';
const VERB: Record<string, [string, string]> = { food: ['ИДЭХ', 'EAT'], medicine: ['УУХ', 'TAKE'], battery: ['СОЛИХ', 'SWAP'], candle: ['АСААХ', 'LIGHT'], tea: ['ЧАНАХ', 'BREW'] };

export function BagPanel() {
  const inv = useGame((s) => s.inv); const clues = useGame((s) => s.clues); const deds = useGame((s) => s.deductions);
  const lang = useGame((s) => s.settings.lang);
  const [tab, setTab] = useState<Tab>('bag');
  const [sel, setSel] = useState<string | null>(null);
  const [pair, setPair] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const close = () => { set({ panel: null }); hooks.lock(); };

  const items = Object.entries(inv);
  const selItem = sel ? ITEMS[sel] : null;
  const togglePair = (id: string) => {
    setMsg(null);
    setPair((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));
  };
  const connect = () => {
    if (pair.length !== 2) return;
    const r = tryConnect(pair[0], pair[1]);
    if (r) { const d = DEDUCTIONS.find((x) => x.id === r)!; setMsg({ ok: true, text: `${ui('linked')} — ${tr(d.title)}` }); setPair([]); }
    else setMsg({ ok: false, text: ui('noLink') });
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-2" onClick={close}>
      <div className="px-panel fadein flex h-[min(88vh,560px)] w-[min(96vw,760px)] flex-col font-mono" onClick={(e) => e.stopPropagation()}>
        <div className="flex border-b-2 border-[#2a2d33]">
          {(['bag', 'clues', 'insights'] as Tab[]).map((t) => (
            <button key={t} onClick={() => { setTab(t); setSel(null); }} className={`flex-1 py-2.5 text-[11px] tracking-[0.3em] ${tab === t ? 'bg-[#1c2028] text-ember' : 'text-bone/60 hover:text-bone'}`}>
              {ui(t)}{t === 'clues' ? ` ${clues.length}` : t === 'insights' ? ` ${deds.length}/${DEDUCTIONS.length}` : ''}
            </button>
          ))}
          <button onClick={close} className="px-4 text-bone/60 hover:text-ember">✕</button>
        </div>

        {tab === 'bag' && (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <div className="grid flex-1 auto-rows-[56px] grid-cols-5 content-start gap-1.5 overflow-y-auto p-3 scroll-thin sm:grid-cols-6">
              {items.length === 0 && <div className="col-span-6 text-xs text-bone/40">—</div>}
              {items.map(([id, n]) => (
                <button key={id} onClick={() => setSel(id)} className={`relative flex flex-col items-center justify-center border-2 bg-black/60 ${sel === id ? 'border-ember' : 'border-[#2a2d33] hover:border-[#4a4f58]'}`}>
                  <span className="text-xl" style={{ color: ITEMS[id]?.color, textShadow: `0 0 8px ${ITEMS[id]?.color}88` }}>{ITEMS[id]?.glyph}</span>
                  {n > 1 && <span className="absolute bottom-0.5 right-1 text-[10px] text-bone">{n}</span>}
                  {ITEMS[id]?.kind === 'clue' && <span className="absolute left-1 top-0.5 text-[8px] text-ember">✎</span>}
                </button>
              ))}
            </div>
            <div className="max-h-[45%] overflow-y-auto border-t-2 border-[#2a2d33] p-3 scroll-thin md:max-h-none md:w-72 md:border-l-2 md:border-t-0">
              {selItem ? (
                <>
                  <div className="text-sm text-bone">{tr(selItem.name)}</div>
                  <div className="mt-1 text-[11px] leading-relaxed text-bone/60">{tr(selItem.desc)}</div>
                  {CLUES[selItem.id] && <div className="mt-2 border-l-2 border-ember/50 pl-2 text-[11px] leading-relaxed text-bone/80">{tr(CLUES[selItem.id].text)}</div>}
                  {HOTBAR.includes(selItem.id) && inv[selItem.id] ? <button className="px-btn mt-3 w-full py-2 text-[11px] tracking-[0.3em]" onClick={() => { useItem(selItem.id); if (!useGame.getState().inv[selItem.id]) setSel(null); }}>{(VERB[selItem.id] ?? [ui('use'), ui('use')])[lang === 'mn' ? 0 : 1]}{useGame.getState().isTouch ? '' : ` [${HOTBAR.indexOf(selItem.id) + 1}]`}</button> : null}
                </>
              ) : <div className="text-[11px] text-bone/40">{lang === 'mn' ? 'Эд зүйлээ сонгоно уу.' : 'Select an item.'}</div>}
            </div>
          </div>
        )}

        {tab === 'clues' && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center gap-2 border-b-2 border-[#2a2d33] p-2 text-[11px]">
              <span className="flex-1 text-bone/60">{ui('connectHint')} {pair.map((p) => tr(CLUES[p]?.title)).join(' + ')}</span>
              <button disabled={pair.length !== 2} onClick={connect} className="px-btn px-3 py-1.5 tracking-[0.2em] text-ember">⟷</button>
            </div>
            {msg && <div className={`px-3 py-1.5 text-[11px] ${msg.ok ? 'text-[#b8d0a0]' : 'text-blood'}`}>{msg.text}</div>}
            <div className="flex-1 space-y-1.5 overflow-y-auto p-3 scroll-thin">
              {clues.length === 0 && <div className="text-xs text-bone/40">—</div>}
              {clues.map((id) => {
                const c = CLUES[id]; const on = pair.includes(id);
                const used = DEDUCTIONS.filter((d) => (d.a === id || d.b === id) && deds.includes(d.id)).length;
                return (
                  <button key={id} onClick={() => togglePair(id)} className={`block w-full border-2 p-2 text-left ${on ? 'border-ember bg-[#1c1610]' : 'border-[#2a2d33] bg-black/40 hover:border-[#4a4f58]'}`}>
                    <div className="flex justify-between text-xs text-bone"><span>{tr(c.title)}</span>{used > 0 && <span className="text-[9px] text-[#7fa37a]">⟷{used}</span>}</div>
                    <div className="mt-1 text-[11px] leading-relaxed text-bone/65">{tr(c.text)}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'insights' && (
          <div className="flex-1 space-y-2 overflow-y-auto p-3 scroll-thin">
            {DEDUCTIONS.map((d) => deds.includes(d.id) ? (
              <div key={d.id} className="border-2 border-[#3a3020] bg-[#120e08] p-3">
                <div className="text-xs tracking-wider text-ember">◆ {tr(d.title)}</div>
                <div className="mt-1 text-[11px] leading-relaxed text-bone/85">{tr(d.text)}</div>
              </div>
            ) : (
              <div key={d.id} className="border-2 border-dashed border-[#2a2d33] p-3 text-[11px] text-bone/30">◇ ? ? ?</div>
            ))}
            {deds.length === DEDUCTIONS.length && <div className="pt-2 text-center text-[11px] italic text-blood flicker">{lang === 'mn' ? 'Чи бүгдийг мэдчихлээ.' : 'You know everything now.'}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
