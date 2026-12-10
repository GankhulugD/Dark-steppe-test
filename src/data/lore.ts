// DARK STEPPE — Хар Тал Нутаг. Бүх текст, эд зүйлс, сэжүүр, дүгнэлт, төгсгөл.
//
// ҮНЭН (тоглогчид аажмаар илэрнэ):
// 1978.03.17-нд 17 настай Сарантуяа “Авдаг газар”-ын тухай бүгдийг мэдсэн. Газар мэдсэн хүнийг авч,
// оронд нь толин тусгал шиг урвуу хуулбарыг буцаадаг. Мөсөн дээрээс “олдсон” Сарантуяа бол хуулбар.
// Дүү Оюун эгчийгээ өөр болсныг таньж, жинхэнэийг хайж гол руу гараад алга болсон (16 насандаа хоцорсон).
// Жинхэнэ Сарантуяа 20 жил гадаа үлдэж, шөнө бүр хаалга тогшдог — хуулбар гэрт байгаа цагт тэр орж чадахгүй.
// Хуулбар түүний амьдралыг амьдарч, тоглогчийг (1981) төрүүлсэн. 20 жилийн мөчлөгөөр газар түүнийг буцааж дуудсан.
// Хуулбар хүүхдүүддээ үнэхээр хайртай — тиймээс юу ч хэлээгүй. Мэдэхгүй л бол тэд аюулгүй.
export type Lang = 'mn' | 'en';
export interface T { mn: string; en: string }
export const t = (mn: string, en: string): T => ({ mn, en });

export type ItemKind = 'res' | 'tool' | 'clue';
export interface ItemDef {
  id: string; name: T; desc: T; use: T; where: T; kind: ItemKind;
  glyph: string; color: string;
}
const CLUE_USE = t('', '');
const I = (id: string, kind: ItemKind, glyph: string, color: string, name: T, desc: T, use: T, where: T): ItemDef => ({ id, kind, glyph, color, name, desc, use, where });

