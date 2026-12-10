// Бүлгүүдийн урсгал, даалгаврын жагсаалт, скрипт эвент, төгсгөлүүд.
import { S, set, freshKids, freshStats, loadCheckpoint, saveCheckpoint, saveJSON } from './store';
import { L, absTime, flag, give, has, hooks, say, scare, setFlag, setObj, stat, toast } from './game';
import { HOME, kidsAlive, night, radioEvent, resetDirector, startKnock } from './director';
import { checkCollect, isActive, setTasks } from './tasks';
import { resetWarnings } from './survival';
import { DEDUCTIONS, t } from '@/data/lore';

export const REQ_CH2 = ['radio_part', 'notebook_page', 'wristwatch', 'film_strip', 'rusty_key'];

export function newGame() {
  set({
    stats: freshStats(), inv: { firewood: 1, matches: 3, food: 2, bucket: 1 }, clues: [], deductions: [], flags: {},
    kids: freshKids(), fuel: 0, power: true, mom: true, flashlight: false, day: 1, time: 19 * 60 + 10,
    dialogue: null, panel: null, ending: null, inspect: null, toasts: [], mini: null, tasks: [],
  });
  startChapter(0);
}
export function continueGame() { const snap = loadCheckpoint(); if (!snap) return newGame(); applySnap(snap); startChapter(snap.chapter, true); }
export function restartChapter() { const snap = loadCheckpoint(); if (snap) { applySnap(snap); startChapter(snap.chapter, true); } else newGame(); }
function applySnap(snap: NonNullable<ReturnType<typeof loadCheckpoint>>) {
  set({ inv: { ...snap.inv }, clues: [...snap.clues], deductions: [...snap.deductions], flags: { ...snap.flags }, kids: snap.kids.map((k) => ({ ...k, crisis: 0 })), stats: { ...snap.stats }, day: snap.day, dialogue: null, panel: null, ending: null, inspect: null, toasts: [], mini: null });
}

const timers: number[] = [];
function later(ms: number, fn: () => void) { timers.push(window.setTimeout(fn, ms)); }
export function clearTimers() { timers.splice(0).forEach((x) => clearTimeout(x)); }

