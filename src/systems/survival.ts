// Амьд үлдэх статистик — 10Hz-ээр шинэчилнэ.
import { S, set } from './store';
import { flag, hooks, isNight, toast } from './game';
import { addTask } from './tasks';
import type { RoomDef } from '@/world/types';

export interface SurvCtx { room: RoomDef; nearStove: boolean; sprinting: boolean; moving: boolean; litHere: boolean }
let warned = { cold: 0, hunger: 0, battery: 0 };

export function survivalTick(dt: number, c: SurvCtx) {
  const s = S(); const st = { ...s.stats };
  // Дулаан
  let dT = c.room.temp();
  if (c.nearStove && s.fuel > 0) dT += 3.2;
  if (c.room.outdoor && c.sprinting) dT += 0.25;
  st.temp = clamp(st.temp + dT * dt);
  // Өлсгөлөн / Хүч
  st.hunger = clamp(st.hunger - 0.085 * dt);
  st.energy = clamp(st.energy + (c.sprinting ? -13 : c.moving ? 3 : 6) * (st.hunger < 15 && !c.sprinting ? 0.4 : 1) * dt);
  // Ухаан
  const dark = isNight() || c.room.id === 'under' || c.room.id === 'steppe' || c.room.id === 'forest';
  if (dark && !s.flashlight && !c.litHere) st.sanity -= 0.33 * dt;
  if (c.nearStove && s.fuel > 0) st.sanity += 0.35 * dt;
  if (st.temp < 25) st.sanity -= 0.15 * dt;
  st.sanity = clamp(st.sanity);
  // Батерей
  let flashlight = s.flashlight;
  if (flashlight) { st.battery = clamp(st.battery - 0.5 * dt); if (st.battery <= 0) { flashlight = false; toast({ mn: 'Гар чийдэнгийн батерей дууслаа.', en: 'The flashlight battery died.' }, 'warn'); hooks.audio?.flashClick(); } }
  // Эрүүл мэнд
  if (st.temp < 15) st.health -= 0.9 * dt;
  if (st.hunger < 5) st.health -= 0.45 * dt;
  if (st.temp > 45 && st.hunger > 35 && st.sanity > 30) st.health += 0.15 * dt;
  st.health = clamp(st.health);
  // Зуух
  const fuel = Math.max(0, s.fuel - 0.3 * dt);
  if (s.fuel > 0 && fuel === 0) { toast({ mn: 'Зуух унтарлаа. Гэр хурдан хөрнө.', en: 'The stove went out. The house will cool fast.' }, 'warn'); if (flag('night') || s.chapter === 0) addTask('stove'); }
  set({ stats: st, fuel, flashlight });

  const now = performance.now();
  const pick = (k: keyof typeof warned, arr: [string, string][]) => { const i = (wn[k] = ((wn[k] ?? -1) + 1) % arr.length); return { mn: arr[i][0], en: arr[i][1] }; };
  if (st.temp < 25 && now - warned.cold > 60000) { warned.cold = now; toast(pick('cold', [['Хуруу чинь мэдээгээ алдаж байна... Дулаан газар оч.', 'Your fingers are going numb... get somewhere warm.'], ['Шүд чинь тачигнана. Зуухны дэргэд оч.', 'Your teeth chatter. Get to the stove.'], ['Амьсгал чинь цантаж байна.', 'Your breath is freezing.']]), 'warn'); }
  if (st.hunger < 15 && now - warned.hunger > 70000) { warned.hunger = now; toast(pick('hunger', [['Гэдэс чинь өлсөж базлаа. Ямар нэг юм ид.', 'Hunger cramps. Eat something.'], ['Толгой эргэж байна. Сүүлд хэзээ идсэн билээ?', 'Your head spins. When did you last eat?']]), 'warn'); }
  if (st.battery < 15 && st.battery > 0 && s.flashlight && now - warned.battery > 60000) { warned.battery = now; toast(pick('battery', [['Гэрэл бүдгэрч байна. [3] — батерей солих.', 'The light is dimming. [3] — swap battery.'], ['Гар чийдэн анивчлаа.', 'The flashlight flickers.']]), 'warn'); }
}
const wn: Partial<Record<string, number>> = {};
const clamp = (v: number) => Math.max(0, Math.min(100, v));
export const resetWarnings = () => { warned = { cold: 0, hunger: 0, battery: 0 }; };