export const ITEMS: Record<string, ItemDef> = {
  firewood: I('firewood', 'res', '≡', '#a86a32', t('Түлээ', 'Firewood'), t('Хуурай шинэс.', 'Dry larch.'),
    t('Зууханд ойртоод [E]. 1 түлээ ≈ 1.5 цаг гал.', 'Walk to the stove, press [E]. One log ≈ 1.5 hours of fire.'),
    t('Хашааны дүнзэн дээр хагална (сүх), саравчинд бага зэрэг бий.', 'Chop it at the yard’s chopping block; a little in the shed.')),
  coal: I('coal', 'res', '◆', '#5a5a5a', t('Нүүрс', 'Coal'), t('Налайхын нүүрс.', 'Nalaikh coal.'),
    t('Зууханд түлээ шиг хийнэ — 2 дахин удаан шатна.', 'Goes in the stove like wood — burns twice as long.'),
    t('Дэлгүүр, гудамжны хайрцаг.', 'Shop and street crates.')),
  matches: I('matches', 'res', '⌇', '#e0603a', t('Шүдэнз', 'Matches'), t('“Гал” шүдэнз.', 'A box of matches.'),
    t('Унтарсан зуух, лаа асаахад 1 ширхэг зарцуулна.', 'One is used to light a dead stove or a candle.'),
    t('Шүүгээ, дэлгүүр, сургууль.', 'Cupboards, the shop, the school.')),
  food: I('food', 'res', '◒', '#d4b078', t('Борц, талх', 'Borts & bread'), t('Хатаасан мах, хөлдүү талх.', 'Dried meat, frozen bread.'),
    t('[1] дарж идэх (цадалт +40). Ширээн дээр дүү нараа хооллоно.', 'Press [1] to eat (+40 food). Feed siblings at the table.'),
    t('Гэрийн шүүгээ, дэлгүүр, сургууль.', 'Home cupboard, the shop, the school.')),
  medicine: I('medicine', 'res', '✚', '#e8e8e8', t('Эм', 'Medicine'), t('Зөвлөлтийн өвдөлт намдаагч.', 'Soviet painkillers.'),
    t('[2] дарж уух (эрүүл мэнд +35).', 'Press [2] to take (+35 health).'),
    t('Эмнэлэг, ээжийн авдар.', 'The clinic, Mother’s chest.')),
  battery: I('battery', 'res', '▮', '#d8c840', t('Батерей', 'Battery'), t('Хятад батерей.', 'A cheap battery.'),
    t('[3] дарж гар чийдэнгийн цэнэгийг 100% болгоно.', 'Press [3] to refill the flashlight to 100%.'),
    t('Хайрцгууд, хуучин УАЗ, эмнэлэг.', 'Crates, the old UAZ, the clinic.')),
  candle: I('candle', 'res', 'ı', '#f4ecd0', t('Лаа', 'Candle'), t('Лааны үлдэгдэл.', 'A candle stub.'),
    t('[4] — шүдэнзээр асаана, ухаан +20. Номины орны сандал дээр тавибал шөнөжин айхгүй.', '[4] — light with a match, +20 sanity. On Nomin’s stool it keeps her calm all night.'),
    t('Унтлагын өрөөний шүүгээ, дэлгүүр, эмнэлэг.', 'Bedroom drawer, the shop, the clinic.')),
  tea: I('tea', 'res', '◙', '#9a7448', t('Шахмал цай', 'Brick tea'), t('Хар шахмал цай.', 'A slab of brick tea.'),
    t('Зуухан дээрх данхаар [E]: Цай + Ус → халуун цай (дулаан +30, ухаан +12).', 'Kettle on the stove [E]: Tea + Water → hot tea (+30 warmth, +12 sanity).'),
    t('Гэрийн шүүгээ, дэлгүүр.', 'Home cupboard, the shop.')),
  water: I('water', 'res', '◍', '#6a9ac8', t('Ус', 'Water'), t('Хувинтай хүйтэн ус.', 'A bucket of icy water.'),
    t('Цай чанахад хэрэгтэй.', 'Needed to brew tea.'),
    t('Голын мөсийг цоолох эсвэл хашаанд хувиндаа цас хийх.', 'Break the river ice, or scoop snow into your bucket in the yard.')),
  plank: I('plank', 'res', '▬', '#b08a5a', t('Банз', 'Plank'), t('Хагас ялзарсан банз.', 'A half-rotten plank.'),
    t('Нүргэлж буй цонхыг хаана: Банз + Хадаас + Алх.', 'Boards up a rattling window: Plank + Nails + Hammer.'),
    t('Хашааны модны саравчны хажууд.', 'Leaning by the yard’s woodshed.')),
  nails: I('nails', 'res', '⁞', '#a8a8b0', t('Хадаас', 'Nails'), t('Нэг атга зэвэрсэн хадаас.', 'A fistful of rusty nails.'),
    t('Банзыг цонхонд хадахад 1 багц зарцуулна.', 'One bunch is used to nail a plank over a window.'),
    t('Гэрийн багажны хайрцаг, сургууль.', 'Home toolbox, the school.')),
  hammer: I('hammer', 'tool', '⊤', '#8a7a6a', t('Алх', 'Hammer'), t('Модон иштэй алх.', 'A wooden-handled hammer.'),
    t('Банз хадахад хэрэгтэй. Зарцуулагдахгүй.', 'Needed to nail planks. Never used up.'),
    t('Гэрийн багажны хайрцаг (гол өрөө).', 'Home toolbox (main room).')),
  bucket: I('bucket', 'tool', '⊔', '#7a8a9a', t('Хувин', 'Bucket'), t('Цайрдсан төмөр хувин.', 'A zinc bucket.'),
    t('Ус, цас авахад хэрэгтэй. Зарцуулагдахгүй.', 'Needed to fetch water or snow. Never used up.'),
    t('Эхнээсээ цүнхэнд байгаа.', 'You start with it.')),
  flashlight: I('flashlight', 'tool', '⊸', '#a8c0e0', t('Гар чийдэн', 'Flashlight'), t('Зөвлөлтийн “Электроника”.', 'A Soviet “Elektronika”.'),
    t('[F] асаах/унтраах. Харанхуйд ухаан буурахгүй. Батерей дуусвал [3].', '[F] toggles it. Stops sanity draining in the dark. Empty? Press [3].'),
    t('Унтлагын өрөөний шүүгээ.', 'Bedroom drawer.')),
  pocket_radio: I('pocket_radio', 'tool', '⌁', '#8a8a7a', t('Халаасны радио', 'Pocket radio'), t('Билгүүний жижиг “Океан” радио. Долгион нь тааруулаагүй ч заримдаа өөрөө шуугина.', 'Bilguun’s little “Okean” radio. Untuned, yet sometimes it crackles on its own.'),
    t('Үргэлж халаасанд байна. Шуугивал... ойр хавьд ямар нэг юм байна.', 'Always in your pocket. When it crackles... something is near.'), t('—', '—')),
  radio_part: I('radio_part', 'tool', '⌀', '#8ab884', t('Радио лампа', 'Radio valve'), t('6Ж1П лампа.', 'A 6Zh1P valve.'),
    t('Гэрийн радио руу ойртоод [E] — засна.', 'Walk to the home radio, press [E] — repairs it.'),
    t('Хаягдсан дэлгүүр.', 'The abandoned shop.')),
  rusty_key: I('rusty_key', 'tool', '⚷', '#b0623a', t('Зэвэрсэн түлхүүр', 'Rusted key'), t('Шошгон дээр: “ОЙН ХАРУУЛ — 7”.', 'Tag: “FOREST WATCH — 7”.'),
    t('Ойн харуулын байшингийн цоожийг онгойлгоно.', 'Opens the forest watch cabin.'),
    t('Хөлдүү голын завин дээр.', 'On the boat frozen in the river.')),
  notebook_page: I('notebook_page', 'clue', '▤', '#e0d8b8', t('Дэвтрийн хуудас', 'Notebook page'), t('8б ангийн дэвтрээс урагдсан.', 'Torn from a class 8b notebook.'), CLUE_USE, t('Сургууль', 'School')),
  wristwatch: I('wristwatch', 'clue', '◷', '#c0c0c8', t('Зогссон цаг', 'Stopped watch'), t('“Полёт” бугуйн цаг.', 'A “Polyot” wristwatch.'), CLUE_USE, t('Эмнэлэг', 'Clinic')),
  burnt_photo: I('burnt_photo', 'clue', '▧', '#7a5a46', t('Түлэгдсэн зураг', 'Scorched photo'), t('Ирмэг нь шатсан.', 'Edges burnt.'), CLUE_USE, t('Дэлгүүр', 'Shop')),
  film_strip: I('film_strip', 'clue', '▥', '#5a7a8a', t('Рентген хальс', 'X-ray film'), t('Эмнэлгийн архивын хальс.', 'An archived X-ray.'), CLUE_USE, t('Эмнэлэг', 'Clinic')),
  girl_ribbon: I('girl_ribbon', 'clue', '∞', '#d0303a', t('Улаан тууз', 'Red ribbon'), t('Хүйтэн, нойтон.', 'Cold and damp.'), CLUE_USE, t('Үл таних охин', 'The unknown girl')),
  photo_1978: I('photo_1978', 'clue', '▣', '#b8a888', t('1978 оны зураг', '1978 photograph'), t('Гэр бүлийн зураг.', 'A family portrait.'), CLUE_USE, t('Ойн байшин', 'Forest cabin')),
  diary_1978: I('diary_1978', 'clue', '▦', '#7a5a4a', t('Харуулын тэмдэглэл', 'Watchman’s logbook'), t('1958–1978.', '1958–1978.'), CLUE_USE, t('Ойн байшин', 'Forest cabin')),
  archive_record: I('archive_record', 'clue', '▩', '#8a8a6a', t('“Объект-7” хавтас', '“Object-7” file'), t('“НУУЦ” тамгатай.', 'Stamped SECRET.'), CLUE_USE, t('Объект-7', 'Object-7')),
  tape: I('tape', 'clue', '◫', '#6a6a6a', t('Соронзон хальс', 'Reel tape'), t('“1978.03.18” гэж бичсэн.', 'Labelled “18.03.1978”.'), CLUE_USE, t('Объект-7', 'Object-7')),
};
export const HOTBAR = ['food', 'medicine', 'battery', 'candle'];

