// Шөнийн "директор" — яаралтай даалгавар, тогшилт ба байцаалт, гэрт орох Дуурайгч, дүү нар.
import { S, set, type Kid } from './store';
import { L, addClue, flag, hooks, incFlag, isNight, say, scare, setFlag, stat, toast, tr } from './game';
import { addTask, done, isActive, removeTask, urgentCount } from './tasks';
import { t, type T } from '@/data/lore';
import type { Line } from './store';
import type { RoomDef } from '@/world/types';

export const HOME = ['home_main', 'home_bed'];
export const night = {
  next: 14, knocking: false, who: 'mimic' as 'mimic' | 'real', prologue: false, voiceIdx: 0,
  radioOn: false, shadowNext: 18, intruder: false, asked: new Set<string>(), onKnockEnd: null as null | (() => void), noise: 0,
};
export const resetDirector = () => {
  Object.assign(night, { next: 14, knocking: false, prologue: false, radioOn: false, shadowNext: 18, intruder: false, onKnockEnd: null });
  night.asked = new Set();
  hooks.intrude(false); hooks.audio?.setRadio(0);
};

const MIMIC: { who: T; line: T }[] = [
  { who: t('Ээжийн дуу', 'Mother’s voice'), line: t('“Намайг оруулаач... Ээж нь байна. Гар минь хөлдчихлөө...”', '“Let me in... It’s Mom. My hands are frozen...”') },
  { who: t('Билгүүний дуу', 'Bilguun’s voice'), line: t('“Би байна... хаалгаа нээгээч. Гадаа хүйтэн байна...”', '“It’s me... open the door. It’s cold out here...”') },
  { who: t('Чиний өөрийн дуу', 'Your own voice'), line: t('“Намайг оруулаач...”', '“Let me in...”') },
  { who: t('Охины дуу', 'A girl’s voice'), line: t('“Эгч ээ... Саруу эгч ээ, намайг оруулаач...”', '“Sister... Saruu, please let me in...”') },
];
const REAL = { who: t('Ээжийн дуу', 'Mother’s voice'), line: t('“Намайг оруулаач... Би гэртээ ирлээ... хорин жил болжээ...”', '“Let me in... I’ve come home... it’s been twenty years...”') };
const WHISPERS: T[] = [t('...бүү мэд...', '...don’t know...'), t('...чи ч бас мэдэх гэж байна уу...', '...do you want to know too...'), t('...гэрт байгаа нь хэн бэ...', '...who is the one inside...'), t('...тэр буцаж ирсэн...', '...she came back...')];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const cl = (v: number) => Math.max(0, Math.min(100, v));

export const nightActive = () => !!flag('night') && !S().mom;
/** Чимээ — гүйх, юм унагаах, хаалга тачигнуулах нь шөнийн аюулыг татна */
export function addNoise(n: number) { night.noise = Math.min(100, night.noise + n); }
export const kidsAlive = () => S().kids.filter((k) => !k.lost).length;
export function kidDelta(i: number | 'all', dw: number, dc: number) {
  set((s) => ({ kids: s.kids.map((k, j) => (k.lost || (i !== 'all' && i !== j) ? k : { ...k, warmth: cl(k.warmth + dw), calm: cl(k.calm + dc) })) }));
}

// ================= ТОГШИЛТ =================
export function startKnock(who: 'mimic' | 'real', prologue = false, onEnd?: () => void) {
  if (night.knocking) return;
  Object.assign(night, { knocking: true, who, prologue, onKnockEnd: onEnd ?? null, voiceIdx: Math.floor(Math.random() * MIMIC.length) });
  night.asked = new Set();
  addTask('door');
  hooks.audio?.knock(3); scare(0.3); kidDelta('all', 0, -8);
  setTimeout(() => {
    if (!night.knocking) return;
    const v = who === 'real' ? REAL : MIMIC[night.voiceIdx];
    hooks.audio?.voice(2.2, 0.12, night.voiceIdx === 2 && who === 'mimic' ? 0.8 : 1.15);
    toast(`${tr(v.who)}: ${tr(v.line)}`, 'voice', 6500);
  }, 1900);
  setTimeout(() => { if (night.knocking) hooks.audio?.knock(3, 0.45, 1.2); }, 11000);
}
export function endKnock(timeout = false) {
  if (!night.knocking) return;
  night.knocking = false;
  if (timeout) { stat('sanity', -4); kidDelta('all', 0, -8); toast(t('Тогшилт намдав... Гэвч холдох алхам сонсогдсонгүй.', 'The knocking stops... but no footsteps leave.')); }
  else done('door');
  removeTask('door');
  const cb = night.onKnockEnd; night.onKnockEnd = null; cb?.();
}