export function startChapter(n: number, restore = false) {
  clearTimers(); resetDirector(); resetWarnings();
  const s = S();
  const rest = restore ? {} : { stats: { ...s.stats, temp: Math.max(s.stats.temp, 70), energy: 100, hunger: Math.max(s.stats.hunger, 50), sanity: Math.max(s.stats.sanity, n === 0 ? 100 : 55), health: Math.max(s.stats.health, 60) } };
  const kidsReset = (w: number, c: number) => S().kids.map((k) => (k.lost ? k : { ...k, warmth: w, calm: c, crisis: 0, cd: 0 }));
  // Цонх, хамгаалагч зэрэг шөнийн төлөвийг цэвэрлэнэ
  const fl = { ...S().flags, night: false, broken_home_main: false, broken_home_bed: false, walk0: false };
  set({ chapter: n, chapterCard: Date.now(), scene: 'play', dialogue: null, panel: null, mini: null, flashlight: false, kids: kidsReset(n === 1 ? 75 : 85, n === 1 ? 65 : 80), ...rest });
  switch (n) {
    case 0:
      set({ day: 1, time: 19 * 60 + 10, timeScale: 0, mom: true, power: true, fuel: 0, flags: fl, obj: 'p_tasks' });
      setTasks(['oldman', 'chop', 'stove', 'tuck0', 'tuck1']);
      hooks.loadRoom('yard', 'start');
      later(1200, () => say([
        L(undefined, 'Ачааны машин биднийг хашааны үүдэнд буулгаад, гэрлээ асаалгүй буцлаа. Цас хуучин хашааны шонг дарчихжээ.', 'The truck dropped us at the gate and left without its headlights on. Snow has buried the old fence posts.'),
        L('mom', 'Хүүхдүүдийг аваад ор. ...Хэн нэгэн юм асуувал юу ч бүү хэл.', 'Take the kids inside. ...If anyone asks you anything, say nothing.'),
        L('mom', 'Түлээ хагалчих. Энэ нутагт шөнө... урт байдаг юм.', 'Chop some wood. Nights here are... long.'),
      ]));
      break;
    case 1:
      set({ day: 2, time: 30, timeScale: 0.6, mom: false, power: false, fuel: 25, flags: { ...fl, night: true }, obj: 'survive_night' });
      setTasks(['flashlight', 'fuse', 'candle']);
      hooks.loadRoom('home_main', 'stove');
      later(900, () => say([
        L(undefined, 'Чи гэнэт сэрэв. Гал хамгаалагч шатаж, гэрэл унтарчээ. Зуухны гал бүдэг.', 'You wake with a start. A fuse has blown; the light is dead. The stove is dim.'),
        L(undefined, 'Ээжийн ор хоосон. Ширээн дээр нугалсан цаас.', 'Mother’s bed is empty. A folded note on the table.'),
        L('nomin', '*унтлагын өрөөнөөс* Харанхуй байна... Лаа асаагаач...', '*from the bedroom* It’s dark... Light a candle...'),
      ]));
      break;
    case 2:
      if (!restore) give('food', 1, true);
      set({ day: 2, time: 8 * 60, timeScale: 0.85, mom: true, power: true, fuel: 50, flags: fl, obj: 'scavenge' });
      setTasks(['observe', 'prints', 'chop', 'water', 'c_radio', 'c_notebook', 'c_watch', 'c_film', 'c_key']);
      hooks.loadRoom('home_main', 'stove');
      later(900, () => say([
        L(undefined, 'Үүр цайхад ээж буцаж ирэв.', 'At dawn Mother came back.'),
        L('mom', 'Суурингаас хүнс, батерей, радионы лампа хайгаад ир. Харанхуй болохоос өмнө ир. Би жагсаалт бичээд өгье.', 'Go find food, batteries and a radio valve in the settlement. Be back before dark. I’ll write you a list.'),
        L(undefined, 'Суурин манан дунд живчихсэн байв. Хаа нэгтээ нохой улина.', 'The settlement is drowned in fog. Somewhere a dog howls.'),
      ]));
      break;
    case 3:
      if (!restore && !has('tea')) give('tea', 1, true);
      set({ day: 3, time: 7 * 60 + 30, timeScale: 0.85, mom: true, power: true, fuel: 60, flags: { ...fl, forest_open: true }, obj: 'ch3_tea' });
      setTasks(['tea', 'c_photo', 'c_diary', 'hatch']);
      hooks.loadRoom('home_main', 'stove');
      later(900, () => say([
        L(undefined, 'Ээж өглөө халуурч байна гэв.', 'Mother says she has a fever this morning.'),
        L('mom', 'Ой руу бүү яв... Цай чанаад өгөөч, хүү минь.', 'Don’t go to the forest... Make me some tea, my child.'),
        L(undefined, 'Данх хоосон. Гадаа цас бол хангалттай.', 'The kettle is empty. There is plenty of snow outside.'),
      ]));
      break;
    case 4:
      set({ timeScale: 0.5, flags: fl, obj: 'search_under' });
      setTasks(['gen', 'tape', 'c_archive']);
      hooks.loadRoom('under', 'top');
      later(700, () => say([L(undefined, 'Шат хүйтэн бетон хонгилд буув. Тас харанхуй. Хаа нэгтээ ус дусална. Халаасанд радио аяархан шуугив.', 'The ladder ends in a cold concrete tunnel. Pitch black. Water drips somewhere. The radio in your pocket hisses softly.')]));
      break;
    case 5:
      set({ time: 3 * 60 + 17, timeScale: 0, flags: fl, obj: 'final_choice' });
      setTasks([]);
      hooks.loadRoom('steppe', 'center');
      later(700, () => say([L(undefined, 'Хаалганы цаана хонгил биш — уудам хар тал. Тэнгэр улаавтар. Цас унахгүй, агаарт зогсчихжээ. Хол ээж зогсож байна. Хажууд нь улаан туузтай охин.', 'Beyond the door is no tunnel but a vast black steppe. The sky is reddish. The snow hangs in the air. Far off stands Mother. Beside her, a girl with a red ribbon.')]));
      break;
  }
  saveCheckpoint();
}

function beginNight2() {
  setFlag('night2_started');
  say([
    L('mom', 'Ирчихлээ юу. Сайн байна... Би гол руу явна. Тэр... дуудаж байна.', 'You’re back. Good... I’m going to the river. It’s... calling.'),
    L('you', 'Хэн дуудаж байна? Ээж ээ—', 'Who is calling? Mom—'),
    L(undefined, 'Ээж хариулсангүй. Хаалга хаагдах чимээ.', 'She doesn’t answer. The door closes.'),
  ], () => {
    set((s) => ({ time: 21 * 60 + 30, mom: false, fuel: Math.max(s.fuel, 30), flags: { ...s.flags, night: true }, timeScale: 0.45 }));
    setTasks(['feed', ...(flag('radio_fixed') ? [] : ['radiofix']), ...(flag('ncandle_2') ? [] : ['candle'])]);
    setObj('survive_night2'); hooks.refreshRoom(); night.next = 10;
  });
}

