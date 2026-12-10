// Өрөөнүүд дэх интерактив объектуудын логик — mini-game, шаардлага, даалгавартай холбогдоно.
import { S, set } from './store';
import { L, addClue, consume, count, flag, give, has, hooks, incFlag, isNight, need, say, scare, setFlag, stat, take, toast } from './game';
import { addNoise, calmCrisis, caught, endIntrusion, kidDelta, knockMenu, night, radioOff } from './director';
import { done, isActive, startMini } from './tasks';
import { finalChoice } from './story';
import { ITEMS, t, type T } from '@/data/lore';

type Needs = [string, number][];
const ch = () => S().chapter;
const fuelItem = () => (has('coal') ? 'coal' : 'firewood');

// ---------- Санамсаргүй олз ----------
export type Loot = [string, number, number]; // id, магадлал, дээд тоо
export const LOOT: Record<string, Loot[]> = {
  kitchen: [['food', 0.75, 2], ['tea', 0.45, 1], ['matches', 0.5, 2], ['candle', 0.2, 1]],
  tools: [['nails', 0.65, 2], ['plank', 0.4, 1], ['battery', 0.4, 1], ['matches', 0.3, 1]],
  med: [['medicine', 0.8, 1], ['battery', 0.35, 1], ['candle', 0.35, 1]],
  misc: [['battery', 0.45, 1], ['candle', 0.45, 1], ['matches', 0.45, 2], ['coal', 0.35, 2], ['food', 0.35, 1], ['nails', 0.25, 1]],
  coal: [['coal', 0.9, 3], ['firewood', 0.5, 2]],
};
const srchKey = (key: string, fixed: boolean) => 'srch_' + key + (fixed ? '' : '_' + ch());
export const searched = (key: string, fixed = false) => !!flag(srchKey(key, fixed));
export function searchContainer(key: string, table: Loot[], fixed?: [string, number][]) {
  const k = srchKey(key, !!fixed);
  if (flag(k)) { toast(t('Аль хэдийн нэгжсэн.', 'Already searched.')); return; }
  let loot: [string, number][] = fixed ? [...fixed] : [];
  if (!fixed && table.some(([id]) => id === 'matches') && !has('matches')) loot.push(['matches', 2]);
  if (!fixed) {
    for (const [id, p, mx] of table) if (Math.random() < p) loot.push([id, 1 + Math.floor(Math.random() * mx)]);
    if (!loot.length && Math.random() < 0.5) { const [id] = table[Math.floor(Math.random() * table.length)]; loot = [[id, 1]]; }
  }
  startMini('search', { title: t('Нэгжих', 'Search'), loot, cancellable: false, onWin: () => {
    setFlag(k); loot.forEach(([id, n]) => give(id, n));
    if (loot.some(([id]) => id === 'flashlight')) { set({ flashlight: true }); done('flashlight'); }
    hooks.refreshRoom();
  } });
}

// ---------- Зуух ----------
export function stoveNeeds(): Needs | null {
  if (isActive('fan') && S().fuel > 0) return null;
  return S().fuel > 0 ? [[fuelItem(), 1]] : [[fuelItem(), 1], ['matches', 1]];
}
export function stoveLabel(): T {
  const f = S().fuel;
  if (isActive('fan') && f > 0) return t('Галыг үлээж сэргээх!', 'Fan the fire!');
  if (f <= 0) return t('Зуух асаах', 'Light the stove');
  return f > 85 ? t('Зуух дүүрэн шатаж байна', 'The stove is roaring') : t(`Түлш нэмэх (${Math.round(f)}%)`, `Add fuel (${Math.round(f)}%)`);
}
export function stoveAct() {
  const s = S();
  if (isActive('fan') && s.fuel > 0) {
    startMini('fan', { title: t('Зуух', 'The stove'), onWin: () => { set((st) => ({ fuel: Math.min(100, st.fuel + 15) })); done('fan'); hooks.audio?.fireWhoomp(); } });
    return;
  }
  if (s.fuel > 85) { toast(t('Зуух дүүрэн байна.', 'The stove is full.')); return; }
  const fi = fuelItem();
  if (s.fuel <= 0) {
    if (!need([[fi, 1], ['matches', 1]])) return;
    startMini('match', { title: t('Зуух', 'The stove'),
      onWin: () => { take(fi); take('matches'); set((st) => ({ fuel: Math.min(100, st.fuel + (fi === 'coal' ? 55 : 32)) })); hooks.audio?.fireWhoomp(); setFlag('stove_lit'); done('stove'); done('fan'); },
      onLose: () => { take('matches'); toast(t('Шүдэнз бөхлөө. Дахин оролд.', 'The match died. Try again.'), 'warn'); } });
    return;
  }
  if (!need([[fi, 1]])) return;
  take(fi); set((st) => ({ fuel: Math.min(100, st.fuel + (fi === 'coal' ? 55 : 32)) })); hooks.audio?.fireWhoomp();
  toast(fi === 'coal' ? t('Нүүрс нэмэв.', 'Coal added.') : t('Түлээ нэмэв.', 'Firewood added.'));
}
export function kettleAct() {
  if (S().fuel <= 0) { toast(t('Зуух унтарсан байна. Эхлээд асаа.', 'The stove is cold. Light it first.'), 'warn'); return; }
  if (!need([['tea', 1], ['water', 1]])) return;
  take('tea'); take('water'); hooks.audio?.eat();
  if (isActive('tea')) {
    say([
      L(undefined, 'Чи халуун цайг ээжид өгөв. Тэр аягаа хоёр гараараа тэвэрч, цонх руу ширтэв.', 'You hand Mother the hot tea. She cups it in both hands and stares at the window.'),
      L('mom', 'Баярлалаа, миний хүү.', 'Thank you, my child.'),
      L(undefined, 'Цай хөрөх хүртэл тэр аягаа барьсаар суув.', 'She holds the cup until the tea goes cold.'),
    ], () => { addClue('obs_food'); stat('sanity', -6); done('tea'); });
    return;
  }
  stat('temp', 30); stat('sanity', 12);
  toast(t('Халуун цай уухад цээж чинь дулаацав.', 'Hot tea warms your chest.'));
}