let wi = -1; const recent: number[] = [];
/** Хаалганы өмнөх байцаалт — сэжүүрээр асуулт нээгдэнэ */
export function knockMenu() {
  const real = night.who === 'real';
  const s = S();
  const choices: Line['choices'] = [];
  if (!night.asked.has('peek')) choices.push({ text: t('Түлхүүрийн нүхээр харах', 'Look through the keyhole'), run: () => { night.asked.add('peek'); peek(); } });
  if (!night.asked.has('who')) choices.push({ text: t('“Хэн бэ?”', '“Who is it?”'), run: () => { night.asked.add('who'); answer(
    real ? L('real', '“...Сарантуяа.”', '“...Sarantuya.”') : L('voice', '“...Чи мэднэ шүү дээ. Чи үргэлж мэдэж байсан.”', '“...You know. You always knew.”')); } });
  if (!night.asked.has('watch')) choices.push({
    text: t('“Оюуны цаг хэдэн цагт зогссон бэ?”', '“What time did Oyun’s watch stop?”'), disabled: !s.clues.includes('wristwatch'), 
    run: () => { night.asked.add('watch'); answer(real
      ? L('real', '“...03:17.”', '“...03:17.”', { run: () => addClue('knock_answer') })
      : L('voice', '“...хэдэн цагт зогссон бэ... хэдэн цагт...” Чиний өөрийн дуугаар давтав.', '“...what time did it stop... what time...” It repeats you, in your own voice.', { run: () => stat('sanity', -6) })); },
  });
  if (!night.asked.has('ribbon')) choices.push({
    text: t('“Оюун ямар өнгийн тууз зүүдэг байсан бэ?”', '“What colour ribbon did Oyun wear?”'), disabled: !s.clues.includes('girl_ribbon') && !s.clues.includes('photo_1978'), 
    run: () => { night.asked.add('ribbon'); answer(real
      ? L('real', '“...Улаан.”', '“...Red.”', { run: () => addClue('knock_answer') })
      : L('voice', '“...Улаан. Улаан. Улаан. Чиний цус шиг улаан.”', '“...Red. Red. Red. Red like your blood.”', { run: () => { stat('sanity', -8); scare(0.4); } })); },
  });
  choices.push({ text: t('Хаалгыг нээх', 'Open the door'), run: openDoor });
  choices.push({ text: t('Чимээгүй зогсож, холдох', 'Stay silent and step back'), run: () => { stat('sanity', -2); kidDelta('all', 0, 6); toast(t('Чи амьсгаагаа дарав. Тогшилт намдлаа.', 'You hold your breath. The knocking stops.')); endKnock(); } });
  const lines: Line[] = [];
  if (night.prologue && night.asked.size === 0) lines.push(L('mom', '*чиний бугуйнаас чанга атгана* Битгий нээ. ...Битгий.', '*grips your wrist hard* Don’t open it. ...Don’t.'));
  const OPEN: [string, string][] = [['Хаалганы цаана хэн нэгэн амьсгалж байна. Хүйтэн ангалаас ус дуслах мэт чимээ.', 'Someone is breathing behind the door. Like water dripping in a cold pit.'],
    ['Дахиад тогшив. Гурван удаа, жигд. Хүн ингэж тогшдоггүй.', 'Another knock. Three times, perfectly even. People don’t knock like that.'],
    ['Хаалганы завсраар хүйтэн агаар орж ирнэ. Цаана нь хэн нэгэн зогсож байна.', 'Cold air seeps under the door. Someone is standing there.'],
    ['Тогшилт. Чимээгүй. Тогшилт.', 'A knock. Silence. A knock.']];
  const WAIT: [string, string][] = [['Хаалганы цаана хэн нэгэн хүлээж байна.', 'Someone is still waiting behind the door.'], ['Тэр явсангүй.', 'It hasn’t left.'], ['...Цаана нь чимээгүй. Гэхдээ тэнд байгаа.', '...Silence beyond. But it is there.']];
  const op = night.asked.size ? WAIT[(night.asked.size - 1) % WAIT.length] : OPEN[(Number(S().flags.knock_n) || 0) % OPEN.length];
  if (!night.asked.size) set((x) => ({ flags: { ...x.flags, knock_n: (Number(x.flags.knock_n) || 0) + 1 } }));
  lines.push(L(undefined, op[0], op[1], { choices }));
  say(lines);
}
const answer = (line: Line) => { hooks.audio?.voice(1.6, 0.1, night.who === 'real' ? 1.1 : 0.75); say([line], knockMenu); };
function peek() {
  const real = night.who === 'real';
  if (real) say([L(undefined, 'Түлхүүрийн нүхээр: цасан дээр нүцгэн хөл. Цагаан уур.', 'Through the keyhole: bare feet in the snow. White breath.')], knockMenu);
  else { hooks.audio?.stinger(0.8); scare(0.8); stat('sanity', -9); say([L(undefined, 'Түлхүүрийн нүхээр... нөгөө талаас нэг нүд. Анивчдаггүй.', 'Through the keyhole... an eye on the other side. It doesn’t blink.')], knockMenu); }
}
function openDoor() {
  hooks.audio?.door(true); incFlag('doors_opened');
  if (night.who === 'real') {
    if (night.prologue) {
      say([L(undefined, 'Хаалга нээхэд хэн ч алга. Босгоноос гол руу нүцгэн хөлийн мөр... зөвхөн нэг зүг рүү.', 'You open the door. No one. Barefoot prints lead from the threshold to the river... in one direction only.'),
        L('mom', '*чиний мөрийг атгана. Гар нь мөс шиг хүйтэн* Хаа. Одоо.', '*grabs your shoulder; her hand is ice-cold* Close it. Now.')], () => { stat('sanity', -5); endKnock(); });
      return;
    }
    stat('temp', -12);
    say([L(undefined, 'Босгоны цаана нүцгэн хөлтэй эмэгтэй. Ээж шиг. Гэхдээ залуу.', 'Beyond the threshold, a barefoot woman. Like Mother. But young.'),
      L('real', '“...Би орж чадахгүй.”', '“...I can’t come in.”'),
      L(undefined, 'Цасан шуурга түүнийг залгив.', 'The blizzard swallows her.')], () => { addClue('knock_answer'); setFlag('met_real'); endKnock(); });
  } else {
    endKnock();
    stat('sanity', -12); stat('temp', -15); set((s) => ({ fuel: Math.max(0, s.fuel - 15) }));
    setTimeout(() => startIntrusion(), 400);
  }
}

