'use client';
import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGame } from '@/systems/store';
import { clock, phase, tr, ui } from '@/systems/game';
import { useItem } from '@/systems/actions';
import { CHAPTERS, HOTBAR, ITEMS, OBJ } from '@/data/lore';
import { TASKS } from '@/systems/tasks';

const st0 = (st: { health: number; temp: number; hunger: number; sanity: number }) => st.health > 45 && st.temp > 40 && st.hunger > 35 && st.sanity > 45;

function Bar({ label, v, color, warn }: { label: string; v: number; color: string; warn?: boolean }) {
  const segs = 10, on = Math.ceil((v / 100) * segs);
  return (
    <div className={`flex items-center gap-2 ${warn && v < 25 ? 'flicker' : ''}`}>
      <span className="w-14 text-[10px] uppercase tracking-wider text-bone/70">{label}</span>
      <div className="flex gap-[2px]">
        {Array.from({ length: segs }, (_, i) => (
          <div key={i} className="h-[7px] w-[7px]" style={{ background: i < on ? color : '#1a1c20', boxShadow: i < on ? `0 0 4px ${color}55` : 'none' }} />
        ))}
      </div>
    </div>
  );
}

function KidCard({ i }: { i: number }) {
  const k = useGame((s) => s.kids[i]);
  const crisisT = useGame((s) => s.tasks.find((x) => x.id === 'crisis' + i && !x.done)?.t);
  const name = ui(i ? 'sib2' : 'sib1');
  if (k.lost) return <div className="px-panel w-40 p-2 text-[10px] text-blood line-through opacity-80">{name} — {ui('lost')}</div>;
  return (
    <div className={`px-panel w-40 p-2 ${crisisT ? 'border-blood shake' : ''}`}>
      <div className="flex justify-between text-[10px] text-bone"><span>{name}</span>{crisisT !== undefined && <span className="text-blood">!!</span>}</div>
      <div className="mb-1 text-[8px] text-bone/40">{ui(i ? 'trait2' : 'trait1')}</div>
      <MiniBar label={ui('warm')} v={k.warmth} c="#ff7a2f" />
      <MiniBar label={ui('calm')} v={k.calm} c="#9fb7d6" />
    </div>
  );
}
const MiniBar = ({ label, v, c }: { label: string; v: number; c: string }) => (
  <div className="flex items-center gap-1 text-[9px] text-bone/60"><span className="w-10">{label}</span><div className="h-[5px] flex-1 bg-[#1a1c20]"><div className="h-full transition-[width]" style={{ width: `${v}%`, background: v < 25 ? '#c0262b' : c }} /></div></div>
);

/** Эд зүйлийн жижиг дүрс: байгаа/шаардлагатай тоо. Дутуу бол улаан. */
function Chip({ id, have, need }: { id: string; have: number; need?: number }) {
  const d = ITEMS[id]; if (!d) return null; const ok = need === undefined || have >= need;
  return (
    <span className={`inline-flex items-center gap-0.5 border px-1 py-[1px] text-[10px] leading-none ${ok ? 'border-bone/25 bg-black/60 text-bone/85' : 'border-blood bg-[#2a0808]/80 text-[#e06050]'}`}>
      <span style={{ color: ok ? d.color : '#e06050' }}>{d.glyph}</span>{need !== undefined ? `${Math.min(have, 99)}/${need}` : ''}
    </span>
  );
}
/** Авсан/зарцуулсан эд зүйлс — дүрстэйгээр хотбарын дээгүүр хөвж арилна */
function ItemFeed({ touch }: { touch: boolean }) {
  const f = useGame((s) => s.feed);
  return (
    <div className={`absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-0.5 ${touch ? 'bottom-[66px]' : 'bottom-[64px]'}`}>
      {f.map((x) => { const d = ITEMS[x.item]; if (!d) return null; return (
        <div key={x.id} className="feedup flex items-center gap-1.5 bg-black/60 px-2 py-0.5 text-[11px]">
          <span style={{ color: d.color }}>{d.glyph}</span>
          <span className={x.n > 0 ? 'text-[#c8d8b0]' : 'text-[#d08070]'}>{x.n > 0 ? '+' : '−'}{Math.abs(x.n)}</span>
          <span className="text-bone/70">{tr(d.name)}</span>
        </div>); })}
    </div>
  );
}
/** Одоо хэрэг болох эд зүйл (өлсвөл хоол, гэрэл бүдгэрвэл батерей гэх мэт) */
function usefulNow(id: string, st: { hunger: number; health: number; battery: number; sanity: number }, inv: Record<string, number>) {
  if (id === 'food') return st.hunger < 40;
  if (id === 'medicine') return st.health < 50;
  if (id === 'battery') return !!inv.flashlight && st.battery < 25;
  if (id === 'candle') return st.sanity < 40 && !!inv.matches;
  return false;
}