// ---------- Hotbar / эд зүйл хэрэглэх ----------
export function useItem(id: string) {
  const s = S();
  if (!has(id)) { need([[id, 1]]); return; }
  switch (id) {
    case 'food': take('food'); stat('hunger', 40); stat('sanity', 3); hooks.audio?.eat(); break;
    case 'battery': if (s.stats.battery > 90) { toast(t('Батерей дүүрэн байна.', 'Battery is already full.')); break; } take('battery'); set((st) => ({ stats: { ...st.stats, battery: 100 } })); hooks.audio?.flashClick(); break;
    case 'candle': if (!need([['matches', 1]])) break; take('candle'); take('matches'); stat('sanity', 20); hooks.audio?.fireWhoomp(); break;
    case 'medicine': take('medicine'); stat('health', 35); hooks.audio?.eat(); break;
    case 'tea': kettleAct(); break;
    default: { const d = ITEMS[id]; if (d) toast(`${d.name[s.settings.lang]}: ${d.use[s.settings.lang]}`, 'info', 5000); }
  }
}

// ---------- Шүүгээ / нуугдах ----------
export function hideAct() {
  startMini('breath', { title: t('Шүүгээ', 'The wardrobe'), cancellable: false,
    onWin: () => { endIntrusion(); done('hide'); kidDelta('all', 0, 10); toast(t('Алхаа холдов... Хаалга хаагдах чимээ. Тэр явлаа.', 'The footsteps fade... a door closes. It’s gone.')); },
    onLose: () => caught() });
}
export const cupLabel = (): T | null => (night.intruder ? t('Шүүгээнд нуугдах!', 'Hide in the cupboard!') : searched('home_cup') ? null : t('Нэгжих: Гал тогооны шүүгээ', 'Search: Kitchen cupboard'));
export const cupAct = () => (night.intruder ? hideAct() : searchContainer('home_cup', LOOT.kitchen));
export const wardrobeLabel = (): T | null => (night.intruder ? t('Хувцасны шүүгээнд нуугдах!', 'Hide in the wardrobe!') : searched('wardrobe') ? null : t('Нэгжих: Хувцасны шүүгээ', 'Search: Wardrobe'));
export const wardrobeAct = () => (night.intruder ? hideAct() : searchContainer('wardrobe', LOOT.misc));

// ---------- Гал хамгаалагч ----------
export const fuseLabel = (): T | null => (S().power ? null : t('Гал хамгаалагчийн утсыг холбох', 'Rewire the fuse box'));
export function fuseAct() {
  if (S().power) { toast(t('Гал хамгаалагч хэвийн.', 'The fuse box is fine.')); return; }
  startMini('wires', { title: t('Гал хамгаалагч', 'Fuse box'), n: 4,
    onWin: () => { set({ power: true }); hooks.audio?.powerUp(); done('fuse'); kidDelta(1, 0, 15);  } });
}

// ---------- Цонх ----------
const BOARD = { home_main: 'board_main', home_bed: 'board_bed' } as Record<string, string>;
const BOARD_NEEDS: Needs = [['plank', 1], ['nails', 1], ['hammer', 1]];
export const windowNeeds = (room: string): Needs | null => (isActive(BOARD[room]) || flag('broken_' + room) ? BOARD_NEEDS : null);
export function windowLabel(room: string): T {
  if (isActive(BOARD[room])) return t('Цонхыг банзаар хадах!', 'Board up the window!');
  if (flag('broken_' + room)) return t('Хагарсан цонхыг банзаар хаах', 'Board up the broken window');
  return t('Цонхоор харах', 'Look outside');
}
export function windowAct(room: string) {
  if (isActive(BOARD[room]) || flag('broken_' + room)) {
    if (!need(BOARD_NEEDS)) return;
    startMini('hammer', { title: t('Цонх', 'The window'),
      onWin: () => { consume(BOARD_NEEDS); setFlag('broken_' + room, false); setFlag('boardv_' + room); hooks.refreshRoom(); done(BOARD[room]);  },
      onLose: () => { stat('sanity', -3); toast(t('Хадаас нугаллаа.', 'A nail bends.')); } });
    return;
  }
  if (!isNight()) { toast(t('Цонхоор цасан тал, хаягдсан суурин харагдана.', 'Through the window: snowfields, the abandoned settlement.')); return; }
  const r = Math.random();
  if (r < 0.45) { hooks.spawnShadow(0, 1.2); stat('sanity', -7); scare(0.5); hooks.audio?.stinger(0.5); }
  else toast(t('Харанхуй. Зөвхөн чиний амьсгал шилэнд цантана.', 'Darkness. Only your breath frosting the glass.'));
}