// ================= ДУУРАЙГЧ ГЭРТ ОРНО =================
export function startIntrusion() {
  if (night.intruder) return;
  night.intruder = true; hooks.intrude(true); hooks.audio?.stinger(1.2); scare(1);
  kidDelta('all', 0, -20); addTask('hide');
  
}
export function endIntrusion() {
  if (!night.intruder) return;
  night.intruder = false; hooks.intrude(false); removeTask('hide');
}
export function caught() {
  if (!night.intruder) return;
  endIntrusion(); hooks.audio?.stinger(1.5); scare(1);
  stat('health', -25); stat('sanity', -25);
  const alive = S().kids.map((k, i) => (k.lost ? -1 : i)).filter((i) => i >= 0);
  if (alive.length) { const i = alive[Math.floor(Math.random() * alive.length)]; kidDelta(i, -20, -50); }
  say([L(undefined, 'Мөсөн гар чиний нүүрийг илэв. Ээжийн инээмсэглэл — гэхдээ хэтэрхий өргөн. “Чи мэдэх гээд байна уу?” гэж чиний дуугаар шивнээд... алга болов.', 'An ice-cold hand strokes your face. Mother’s smile — but far too wide. “Do you want to know?” it whispers in your voice... and is gone.')]);
}

// ================= РАДИО, ЦОНХ, ДҮҮ =================
export function radioEvent() {
  if (night.radioOn) return;
  night.radioOn = true; hooks.audio?.setRadio(1); scare(0.25); addTask('radio');
  
}
export function radioOff(failed = false) {
  night.radioOn = false; hooks.audio?.setRadio(0); hooks.audio?.flashClick();
  if (failed) { stat('sanity', -6); kidDelta(0, 0, -10); }
}
export function breakWindow(room: string) {
  setFlag('broken_' + room); hooks.audio?.glass(); scare(0.7); kidDelta('all', -10, -15);
  toast(t('Шил хагарах чимээ.', 'The sound of glass breaking.'), 'warn', 4000);
  if (Math.random() < 0.45) setTimeout(() => { if (nightActive()) startIntrusion(); }, 6000);
}
export function loseKid(i: number) {
  set((s) => ({ kids: s.kids.map((k, j) => (j === i ? { ...k, lost: true, crisis: 0 } : k)) }));
  if (i === 1) removeTask('lullaby');
  hooks.audio?.door(true); hooks.audio?.stinger(1.3); scare(1); stat('sanity', -30);
  toast(i === 1 ? t('Хаалга тачигнан нээгдэв. Номин алга. Цасан дээр жижигхэн мөр... гол руу.', 'The door bangs open. Nomin is gone. Tiny footprints in the snow... toward the river.') : t('Хаалга нээгдэв. Билгүүний мөр цасанд тасарчээ.', 'The door opens. Bilguun’s tracks end in the snow.'), 'warn', 8000);
  hooks.refreshRoom();
}
export function calmCrisis(i: number) {
  set((s) => ({ kids: s.kids.map((k, j) => (j === i ? { ...k, crisis: 0, calm: 55, warmth: Math.max(k.warmth, 40) } : k)) }));
  done('crisis' + i); stat('energy', -10); hooks.refreshRoom();
  say([L(i === 1 ? 'nomin' : 'bilguun', i === 1 ? '“Гэхдээ ээж гаднаас дуудаж байсан...” Чи түүнийг тэвэрч оронд нь буцааж хэвтүүлэв.' : '“Тэр ээжийн дуу байсан шүү дээ...” Чи түүнийг орон руу нь буцаав.', i === 1 ? '“But Mom was calling from outside...” You hug her and carry her back to bed.' : '“That was Mom’s voice...” You walk him back to bed.')]);
}