export function onStory(ev: string, arg?: string) {
  const s = S(); const c = s.chapter;
  if (ev === 'room') {
    if (c === 2 && HOME.includes(arg ?? '') && !flag('night2_started')) {
      if (REQ_CH2.every((i) => has(i)) || s.time >= 18 * 60) beginNight2();
    }
    if (c === 3 && arg === 'forest' && (s.obj === 'go_forest' || s.obj === 'ch3_tea')) setObj('find_cabin');
    if (c === 3 && arg === 'cabin' && s.obj === 'find_cabin') setObj('search_cabin');
  }
  if (ev === 'item' || ev === 'clue') {
    checkCollect();
    if (c === 2 && s.obj === 'scavenge' && REQ_CH2.every((i) => has(i))) { setObj('return_home'); toast(t('Хангалттай цуглууллаа. Гэртээ буц.', 'That’s enough. Head home.')); }
  }
  if (ev === 'task') {
    if (c === 3 && arg === 'tea') setObj('go_forest');
    if (c === 4 && ['gen', 'tape', 'c_archive'].every((id) => !isActive(id))) setObj('reach_steppe');
  }
  if (ev === 'near' && arg === 'girl_river' && !flag('girl_river')) {
    setFlag('girl_river'); hooks.audio?.ice(); hooks.audio?.stinger(0.6); scare(0.6); stat('sanity', -8);
    toast(t('Улаан туузтай охин мөсөн дээрээс чам руу даллаад... алга болов.', 'A girl with a red ribbon waves at you from the ice... and is gone.'), 'warn', 6000);
    hooks.refreshRoom();
  }
  if (ev === 'near' && arg === 'girl_forest' && !flag('girl_forest')) {
    setFlag('girl_forest'); hooks.audio?.voice(2, 0.1, 1.3); scare(0.4); stat('sanity', -6);
    say([L('girl', '“Шалан доор... гурав, нэг, долоо. Эгчийн минь хоолой тэнд хадгалагдаж байгаа. Эргэж бүү хар.”', '“Under the floor... three, one, seven. My sister’s voice is kept down there. Don’t look back.”')], () => hooks.refreshRoom());
  }
}

let prologueT = 0;
export function storyTick(dt: number) {
  const s = S(); const c = s.chapter; const a = absTime();
  if (s.stats.health <= 0 && s.scene === 'play') { set({ scene: 'dead', mini: null }); hooks.audio?.stinger(1.4); if (document.pointerLockElement) document.exitPointerLock(); return; }
  if (s.stats.sanity <= 0 && s.scene === 'play' && !s.dialogue && !s.mini) {
    // Ухаан алдах: шууд төгсгөл биш — цаг алдаж, бие сулдана
    set((x) => ({ stats: { ...x.stats, sanity: 30, health: Math.max(5, x.stats.health - 20), energy: Math.max(0, x.stats.energy - 30) }, time: x.timeScale > 0 ? Math.min(x.time + 45, 1439) : x.time, fx: { ...x.fx, scare: 1 } }));
    hooks.audio?.stinger(1.2);
    say([L(undefined, '...Харанхуй чамайг бүрэн залгив. Хэн нэгэн чиний нэрийг шивнэв.', '...The dark swallows you whole. Someone whispers your name.'), L(undefined, 'Чи хүйтэн шалан дээр сэрэв. Хэр удаан унтсанаа мэдэхгүй.', 'You wake on the cold floor. You don’t know how long you were out.')]);
    return;
  }
  if (c === 0 && !flag('prologue_wait') && !s.dialogue && !s.mini && s.tasks.length && s.tasks.every((x) => x.done)) {
    setFlag('prologue_wait'); setObj('wait_night'); set({ time: 23 * 60 + 40, timeScale: 2 });
    say([L(undefined, 'Ажил дуусав. Ээж зуухны дэргэд чимээгүй суув. Чи гол өрөөнд очиж хажууд нь суув. Гал шажигнана...', 'The chores are done. Mother sits silently by the stove. You go and sit beside her. The fire crackles...')], () => hooks.loadRoom('home_main', 'stove'));
  }
  if (c === 0 && flag('prologue_wait') && !flag('prologue_knock') && !s.dialogue) {
    prologueT += dt;
    if (prologueT > 6) { prologueT = 0; setFlag('prologue_knock'); set({ timeScale: 0 }); startKnock('real', true, prologueEnd);  }
  }
  if (c === 1) {
    if (a >= 2 * 1440 + 120 && !flag('radio_script')) { setFlag('radio_script'); radioEvent(); }
    if (a >= 2 * 1440 + 360 && !flag('ch1_done')) { setFlag('ch1_done'); endNight(2); }
  }
  if (c === 2) {
    if (!flag('night2_started')) {
      if (s.time >= 17 * 60 && !flag('warn_eve')) { setFlag('warn_eve'); toast(t('Нар уулын цаагуур орж байна. Гэртээ буцах цаг боллоо.', 'The sun is sinking behind the ridge. Time to head home.'), 'warn', 6000); }
      if (s.time >= 19 * 60 && !flag('warn_dark')) { setFlag('warn_dark'); toast(t('Харанхуй боллоо. Хүйтэн хурдан нэмэгдэнэ — гэртээ яв!', 'Darkness has fallen. The cold is rising fast — go home!'), 'warn', 6000); }
    } else {
      if (a >= 2 * 1440 + 23 * 60 && !flag('girl_bed')) { setFlag('girl_bed', 1); hooks.refreshRoom(); hooks.audio?.creak(); toast(t('Унтлагын өрөөнөөс хэн нэгний аялгуу сонсогдоно...', 'Someone is humming in the bedroom...'), 'voice', 5000); }
      if (a >= 3 * 1440 + 60 && !flag('real_knock') && !night.knocking && !night.intruder) { setFlag('real_knock'); startKnock('real'); }
      if (a >= 3 * 1440 + 120 && flag('girl_bed') === 1) { setFlag('girl_bed', 2); hooks.refreshRoom(); }
      if (a >= 3 * 1440 + 360 && !flag('ch2_done')) { setFlag('ch2_done'); endNight(3); }
    }
  }
}
function prologueEnd() {
  setTimeout(() => {
    hooks.audio?.powerDown(); set({ power: false }); scare(0.5);
    say([
      L(undefined, 'Тогшилт зогсов. Гэрэл анивчиж... унтарлаа.', 'The knocking stops. The bulb flickers... and dies.'),
      L(undefined, 'Харанхуйд ээж чиний гарыг атгав.', 'In the dark Mother takes your hand.'),
      L('mom', 'Унт. Өглөө бүх зүйл зүгээр болно.', 'Sleep. Everything will be fine in the morning.'),
    ], () => startChapter(1));
  }, 600);
}