// ---------- Радио ----------
export function radioNeeds(): Needs | null { return !night.radioOn && !flag('radio_fixed') ? [['radio_part', 1]] : null; }
export function radioLabel(): T {
  if (night.radioOn) return t('Радиог тааруулах!', 'Tune the radio!');
  if (!flag('radio_fixed')) return has('radio_part') ? t('Радио засах (лампа солих)', 'Repair the radio (replace valve)') : t('Эвдэрхий радио', 'Broken radio');
  return t('Радио', 'Radio');
}
const SECRET = () => (flag('heard_boat') ? undefined : { freq: 71.8, msg: t('...Оюуны түлхүүр... мөсөнд хөлдсөн завин дээр... би тэнд үлдээсэн... тэр хаалгыг бүү онгойлго...', '...Oyun’s key... on the boat frozen in the ice... I left it there... don’t open that door...'), onHear: () => { setFlag('heard_boat'); addClue('heard_boat'); stat('sanity', -6); } });
const RADIO_MSG = t('...гурав... нэг... долоо... ...оруулаач...', '...three... one... seven... ...let me...');
export function radioAct() {
  if (night.radioOn) {
    startMini('tune', { title: t('Радио', 'Radio'), msg: RADIO_MSG, secret: SECRET(),
      onWin: () => { radioOff(); addClue('radio_freq'); done('radio'); stat('sanity', -5);  } });
    return;
  }
  if (!flag('radio_fixed')) {
    if (!has('radio_part')) { say([L(undefined, '“Рига-104”. Ар тал нь задгай, нэг лампа нь хагарчээ.', 'A “Riga-104”. The back is open, one valve cracked.')]); return; }
    take('radio_part'); setFlag('radio_fixed'); hooks.audio?.blip(800); done('radiofix');
    toast(t('Лампа бүдэг гэрэлтэв.', 'The valve glows faintly.')); kidDelta(0, 0, 25);
    return;
  }
  startMini('tune', { title: t('Радио', 'Radio'), secret: SECRET(), msg: ch() >= 2 ? t('...долоо... хорин... ш-ш-ш...', '...seven... twenty... shhh...') : t('...Улаанбаатар... хойд нутгаар −42 хэм...', '...Ulaanbaatar... northern regions −42 degrees...'),
    onWin: () => { kidDelta(0, 0, 20); stat('sanity', 4); if (ch() >= 2) addClue('radio_freq');  } });
}

// ---------- Гаднах хаалга ----------
export function frontDoorLabel(): T {
  const s = S();
  if (s.kids.some((k) => k.crisis > 0 && !k.lost)) return t('Дүүгээ хаалганаас холдуулах!', 'Pull your sibling away from the door!');
  if (night.knocking) return t('Хаалганы цаана хэн нэгэн байна...', 'Someone is behind the door...');
  return t('Гадагш гарах', 'Go outside');
}
export function frontDoorAct(): boolean {
  const s = S();
  const ci = s.kids.findIndex((k) => k.crisis > 0 && !k.lost);
  if (ci >= 0) { calmCrisis(ci); return true; }
  if (night.knocking) { knockMenu(); return true; }
  if (night.intruder) { toast(t('Гадагш гарвал дүү нар ганцаараа үлдэнэ!', 'If you leave, the kids are alone with it!'), 'warn'); return true; }
  if (s.chapter === 0 && flag('prologue_wait')) { toast(t('Шөнө болсон. Гадагш гарах хэрэггүй.', 'It’s night. No need to go out.')); return true; }
  if (s.chapter === 1 || (s.chapter === 2 && flag('night2_started'))) toast(t('Дүү нар ганцаараа үлдлээ — хурдан буц!', 'The kids are alone now — be quick!'), 'warn');
  return false;
}

// ---------- Давтагдахгүй яриа ----------
/** Жагсаалтаас дараагийн шинэ мөрийг өгнө; дууссан бол fallback-аас (өмнөхөөс өөр) санамсаргүй сонгоно. */
function nextLine(key: string, lines: T[], fallback: T[]): T {
  const n = Number(flag(key)) || 0;
  if (n < lines.length) { setFlag(key, n + 1); return lines[n]; }
  const last = Number(flag(key + '_l')); let i = Math.floor(Math.random() * fallback.length);
  if (fallback.length > 1 && i === last) i = (i + 1) % fallback.length;
  setFlag(key + '_l', i); return fallback[i];
}
const asked = (k: string) => !!flag('q_' + k);
const ask = (k: string) => setFlag('q_' + k);