export function sleepwalkLost() {
  set((s) => ({ flags: { ...s.flags, walk0: false }, kids: s.kids.map((k, j) => (j === 0 ? { ...k, calm: 0 } : k)) }));
  hooks.refreshRoom();
}
const chf = (k: string) => k + '_' + S().chapter;
const EVENTS: { w: number; ok: (r: RoomDef) => boolean; run: (r: RoomDef) => void }[] = [
  { w: 2, ok: () => !night.knocking && !night.intruder && S().chapter >= 1 && !flag('mk_' + S().chapter) && (S().chapter === 1 ? S().time > 90 && S().time < 300 : S().time > 1350), run: () => { setFlag('mk_' + S().chapter); startKnock('mimic'); } },
  { w: 3, ok: () => !isActive('board_main') && !flag('broken_home_main') && !flag('boardv_home_main'), run: () => addTask('board_main') },
  { w: 3, ok: () => !isActive('board_bed') && !flag('broken_home_bed') && !flag('boardv_home_bed'), run: () => addTask('board_bed') },
  { w: 2, ok: () => S().fuel > 0 && !isActive('fan'), run: () => { hooks.audio?.whoosh(); addTask('fan'); } },
  { w: 3, ok: () => !S().kids[1].lost && !isActive('lullaby') && !S().kids[1].crisis, run: () => { hooks.audio?.childCry(); kidDelta(1, 0, -10); addTask('lullaby'); } },
  { w: 3, ok: () => !S().kids[1].lost && !S().kids[1].crisis && !isActive('thirst') && !flag(chf('thirst')), run: () => { setFlag(chf('thirst')); addTask('thirst'); } },
  { w: 3, ok: () => !S().kids[0].lost && !S().kids[0].crisis && !flag('walk0') && !flag(chf('walked')), run: () => { setFlag('walk0'); setFlag(chf('walked')); addTask('walk'); hooks.refreshRoom(); } },
  { w: 2, ok: () => !isActive('scratch') && !flag(chf('scr')), run: () => { setFlag(chf('scr')); hooks.audio?.creak(); addTask('scratch'); } },
  { w: 5, ok: () => !S().inv.firewood && !S().inv.coal && S().fuel < 50 && !isActive('wood_night'), run: () => addTask('wood_night') },
  { w: 1, ok: () => S().power, run: () => { set({ power: false }); hooks.audio?.powerDown(); addTask('fuse'); toast(t('Гал хамгаалагч шатлаа. Гэрэл унтарлаа.', 'A fuse blew. The lights are out.'), 'warn'); } },
  { w: 2, ok: (r) => !!r.windows?.length, run: (r) => {
    const w = r.windows![Math.floor(Math.random() * r.windows!.length)];
    hooks.spawnShadow(0, 3.5, [w.p[0] + w.n[0] * 1.0, w.p[2] + w.n[1] * 1.0]); hooks.audio?.creak(); kidDelta(1, 0, -10);
  } },
  { w: 3, ok: (r) => HOME.includes(r.id) && !!S().inv.flashlight, run: () => { hooks.spawnShades(2 + Math.floor(Math.random() * 2)); hooks.audio?.whoosh();  } },
  { w: 2, ok: () => true, run: () => { hooks.audio?.voice(1.8, 0.06, 0.75); stat('sanity', -5); wi = (wi + 1 + Math.floor(Math.random() * (WHISPERS.length - 1))) % WHISPERS.length; toast(WHISPERS[wi], 'voice', 3500); } },
  { w: 3, ok: (r) => HOME.includes(r.id) && S().stats.sanity < 65, run: (r) => {
    const opts = ['wet', 'photo', 'call', 'flicker'].filter((o) => !(o === 'wet' && flag('shift_wet')) && !(o === 'photo' && flag('shift_photo')));
    const o = opts[Math.floor(Math.random() * opts.length)];
    if (o === 'wet') { setFlag('shift_wet'); hooks.refreshRoom(); }
    else if (o === 'photo') { setFlag('shift_photo'); hooks.refreshRoom(); }
    else if (o === 'knock') { hooks.audio?.knock(3, 0.5, 0.7); stat('sanity', -4); }
    else if (o === 'call') { hooks.audio?.voice(1.6, 0.07, 1.3); toast(r.id === 'home_bed' ? t('Гол өрөөнөөс Номины хоолой: “Ахаа... наашаа ир...”', 'Nomin’s voice from the main room: “Come here...”') : t('Унтлагын өрөөнөөс ээжийн хоолой: “Хүү минь... наашаа...”', 'Mother’s voice from the bedroom: “My child... come here...”'), 'voice', 4500); stat('sanity', -5); }
    else if (S().power) { set({ power: false }); hooks.audio?.powerDown(); setTimeout(() => set({ power: true }), 1800); }
  } },
  { w: 1, ok: () => true, run: () => { for (let i = 0; i < 6; i++) setTimeout(() => hooks.audio?.step('snow'), i * 420); stat('sanity', -4); toast(t('Гадаа цасан дээгүүр удаан алхаа... гэрийг тойрч байна.', 'Slow footsteps in the snow outside... circling the house.')); } },
];