function endNight(next: number) {
  set({ timeScale: 0, mini: null });
  const lost = 2 - kidsAlive();
  say([
    L(undefined, 'Цонхоор цайвар гэрэл орж ирэв. Үүр цайлаа.', 'Pale light seeps through the window. Dawn.'),
    lost ? L(undefined, 'Гэвч гэр хэтэрхий чимээгүй. Нэг ор хоосон.', 'But the house is too quiet. One bed is empty.') : L(undefined, 'Хоёр дүү чинь хөнжилдөө ороолттой, амьсгаа нь тайван.', 'Both your siblings are wrapped in their blankets, breathing softly.'),
  ], () => startChapter(next));
}

export function enterHatch(code: string): boolean {
  if (code !== '317') { hooks.audio?.fail(); stat('sanity', -2); return false; }
  set({ panel: null }); hooks.audio?.door(true);
  say([L(undefined, 'Цоож тачигнан онгойв. Доороос хүйтэн, төмрийн үнэртэй агаар үлээв.', 'The lock clacks open. Cold, metallic air rises from below.')], () => startChapter(4));
  return true;
}

export function finalChoice() {
  const s = S(); const alive = kidsAlive(); const full = s.deductions.length >= DEDUCTIONS.length;
  say([
    L('mom', 'Чи энд ирэх ёсгүй байсан.', 'You were never meant to come here.'),
    L('oyun', '“...Энэ удаа хэн үлдэх вэ?”', '“...Who stays this time?”'),
    L('mom', 'Чи хэр их мэдэж байна?', 'How much do you know?', {
      choices: [
        { text: t('Тэмдэглэлээ шатаах. Юу ч мэдэхгүй байя.', 'Burn the journal. Choose not to know.'), disabled: alive < 2 || full, note: t('...', '...'), run: () => triggerEnding('freedom') },
        { text: t('Намайг ав. Жинхэнэ ээжийг гэрт нь оруул.', 'Take me. Let the real mother come home.'), disabled: alive < 1, note: t('...', '...'), run: () => triggerEnding('lastnight') },
        { text: t('Гэртээ очоод хаалгыг нээх.', 'Go home and open the door.'), disabled: !full, note: t('...', '...'), run: () => triggerEnding('truth') },
        { text: t('Охины дуу хоолойг дагах.', 'Follow the girl’s voice.'), run: () => triggerEnding('unknown') },
      ],
    }),
  ]);
}

export function triggerEnding(id: string) {
  const seen = Array.from(new Set([...S().endingsSeen, id]));
  saveJSON('ds_endings', seen);
  set({ ending: id, scene: 'ending', endingsSeen: seen, dialogue: null, panel: null, mini: null, timeScale: 0 });
  if (document.pointerLockElement) document.exitPointerLock();
  hooks.audio?.stinger(0.8);
}