// ---------- Дүү нар ----------
const KIDN = ['bilguun', 'nomin'] as const;
export function kidLabel(i: number): T | null {
  const k = S().kids[i]; if (k.lost || k.crisis) return null;
  if (i === 1 && isActive('lullaby')) return t('Номинд бүүвэй дуулах!', 'Sing Nomin a lullaby!');
  if (i === 1 && isActive('thirst')) return t('Номинд ус өгөх', 'Give Nomin water');
  if (S().chapter === 0) return flag('tuck_' + i) ? null : i ? t('Номинд бүүвэй дуулж унтуулах', 'Sing Nomin to sleep') : t('Билгүүнийг унтуулах', 'Put Bilguun to bed');
  return t(`${i ? 'Номин' : 'Билгүүн'} — анхаарал тавих`, `${i ? 'Nomin' : 'Bilguun'} — tend to`);
}
function lullaby(onWin: () => void) {
  startMini('lullaby', { title: t('Номин', 'Nomin'), onWin,
    onLose: () => { kidDelta(1, 0, -8); toast(t('Аялгуу тасарч, Номин улам чанга уйлав.', 'The tune breaks and Nomin cries harder.'), 'warn'); } });
}
export function kidAct(i: number) {
  const s = S(); const k = s.kids[i]; const who = KIDN[i];
  if (k.crisis > 0) { calmCrisis(i); return; }
  if (i === 1 && isActive('thirst') && !isActive('lullaby')) {
    if (!need([['water', 1]])) return;
    take('water'); kidDelta(1, 8, 35); done('thirst');
    const l = nextLine('thirst_l', [t('*хоёр гараараа аягаа барьж ууна* ...Ус чинь яагаад ийм хүйтэн юм бэ?', '*drinks with both hands* ...Why is the water so cold?'), t('*ууж дуусаад шивнэнэ* Ахаа, гадаа хэн нэгэн бас ус ууя гэж байна.', '*whispers after drinking* Someone outside wants water too.')], [t('*Номин ус ууж, нүдээ анилаа.*', '*Nomin drinks and closes her eyes.*')]);
    say([L('nomin', l.mn, l.en)]); return;
  }
  if (i === 1 && isActive('lullaby')) { lullaby(() => { kidDelta(1, 10, 50); done('lullaby'); toast(t('Номин нүдээ анилаа.', 'Nomin’s eyes close.')); }); return; }
  if (s.chapter === 0) {
    if (i === 1) { lullaby(() => { setFlag('tuck_1'); done('tuck1'); say([L('nomin', 'Гэрэл битгий унтраагаарай... Энд харанхуй өөр юм.', 'Don’t turn off the light... The dark is different here.')]); }); return; }
    setFlag('tuck_0');
    say([L('bilguun', 'Тэр өвгөн ээж рүү яг сүнс харсан юм шиг ширтсэн шүү. ...За, за, унтлаа.', 'That old man stared at Mom like he’d seen a ghost. ...Fine, fine, I’m sleeping.')], () => done('tuck0'));
    return;
  }
  const st = k.calm < 30 ? 'scared' : k.warmth < 35 ? 'cold' : 'ok';
  const POOL: Record<string, T[]> = i ? {
    scared: [t('“Ээж хэзээ ирэх вэ? Цонхны гадна хүн байна...”', '“When is Mom coming? Someone is outside the window...”'), t('“Тэр дахиад миний нэрийг дуудсан. Ээжийн дуугаар.”', '“It called my name again. In Mom’s voice.”')],
    cold: [t('“Хүйтэн байна... хуруу минь өвдөж байна.”', '“It’s cold... my fingers hurt.”'), t('“Хөнжил минь чийгтэй юм шиг...”', '“My blanket feels damp...”')],
    ok: [t('“Ээж яагаад хэзээ ч даардаггүй юм бэ?”', '“Why is Mom never cold?”'), t('“Би ээжийн амьтдыг зурсан. Харсан уу?”', '“I drew Mom’s animals. Did you see?”'), t('“Шөнө хэн нэгэн надад дуу дуулсан. Ээж биш.”', '“Someone sang to me in the night. Not Mom.”')],
  } : {
    scared: [t('“Би ээжийн дууг сонссон. Гаднаас... Гэтэл ээж гол руу явсан шүү дээ?”', '“I heard Mom’s voice. From outside... but Mom went to the river, right?”'), t('“Би унтахгүй. Хаалгыг харж хэвтэнэ.”', '“I’m not sleeping. I’ll watch the door.”')],
    cold: [t('“Зуух унтрах гээд байна уу? Хөл минь мэдрэхгүй байна.”', '“Is the stove going out? I can’t feel my feet.”'), t('“Ах аа, чи даарч байна уу? Би бол...”', '“Are you cold too? I am...”')],
    ok: [t('“Ээжийн авдарт хуучин карт байсан. Зураг нь хайчлагдсан.”', '“There was an old card in Mom’s chest. Its photo was cut out.”'), t('“Ээж өнөөдөр нэг ч удаа нүдээ цавчаагүй. Би тоолсон.”', '“Mom didn’t blink once today. I counted.”'), t('“Хэрвээ ээж маань... Үгүй ээ, тэнэг юм бодлоо.”', '“What if Mom isn’t... No. Stupid thought.”')],
  };
  const SILENT: T[] = i ? [t('*Номин чиний гарыг чанга атгав.*', '*Nomin squeezes your hand.*'), t('*Номин нүдээ аниад, амьсгаагаа тоолно.*', '*Nomin shuts her eyes and counts her breaths.*'), t('*Номин хөнжлийнхөө булангаар тоглоно.*', '*Nomin fiddles with the corner of her blanket.*')]
    : [t('*Билгүүн хөнжлөө толгой дээгүүрээ татав.*', '*Bilguun pulls the blanket over his head.*'), t('*Билгүүн юу ч хэлсэнгүй, хаалга руу ширтэнэ.*', '*Bilguun says nothing, staring at the door.*'), t('*Билгүүн чам руу хараад толгой дохив.*', '*Bilguun looks at you and nods.*')];
  const mood = nextLine(`kid${i}_${s.chapter}_${st}`, POOL[st], SILENT);
  const tired = s.stats.energy < 12;
  say([L(who, mood.mn, mood.en, {
    choices: [
      { text: t('Үлгэр ярих', 'Tell a story'), disabled: k.cd > 0 || tired, note: tired ? t('Чи хэтэрхий ядарсан.', 'You’re too exhausted.') : k.cd > 0 ? t('Дөнгөж сая ярьсан.', 'You just did.') : undefined, run: () => { kidDelta(i, 0, 40); stat('energy', -12); stat('sanity', 4); setCd(i);  } },
      { text: t('Хөнжлийг нь засах', 'Tuck the blanket'), disabled: k.cd > 0, run: () => { kidDelta(i, 28, 8); setCd(i); } },
      { text: t('Борц өгөх', 'Give dried meat'), disabled: !has('food'), note: t('Хоол алга.', 'No food.'), run: () => { take('food'); kidDelta(i, 18, 18); hooks.audio?.eat(); } },
      { text: t('Орхих', 'Leave'), run: () => {} },
    ],
  })]);
}
const setCd = (i: number) => set((s) => ({ kids: s.kids.map((k, j) => (j === i ? { ...k, cd: 7 } : k)) }));

