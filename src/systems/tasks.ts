// Among Us маягийн ажлын жагсаалт + яаралтай даалгавар + mini-game удирдлага.
import { S, set, type MiniKind, type MiniState } from './store';
import { has, hooks, toast, tr } from './game';
import { t, type T } from '@/data/lore';
import { input } from '@/engine/Input';
import { addNoise, breakWindow, caught, endKnock, kidDelta, loseKid, radioOff, sleepwalkLost } from './director';

export interface TaskDef {
  title: T; room?: string | string[]; inter?: string | string[];
  urgent?: number; collect?: string; lose?: () => void; optional?: boolean; cue?: T;
}

export const TASKS: Record<string, TaskDef> = {
  // ----- Пролог -----
  oldman: { title: t('Өвгөнтэй ярих', 'Talk to the old man'), room: 'yard', inter: 'oldman' },
  chop: { title: t('Түлээ хагалах', 'Chop firewood'), room: 'yard', inter: 'chop' },
  stove: { title: t('Зуух асаах', 'Light the stove'), room: 'home_main', inter: 'stove' },
  tuck0: { title: t('Билгүүнийг унтуулах', 'Put Bilguun to bed'), room: 'home_bed', inter: 'kid0' },
  tuck1: { title: t('Номиныг унтуулах', 'Put Nomin to sleep'), room: 'home_bed', inter: 'kid1' },
  // ----- Шөнө -----
  flashlight: { title: t('Гар чийдэн олох', 'Find the flashlight'), room: 'home_bed', inter: 'drawer', collect: 'flashlight' },
  fuse: { title: t('Гал хамгаалагч', 'The fuse box'), room: 'home_main', inter: 'fusebox' },
  candle: { title: t('Номинд лаа асааж өгөх', 'A candle for Nomin'), room: 'home_bed', inter: 'nstand' },
  radio: { title: t('Радио', 'The radio'), room: 'home_main', inter: 'radio', urgent: 45, cue: t('Гол өрөөнөөс шуугиан... радио өөрөө асчихжээ.', 'Static from the main room... the radio has switched itself on.'), lose: () => radioOff(true) },
  radiofix: { title: t('Радиог засах', 'Repair the radio'), room: 'home_main', inter: 'radio', optional: true },
  feed: { title: t('Дүү нараа хооллох', 'Feed your siblings'), room: 'home_main', inter: 'table' },
  board_main: { title: t('Цонх нүргэлж байна', 'The window is rattling'), room: 'home_main', inter: 'win', urgent: 45, cue: t('Гол өрөөний цонх салхинд нүргэлж байна.', 'The main-room window is rattling in the wind.'), lose: () => breakWindow('home_main') },
  board_bed: { title: t('Цонх тачигнаж байна', 'The window is banging'), room: 'home_bed', inter: 'win', urgent: 45, cue: t('Унтлагын өрөөний цонх тачигнаж байна.', 'The bedroom window is banging.'), lose: () => breakWindow('home_bed') },
  fan: { title: t('Гал бөхөж байна', 'The fire is dying'), room: 'home_main', inter: 'stove', urgent: 30, cue: t('Яндангаар салхи шуугиж, гал бөхөх шахлаа.', 'Wind howls down the chimney; the fire is choking.'), lose: () => { set({ fuel: 0 }); addTask('stove'); } },
  lullaby: { title: t('Номин уйлж байна', 'Nomin is crying'), room: 'home_bed', inter: 'kid1', urgent: 40, cue: t('Номин уйлж байна...', 'Nomin is crying...'), lose: () => kidDelta(1, 0, -30) },
  door: { title: t('Хаалга тогшиж байна', 'Someone is knocking'), room: 'home_main', inter: 'door_front', urgent: 25, lose: () => endKnock(true) },
  hide: { title: t('Нуугд', 'Hide'), room: ['home_bed', 'home_main'], inter: ['wardrobe', 'cup'], urgent: 20, cue: t('Хаалга чимээгүй нээгдэв. Ээжийн алхаа... гэхдээ хэтэрхий удаан.', 'The door opens without a sound. Mother’s footsteps... but far too slow.'), lose: () => caught() },
  crisis0: { title: t('Билгүүнийг хаалганаас буцаа!', 'Pull Bilguun away from the door!'), room: 'home_main', inter: 'door_front', urgent: 30, cue: t('Билгүүн: “Ээж ирлээ! Би оруулна...”', 'Bilguun: “Mom’s back! I’ll let her in...”'), lose: () => loseKid(0) },
  crisis1: { title: t('Номиныг хаалганаас буцаа!', 'Pull Nomin away from the door!'), room: 'home_main', inter: 'door_front', urgent: 30, cue: t('Номин: “Ээж ээ!” — жижигхэн алхаа хаалга руу...', 'Nomin: “Mommy!” — little footsteps toward the door...'), lose: () => loseKid(1) },
  thirst: { title: t('Номин цангаж байна', 'Nomin is thirsty'), room: 'home_bed', inter: 'kid1', urgent: 70, cue: t('Номин: “...Ус... ус уумаар байна...”', 'Nomin: “...Water... I want water...”'), lose: () => kidDelta(1, 0, -20) },
  walk: { title: t('Билгүүний ор хоосон', 'Bilguun’s bed is empty'), room: 'home_main', inter: 'walker', urgent: 45, cue: t('Унтлагын өрөөнд хөнжил унах чимээ... Хөл нүцгэн алхаа.', 'A blanket slides to the floor... bare footsteps.'), lose: () => sleepwalkLost() },
  scratch: { title: t('Шалан доор юм маажина', 'Something scratches under the floor'), room: 'home_bed', inter: 'bed', urgent: 55, cue: t('...Орны доороос хумсаар мод маажих чимээ.', '...Fingernails scraping wood, under the bed.'), lose: () => {} },
  wood_night: { title: t('Түлээ дууслаа', 'Out of firewood'), room: 'yard', inter: 'wood' },
  // ----- II бүлэг -----
  observe: { title: t('Ээжийн жагсаалт', 'Mother’s list'), room: 'home_main', inter: 'mom' },
  prints: { title: t('Ээжийн мөр', 'Mother’s tracks'), room: 'yard', inter: 'mprints' },
  water: { title: t('Голоос ус авах', 'Water from the river'), room: 'river', inter: 'hole' },
  c_radio: { title: t('Радио лампа', 'A radio valve'), room: 'shop', collect: 'radio_part' },
  c_notebook: { title: t('Хуучин дэвтэр', 'An old notebook'), room: 'school', collect: 'notebook_page' },
  c_watch: { title: t('Эмнэлгийн орнууд', 'The clinic beds'), room: 'hospital', collect: 'wristwatch' },
  c_film: { title: t('Рентген', 'The X-ray'), room: 'hospital', collect: 'film_strip' },
  c_key: { title: t('Хөлдүү завь', 'The frozen boat'), room: 'river', collect: 'rusty_key' },
  // ----- III бүлэг -----
  tea: { title: t('Ээжид цай чанах', 'Tea for Mother'), room: 'home_main', inter: 'kettle' },
  c_photo: { title: t('Хуучин зураг', 'The old photo'), room: 'cabin', collect: 'photo_1978' },
  c_diary: { title: t('Харуулын тэмдэглэл', 'The watchman’s log'), room: 'cabin', collect: 'diary_1978' },
  hatch: { title: t('Шалны нүх', 'The floor hatch'), room: 'cabin', inter: 'hatch' },
  // ----- IV бүлэг -----
  gen: { title: t('Генератор', 'The generator'), room: 'under', inter: 'gen' },
  tape: { title: t('Соронзон хальс', 'The tape'), room: 'under', inter: 'rec' },
  c_archive: { title: t('Архив', 'The archive'), room: 'under', collect: 'archive_record' },
};

