// Бүх өрөө / бүсийн тодорхойлолт — Isaac маягийн хурц зааг бүхий өрөөнүүд.
import type { Box, Inter, Npc, RoomDef, V3 } from './types';
import { t, ITEMS, type T } from '@/data/lore';
import { S, set } from '@/systems/store';
import { L, flag, has, hooks, isNight, say, stat } from '@/systems/game';
import * as A from '@/systems/actions';
import { isActive } from '@/systems/tasks';
import { startChapter } from '@/systems/story';

const PI = Math.PI;
const B = (p: V3, s: V3, tex?: string, x: Partial<Box> = {}): Box => ({ p, s, tex, collide: true, ...x });
const D = (p: V3, s: V3, tex?: string, x: Partial<Box> = {}): Box => ({ p, s, tex, collide: false, ...x });
const roofOf = (x: number, y: number, z: number, w: number, d: number): Box[] => [D([x, y, z], [w + 0.8, 0.35, d + 0.8], 'roof', { rep: [3, 2] }), D([x, y + 0.35, z], [w + 0.6, 0.35, d * 0.55], 'roof', { rep: [3, 1] })];
const pick = (key: string, item: string, p: V3, n = 1, label?: T): Inter => ({
  id: 'pk_' + key, p, item, r: 1.7,
  show: () => !flag('got_' + key),
  label: () => label ?? t(`Авах: ${ITEMS[item].name.mn}${n > 1 ? ` ×${n}` : ''}`, `Take: ${ITEMS[item].name.en}${n > 1 ? ` ×${n}` : ''}`),
  act: () => A.pickup(key, item, n),
});
/** Нэгжих боломжтой сав — бүлэг бүрт дахин дүүрнэ */
const cont = (key: string, p: V3, name: T, table: A.Loot[]): Inter => ({
  id: 'c_' + key, p, r: 1.8,
  label: () => (A.searched(key) ? null : t(`Нэгжих: ${name.mn}`, `Search: ${name.en}`)),
  act: () => A.searchContainer(key, table),
});
const outdoorTemp = (dayV = -0.42, nightV = -1.1) => () => (isNight() ? nightV : dayV);
const broken = () => (flag('broken_home_main') ? 0.45 : 0) + (flag('broken_home_bed') ? 0.45 : 0);
const homeTemp = () => (S().fuel > 0 ? 1.6 : isNight() ? -0.3 : -0.15) - broken();
const homeLit = () => S().fuel > 0 || S().power;
const ch = () => S().chapter;