export const nstandLabel = (): T | null => (flag('ncandle_' + ch()) || S().kids[1].lost ? null : t('Номины сандал дээр лаа асаах', 'Light a candle on Nomin’s stool'));
export const nstandNeeds = (): Needs | null => (flag('ncandle_' + ch()) ? null : [['candle', 1], ['matches', 1]]);
export function nstandAct() {
  if (flag('ncandle_' + ch())) return;
  if (!need([['candle', 1], ['matches', 1]])) return;
  take('candle'); take('matches'); setFlag('ncandle_' + ch()); kidDelta(1, 5, 30); done('candle'); hooks.refreshRoom();
  say([L('nomin', '*жижигхэн галыг ширтэнэ* ...Одоо тэр орж ирж чадахгүй биз дээ?', '*stares at the little flame* ...Now it can’t come in, right?')]);
}
export const tableLabel = (): T | null => (isActive('feed') ? t('Дүү нараа хооллох', 'Feed your siblings') : null);
export function tableAct() {
  if (!isActive('feed')) return;
  if (!need([['food', 2]])) return;
  take('food', 2); kidDelta('all', 15, 25); done('feed'); hooks.audio?.eat();
  say([L('bilguun', 'Ээж яагаад хэзээ ч бидэнтэй хамт иддэггүй юм бэ?', 'Why does Mom never eat with us?')]);
}

export function markShelf() { setFlag('mshelf_' + ch()); give('matches', 2); hooks.refreshRoom(); }
export function walkerAct() {
  set((s) => ({ flags: { ...s.flags, walk0: false } })); done('walk'); kidDelta(0, 5, 25); hooks.refreshRoom();
  const l = nextLine('walk_l', [t('*нүд нь нээлттэй ч унтаж байна* ...Ээж цонхны цаана байна. Биднийг дуудаж байна...', '*eyes open, still asleep* ...Mom is outside the window. She’s calling us...'), t('*цонхны шилэнд хуруугаараа ямар нэг юм зурсаар* ...Гурав. Нэг. Долоо.', '*tracing something on the glass* ...Three. One. Seven.')], [t('*Билгүүн юу ч хэлсэнгүй. Хөл нь мөс шиг хүйтэн.*', '*Bilguun says nothing. His feet are ice-cold.*')]);
  say([L('bilguun', l.mn, l.en), L(undefined, 'Чи түүнийг аяархан хөтлөөд орон дээр нь хэвтүүлэв.', 'You lead him gently back to bed.')]);
}
export function scratchAct() {
  done('scratch');
  if (S().flashlight) {
    const loot = (['battery', 'candle', 'matches'] as const)[Math.floor(Math.random() * 3)];
    hooks.audio?.stinger(0.4); scare(0.4); stat('sanity', -3); give(loot, 1);
    const l = nextLine('scr_l', [t('Гэрлийн туяанд цонхигор жижиг гар орны доороос шалны завсар руу шурган алга болов. Тэнд нэг юм үлдсэн байна.', 'In the beam a small pale hand slips into a gap in the floor. Something was left behind.'), t('Орны доор хэн ч алга. Зөвхөн хумсны зураас... мөн тоос дунд хэвтэх нэг юм.', 'No one under the bed. Only scratch marks... and something in the dust.')], [t('Орны доор зураас нэмэгдсэн байна.', 'There are more scratch marks under the bed.')]);
    say([L(undefined, l.mn, l.en)]);
  } else {
    hooks.audio?.stinger(1); scare(1); stat('sanity', -10);
    say([L(undefined, 'Харанхуйд гараа сунгахад хүйтэн нимгэн хуруунууд чиний бугуйг атгаад... тавив.', 'You reach into the dark. Thin cold fingers close around your wrist... and let go.')]);
  }
}