export const activeTask = (id: string) => S().tasks.find((x) => x.id === id && !x.done);
export const isActive = (id: string) => !!activeTask(id);
const inList = (v: string | string[] | undefined, x: string) => (Array.isArray(v) ? v.includes(x) : v === x);
/** Тухайн өрөөний интерактив объектод хамаарах идэвхтэй даалгавар */
export function taskAt(room: string, inter: string) {
  return S().tasks.find((tk) => !tk.done && inList(TASKS[tk.id]?.room, room) && inList(TASKS[tk.id]?.inter, inter));
}

export function setTasks(ids: string[]) {
  set({ tasks: ids.map((id) => ({ id, done: false, t: TASKS[id]?.urgent ?? 0 })) });
  checkCollect(true);
}
export function addTask(id: string) {
  const d = TASKS[id]; if (!d || isActive(id)) return;
  set((s) => ({ tasks: [...s.tasks.filter((x) => x.id !== id), { id, done: false, t: d.urgent ?? 0 }] }));
  if (d.urgent && d.cue) toast(tr(d.cue), 'voice', 4200);
}
export function done(id: string) {
  if (!isActive(id)) return;
  set((s) => ({ tasks: s.tasks.map((x) => (x.id === id && !x.done ? { ...x, done: true } : x)) }));

  hooks.onStory('task', id);
}
export function removeTask(id: string) { set((s) => ({ tasks: s.tasks.filter((x) => x.id !== id || x.done) })); }
export function checkCollect(silent = false) {
  for (const tk of S().tasks) {
    const c = TASKS[tk.id]?.collect;
    if (!tk.done && c && has(c)) {
      if (silent) set((s) => ({ tasks: s.tasks.map((x) => (x === tk ? { ...x, done: true } : x)) }));
      else done(tk.id);
    }
  }
}
export function taskTick(dt: number) {
  const expired: string[] = [];
  const tasks = S().tasks.map((tk) => {
    if (tk.done || !TASKS[tk.id]?.urgent) return tk;
    const nt = tk.t - dt; if (nt <= 0) expired.push(tk.id);
    return { ...tk, t: nt };
  });
  set({ tasks: tasks.filter((x) => !expired.includes(x.id) || x.done) });
  for (const id of expired) TASKS[id].lose?.();
}
export const urgentCount = () => S().tasks.filter((x) => !x.done && TASKS[x.id]?.urgent).length;

// ---------- Mini-game ----------
export function startMini(kind: MiniKind, o: Partial<MiniState> & { title: T }) {
  if (typeof document !== 'undefined' && document.pointerLockElement) document.exitPointerLock();
  set({ mini: { kind, cancellable: true, ...o } });
}
export function closeMini(res: 'win' | 'lose' | 'cancel') {
  const m = S().mini; if (!m) return;
  set({ mini: null }); input.actions = [];
  if (res === 'win') m.onWin?.(); else if (res === 'lose') { addNoise(12); m.onLose?.(); } else m.onCancel?.();
  if (!S().dialogue && !S().mini && !S().inspect) hooks.lock();
}