export function directorTick(dt: number, room: RoomDef) {
  if (night.radioOn && HOME.includes(room.id)) stat('sanity', -0.4 * dt);
  night.noise = Math.max(0, night.noise - dt * 3);
  if (nightActive() && !night.intruder) {
    night.next -= dt * (1 + night.noise / 35);
    if (night.next <= 0) {
      night.next = rnd(18, 30);
      if (urgentCount() < 2) {
        // сүүлийн 3 үйл явдлыг давтахгүй
        const pool = EVENTS.filter((e, i) => !recent.includes(i) && e.ok(room)); const tot = pool.reduce((a, e) => a + e.w, 0);
        let r = Math.random() * tot; for (const e of pool) { r -= e.w; if (r <= 0) { recent.push(EVENTS.indexOf(e)); if (recent.length > 3) recent.shift(); e.run(room); break; } }
      }
    }
  }
  const spooky = room.id === 'forest' || room.id === 'under' || (room.outdoor && isNight());
  if (spooky && room.id !== 'steppe') {
    night.shadowNext -= dt;
    if (night.shadowNext <= 0) { night.shadowNext = rnd(18, 32); if (S().inv.flashlight) hooks.spawnShades(1); else hooks.spawnShadow(rnd(9, 13), 4); }
  }
  kidsTick(dt, room);
}

function kidsTick(dt: number, room: RoomDef) {
  if (!nightActive()) return;
  const s = S(); const inHome = HOME.includes(room.id);
  const broken = (flag('broken_home_main') ? 1 : 0) + (flag('broken_home_bed') ? 1 : 0);
  const lit = s.power || !!flag('ncandle_' + s.chapter);
  const crises: number[] = [];
  const kids: Kid[] = s.kids.map((k, i) => {
    if (k.lost) return k;
    const n = { ...k };
    n.warmth = cl(n.warmth + ((s.fuel > 0 ? 0.6 : -0.75) - broken * 0.35) * dt);
    let decay = i === 1 ? 0.24 : 0.13;
    if (i === 1 && !lit) decay += 0.25; // Номин харанхуйгаас айдаг
    if (i === 0 && flag('radio_fixed')) decay -= 0.05; // Билгүүн радиод дуртай
    if (n.warmth < 30) decay += 0.3;
    if (night.intruder) decay += 0.6;
    if (inHome) decay -= 0.05;
    n.calm = cl(n.calm - decay * dt);
    n.cd = Math.max(0, n.cd - dt);
    if (n.calm <= 0 && n.crisis === 0) { n.crisis = 1; crises.push(i); }
    return n;
  });
  set({ kids });
  for (const i of crises) {
    hooks.audio?.childCry(); addTask('crisis' + i);
    hooks.refreshRoom();
  }
}
hooks.caught = caught;