// ---------- Хашаа ----------
export function chopAct() {
  const k = 'chop_' + ch() + '_' + S().day; const n = Number(flag(k)) || 0;
  if (n >= 3) { toast(t('Хагалах дүнз дууслаа. Маргааш дахиад.', 'No more logs to split today.')); return; }
  if (S().stats.energy < 10) { toast(t('Чи хэтэрхий ядарсан. Амар.', 'You’re too tired. Rest.'), 'warn'); return; }
  startMini('chop', { title: t('Дүнз', 'The log'),
    onWin: () => { incFlag(k); give('firewood', 2); stat('energy', -8); stat('temp', 6); done('chop'); },
    onLose: () => { stat('energy', -6); toast(t('Сүх мултарлаа.', 'The axe glanced off.')); } });
}
export function woodshedAct() {
  const k = 'wood_' + ch() + '_' + S().day; const n = Number(flag(k)) || 0;
  if (n >= 2) { toast(t('Саравчинд хагалсан түлээ дууслаа. Дүнзэн дээр хагал.', 'No split logs left. Chop more at the block.')); return; }
  setFlag(k, n + 1); give('firewood', 1); done('wood_night');
  if (isNight() && Math.random() < 0.35) hooks.spawnShadow(8, 4);
}
export const plankLabel = (): T | null => ((Number(flag('plank_' + ch())) || 0) >= 3 ? null : t('Банз авах', 'Take a plank'));
export function plankAct() { const k = 'plank_' + ch(); const n = Number(flag(k)) || 0; if (n >= 3) return; setFlag(k, n + 1); give('plank', 1); }
export function snowAct() {
  const k = 'snow_' + ch() + '_' + S().day; const n = Number(flag(k)) || 0;
  if (!need([['bucket', 1]])) return;
  if (n >= 3) { toast(t('Энд цэвэр цас үлдсэнгүй.', 'No clean snow left here.')); return; }
  setFlag(k, n + 1); give('water', 1); stat('temp', -3);
  toast(t('Хувиндаа цас дүүргэв — зууханд хайлж ус болно.', 'You pack the bucket with snow — it melts into water on the stove.'));
}
export function holeAct() {
  if (!need([['bucket', 1]])) return;
  if ((Number(flag('hole_' + ch())) || 0) >= 2) { toast(t('Цооног дахин хөлдчихжээ.', 'The hole has frozen over again.')); return; }
  startMini('ice', { title: t('Мөс', 'The ice'),
    onWin: () => {
      incFlag('hole_' + ch()); give('water', 2); done('water'); stat('temp', -6);
      if (!flag('hole_seen')) { setFlag('hole_seen'); hooks.audio?.ice(); stat('sanity', -4); say([L(undefined, 'Хар усны гүнд нэг улаан зүйл аажмаар эргэлдэнэ — үсний тууз шиг.', 'Deep in the black water something red turns slowly — like a hair ribbon.')]); }
    } });
}
export function mprintsAct() { readClue('obs_prints', -5); done('prints'); }