function Hotbar({ touch }: { touch: boolean }) {
  const inv = useGame((s) => s.inv); const bat = useGame((s) => s.stats.battery); const fl = useGame((s) => s.flashlight);
  const stats = useGame((s) => s.stats); const needIds = useGame(useShallow((s) => [...(s.prompt?.needs.map((x) => x.id) ?? []), ...(s.missing?.ids ?? [])]));
  return (
    <div className={`pointer-events-auto absolute left-1/2 flex -translate-x-1/2 gap-1 ${touch ? 'bottom-2' : 'bottom-3'}`}>
      {HOTBAR.map((id, i) => {
        const n = inv[id] ?? 0; const d = ITEMS[id];
        return (
          <button key={id} title={tr(d.name)} onClick={(e) => { e.stopPropagation(); useItem(id); }} onTouchStart={(e) => e.stopPropagation()}
            className={`px-panel relative flex flex-col items-center justify-center ${touch ? 'h-12 w-12' : 'h-11 w-11'} ${n ? '' : 'opacity-35'} ${n && usefulNow(id, stats, inv) ? 'slotpulse' : ''} ${needIds.includes(id) ? '!border-ember' : ''}`}>
            <span className="text-base leading-none" style={{ color: d.color, textShadow: n ? `0 0 6px ${d.color}88` : 'none' }}>{d.glyph}</span>
            <span className="text-[8px] leading-none text-bone/60">{tr(d.name).split(' ')[0].slice(0, 6)}</span>
            {!touch && <span className="absolute left-0.5 top-0 text-[9px] text-ember">{i + 1}</span>}
            <span className="absolute bottom-0 right-0.5 text-[10px] text-bone">{n}</span>
          </button>
        );
      })}
      {inv.flashlight ? (
        <div className={`px-panel relative ml-1 flex h-11 w-11 flex-col items-center justify-center ${fl ? 'border-[#c8b840]' : ''}`}>
          <span className="text-base leading-none" style={{ color: fl ? '#fff0c0' : '#7a8a9a' }}>⊸</span>
          <div className="mt-0.5 h-[3px] w-7 bg-[#222]"><div className="h-full" style={{ width: `${bat}%`, background: bat < 15 ? '#c0262b' : '#c8b840' }} /></div>
          {!touch && <span className="absolute left-0.5 top-0 text-[9px] text-ember">F</span>}
        </div>
      ) : null}
    </div>
  );
}