export const ROOMS: Record<string, RoomDef> = {
  // ================= ГЭР — гол өрөө =================
  home_main: {
    id: 'home_main', name: t('Гэр — гол өрөө', 'Home — main room'), size: [8, 7], h: 2.6, outdoor: false,
    floor: 'planks', wall: 'logs', ceil: 'planks', surface: 'wood', fog: 0.07, ambient: 0x3a3448, ambientI: 0.45,
    boxes: [
      D([0, 0.012, 0.3], [3, 0.02, 2.2], 'rug'),
      B([-2.9, 0.5, -2.5], [1.0, 1.0, 0.9], 'metal', { model: 'stove' }),
      B([0.6, 0.38, 0.4], [1.6, 0.76, 0.9], 'planks', { model: 'table' }), B([0.6, 0.22, 1.25], [0.36, 0.44, 0.36], 'planks', { model: 'stool' }), B([-0.5, 0.22, 0.4], [0.36, 0.44, 0.36], 'planks', { model: 'stool' }),
      B([-3.45, 0.25, 1.6], [1.0, 0.5, 1.9], 'felt', { model: 'bed', color: 0x7a2438 }),
      B([3.65, 0.45, -1.2], [0.6, 0.9, 1.0], 'planks', { model: 'cabinet' }), D([3.6, 1.07, -1.2], [0.36, 0.34, 0.62], undefined, { model: 'radio' }),
      B([3.6, 0.95, 1.7], [0.7, 1.9, 1.2], 'planks', { model: 'cupboard' }),
      D([-3.94, 1.45, 1.6], [0.04, 1.1, 1.8], undefined, { model: 'carpet' }), D([0.2, 1.72, -3.36], [1.2, 0.04, 0.22], undefined, { model: 'wallshelf' }),
      D([1.5, 0.16, 3.15], [0.4, 0.32, 0.3], undefined, { model: 'boots' }), D([0.8, 1.3, 3.4], [0.6, 1.0, 0.1], undefined, { model: 'coat' }),
      D([-3.6, 0.15, -1.6], [0.35, 0.3, 0.35], undefined, { model: 'bucket' }), D([3.4, 1.6, -3.46], [0.35, 0.42, 0.03], undefined, { model: 'photo' }),
      D([3.4, 1.6, -3.42], [0.3, 0.36, 0.01], 'stain', { show: () => !!flag('shift_photo') }),
      D([-3.93, 1.5, -0.6], [0.02, 0.82, 1.02], 'frost'), D([-2.2, 0.014, -1.7], [1.2, 0.01, 0.9], 'stain'), D([0.9, 0.775, 0.3], [0.3, 0.01, 0.22], 'paper', { rotY: 0.4, show: () => ch() === 1 }),
      ...[[2.5, 2.9], [2.3, 2.2], [2.6, 1.5], [2.3, 0.7], [2.5, -0.1], [2.2, -0.9], [2.4, -1.7], [2.2, -2.5]].map(([x, z], i): Box => D([x + (i % 2) * 0.12, 0.013, z], [0.22, 0.01, 0.32], 'wet', { show: () => !!flag('shift_wet') })),
      D([3.97, 1.6, 2.85], [0.06, 0.45, 0.35], 'metal', { color: 0x9a9a8a }), D([3.93, 1.6, 2.85], [0.02, 0.08, 0.08], undefined, { color: 0x400000, id: 'fuseLed' }),
      B([-1.6, 0.2, -3.15], [0.8, 0.4, 0.4], 'metal', { color: 0x8a5040 }),
      D([-3.98, 1.5, -0.6], [0.05, 0.8, 1.0], 'window'),
      D([-3.93, 1.5, -0.6], [0.06, 0.18, 1.1], 'planks', { show: () => !!flag('boardv_home_main') }),
      D([1.2, 1.6, -3.47], [0.45, 0.55, 0.02], undefined, { sign: '1998|I САР|17' }),
      D([-1.0, 1.7, -3.47], [0.5, 0.4, 0.02], undefined, { sign: 'ЧИНГИС' }),
      D([0, 2.1, 0.3], [0.3, 0.2, 0.3], undefined, { model: 'lamp' }),
    ],
    lights: [
      { p: [-2.9, 0.9, -1.7], color: 0xff7a2f, i: 2.6, d: 8, kind: 'stove' },
      { p: [0, 2.25, 0.3], color: 0xffd9a0, i: 1.4, d: 10, kind: 'bulb' },
      { p: [-3.4, 1.5, -0.6], color: 0x7090c0, i: 0.7, d: 5, kind: 'window' },
    ],
    windows: [{ p: [-4, 1.5, -0.6], n: [-1, 0] }],
    doors: [
      { id: 'front', p: [2.5, 3.5], to: 'yard', spawn: 'house', label: A.frontDoorLabel, onUse: A.frontDoorAct },
      { id: 'tobed', p: [2.2, -3.5], to: 'home_bed', spawn: 'from_main', label: t('Унтлагын өрөө', 'Bedroom') },
    ],
    spawns: { front: [2.5, 2.6, 0], from_bed: [2.2, -2.6, PI], stove: [-1.4, -0.8, 0.7] },
    inters: [
      { id: 'stove', p: [-2.9, 1.0, -2.0], label: A.stoveLabel, needs: A.stoveNeeds, act: A.stoveAct },
      { id: 'kettle', p: [-2.6, 1.25, -2.4], r: 1.4, label: () => (isActive('tea') || (has('tea') && has('water')) ? t('Данхаар цай чанах', 'Brew tea in the kettle') : null), needs: () => [['tea', 1], ['water', 1]], act: A.kettleAct },
      { id: 'radio', p: [3.5, 1.1, -1.2], label: A.radioLabel, needs: A.radioNeeds, act: A.radioAct },
      { id: 'cup', p: [3.3, 1.2, 1.7], label: A.cupLabel, act: A.cupAct },
      { id: 'fusebox', p: [3.85, 1.6, 2.85], r: 1.6, label: A.fuseLabel, act: A.fuseAct },
      { id: 'toolbox', p: [-1.6, 0.45, -3.0], label: () => (A.searched('toolbox', true) ? null : t('Нэгжих: Багажны хайрцаг', 'Search: Toolbox')), act: () => A.searchContainer('toolbox', [], [['hammer', 1], ['nails', 2], ['plank', 1]]) },
      { id: 'win', p: [-3.9, 1.5, -0.6], label: () => A.windowLabel('home_main'), needs: () => A.windowNeeds('home_main'), act: () => A.windowAct('home_main') },
      { id: 'note', p: [0.3, 0.85, 0.3], label: () => (ch() === 1 && !S().clues.includes('mom_note') ? t('Ширээн дээрх зурвас', 'Note on the table') : null), act: () => A.readClue('mom_note', 0) },
      { id: 'table', p: [1.1, 0.85, 0.5], label: A.tableLabel, needs: () => [['food', 2]], act: A.tableAct },
      { id: 'cal', p: [1.2, 1.6, -3.3], label: () => t('Хуанли', 'Calendar'), act: () => say([L(undefined, '1998 оны 1-р сар. Хэн нэгэн 17-ны өдрийг улаан бэхээр олон дахин дугуйлжээ.', 'January 1998. Someone has circled the 17th in red ink, again and again.')]) },
      { id: 'walker', p: [-3.2, 1.1, -0.6], label: () => (flag('walk0') ? t('Билгүүн...', 'Bilguun...') : null), act: A.walkerAct },
      { id: 'mshelf', p: [-3.6, 1.5, -1.4], r: 1.6, label: () => (!has('matches') && !flag('mshelf_' + ch()) ? t('Зуухны дээрх тавиур', 'Shelf above the stove') : null), act: () => { A.markShelf(); } },
      { id: 'mom', p: [-1.6, 1.3, -1.3], label: () => (S().mom && [0, 2, 3].includes(ch()) ? (isActive('observe') ? t('Ээжийг ажиглах', 'Watch Mother') : t('Ээжтэй ярих', 'Talk to Mother')) : null), act: A.momAct },
    ],
    npcs: () => {
      const n: Npc[] = [];
      if (S().mom && ch() !== 1) n.push({ id: 'mom', kind: 'mom', p: [-1.6, 0, -1.3], face: true });
      if (flag('walk0') && !S().kids[0].lost) n.push({ id: 'walker', kind: 'bilguun', p: [-3.2, 0, -0.6], yaw: -PI / 2 });
      S().kids.forEach((k, i) => { if (k.crisis > 0 && !k.lost) n.push({ id: 'kc' + i, kind: i ? 'nomin' : 'bilguun', p: [2.4 - 0.5 * i, 0, 2.85], yaw: PI }); });
      return n;
    },
    temp: homeTemp, lit: homeLit,
  },

  // ================= ГЭР — унтлагын өрөө =================
  home_bed: {
    id: 'home_bed', name: t('Гэр — унтлагын өрөө', 'Home — bedroom'), size: [6, 5], h: 2.5, outdoor: false,
    floor: 'planks', wall: 'wallpaper', ceil: 'planks', surface: 'wood', fog: 0.08, ambient: 0x342e40, ambientI: 0.4,
    boxes: [
      B([-1.6, 0.25, -1.5], [0.95, 0.5, 1.9], 'felt', { model: 'bed', color: 0x3a5a8a }),
      B([0.6, 0.25, -1.5], [0.95, 0.5, 1.9], 'felt', { model: 'bed', color: 0xc05a70 }),
      B([1.4, 0.2, -2.15], [0.35, 0.4, 0.35], 'planks', { model: 'stool' }),
      D([-1.6, 1.45, -2.46], [1.3, 1.0, 0.04], undefined, { model: 'carpet' }), D([0, 2.0, 0], [0.3, 0.2, 0.3], undefined, { model: 'lamp' }),
      D([-2.96, 1.6, 1.4], [0.03, 0.4, 0.34], undefined, { model: 'photo' }), D([1.9, 0.15, 2.1], [0.4, 0.32, 0.3], undefined, { model: 'boots' }),
      D([1.95, 0.95, -2.47], [0.5, 0.4, 0.01], 'drawing'), D([0.6, 1.55, -2.44], [1.02, 0.82, 0.01], 'frost'), D([1.4, 0.48, -2.15], [0.05, 0.14, 0.05], undefined, { color: 0xf0e0b0, emissive: 0xffaa44, show: () => !!flag('ncandle_' + ch()) }),
      B([-1.6, 0.25, 1.55], [1.9, 0.5, 0.9], 'felt', { model: 'bed', color: 0x4a6a3a }),
      B([2.65, 0.45, -1.4], [0.6, 0.9, 1.0], 'planks', { model: 'cabinet' }),
      B([2.6, 1.0, 0.6], [0.7, 2.0, 1.0], 'planks', { model: 'wardrobe' }),
      B([-2.65, 0.3, 0.0], [0.6, 0.6, 1.0], 'chest', { model: 'chest' }),
      D([0.6, 1.55, -2.48], [1.0, 0.8, 0.05], 'window'),
      D([0.6, 1.55, -2.43], [1.1, 0.18, 0.06], 'planks', { show: () => !!flag('boardv_home_bed') }),
      D([0.5, 0.012, 0.2], [2, 0.02, 1.4], 'rug'),
    ],
    lights: [{ p: [1.4, 0.8, -2.0], color: 0xffa050, i: 0.9, d: 5, kind: 'ncandle' }, { p: [0.6, 1.5, -2.0], color: 0x7090c0, i: 0.5, d: 4, kind: 'window' }, { p: [0, 2.2, 0], color: 0xffd9a0, i: 0.9, d: 8, kind: 'bulb' }],
    windows: [{ p: [0.6, 1.5, -2.5], n: [0, -1] }],
    doors: [{ id: 'tomain', p: [2.2, 2.5], to: 'home_main', spawn: 'from_bed', label: t('Гол өрөө', 'Main room') }],
    spawns: { from_main: [2.0, 1.6, 0] },
    inters: [
      { id: 'kid0', p: [-1.6, 0.7, -1.6], label: () => A.kidLabel(0), act: () => A.kidAct(0) },
      { id: 'kid1', p: [0.6, 0.7, -1.6], label: () => A.kidLabel(1), needs: () => (isActive('thirst') && !isActive('lullaby') ? [['water', 1]] : []), act: () => A.kidAct(1) },
      { id: 'nstand', p: [1.4, 0.5, -2.15], r: 1.5, label: A.nstandLabel, needs: A.nstandNeeds, act: A.nstandAct },
      { id: 'drawer', p: [2.5, 0.9, -1.4], label: () => (A.searched('drawer', true) ? null : t('Нэгжих: Шүүгээ', 'Search: Drawer')), act: A.drawerAct },
      { id: 'wardrobe', p: [2.2, 1.1, 0.6], label: A.wardrobeLabel, act: A.wardrobeAct },
      { id: 'chest', p: [-2.5, 0.6, 0], label: () => t('Ээжийн авдар', 'Mother’s chest'), act: A.chestAct },
      { id: 'win', p: [0.6, 1.5, -2.4], label: () => A.windowLabel('home_bed'), needs: () => A.windowNeeds('home_bed'), act: () => A.windowAct('home_bed') },
      { id: 'drawing', p: [1.95, 0.95, -2.35], r: 1.4, label: () => t('Ханан дээрх зураг', 'Drawing on the wall'), act: () => A.readClue('nomin_drawing', -3) },
      { id: 'bed', p: [-1.6, 0.6, 1.5], label: () => (isActive('scratch') ? t('Орны доорхыг харах', 'Look under the bed') : t('Миний ор', 'My bed')), act: () => (isActive('scratch') ? A.scratchAct() : say([L('you', 'Унтаж болохгүй. Одоохондоо.', 'I can’t sleep. Not now.')])) },
      { id: 'girl', p: [-0.4, 1.3, 0.3], label: () => (flag('girl_bed') === 1 ? t('...Чи хэн бэ?', '...Who are you?') : null), act: A.girlBedAct },
      { ...pick('ribbon', 'girl_ribbon', [0.6, 0.62, -0.9]), show: () => flag('girl_bed') === 2 && !has('girl_ribbon') },
    ],
    npcs: () => {
      const n: Npc[] = []; const k = S().kids;
      if (!k[0].lost && !k[0].crisis && !flag('walk0')) n.push({ id: 'b', kind: 'bilguun_bed', p: [-1.6, 0.5, -1.5] });
      if (!k[1].lost && !k[1].crisis) n.push({ id: 'n', kind: 'nomin_bed', p: [0.6, 0.5, -1.5] });
      if (flag('girl_bed') === 1) n.push({ id: 'girl', kind: 'girl', p: [-0.4, 0, 0.3], face: true });
      return n;
    },
    temp: homeTemp, lit: homeLit,
  },

  // ================= ХАШАА =================
  yard: {
    id: 'yard', name: t('Хашаа', 'The yard'), size: [26, 26], h: 0, outdoor: true, floor: 'snow', surface: 'snow',
    fog: 0.05, fogNight: 0.085, ambient: 0x8090b0, ambientI: 0.5, snow: true, wind: 0.8, edge: 'fence',
    scatter: { n: 40, seed: 7, avoid: [], ring: true },
    boxes: [
      B([0, 1.4, -8.5], [10, 2.8, 7], 'logs', { rep: [5, 1.4] }), ...roofOf(0, 2.95, -8.5, 10, 7), D([-2.9, 3.9, -9.5], [0.45, 1.4, 0.45], 'brick'),
      D([2.5, 1.0, -4.98], [1.0, 2.0, 0.06], 'door'), D([-2, 1.5, -4.98], [1.3, 0.9, 0.06], 'window', { id: 'houseWin' }),
      B([-8, 1, -2], [3, 2, 2.4], 'planks'), ...roofOf(-8, 2.05, -2, 3, 2.4).slice(0, 1),
      B([-8, 0.35, -0.4], [2, 0.7, 0.6], 'bark', { color: 0xb08050 }),
      D([-6.3, 0.8, -1.2], [0.1, 1.6, 0.35], 'planks', { rotY: 0.15 }), D([-6.15, 0.8, -1.2], [0.1, 1.6, 0.35], 'planks', { rotY: -0.1 }),
      B([-6, 0.3, 1.8], [0.7, 0.6, 0.7], 'bark'), D([-5.9, 0.85, 1.8], [0.06, 0.6, 0.06], 'bark', { rotY: 0.3 }), D([-5.9, 1.12, 1.8], [0.22, 0.12, 0.04], 'metal'),
      D([5, 0.25, 5], [1.8, 0.5, 1.4], 'snow'),
      B([9, 1.1, 3], [1.2, 2.2, 1.2], 'planks'),
      B([6, 0.6, -2], [0.6, 1.2, 0.6], 'concrete'), D([6, 1.25, -2], [0.9, 0.1, 0.9], 'planks'),
      ...[-1.2, -0.9, -1.3, -0.8, -1.4, -1.0, -1.5, -1.1, -1.7].map((x, i): Box => D([x + (i % 2) * 0.35, 0.03, 11 - i * 1.7], [0.16, 0.02, 0.3], undefined, { color: 0x3a4250, show: () => isNight() && ch() >= 1 })),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Box => D([2.2 + (i % 2) * 0.3, 0.03, -3.6 + i * 1.6], [0.14, 0.02, 0.28], undefined, { color: 0x2a3240, show: () => ch() === 2 })),
    ],
    lights: [{ p: [-2, 1.5, -4.1], color: 0xff9a50, i: 1.4, d: 8, kind: 'house' }],
    doors: [
      { id: 'house', p: [2.5, -4.95], to: 'home_main', spawn: 'front', label: t('Гэрт орох', 'Go inside') },
      { id: 'gate', p: [0, 13], to: 'street', spawn: 'from_yard', label: t('Суурин руу', 'To the settlement'), lock: () => (ch() < 2 ? t('Шөнө суурин руу явах учиргүй...', 'No reason to walk into the settlement at night...') : null) },
    ],
    spawns: { start: [0, 10.5, 0], house: [2.5, -3.7, PI], gate: [0, 11.6, 0] },
    inters: [
      { id: 'wood', p: [-8, 0.8, -0.3], label: () => t('Түлээ авах (саравч)', 'Take firewood (shed)'), act: A.woodshedAct },
      { id: 'planks', p: [-6.2, 0.9, -1.2], r: 1.7, label: A.plankLabel, act: A.plankAct },
      { id: 'chop', p: [-6, 0.7, 1.8], label: () => t('Түлээ хагалах (сүх)', 'Chop firewood (axe)'), act: A.chopAct },
      { id: 'snowpile', p: [5, 0.5, 5], r: 2, label: () => t('Хувинд цас хийх (→ ус)', 'Scoop snow into the bucket (→ water)'), needs: () => [['bucket', 1]], act: A.snowAct },
      { id: 'oldman', p: [1.5, 1.3, 9.5], label: () => (ch() === 0 && isActive('oldman') ? t('Өвгөнтэй ярих', 'Speak to the old man') : null), act: A.oldmanAct },
      { id: 'mprints', p: [2.4, 0.3, 0.5], r: 2.2, label: () => (ch() === 2 && !S().clues.includes('obs_prints') ? t('Ээжийн гутлын мөр', 'Mother’s boot prints') : null), act: A.mprintsAct },
      { id: 'out', p: [9, 1.2, 2.3], label: () => t('Жорлон', 'Outhouse'), act: () => say([L(undefined, 'Модон жорлонгийн хаалга хөлдчихөж. Дотроос хэн нэгэн аяархан тогшив. Чи хурдан холдов.', 'The outhouse door is frozen shut. Something inside knocks, softly. You back away fast.')], () => stat('sanity', -3)) },
    ],
    npcs: () => (ch() === 0 && isActive('oldman') ? [{ id: 'oldman', kind: 'oldman', p: [1.5, 0, 9.5], face: true }] : []),
    temp: outdoorTemp(), lit: () => !isNight(),
  },

  // ================= СУУРИНГИЙН ГУДАМЖ =================
  street: {
    id: 'street', name: t('Хаягдсан суурин', 'The abandoned settlement'), size: [44, 44], h: 0, outdoor: true, floor: 'snow', surface: 'snow',
    fog: 0.045, fogNight: 0.08, ambient: 0x8090b0, ambientI: 0.5, snow: true, wind: 1, edge: 'trees',
    scatter: { n: 50, seed: 11, avoid: [], ring: true },
    boxes: [
      D([0, 0.012, 0], [5, 0.02, 44], 'snow', { color: 0xa8b2c0, rep: [2, 18] }), D([-15, 0.012, -10], [14, 0.02, 3], 'snow', { color: 0xb0b8c4, rep: [6, 1] }),
      B([-12, 1.75, -10], [8, 3.5, 6], 'brick', { rep: [4, 2] }), ...roofOf(-12, 3.6, -10, 8, 6), D([-7.95, 3.0, -10], [0.05, 0.6, 2.6], undefined, { sign: 'ДЭЛГҮҮР' }), D([-7.97, 1, -10], [0.06, 2, 1], 'door'),
      B([12, 2, -12], [12, 4, 7], 'plaster', { rep: [6, 2] }), ...roofOf(12, 4.1, -12, 12, 7), D([5.95, 3.3, -12], [0.05, 0.6, 3.4], undefined, { sign: 'СУРГУУЛЬ №2' }), D([5.97, 1, -12], [0.06, 2, 1.2], 'door'),
      D([5.97, 2, -15], [0.06, 1, 1.4], 'window'), D([5.97, 2, -9], [0.06, 1, 1.4], 'window'),
      B([12, 1.75, 10], [10, 3.5, 6], 'plaster', { color: 0xd0d6d0, rep: [5, 2] }), ...roofOf(12, 3.6, 10, 10, 6), D([6.95, 3.0, 10], [0.05, 0.6, 2.6], undefined, { sign: '✚ ЭМНЭЛЭГ' }), D([6.97, 1, 10], [0.06, 2, 1.1], 'door'),
      B([-12, 1.3, 8], [7, 2.6, 6], 'logs', { rep: [3, 1] }), ...roofOf(-12, 2.75, 8, 7, 6),
      B([-14, 1.3, 17], [6, 2.6, 5], 'logs', { rep: [3, 1] }), ...roofOf(-14, 2.75, 17, 6, 5),
      B([14, 1.3, -1], [5, 2.6, 4], 'logs', { rep: [3, 1] }), ...roofOf(14, 2.75, -1, 5, 4),
      B([-3.6, 0.85, 4], [1.9, 1.3, 4.2], undefined, { color: 0x4a5a3a }), D([-3.6, 1.85, 5.2], [1.8, 0.8, 1.6], undefined, { color: 0x4a5a3a }), D([-3.6, 1.85, 6.02], [1.5, 0.55, 0.04], 'window'),
      B([3, 2, 0], [0.16, 4, 0.16], undefined, { color: 0x2a2a2a }), D([3, 4, 0.35], [0.3, 0.14, 0.7], undefined, { color: 0x3a3a3a }),
      B([-3, 2, -8], [0.16, 4, 0.16], undefined, { color: 0x2a2a2a }), D([-3, 4, -8.35], [0.3, 0.14, 0.7], undefined, { color: 0x3a3a3a }),
      B([3, 2.6, 15], [0.22, 5.2, 0.22], 'bark'), B([-3, 2.6, -17], [0.22, 5.2, 0.22], 'bark'),
      D([1.6, 1.2, -19.5], [0.1, 2.4, 0.1], 'bark'), D([1.6, 2.1, -19.5], [1.2, 0.4, 0.06], undefined, { sign: 'ОЙ ↑' }),
      D([-19.5, 1.2, 1.6], [0.1, 2.4, 0.1], 'bark'), D([-19.5, 2.1, 1.6], [0.06, 0.4, 1.2], undefined, { sign: '← ГОЛ' }),
      B([-12, 0.35, 11.6], [1.6, 0.7, 0.6], 'bark', { color: 0xb08050 }),
      B([14, 0.4, 1.6], [1, 0.8, 0.8], 'planks', { model: 'crate' }), B([-8.6, 0.4, 6.0], [1, 0.8, 0.8], 'planks', { model: 'crate' }), B([9, 0.4, 5.6], [0.9, 0.7, 0.7], 'metal'),
    ],
    lights: [],
    doors: [
      { id: 'yard', p: [0, 22], to: 'yard', spawn: 'gate', label: t('Гэр рүү', 'Home') },
      { id: 'river', p: [-22, 0], to: 'river', spawn: 'from_street', label: t('Голын эрэг', 'River bank') },
      { id: 'forest', p: [0, -22], to: 'forest', spawn: 'from_street', label: t('Ойн зам', 'Forest path'), lock: () => (flag('forest_open') ? null : t('Ой руу... одоохондоо биш.', 'The forest... not yet.')) },
      { id: 'shop', p: [-8, -10], to: 'shop', spawn: 'door', label: t('Дэлгүүр', 'Shop') },
      { id: 'school', p: [6, -12], to: 'school', spawn: 'door', label: t('Сургууль', 'School') },
      { id: 'hosp', p: [7, 10], to: 'hospital', spawn: 'door', label: t('Эмнэлэг', 'Clinic') },
    ],
    spawns: { from_yard: [0, 20.6, 0], from_river: [-20.6, 0, -PI / 2], from_forest: [0, -20.6, PI], shop: [-6.8, -10, -PI / 2], school: [4.8, -12, PI / 2], hospital: [5.8, 10, PI / 2] },
    inters: [
      pick('st_wood', 'firewood', [-12, 0.8, 11.6], 2),
      cont('st_crate1', [14, 0.9, 1.6], t('Модон хайрцаг', 'Wooden crate'), A.LOOT.coal),
      cont('st_crate2', [-8.6, 0.9, 6.0], t('Айлын агуулах', 'Abandoned store box'), A.LOOT.misc),
      cont('st_box', [9, 0.85, 5.6], t('Төмөр авдар', 'Metal locker'), A.LOOT.tools),
      { id: 'oldman', p: [-2.5, 1.3, 15], label: () => ([2, 3].includes(ch()) ? t('Дамдин гуайтай ярих', 'Speak to Old Damdin') : null), act: A.oldmanAct },
      { id: 'uaz', p: [-3.6, 1.2, 6.2], label: () => (A.searched('uaz') ? t('Хуучин УАЗ', 'Old UAZ') : t('Нэгжих: Хуучин УАЗ', 'Search: Old UAZ')), act: () => (A.searched('uaz') ? say([L(undefined, 'Түлхүүргүй, түлшгүй. Салхины шил дээр хурууны хээ — дотор талаас.', 'No key, no fuel. Fingerprints on the windshield — from the inside.')]) : A.searchContainer('uaz', [['battery', 0.9, 2], ['matches', 0.4, 1]])) },
    ],
    npcs: () => ([2, 3].includes(ch()) ? [{ id: 'oldman', kind: 'oldman', p: [-2.5, 0, 15], face: true }] : []),
    temp: outdoorTemp(), lit: () => !isNight(),
  },

  // ================= ДЭЛГҮҮР =================
  shop: {
    id: 'shop', name: t('Хаягдсан дэлгүүр', 'Abandoned shop'), size: [8, 6], h: 2.8, outdoor: false, floor: 'tile', wall: 'plaster', ceil: 'concrete', surface: 'stone',
    fog: 0.09, ambient: 0x4a5060, ambientI: 0.4,
    boxes: [
      B([-2.5, 1, -2.65], [2.4, 2, 0.6], 'metal', { model: 'shelf' }), B([1, 1, -2.65], [2.4, 2, 0.6], 'metal', { model: 'shelf' }), B([-3.65, 1, 0.6], [0.6, 2, 2.4], 'metal', { model: 'shelf' }),
      B([1.2, 0.5, 0.8], [0.8, 1.0, 2.4], 'planks', { model: 'counter' }), B([2.9, 0.35, -2.2], [1, 0.7, 0.7], undefined, { model: 'crate' }),
      D([0, 1.6, 2.98], [1.4, 0.8, 0.05], 'window'), D([-1, 2.1, -2.98], [1.8, 0.5, 0.02], undefined, { sign: 'ХҮНС · БАРАА' }),
      D([1.2, 1.06, 1.6], [0.3, 0.12, 0.2], undefined, { color: 0x6a4a2a }),
    ],
    lights: [{ p: [0, 1.6, 2.2], color: 0x8aa0c0, i: 0.8, d: 6, kind: 'window' }],
    windows: [{ p: [0, 1.6, 3], n: [0, 1] }],
    doors: [{ id: 'out', p: [4, 0], to: 'street', spawn: 'shop', label: t('Гудамж руу', 'Back outside') }],
    spawns: { door: [3.2, 0, PI / 2] },
    inters: [
      cont('sh_shelf1', [-2.5, 1.25, -2.25], t('Хүнсний тавиур', 'Food shelf'), A.LOOT.kitchen),
      cont('sh_shelf2', [1, 1.25, -2.25], t('Барааны тавиур', 'Goods shelf'), A.LOOT.misc),
      cont('sh_side', [-3.25, 1.25, 0.6], t('Хажуу тавиур', 'Side shelf'), A.LOOT.kitchen),
      cont('sh_coal', [2.9, 0.85, -2.2], t('Нүүрсний хайрцаг', 'Coal crate'), A.LOOT.coal),
      pick('sh_radio', 'radio_part', [1.2, 1.08, 0.3], 1, t('Лангуун дээрх радио лампа', 'Radio valve on the counter')),
      pick('sh_photo', 'burnt_photo', [0.3, 0.12, 1.5], 1, t('Лангуун доор ямар нэг юм', 'Something under the counter')),
    ],
    temp: () => (isNight() ? -0.4 : -0.15), lit: () => !isNight(),
  },

  // ================= СУРГУУЛЬ =================
  school: {
    id: 'school', name: t('Сургууль №2', 'School No.2'), size: [10, 7], h: 3, outdoor: false, floor: 'planks', wall: 'plaster', ceil: 'concrete', surface: 'wood',
    fog: 0.08, ambient: 0x4a5060, ambientI: 0.4,
    boxes: [
      ...[-1.5, 0.6, 2.7].flatMap((x) => [-0.4, 1.3, 2.9].map((z): Box => B([x, 0.38, z], [0.95, 0.75, 0.55], 'planks', { model: 'desk' }))),
      B([0, 0.4, -2.2], [1.6, 0.8, 0.8], 'planks', { model: 'desk' }), D([0, 1.5, -3.47], [3.6, 1.3, 0.04], 'board'),
      B([4.3, 0.5, -2.8], [0.8, 1, 0.7], 'metal', { model: 'cabinet' }), D([4.98, 1.7, 0], [0.05, 1, 1.4], 'window'), D([4.98, 1.7, 2.3], [0.05, 1, 1.4], 'window'),
      D([-3, 2.3, -3.47], [1.6, 0.5, 0.02], undefined, { sign: 'СУРАЛЦ!' }), D([-4.98, 2.2, -2], [0.02, 0.6, 0.5], undefined, { sign: '1978' }),
      D([-4.96, 1.2, -0.8], [0.02, 0.7, 0.9], 'tally'), D([1.5, 0.014, 0.4], [0.3, 0.01, 0.22], 'paper', { rotY: 0.9 }), D([-0.5, 0.014, 2.2], [0.3, 0.01, 0.22], 'paper', { rotY: -0.5 }), D([3.4, 0.014, -0.6], [0.3, 0.01, 0.22], 'paper', { rotY: 2.1 }), D([2.2, 0.013, 1.2], [1.4, 0.01, 1.0], 'stain'),
    ],
    lights: [{ p: [4.2, 1.7, 1.2], color: 0x8aa0c0, i: 0.9, d: 8, kind: 'window' }],
    windows: [{ p: [5, 1.7, 0], n: [1, 0] }, { p: [5, 1.7, 2.3], n: [1, 0] }],
    doors: [{ id: 'out', p: [-5, 0], to: 'street', spawn: 'school', label: t('Гудамж руу', 'Back outside') }],
    spawns: { door: [-4.2, 0, -PI / 2] },
    inters: [
      pick('sc_note', 'notebook_page', [0.35, 0.86, -2.2], 1, t('Багшийн ширээн дээрх дэвтэр', 'Notebook on the teacher’s desk')),
      cont('sc_desk', [-0.45, 0.86, -2.2], t('Багшийн шургуулга', 'Teacher’s drawer'), A.LOOT.tools),
      cont('sc_cab', [4.3, 1.06, -2.8], t('Төмөр шүүгээ', 'Metal cabinet'), A.LOOT.tools),
      cont('sc_bag', [2.7, 0.82, 2.9], t('Хүүхдийн цүнх', 'A child’s satchel'), A.LOOT.kitchen),
      { id: 'board', p: [0, 1.5, -3.3], label: () => t('Самбар дээрх бичиг', 'Writing on the blackboard'), act: () => A.readClue('blackboard', -4) },
    ],
    temp: () => (isNight() ? -0.4 : -0.15), lit: () => !isNight(),
  },

  // ================= ЭМНЭЛЭГ =================
  hospital: {
    id: 'hospital', name: t('Сумын эмнэлэг', 'Village clinic'), size: [10, 6], h: 2.8, outdoor: false, floor: 'tile', wall: 'plaster', ceil: 'concrete', surface: 'stone',
    fog: 0.09, ambient: 0x4a5a60, ambientI: 0.38,
    boxes: [
      ...[-1, 1, 3].map((x): Box => B([x, 0.35, -2.1], [0.9, 0.7, 1.6], 'felt', { model: 'hbed' })),
      B([-4.65, 1, -1.5], [0.6, 2, 1.4], 'metal', { model: 'cabinet' }), D([4.97, 1.6, -1], [0.04, 0.9, 1.2], undefined, { color: 0xa0c8e0, emissive: 0x405870 }),
      B([3.5, 0.4, 1.8], [1.4, 0.8, 0.8], 'planks', { model: 'desk' }), D([0, 0.013, -0.6], [2.2, 0.01, 1.2], 'stain'), D([-2.6, 0.014, 0.8], [0.3, 0.01, 0.22], 'paper', { rotY: 1.2 }), D([-2, 1.7, 2.98], [1.2, 0.9, 0.04], 'window'), D([0, 2.2, -2.98], [0.6, 0.6, 0.02], undefined, { sign: '✚' }),
    ],
    lights: [{ p: [4.5, 1.6, -1], color: 0x90c0e0, i: 0.9, d: 6, kind: 'static' }, { p: [-2, 1.6, 2.4], color: 0x8aa0c0, i: 0.6, d: 6, kind: 'window' }],
    windows: [{ p: [-2, 1.7, 3], n: [0, 1] }],
    doors: [{ id: 'out', p: [-5, 0], to: 'street', spawn: 'hospital', label: t('Гудамж руу', 'Back outside') }],
    spawns: { door: [-4.2, 0, -PI / 2] },
    inters: [
      cont('ho_med', [-4.3, 1.25, -1.5], t('Эмийн шүүгээ', 'Medicine cabinet'), A.LOOT.med),
      cont('ho_desk', [3.5, 0.86, 1.8], t('Сувилагчийн ширээ', 'Nurse’s desk'), A.LOOT.misc),
      pick('ho_film', 'film_strip', [4.85, 1.6, -1], 1, t('Гэрэлт самбар дээрх хальс', 'Film on the lightbox')),
      pick('ho_watch', 'wristwatch', [1, 0.76, -2.4], 1, t('Дэрэн доор гялалзах юм', 'Something glinting under the pillow')),
    ],
    temp: () => (isNight() ? -0.4 : -0.15), lit: () => true,
  },

  // ================= ГОЛЫН ЭРЭГ =================
  river: {
    id: 'river', name: t('Хөлдүү голын эрэг', 'Frozen river bank'), size: [30, 24], h: 0, outdoor: true, floor: 'snow', surface: 'snow',
    fog: 0.06, fogNight: 0.09, ambient: 0x8090b0, ambientI: 0.5, snow: true, wind: 1, edge: 'trees',
    scatter: { n: 40, seed: 23, avoid: [], ring: true },
    boxes: [
      D([0, 0.02, -7], [30, 0.04, 10], 'ice', { rep: [10, 4] }),
      B([4, 0.35, -6], [1.2, 0.6, 3], 'planks', { color: 0x8a7a6a }), D([4, 0.7, -7.2], [1.1, 0.08, 0.3], 'planks'),
      D([-5, 0.05, -6], [1.4, 0.02, 1.4], undefined, { color: 0x05080c }),
      B([-10, 0.4, 2], [1.5, 0.8, 1.2], 'concrete'), B([9, 0.5, 4], [1.2, 1, 1.4], 'concrete'), B([-2, 2, 6], [0.3, 4, 0.3], 'bark'),
      D([14.2, 1.2, 5.6], [0.1, 2.4, 0.1], 'bark'), D([14.2, 2.1, 5.6], [0.06, 0.4, 1.2], undefined, { sign: 'СУУРИН →' }),
    ],
    lights: [],
    doors: [{ id: 'street', p: [15, 4], to: 'street', spawn: 'from_river', label: t('Суурин руу', 'To the settlement') }],
    spawns: { from_street: [13.6, 4, PI / 2] },
    inters: [
      { ...pick('rv_key', 'rusty_key', [4, 0.78, -6.4], 1, t('Завины суудал доор мөсөнд хөлдсөн түлхүүр', 'A key frozen under the boat seat')), show: () => false },
      { id: 'boat', p: [4, 0.7, -6.2], label: () => (has('rusty_key') || A.searched('rv_boat', true) ? null : t('Нэгжих: Хөлдүү завь', 'Search: Frozen boat')), act: () => A.searchContainer('rv_boat', [], [['rusty_key', 1]]) },
      pick('rv_wood', 'firewood', [-9, 0.3, 5], 2),
      cont('rv_box', [9, 1.1, 4], t('Загасчны авдар', 'Fisherman’s box'), A.LOOT.misc),
      { id: 'hole', p: [-5, 0.3, -6], r: 2, label: () => t('Мөс цоолж ус авах', 'Break the ice for water'), needs: () => [['bucket', 1]], act: A.holeAct },
    ],
    npcs: () => (ch() === 2 && !flag('girl_river') ? [{ id: 'girl_river', kind: 'girl', p: [-5, 0, -8.2], face: true, near: 7 }] : []),
    temp: outdoorTemp(-0.5, -1.2), lit: () => !isNight(),
  },

  // ================= ОЙ =================
  forest: {
    id: 'forest', name: t('Харанхуй ой', 'The dark forest'), size: [30, 50], h: 0, outdoor: true, floor: 'snow', surface: 'snow',
    fog: 0.075, fogNight: 0.1, ambient: 0x607090, ambientI: 0.38, snow: true, wind: 0.7, edge: 'trees',
    scatter: { n: 120, seed: 31, avoid: [[0, -21, 5.5], [3, 5, 1.5], [-4, 12, 2.5]], pathX: 2.6 },
    boxes: [
      D([0, 0.015, 3], [3, 0.02, 44], 'snow', { color: 0xa0a8b4, rep: [1, 16] }),
      B([0, 1.5, -21], [6, 3, 5], 'logs', { rep: [3, 1.5] }), ...roofOf(0, 3.1, -21, 6, 5), D([0, 1, -18.47], [1, 2, 0.06], 'door'),
      D([2, 1.6, -18.47], [0.8, 0.6, 0.06], 'window'), D([-2, 2.5, -18.45], [1.4, 0.35, 0.04], undefined, { sign: 'ХАРУУЛ-7' }),
      B([3, 0.3, 5], [0.6, 0.6, 0.6], 'bark'), B([-4, 0.3, 12], [3, 0.5, 0.5], 'bark'),
    ],
    lights: [],
    doors: [
      { id: 'street', p: [0, 25], to: 'street', spawn: 'from_forest', label: t('Суурин руу', 'Back to the settlement') },
      { id: 'cabin', p: [0, -18.45], to: 'cabin', spawn: 'door', label: t('Харуулын байшин', 'Watch cabin'), lock: () => (has('rusty_key') ? null : t('Түгжээтэй. Цоожон дээр: “7”. Түлхүүр — хөлдүү голын завин дээр.', 'Locked. Padlock marked “7”. The key — on the frozen river boat.')) },
    ],
    spawns: { from_street: [0, 23.5, 0], cabin: [0, -17.2, PI] },
    inters: [cont('fo_stump', [3, 0.75, 5], t('Ангчны нуувч', 'Hunter’s stash'), A.LOOT.misc), pick('fo_wood', 'firewood', [-4, 0.7, 12], 2), pick('fo_food', 'food', [-1.6, 0.2, -12])],
    npcs: () => (ch() === 3 && !flag('girl_forest') ? [{ id: 'girl_forest', kind: 'girl', p: [-4, 0, -4], face: true, near: 5 }] : []),
    watcher: [-8, -12],
    temp: outdoorTemp(-0.6, -1.25),
  },

  // ================= ОЙН БАЙШИН (1978) =================
  cabin: {
    id: 'cabin', name: t('Ойн харуулын байшин', 'Forest watch cabin'), size: [7, 6], h: 2.5, outdoor: false, floor: 'planks', wall: 'logs', ceil: 'planks', surface: 'wood',
    fog: 0.1, ambient: 0x2e2a38, ambientI: 0.35,
    boxes: [
      B([-1.8, 0.4, -1.2], [1.4, 0.8, 0.8], 'planks', { model: 'table' }), B([-1.8, 0.25, -0.4], [0.4, 0.5, 0.4], 'planks', { model: 'stool' }),
      B([2.6, 0.3, -1.6], [1.2, 0.6, 2], 'felt', { model: 'bed', color: 0x5a4a3a }), B([-2.8, 0.5, 1.8], [0.8, 1, 0.7], 'metal', { model: 'cabinet' }),
      D([0, 1.6, -2.97], [0.7, 0.55, 0.04], undefined, { color: 0x2a1a10 }), D([1.8, 0.025, 1.2], [1.1, 0.04, 1.1], 'metal', { id: 'hatch' }),
      D([-1.5, 0.95, -1.3], [0.4, 0.3, 0.3], undefined, { color: 0x3a3020 }), D([-3.47, 1.6, 0], [0.02, 0.6, 0.5], undefined, { sign: '1978|III' }),
      D([2, 1.6, 2.98], [0.8, 0.6, 0.04], 'window'),
    ],
    lights: [{ p: [2, 1.6, 2.4], color: 0x6080b0, i: 0.5, d: 5, kind: 'window' }],
    windows: [{ p: [2, 1.6, 3], n: [0, 1] }],
    doors: [{ id: 'out', p: [0, 3], to: 'forest', spawn: 'cabin', label: t('Ой руу', 'Back to the forest') }],
    spawns: { door: [0, 2.2, 0], hatch: [1.0, 0.4, PI * 0.75] },
    inters: [
      pick('ca_photo', 'photo_1978', [0, 1.6, -2.85], 1, t('Ханан дээрх зураг', 'Photo on the wall')),
      pick('ca_diary', 'diary_1978', [-2.0, 0.86, -1.2], 1, t('Ширээн дээрх тэмдэглэл', 'Logbook on the table')),
      cont('ca_bed', [2.6, 0.68, -1.0], t('Орны доор', 'Under the bed'), A.LOOT.misc),
      cont('ca_cab', [-2.8, 1.06, 1.8], t('Харуулын шүүгээ', 'Watchman’s locker'), A.LOOT.kitchen),
      { id: 'hatch', p: [1.8, 0.25, 1.2], r: 1.9, label: () => (ch() >= 4 ? t('Доош буух', 'Climb down') : t('Шалны нүх — гурван оронтой цоож', 'Floor hatch — three-digit lock')), act: () => {
        if (ch() >= 4) { hooks.loadRoom('under', 'top'); return; }
        if (document.pointerLockElement) document.exitPointerLock(); set({ panel: 'keypad', keypadCode: '' });
      } },
    ],
    temp: () => -0.15,
  },

  // ================= ГАЗАР ДООРХ "ОБЪЕКТ-7" =================
  under: {
    id: 'under', name: t('Объект-7', 'Object-7'), size: [12, 30], h: 2.6, outdoor: false, floor: 'concrete', wall: 'concrete', ceil: 'concrete', surface: 'stone',
    fog: 0.11, bg: 0x020203, ambient: 0x2a2a30, ambientI: 0.3,
    boxes: [
      B([-1.5, 1.3, 8], [9, 2.6, 0.3], 'concrete', { rep: [4, 1] }), B([1.5, 1.3, 1], [9, 2.6, 0.3], 'concrete', { rep: [4, 1] }), B([-1.5, 1.3, -6], [9, 2.6, 0.3], 'concrete', { rep: [4, 1] }),
      B([-5.5, 1, -9], [0.8, 2, 1.2], 'metal', { model: 'filecab' }), B([-5.5, 1, -11], [0.8, 2, 1.2], 'metal', { model: 'filecab' }), B([-5.5, 1, -13], [0.8, 2, 1.2], 'metal', { model: 'filecab' }),
      B([4, 0.4, -10], [1.4, 0.8, 0.8], 'metal'), D([4, 0.92, -10], [0.5, 0.22, 0.35], undefined, { color: 0x1a1a1a }),
      B([4.6, 0.6, 12], [1.4, 1.2, 1.0], 'metal', { model: 'generator' }),
      B([-3, 0.4, 4], [1.6, 0.8, 0.8], 'metal'), B([3.5, 0.3, 6], [1, 0.6, 0.6], 'metal'),
      D([0, 2.0, 14.97], [2.2, 0.5, 0.02], undefined, { sign: 'ОБЪЕКТ-7' }), D([0, 1.3, 14.85], [0.7, 2.6, 0.1], 'metal'),
      D([0, 1.1, -14.97], [1.3, 2.2, 0.06], 'metal', { color: 0x804040, emissive: 0x200000 }), D([0, 2.4, -14.96], [2.4, 0.3, 0.02], undefined, { sign: 'ХАР ТАЛ' }),
      D([4.5, 1.5, 5], [0.02, 0.8, 1.6], undefined, { sign: 'АНОМАЛИ №7' }), D([-5.97, 1.5, -3], [0.02, 0.7, 1.4], undefined, { sign: 'БҮҮ МЭД' }),
      ...[['1958', -9], ['1978', -11], ['1998', -13]].map(([y, z]): Box => D([-5.08, 1.75, z as number], [0.02, 0.16, 0.5], undefined, { sign: y as string })),
      D([5.96, 1.3, -6], [0.02, 0.8, 1.2], 'tally'), D([-2, 0.013, -8], [2, 0.01, 1.6], 'stain'), D([1.2, 0.014, -11], [0.3, 0.01, 0.22], 'paper', { rotY: 0.3 }), D([-3.4, 0.014, -12.2], [0.3, 0.01, 0.22], 'paper', { rotY: 1.9 }),
      D([5.6, 2.45, 0], [0.12, 0.12, 30], 'metal'), D([-5.6, 2.3, 0], [0.18, 0.18, 30], 'metal'),
    ],
    lights: [
      { p: [0, 2.3, 11], color: 0xc0d0b0, i: 1.0, d: 7, kind: 'gen' }, { p: [-3, 2.3, 4], color: 0xc0d0b0, i: 0.9, d: 7, kind: 'gen' },
      { p: [3, 2.3, -2], color: 0xc0d0b0, i: 0.9, d: 7, kind: 'gen' }, { p: [0, 2.3, -10], color: 0xc0d0b0, i: 0.9, d: 7, kind: 'gen' }, { p: [0, 2.2, -13], color: 0xff2020, i: 1.2, d: 7, kind: 'static' },
    ],
    doors: [
      { id: 'up', p: [0, 15], to: 'cabin', spawn: 'hatch', label: t('Шатаар дээш', 'Climb the ladder') },
      { id: 'steppe', p: [0, -15], to: 'steppe', spawn: 'center', label: t('Хүнд төмөр хаалга', 'Heavy iron door'),
        lock: () => (has('archive_record') && has('tape') && flag('gen_on') ? null : t('Хаалга хөдлөхгүй. Генератор асааж, архив ба бичлэгийг ол.', 'It won’t budge. Start the generator, find the archive and the tape.')),
        onUse: () => { if (has('archive_record') && has('tape') && flag('gen_on') && S().chapter === 4) { setTimeout(() => startChapter(5), 50); return true; } return false; } },
    ],
    spawns: { top: [0, 13.6, 0], center: [0, -13, 0] },
    inters: [
      { id: 'gen', p: [4.6, 1.2, 12], r: 1.9, label: A.genLabel, act: A.genAct },
      { id: 'cab58', p: [-4.95, 1.1, -9], label: () => (flag('cab58') ? null : t('Шүүгээ — 1958', 'Cabinet — 1958')), act: () => A.yearCab('1958') },
      { id: 'cab78', p: [-4.95, 1.1, -11], label: () => (has('archive_record') ? null : t('Шүүгээ — 1978', 'Cabinet — 1978')), act: () => A.yearCab('1978') },
      { id: 'cab98', p: [-4.95, 1.1, -13], label: () => (flag('cab98') ? null : t('Шүүгээ — 1998', 'Cabinet — 1998')), act: () => A.yearCab('1998') },
      { id: 'rec', p: [4, 1.05, -10], label: A.recLabel, act: A.recAct },
      cont('un_box', [-3, 0.9, 4], t('Цэргийн авдар', 'Army crate'), A.LOOT.med),
      cont('un_box2', [3.5, 0.7, 6], t('Багажны хайрцаг', 'Tool crate'), A.LOOT.misc),
    ],
    watcher: [3, -12],
    temp: () => -0.35, lit: () => !!flag('gen_on'),
  },

  // ================= ХАР ТАЛ (финал) =================
  steppe: {
    id: 'steppe', name: t('Хар тал', 'The Dark Steppe'), size: [60, 60], h: 0, outdoor: true, floor: 'ground', surface: 'snow',
    fog: 0.045, bg: 0x140405, ambient: 0x803030, ambientI: 0.45, snow: true, wind: 0.15, edge: 'none',
    boxes: [
      B([0, 0.5, -9], [2.4, 1, 2.4], 'concrete', { color: 0x666666 }), B([0, 1.2, -9], [1.6, 0.6, 1.6], 'concrete', { color: 0x555555 }), B([0, 1.7, -9], [0.9, 0.5, 0.9], 'concrete', { color: 0x444444 }),
      D([0, 2.6, -9], [0.1, 1.6, 0.1], 'bark'), D([0.3, 3.0, -9], [0.6, 0.08, 0.04], undefined, { color: 0x3060c0, emissive: 0x102050 }),
      ...Array.from({ length: 14 }, (_, i): Box => B([Math.cos(i * 2.4) * (12 + (i % 4) * 4), 0.3, Math.sin(i * 2.4) * (12 + (i % 4) * 4)], [0.8, 0.6, 0.7], 'concrete', { color: 0x333333 })),
    ],
    lights: [{ p: [0, 3, -7], color: 0xff3030, i: 1.6, d: 14, kind: 'static' }],
    doors: [],
    spawns: { center: [0, 5, 0] },
    inters: [
      { id: 'mom', p: [0, 1.3, -5.5], label: () => t('Ээж', 'Mother'), act: A.momAct },
      { id: 'oyun', p: [2.6, 1.3, -7], label: () => t('Улаан туузтай охин', 'The girl with the red ribbon'), act: () => say([L('oyun', '“Би хорин жил хүлээсэн. Эгч минь гэрийн гадаа, би энд. Бид хоёр хэзээ ч уулзаж чадаагүй.”', '“I waited twenty years. My sister outside your house, me out here. We never found each other.”')]) },
    ],
    npcs: () => [{ id: 'mom', kind: 'mom', p: [0, 0, -5.5], face: true }, { id: 'oyun', kind: 'girl', p: [2.6, 0, -7], face: true }],
    temp: () => -0.2, lit: () => true,
  },
};