export interface ClueDef { id: string; title: T; text: T }
const C = (id: string, title: T, text: T): ClueDef => ({ id, title, text });
export const CLUES: Record<string, ClueDef> = {
  oldman_warning: C('oldman_warning', t('Өвгөний үг', 'The old man’s words'), t('“...Шөнө хаалга тогшвол бүү нээ. Юу ч бүү асуу.”', '“...If someone knocks at night, don’t open. Don’t ask anything.”')),
  mom_note: C('mom_note', t('Ширээн дээрх зурвас', 'Note on the table'), t('“Удахгүй ирнэ. Зуухаа бүү унтраа. Хэн ч тогшсон бүү нээ. — Ээж”', '“Back soon. Don’t let the stove die. Whoever knocks, don’t open. — Mom”')),
  mom_chest: C('mom_chest', t('Шарласан карт', 'Yellowed card'), t('“С. Сарантуяа, 17. 1978.03.17. Олдсон газар: гол. Биеийн хэм 31°.” Зургийн хэсгийг хайчилж авсан.', '“S. Sarantuya, 17. 17.03.1978. Found: river. Body temp 31°.” The photo has been cut out.')),
  radio_freq: C('radio_freq', t('Шуугиан', 'Static'), t('“...гурав... нэг... долоо... ...оруулаач...”', '“...three... one... seven... ...let me...”')),
  obs_prints: C('obs_prints', t('Мөр', 'Tracks'), t('Гэрээс гол руу чиглэсэн гутлын мөр. Буцсан мөр алга.', 'Boot prints from the house to the river. None coming back.')),
  obs_hand: C('obs_hand', t('Жагсаалт', 'The list'), t('Ээж жагсаалтыг баруун гараараа бичив.', 'Mother wrote the list with her right hand.')),
  obs_food: C('obs_food', t('Хөрсөн цай', 'Cold tea'), t('Цай хөрөх хүртэл ээж аягаа барьсаар суув. Миний амнаас уур бургилж байлаа.', 'Mother held the cup until the tea went cold. My breath was steaming.')),
  knock_answer: C('knock_answer', t('Хаалганы цаана', 'Behind the door'), t('Хаалганы цаана хэн нэгэн хариулсан. Түлхүүрийн нүхээр — уур.', 'Someone behind the door answered. Through the keyhole — breath fog.')),
  blackboard: C('blackboard', t('Самбар', 'Blackboard'), t('“БҮҮ МЭД. БҮҮ МЭД. БҮҮ МЭД.” Доор нь: “8б — 1978”.', '“DON’T KNOW. DON’T KNOW. DON’T KNOW.” Below: “8b — 1978”.')),
  nomin_drawing: C('nomin_drawing', t('Ханан дээрх зураг', 'Drawing on the wall'), t('Харандаагаар: байшин, дотор нь хүн. Гадаа нь хараар будсан, урт гартай хүн. Дээд талд: тэмээ, чоно, туулай, шувуу.', 'Crayon: a house with a person inside. Outside, a person coloured black, long arms. Along the top: camel, wolf, hare, bird.')),
  file_1998: C('file_1998', t('“1998”', '“1998”'), t('Субъект: [чиний нэр]. 17. ██░░ → ███░ → ████. Огноо: өнөөдөр.', 'Subject: [your name]. 17. ██░░ → ███░ → ████. Date: today.')),
  heard_boat: C('heard_boat', t('71.8', '71.8'), t('“...түлхүүр... завин дээр... мөсөнд...”', '“...the key... on the boat... in the ice...”')),
  notebook_page: C('notebook_page', t('Дэвтрийн хуудас', 'Notebook page'), t('“Оюун, 8б. ...Саруу эгч дахиад зүүн гараараа бичээд загнуулсан. ...мөсөн дээр улаан туузтай охин... эгч тэр газрын тухай бүгдийг мэдэх гээд...” [норсон] 1978.03.1_ · Буланд: “71.8”', '“Oyun, 8b. ...Saruu wrote with her left hand again and got scolded. ...a girl with a red ribbon on the ice... sister wants to know everything about that place...” [water-damaged] 03.1978 · Corner: “71.8”')),
  wristwatch: C('wristwatch', t('Цаг', 'Watch'), t('03:17. Ар талд: “Оюундаа — аав нь. Ленинград.”', '03:17. On the back: “To Oyun — Dad. Leningrad.”')),
  burnt_photo: C('burnt_photo', t('Түлэгдсэн зураг', 'Scorched photo'), t('Ар талд: “Ганболд — 1958.03”. Доор нь өөр бэхээр: “биш”.', 'On the back: “Ganbold — 03.1958”. Below, in different ink: “not”.')),
  film_strip: C('film_strip', t('Рентген', 'X-ray'), t('С. Сарантуяа, 1978.03.17. Зүрхний сүүдэр баруун талд. Буланд улаан харандаагаар: “??”', 'S. Sarantuya, 17.03.1978. The heart’s shadow is on the right. In the corner, red pencil: “??”')),
  girl_ribbon: C('girl_ribbon', t('Тууз', 'Ribbon'), t('Хүйтэн, нойтон улаан тууз. Захад нь “О.”', 'A cold, wet red ribbon. On the edge: “O.”')),
  photo_1978: C('photo_1978', t('Зураг', 'Photograph'), t('Ойн байшингийн өмнө дөрвөн хүн. Том охин үзэг барьжээ — зүүн гартаа. Бага охин тууз зүүсэн. Ар талд: “Сарантуяа, Оюун. 1978.03.”', 'Four people before the cabin. The elder girl holds a pen — in her left hand. The younger wears a ribbon. On the back: “Sarantuya, Oyun. 03.1978.”')),
  diary_1978: C('diary_1978', t('Харуулын дэвтэр', 'Watch log'), t('“1958.03 — Г. алга. Гурав хоногийн дараа буцаж ирэв. Нохойнууд хуцсаар. ...1978.03.17 — С. мөсөн дээрээс олдов. О. алга. [урагдсан] ...гадаа үлдэж, тогшсоор.”', '“03.1958 — G. gone. Came back three days later. The dogs kept barking. ...17.03.1978 — S. found on the ice. O. gone. [torn] ...stays outside, knocking.”')),
  archive_record: C('archive_record', t('“Объект-7”', '“Object-7”'), t('“Аномали №7. 20 жил. Субъект ████████ болмогц ██████, ████ буцна. ...босгыг алхаж чадахгүй. ...шинэ ██████.”', '“Anomaly No.7. 20 years. When the subject ████████, ██████, ████ returns. ...cannot cross the threshold. ...a new ██████.”')),
  tape: C('tape', t('Хальс 1978.03.18', 'Tape 18.03.1978'), t('Ээжийн хоолой. Арай өөр. “...Би юу болохоо мэдэж байна... [шуугиан] ...хүүхэдтэй болно... тэд хэзээ ч...” [хальс тасарсан]', 'Mother’s voice. Slightly wrong. “...I know what I am... [static] ...I’ll have children... they’ll never...” [tape snaps]')),
};