// ---------- Ээж ----------
export function momAct() {
  const s = S(); const c = s.chapter;
  const brief = (key: string, fb: T[]) => { const l = nextLine(key, [], fb); say([L('mom', l.mn, l.en)]); };
  if (c === 0) {
    if (!isActive('oldman') && !asked('mom_oldman')) {
      say([L('mom', '...Тэр өвгөн чамд юу гэж хэлсэн бэ?', '...What did that old man tell you?', { choices: [
        { text: t('Юу ч биш.', 'Nothing.'), run: () => { ask('mom_oldman'); say([L('mom', 'Сайн. ...Сайн байна.', 'Good. ...Good.')]); } },
        { text: t('“Шөнө тогшвол бүү нээ” гэсэн.', '“Don’t open if someone knocks at night.”'), run: () => { ask('mom_oldman'); stat('sanity', -2); say([L('mom', '*зуух руу эргэнэ* ...Зөв л хэлжээ.', '*turns to the stove* ...He’s right.')]); } },
        ...(flag('heard_taking') ? [{ text: t('“Авдаг газар” гэж хэлсэн.', 'He said “the Taking Land”.'), run: () => { ask('mom_oldman'); stat('sanity', -3); say([L('mom', '...Хуучны хүмүүсийн ам дамжсан яриа. Мартчих. Мартах нь амархан.', '...Old people’s tales. Forget it. Forgetting is easy.')]); } }] : []),
      ] })]);
      return;
    }
    const todo: T = isActive('chop') ? t('Түлээ хагалчих. Харанхуй болох нь.', 'Chop the wood. It’s getting dark.')
      : isActive('stove') ? t('Зуух хүйтэн байна. Гал түлчих.', 'The stove is cold. Light it.')
      : isActive('tuck0') || isActive('tuck1') ? t('Дүү нараа унтуул. Би удахгүй орно.', 'Put the kids to bed. I’ll come soon.')
      : t('*ээж зуухны гал руу чимээгүй ширтэнэ*', '*Mother stares silently into the fire*');
    brief('mom0', [todo, t('*ээж хариулсангүй*', '*Mother doesn’t answer*'), t('*ээж зуухны гал руу чимээгүй ширтэнэ*', '*Mother stares silently into the fire*')]);
    return;
  }
  if (c === 2) {
    const opts = [
      ...(isActive('observe') ? [{ text: t('Түүний бичихийг ажиглах', 'Watch her write'), run: () => say([L(undefined, 'Тэр жагсаалтаа баруун гараараа жигд бичив.', 'She writes the list neatly with her right hand.')], () => { addClue('obs_hand'); done('observe'); give('food', 1, true); }) }] : []),
      ...(!asked('m2_where') ? [{ text: t('Шөнө хаашаа явсан бэ?', 'Where did you go last night?'), run: () => { ask('m2_where'); say([L('mom', '...Ус авчирлаа.', '...To fetch water.')]); } }] : []),
      ...(s.clues.includes('notebook_page') && !asked('m2_left') ? [{ text: t('Чи солгой байсан уу?', 'Were you ever left-handed?'), run: () => { ask('m2_left'); stat('sanity', -5); say([L('mom', '*бал нь гарнаас нь унана* ...Үгүй ээ. Хэзээ ч. Хэн чамд тэгж хэлэв?', '*the pen slips from her fingers* ...No. Never. Who told you that?')]); } }] : []),
    ];
    if (!opts.length) { brief('mom2', [t('Харанхуй болохоос өмнө ир. Гол руу бүү ойрт.', 'Be back before dark. Stay away from the river.'), t('*ээж цонх руу харсаар*', '*Mother keeps looking out the window*'), t('Яв. Цаг их байхгүй.', 'Go. There isn’t much time.')]); return; }
    const head: T = isActive('observe') ? t('Хүнс, батерей, радионы лампа... *ширээнд суугаад цаас, бал авна*', 'Food, batteries, a radio valve... *sits at the table, picks up a pen*') : t('...Юу вэ?', '...What is it?');
    say([L('mom', head.mn, head.en, { choices: [...opts, { text: t('Юу ч биш.', 'Nothing.'), run: () => {} }] })]);
    return;
  }
  if (c === 3) {
    const knows78 = ['mom_chest', 'film_strip', 'blackboard', 'photo_1978'].some((x) => s.clues.includes(x));
    const opts = [
      ...(knows78 && !asked('m3_78') ? [{ text: t('1978 онд энд байсан уу?', 'Were you here in 1978?'), run: () => { ask('m3_78'); stat('sanity', -4); say([L('mom', '...Чи юу яриад байгаа юм бэ.', '...What are you talking about.')]); } }] : []),
      ...(s.deductions.includes('d_mirror') && !asked('m3_who') ? [{ text: t('Чи хэн бэ?', 'Who are you?'), run: () => { ask('m3_who'); stat('sanity', -10); scare(0.5); say([L(undefined, 'Тэр чам руу удаан, анивчилгүй харав.', 'She looks at you for a long time without blinking.'), L('mom', '...Би чиний ээж. Энэ бол үнэн, хүү минь. Миний мэдэх цорын ганц үнэн.', '...I am your mother. That is true, my child. The only truth I have.')]); } }] : []),
    ];
    if (!opts.length) { brief('mom3', [t('*ханиалгана* ...Ой руу бүү яв.', '*coughs* ...Don’t go to the forest.'), t('*ээж нүдээ анилаа, гэвч унтаагүй*', '*Mother closes her eyes, but isn’t asleep*'), t('...Цай хөрчихлөө.', '...The tea’s gone cold.')]); return; }
    say([L('mom', '*ханиалгана* ...Юу вэ?', '*coughs* ...What?', { choices: [...opts, { text: t('Амраарай, ээж ээ.', 'Rest, Mom.'), run: () => {} }] })]);
    return;
  }
  if (c === 5) finalChoice();
}

// ---------- Дамдин өвгөн ----------
export function oldmanAct() {
  const c = ch();
  if (c === 0) {
    const fin = () => { addClue('oldman_warning'); done('oldman'); hooks.refreshRoom(); };
    say([
      L('oldman', '...Сарантуяагийн хүүхдүүд үү. Хорин жил.', '...Sarantuya’s children. Twenty years.'),
      L('oldman', 'Шөнө хаалга тогшвол бүү нээ.', 'If someone knocks at night, don’t open.', { choices: [
        { text: t('Яагаад?', 'Why?'), run: () => { setFlag('heard_taking'); say([L('oldman', '*удаан чимээгүй* ...Энэ бол Авдаг газар. Өөр юу ч бүү асуу.', '*a long silence* ...This is the Taking Land. Ask nothing more.')], fin); } },
        { text: t('...', '...'), run: fin },
      ] }),
    ]);
  } else if (c === 2 || c === 3) {
    const l = c === 2
      ? nextLine('old2', [t('Голын мөсөн дээр удаан бүү зогс.', 'Don’t stand on the river ice for long.'), t('Улаан туузтай охин... Чи харсан уу? *толгой сэгсрэнэ* Бүү дага.', 'A girl with a red ribbon... Have you seen her? *shakes his head* Don’t follow.'), t('Харанхуй болохоос өмнө гэртээ бай. Тэр шөнө тогшдог.', 'Be home before dark. It knocks at night.')],
        [t('*өвгөн хариулсангүй, цас руу ширтсээр*', '*the old man doesn’t answer, staring at the snow*'), t('...Яв, хүү минь.', '...Go on, boy.')])
      : nextLine('old3', [t('Ойн байшин... Би тэнд харуул байсан. *чиний гар руу харна* ...Хангалттай.', 'The forest cabin... I kept watch there. *glances at your hands* ...Enough.'), t('Хорин жилийн өмнө ч бас ингэж цас агаарт зогссон.', 'Twenty years ago the snow hung in the air like this too.')],
        [t('*өвгөн нүдээ анилаа*', '*the old man closes his eyes*'), t('...Би юу ч мэдэхгүй.', '...I know nothing.')]);
    say([L('oldman', l.mn, l.en)]);
  }
}