const WHERE: Record<string, [string, string]> = {
  home_main: ['гол өрөө', 'main room'], home_bed: ['унтлагын өрөө', 'bedroom'], yard: ['хашаа', 'yard'], street: ['суурин', 'settlement'],
  shop: ['дэлгүүр', 'shop'], school: ['сургууль', 'school'], hospital: ['эмнэлэг', 'clinic'], river: ['голын эрэг', 'river'],
  forest: ['ой', 'forest'], cabin: ['ойн байшин', 'cabin'], under: ['хонгил', 'tunnel'],
};
/** Ажлын жагсаалт — зүүн дээд буланд, бүдэг. Яаралтай нь улаан. [Tab] цүнх дотор ч бий. */
function TaskList() {
  const tasks = useGame((s) => s.tasks); const room = useGame((s) => s.room); const lang = useGame((s) => s.settings.lang); const touch = useGame((s) => s.isTouch);
  if (!tasks.length) return null;
  const list = [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || Number(!!TASKS[b.id]?.urgent) - Number(!!TASKS[a.id]?.urgent)).slice(0, 9);
  return (
    <div className={`absolute left-3 max-w-[min(46vw,340px)] text-[11px] leading-[1.45] [text-shadow:0_1px_2px_#000] ${touch ? 'top-14' : 'top-3'}`}>
      {list.map((tk) => {
        const d = TASKS[tk.id]; if (!d) return null;
        const r = Array.isArray(d.room) ? d.room[0] : d.room; const here = Array.isArray(d.room) ? d.room.includes(room) : d.room === room;
        const w = r && WHERE[r] ? WHERE[r][lang === 'mn' ? 0 : 1] : '';
        return (
          <div key={tk.id} className={tk.done ? 'text-bone/25 line-through' : d.urgent ? 'flicker text-[#d04030]' : d.optional ? 'text-bone/45' : 'text-bone/75'}>
            <span className="mr-1">{tk.done ? '✓' : d.urgent ? '!' : '·'}</span>{tr(d.title)}
            {!tk.done && w && <span className={here ? 'text-ember/80' : 'text-bone/35'}> — {here ? (lang === 'mn' ? 'энд' : 'here') : w}</span>}
          </div>
        );
      })}
    </div>
  );
}