export interface DeductionDef { id: string; a: string; b: string; title: T; text: T }
export const DEDUCTIONS: DeductionDef[] = [
  { id: 'd_code', a: 'wristwatch', b: 'radio_freq', title: t('03:17', '03:17'), text: t('Гурав. Нэг. Долоо.', 'Three. One. Seven.') },
  { id: 'd_sister', a: 'notebook_page', b: 'photo_1978', title: t('Саруу', 'Saruu'), text: t('Оюун. Сарантуяа. ...Тууз.', 'Oyun. Sarantuya. ...The ribbon.') },
  { id: 'd_mirror', a: 'film_strip', b: 'obs_hand', title: t('Зүүн, баруун', 'Left, right'), text: t('Зүүн гар. Баруун гар. Баруун талд зүрх.', 'Left hand. Right hand. A heart on the right.') },
  { id: 'd_alive', a: 'obs_prints', b: 'obs_food', title: t('Уур', 'Breath'), text: t('Буцсан мөр алга. Уур алга.', 'No tracks back. No breath.') },
  { id: 'd_voice', a: 'knock_answer', b: 'diary_1978', title: t('Тогшилт', 'Knocking'), text: t('“...гадаа үлдэж, тогшсоор.”', '“...stays outside, knocking.”') },
  { id: 'd_girl', a: 'girl_ribbon', b: 'photo_1978', title: t('Тууз', 'Ribbon'), text: t('Ижилхэн тууз. 1978. Тэр өөрчлөгдөөгүй.', 'The same ribbon. 1978. She hasn’t changed.') },
  { id: 'd_exchange', a: 'archive_record', b: 'tape', title: t('1978.03.18', '18.03.1978'), text: t('“...тэд хэзээ ч...”', '“...they’ll never...”') },
];