// ---------- Охин ----------
export function girlBedAct() {
  scare(0.5); hooks.audio?.voice(2.5, 0.09, 1.3);
  say([
    L('girl', '...Номин сайхан унтдаг юм.', '...Nomin sleeps so well.'),
    L('girl', 'Эгч гадаа байна. Тогшсоор.', 'My sister is outside. Still knocking.'),
    L('girl', 'Энийг ав. ...Битгий их мэд.', 'Take this. ...Don’t learn too much.'),
  ], () => { setFlag('girl_bed', 3); give('girl_ribbon'); set({ inspect: 'girl_ribbon' }); stat('sanity', -10); kidDelta('all', 0, 10); hooks.refreshRoom(); });
}

// ---------- Газар доор ----------
export const genLabel = (): T | null => (flag('gen_on') ? null : t('Генераторын утсыг холбох', 'Rewire the generator'));
export function genAct() {
  if (flag('gen_on')) return;
  startMini('wires', { title: t('Генератор', 'Generator'), n: 5,
    onWin: () => { setFlag('gen_on'); hooks.audio?.powerUp(); done('gen');  } });
}
export const recLabel = (): T | null => (has('tape') ? null : t('Соронзон хальс тоглуулах', 'Play the reel tape'));
export function recAct() {
  if (has('tape')) return;
  if (!flag('gen_on')) { toast(t('Цахилгаангүй. Эхлээд генераторыг асаа.', 'No power. Start the generator first.'), 'warn'); hooks.audio?.fail(); return; }
  startMini('tune', { title: t('Хальс', 'The tape'), msg: t('...Би хэн бэ гэдгээ мэдэж байна. Би түүний оронд амьдарна...', '...I know what I am. I will live her life...'),
    onWin: () => { give('tape'); set({ inspect: 'tape' }); stat('sanity', -8); done('tape'); } });
}

// ---------- Ерөнхий ----------
export function pickup(key: string, item: string, n = 1) {
  setFlag('got_' + key); give(item, n);
  if (ITEMS[item]?.kind === 'clue') set({ inspect: item });
  hooks.refreshRoom();
}
export function drawerAct() {
  if (searched('drawer', true)) { toast(t('Хоосон шүүгээ.', 'An empty drawer.')); return; }
  searchContainer('drawer', [], [['flashlight', 1], ['pocket_radio', 1], ['candle', 1]]);
}
export function chestAct() {
  if (S().mom) { toast(t('Ээжийн будагт авдар. Ээж гэртээ байхад онгойлгох нь зохисгүй.', 'Mother’s painted chest. Not while she’s home.')); return; }
  if (!flag('chest_open')) { if (document.pointerLockElement) document.exitPointerLock(); set({ panel: 'lock' }); return; }
  toast(t('Зүү утас, хоосон эмийн сав, хуучин карт.', 'Needle, thread, an empty pill bottle, an old card.'));
}
export function readClue(id: string, sanity = -2) {
  if (!S().clues.includes(id)) { addClue(id); stat('sanity', sanity); }
  set({ inspect: id });
}
export function lockedMsg(msg: T) { toast(msg, 'warn'); hooks.audio?.fail(); }

// ---------- Ээжийн авдрын цоож (амьтны 4 дугуй) ----------
export const LOCK_ANIMALS = [t('ТЭМЭЭ', 'CAMEL'), t('ЧОНО', 'WOLF'), t('ТУУЛАЙ', 'HARE'), t('ЗАГАС', 'FISH'), t('МОРЬ', 'HORSE'), t('ШУВУУ', 'BIRD')];
export function tryChest(code: number[]): boolean {
  if (code.join() !== '0,1,2,5') { hooks.audio?.fail(); addNoise(4); return false; }
  setFlag('chest_open'); set({ panel: null }); hooks.audio?.door(true); scare(0.3);
  addClue('mom_chest'); give('medicine', 1); set({ inspect: 'mom_chest' });
  return true;
}

// ---------- Объект-7: оны шүүгээнүүд ----------
export function yearCab(y: string) {
  addNoise(6); hooks.audio?.creak();
  if (y === '1958') { setFlag('cab58'); stat('sanity', -6); say([L(undefined, 'Шургуулга дүүрэн хүүхдийн сүү шүд. Шошго бүр дээр нэг нэр: “Ганболд”.', 'The drawer is full of children’s milk teeth. Every tag has the same name: “Ganbold”.')]); return; }
  if (y === '1978') { if (!has('archive_record')) pickup('un_rec', 'archive_record'); return; }
  setFlag('cab98'); scare(0.7); hooks.audio?.stinger(0.8); readClue('file_1998', -12);
}