const NONE: string[] = [];
export function HUD() {
  const s = useGame(useShallow((st) => ({ stats: st.stats, time: st.time, day: st.day, chapter: st.chapter, obj: st.obj, mom: st.mom, prompt: st.prompt, night: !!st.flags.night, card: st.chapterCard, inv: st.inv, toasts: st.toasts, isTouch: st.isTouch, ts: st.timeScale, n2: !!st.flags.night2_started, missingAt: st.missing?.at ?? 0, missingIds: st.missing?.ids ?? NONE })));
  useGame((st) => st.settings.lang);
  const [showCard, setShowCard] = useState(false);
  useEffect(() => { setShowCard(true); const id = setTimeout(() => setShowCard(false), 4200); return () => clearTimeout(id); }, [s.card]);
  const [thought, setThought] = useState<string | null>(null);
  useEffect(() => { if (!s.obj) return; setThought(tr(OBJ[s.obj])); const id = setTimeout(() => setThought(null), 6500); return () => clearTimeout(id); }, [s.obj]);
  const calmStats = st0(s.stats);
  const ph = phase(s.time);
  const phColor = ph === 'night' ? '#6a7fb0' : ph === 'evening' ? '#d08a50' : ph === 'dawn' ? '#c0a0c0' : '#e8e2d4';
  const st = s.stats;
  const p = s.prompt;
  return (
    <div className="pointer-events-none absolute inset-0 z-[26] font-mono text-bone">
      {/* бодол — зорилт өөрчлөгдөхөд хэдэн секунд л бүдэг харагдана */}
      {thought && <div key={s.obj} className="fadein absolute left-1/2 top-[24%] max-w-[60vw] -translate-x-1/2 text-center text-xs italic leading-snug text-bone/55 [text-shadow:0_1px_2px_#000]">{thought}</div>}
      {/* цаг */}
      <div className="absolute right-3 top-3 text-right">
        <div className="text-lg leading-none tracking-widest" style={{ color: phColor }}>{clock(s.time)}</div>
        <div className="text-[10px] tracking-[0.3em]" style={{ color: phColor }}>{ui(ph)} · {s.day}</div>
        <div className={`mt-0.5 text-[10px] ${s.mom ? 'text-bone/50' : 'text-blood flicker'}`}>{ui(s.mom ? 'momHome' : 'momAway')}</div>
      </div>
      {s.night && !s.mom && (
        <div className={`absolute right-3 flex flex-col gap-1 ${s.isTouch ? 'top-24' : 'top-[86px]'}`}><KidCard i={0} /><KidCard i={1} /></div>
      )}
      {/* статистик */}
      <div className={`px-panel absolute p-2 transition-opacity duration-700 ${s.isTouch ? 'bottom-3 left-1/2 hidden' : 'bottom-3 left-3'} ${calmStats ? 'opacity-20' : 'opacity-100'}`}>
        <Bar label={ui('health')} v={st.health} color="#c0262b" warn />
        <Bar label={ui('temp')} v={st.temp} color="#ff7a2f" warn />
        <Bar label={ui('hunger')} v={st.hunger} color="#c9a36b" warn />
        <Bar label={ui('energy')} v={st.energy} color="#7fa37a" />
        <Bar label={ui('sanity')} v={st.sanity} color="#9b7fd0" warn />
      </div>
      {s.isTouch && (
        <div className="absolute bottom-[170px] left-3 flex gap-2 text-[9px]">
          {([['health', '#c0262b'], ['temp', '#ff7a2f'], ['hunger', '#c9a36b'], ['energy', '#7fa37a'], ['sanity', '#9b7fd0']] as const).map(([k, c]) => (
            <div key={k} className="flex flex-col items-center"><div className="h-10 w-2 bg-[#1a1c20] flex flex-col justify-end"><div style={{ height: `${st[k]}%`, background: c }} /></div><span className="text-bone/50">{ui(k).slice(0, 2)}</span></div>
          ))}
        </div>
      )}
      <TaskList />
      <Hotbar touch={s.isTouch} />
      {/* crosshair + prompt */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className={`h-[3px] w-[3px] ${p ? (p.task === 2 ? 'bg-[#ff3030]' : p.task ? 'bg-[#ffd23a]' : 'bg-ember') : 'bg-bone/50'}`} />
      </div>
      {p && (
        <div key={s.missingAt} className={`absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 ${s.isTouch ? 'top-[58%]' : 'top-[56%]'} ${s.missingIds.length ? 'shake1' : ''}`}>
          <div className="whitespace-nowrap px-2 py-0.5 text-[11px] tracking-wide text-bone/80 [text-shadow:0_1px_2px_#000]">{p.text}</div>
          {p.needs.length > 0 && <div className="flex gap-1">{p.needs.map((x) => <Chip key={x.id} id={x.id} have={x.have} need={x.need} />)}</div>}
        </div>
      )}
      {!p && s.missingIds.length > 0 && (
        <div key={s.missingAt} className="shake1 absolute left-1/2 top-[56%] flex -translate-x-1/2 gap-1">{s.missingIds.map((id) => <Chip key={id} id={id} have={0} need={1} />)}</div>
      )}
      <ItemFeed touch={s.isTouch} />
      {/* toasts */}
      <div className={`absolute left-1/2 flex w-[min(92vw,620px)] -translate-x-1/2 flex-col items-center gap-1 ${s.isTouch ? 'top-[36%]' : 'bottom-[20%]'}`}>
        {s.toasts.map((t) => (
          <div key={t.id} className={`fadein px-3 py-1 text-center text-xs leading-snug [text-shadow:0_1px_0_#000] ${t.kind === 'voice' ? 'italic text-[#d0b0b0]' : t.kind === 'warn' ? 'text-ember' : t.kind === 'item' ? 'text-[#b8d0a0]' : t.kind === 'task' ? 'text-[#ffd23a]' : 'text-bone'} bg-black/65`}>{t.text}</div>
        ))}
      </div>
      {st.temp < 35 && <div className="absolute inset-0" style={{ boxShadow: `inset 0 0 ${120 - st.temp * 2}px ${40 - st.temp}px rgba(160,200,255,${(35 - st.temp) / 60})` }} />}
      {st.health < 30 && <div className="absolute inset-0 flicker" style={{ boxShadow: `inset 0 0 160px rgba(140,20,20,${(30 - st.health) / 60})` }} />}
      {showCard && (
        <div className="fadein absolute inset-x-0 top-[30%] text-center">
          <div className="text-[10px] tracking-[0.6em] text-ember/80">DARK STEPPE</div>
          <div className="mt-2 text-xl tracking-[0.2em] text-bone md:text-2xl [text-shadow:0_2px_0_#000]">{tr(CHAPTERS[s.chapter])}</div>
        </div>
      )}
    </div>
  );
}