export interface EndingDef { id: string; title: T; text: T }
export const ENDINGS: Record<string, EndingDef> = {
  freedom: { id: 'freedom', title: t('ЭРХ ЧӨЛӨӨ', 'FREEDOM'), text: t('Чи тэмдэглэлээ зууханд хийв. Хариултгүй асуултууд утаа болон хөөрөв. Үүр цайхад ээж — чиний мэдэх цорын ганц ээж — дүү нарыг чинь УАЗ-ын хойно суулгав. Тэр чиний гарыг атгахад гар нь хүйтэн байсан ч чи юу ч бодсонгүй. Хөндийн аман дээр хойш харахад голын мөсөн дээр нүцгэн хөлтэй эмэгтэй гараа өргөөд үлдэв. Чи нүүрээ буруулав. Зарим зүйлийг мэдэхгүй байх нь хайр юм.', 'You fed the journal to the stove. The unanswered questions rose as smoke. At dawn Mother — the only mother you have ever known — settled your siblings into the back of the UAZ. Her hand was cold in yours, and you thought nothing of it. At the mouth of the valley you looked back: on the river ice a barefoot woman stood with her hand raised. You turned away. Some not-knowing is a kind of love.') },
  lastnight: { id: 'lastnight', title: t('СҮҮЛЧИЙН ШӨНӨ', 'THE LAST NIGHT'), text: t('“Газар нэгийг авч, нэгийг буцаадаг. Тэгвэл намайг ав.” Чи хар тал руу алхав. Ард чинь хаалга нээгдэж, хорин жил гадаа хоцорсон эмэгтэй гэрийн дулаанд анх удаа орж ирэв. Хуулбар ээж дүү нарыг чинь тэвэрч уйлж байв. Хоёул тэднийг хайрлах болно. Чи мэдсэн учраас явсан. Тэд мэдээгүй учраас үлдэнэ.', '“The land takes one and gives one back. Then take me.” You walked into the steppe. Behind you the door opened, and a woman who had waited outside for twenty years stepped into the warmth. The copy held your siblings and wept. Both will love them. You left because you knew. They stay because they don’t.') },
  truth: { id: 'truth', title: t('ҮНЭН', 'THE TRUTH'), text: t('Чи хаалгыг нээв. Жинхэнэ Сарантуяа босго алхаж, хуулбар нь чимээгүйхэн гараад Оюуны гараас хөтлөн хар тал руу одов. Дүү нар чинь шинэ ээжийгээ огт ялгасангүй — тэд юу ч мэдэхгүй. Харин чи бүгдийг мэдэж байна. 2018 оны өвөл, шөнө, хаалга гурван удаа тогших болно. Чиний дуугаар. Мэдэх нь — нэхэгдэх.', 'You opened the door. The real Sarantuya crossed the threshold, and the copy slipped out without a word, leading Oyun by the hand into the steppe. Your siblings never noticed the difference — they know nothing. But you know everything. In the winter of 2018, at night, someone will knock three times. In your voice. To know is to be claimed.') },
  unknown: { id: 'unknown', title: t('ҮЛ МЭДЭГДЭХ', 'UNKNOWN'), text: t('Чи нүдээ нээхэд зуух хүйтэн, цонх хөлдүү байв. Хана дээр 1978 оны хуанли. Гадаа хэн нэгэн гурван удаа тогшиж, чиний дуугаар “Намайг оруулаач...” гэв. Гэхдээ чи гэртээ байгаа. Тийм биз дээ? Хар тал хариулдаггүй. Тэр зөвхөн хүлээдэг.', 'You open your eyes. The stove is cold, the window iced. On the wall, a 1978 calendar. Outside someone knocks three times and says, in your voice, “Let me in...” But you are inside. Aren’t you? The Dark Steppe does not answer. It only waits.') },
};

export const CHAPTERS: T[] = [
  t('ПРОЛОГ — Нүүж ирсэн шөнө', 'PROLOGUE — The Night We Arrived'),
  t('I БҮЛЭГ — Ээжийн эзгүйд', 'CHAPTER I — While Mother Is Away'),
  t('II БҮЛЭГ — Хаягдсан суурин', 'CHAPTER II — The Abandoned Settlement'),
  t('III БҮЛЭГ — Ой ба 1978 оны зураг', 'CHAPTER III — The Forest and the 1978 Photo'),
  t('IV БҮЛЭГ — Хуучин нууц', 'CHAPTER IV — The Old Secret'),
  t('V БҮЛЭГ — Хар тал нутаг', 'CHAPTER V — The Dark Steppe'),
];

export const OBJ: Record<string, T> = {
  p_tasks: t('Ээж ядарсан харагдана. Гэр мөс шиг хүйтэн... дүү нар унтах ёстой.', 'Mother looks exhausted. The house is ice-cold... the kids need to sleep.'),
  wait_night: t('...Зүгээр л суугаад хүлээе.', '...Just sit and wait.'),
  survive_night: t('Ээж хаана явчихав? ...Үүр цайх хүртэл.', 'Where did Mother go? ...Just until dawn.'),
  scavenge: t('Харанхуй болохоос өмнө буцах ёстой.', 'I have to be back before dark.'),
  return_home: t('Хангалттай. Гэр лүүгээ.', 'Enough. Home.'),
  survive_night2: t('Тэр дахиад гол руу явлаа. Мөр үлдээлгүй.', 'She went to the river again. Leaving no tracks.'),
  ch3_tea: t('Ээжийн дух мөс шиг. Халуун цай...', 'Her forehead is like ice. Hot tea...'),
  go_forest: t('Ой. Түлхүүр дээр “7” гэж байсан.', 'The forest. The key tag said “7”.'),
  find_cabin: t('Мод бүр адилхан харагдана.', 'Every tree looks the same.'),
  search_cabin: t('Энд хэн нэгэн амьдарч байжээ. Шал... хөндий сонсогдоно.', 'Someone lived here. The floor... sounds hollow.'),
  search_under: t('Харанхуй. Хаа нэгтээ мотор байгаа байх.', 'Dark. There must be a motor somewhere.'),
  reach_steppe: t('Хамгийн гүнд хаалга байна.', 'There is a door at the very end.'),
  final_choice: t('...Ээж.', '...Mother.'),
};

export const UI: Record<string, T> = {
  newGame: t('ШИНЭ ТОГЛООМ', 'NEW GAME'), cont: t('ҮРГЭЛЖЛҮҮЛЭХ', 'CONTINUE'), settings: t('ТОХИРГОО', 'SETTINGS'),
  resume: t('ҮРГЭЛЖЛҮҮЛЭХ', 'RESUME'), restartCh: t('БҮЛГИЙГ ДАХИН ЭХЛҮҮЛЭХ', 'RESTART CHAPTER'), quit: t('ҮНДСЭН ЦЭС', 'MAIN MENU'),
  language: t('Хэл', 'Language'), sensitivity: t('Мэдрэмж', 'Sensitivity'), pixel: t('Пикселийн нягт', 'Pixel density'), volume: t('Дуу', 'Volume'),
  bag: t('ЦҮНХ', 'BAG'), clues: t('СЭЖҮҮР', 'CLUES'), insights: t('ТААМАГ', 'THEORIES'), close: t('ХААХ', 'CLOSE'),
  use: t('ХЭРЭГЛЭХ', 'USE'), connectHint: t('Хоёр сэжүүрийг сонгоод ⟷ дар.', 'Pick two clues and press ⟷.'),
  noLink: t('...Үгүй. Тийм биш байх.', '...No. That’s not it.'), linked: t('...Эдгээр хоёр холбоотой юм шиг.', '...These two seem connected.'),
  health: t('Эрүүл', 'Health'), temp: t('Дулаан', 'Warmth'), hunger: t('Цадалт', 'Food'), energy: t('Хүч', 'Energy'), sanity: t('Ухаан', 'Sanity'), battery: t('Батерей', 'Battery'),
  day: t('ӨДӨР', 'DAY'), evening: t('ОРОЙ', 'EVENING'), night: t('ШӨНӨ', 'NIGHT'), dawn: t('ҮҮР', 'DAWN'),
  warm: t('Дулаан', 'Warm'), calm: t('Тайван', 'Calm'), lost: t('АЛГА', 'GONE'),
  died: t('ЧИ ҮХЛЭЭ', 'YOU DIED'), diedText: t('Хүйтэн, айдас, харанхуй. Хар тал хэнийг ч өршөөдөггүй.', 'Cold, fear, darkness. The Dark Steppe spares no one.'),
  retry: t('БҮЛГИЙГ ДАХИН', 'RETRY CHAPTER'), playAgain: t('ДАХИН ТОГЛОХ', 'PLAY AGAIN'),
  clickToPlay: t('Дэлгэц дээр дарж тоглоно', 'Click to play'),
  controlsPc: t('WASD хөдлөх · Shift гүйх · Хулгана харах · E үйлдэл · F гар чийдэн · 1-4 эд зүйл · Tab цүнх · Esc зогсоох', 'WASD move · Shift run · Mouse look · E interact · F flashlight · 1-4 items · Tab bag · Esc pause'),
  controlsMobile: t('Зүүн: хөдлөх · Баруун: харах · Товчлуурууд: үйлдэл, гэрэл, гүйх, цүнх', 'Left: move · Right: look · Buttons: act, light, run, bag'),
  keypad: t('Шалны нүхний цоож', 'Hatch lock'), wrong: t('Буруу...', 'Wrong...'),
  endingsFound: t('Нээсэн төгсгөл', 'Endings found'),
  sib1: t('Билгүүн (10)', 'Bilguun (10)'), sib2: t('Номин (6)', 'Nomin (6)'),
  trait1: t('Сониуч · радиод дуртай', 'Curious · loves the radio'), trait2: t('Харанхуйгаас айдаг', 'Afraid of the dark'),
  momAway: t('Ээж: эзгүй', 'Mother: away'), momHome: t('Ээж: гэртээ', 'Mother: home'),
  tagline: t('1998 оны өвөл. Хойд Монгол.', 'Winter 1998. Northern Mongolia.'),
  tasks: t('АЖИЛ', 'TASKS'), cancel: t('БОЛИХ', 'GIVE UP'), need: t('Хэрэгтэй', 'Needs'),
  howto: t('Хэрэглэх', 'How to use'), where: t('Хаанаас', 'Where to find'),
  untilDark: t('Харанхуй болоход', 'Dark in'), untilDawn: t('Үүр цайхад', 'Dawn in'),
  found: t('Олдсон', 'Found'), nothing: t('Юу ч алга...', 'Nothing...'), searching: t('Нэгжиж байна...', 'Searching...'),
  intro: t('1998 оны 1-р сар. Хотод ажилгүй болсон ээж маань биднийг гурвууланг дагуулан хойд нутгийн хуучин сууринд нүүж ирэв. Энд цахилгаан тасардаг, хүмүүс нь цөөхөн, шөнө нь урт. Ээж яагаад энэ газрыг сонгосныг хэн ч асуугаагүй. Асуух ёсгүй байсныг бид дараа нь л мэдсэн.', 'January 1998. Out of work in the city, Mother brought the three of us to an old settlement in the far north. The power fails here, the people are few, the nights are long. No one asked why she chose this place. Only later did we learn we were never meant to ask.'),
};

export const SPEAKERS: Record<string, T> = {
  you: t('Чи', 'You'), mom: t('Ээж', 'Mother'), oldman: t('Дамдин гуай', 'Old Damdin'), bilguun: t('Билгүүн', 'Bilguun'), nomin: t('Номин', 'Nomin'),
  girl: t('Үл таних охин', 'Unknown girl'), oyun: t('Оюун', 'Oyun'), voice: t('Хаалганы цаана', 'Behind the door'), radio: t('Радио', 'Radio'),
  real: t('Хаалганы цаадах эмэгтэй', 'The woman at the door'),
};
