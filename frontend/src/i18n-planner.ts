import { useI18n, type Lang } from "./i18n";
import type { FurnitureType, RoomType, Side } from "./planner/types";
import type { Problem } from "./planner/layout";

/** Texts for the furniture planner. */
type PlannerDict = {
  title: string;
  intro: string;
  homeTitle: string;
  homeNote: string;
  stepPlan: string;
  stepFurniture: string;
  step3d: string;
  view3dIntro: string;
  orbit: string;
  walk: string;
  orbitHelp: string;
  walkHelp: string;
  goTo: string;
  fullscreen: string;
  exitFullscreen: string;
  empty3d: string;
  noWebgl: string;
  loading3d: string;
  note3d: string;
  stick: string;
  presets: string;
  presetsHint: string;
  presetsClose: string;
  presetConfirm: string;
  presetImageNote: string;
  presetNames: Record<"one" | "two" | "three" | "office", string>;
  presetMeta: (rooms: number, m2: number) => string;
  rooms: Record<RoomType, string>;
  furniture: Record<FurnitureType, string>;
  sides: Record<Side, string>;
  tips: Record<RoomType, string[]>;
  problems: Record<Problem, string>;

  upload: string;
  replaceImage: string;
  removeImage: string;
  imageError: string;
  scale: string;
  scaleHelp: string;
  scaleLength: string;
  scaleApply: string;
  scaleCancel: string;
  drawHelp: string;
  emptyHelp: string;
  addRoom: string;
  undo: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  clearPlan: string;
  clearConfirm: string;

  room: string;
  roomType: string;
  roomName: string;
  widthCm: string;
  lengthCm: string;
  area: (m2: string) => string;
  deleteRoom: string;
  openings: string;
  addDoor: string;
  addWindow: string;
  door: string;
  window: string;
  wall: string;
  offsetCm: string;
  openingWidthCm: string;
  remove: string;

  pickRoom: string;
  suggest: string;
  suggestNote: string;
  variant: (n: number) => string;
  apply: string;
  missing: (names: string) => string;
  noRecipe: string;
  noRoomForMain: string;
  addFurniture: string;
  moreFurniture: (n: number) => string;
  lessFurniture: string;
  add: string;
  item: string;
  itemW: string;
  itemD: string;
  rotate: string;
  clearRoom: string;
  howTo: string;
  saved: string;
  savedLocal: string;
  disclaimer: string;
};

const ru: PlannerDict = {
  title: "Планировщик мебели",
  intro:
    "Загрузите планировку квартиры, обведите комнаты, отметьте двери и окна — сайт предложит, как расставить мебель. Мебель можно двигать и поворачивать, а потом посмотреть квартиру в 3D.",
  homeTitle: "Планировщик мебели",
  homeNote: "Загрузите план квартиры — подскажем, куда поставить мебель",
  stepPlan: "1. План",
  stepFurniture: "2. Мебель",
  step3d: "3. 3D",
  view3dIntro: "Квартира в 3D с мебелью, которую вы расставили. Посмотрите сверху или пройдитесь по комнатам.",
  orbit: "Обзор",
  walk: "Прогулка",
  orbitHelp:
    "Тяните, чтобы повернуть; колёсико или два пальца — приблизить; правая кнопка мыши или два пальца — сдвинуть.",
  walkHelp:
    "W и S или ↑ и ↓ — вперёд и назад, A и D — шаг в сторону, ← и → — поворот, Shift — быстрее. Тяните мышью или пальцем, чтобы осмотреться; на телефоне идите джойстиком внизу слева.",
  goTo: "Перейти:",
  fullscreen: "На весь экран",
  exitFullscreen: "Свернуть",
  empty3d: "Сначала обведите комнаты на вкладке «1. План» и расставьте мебель — здесь появится квартира в 3D.",
  noWebgl: "Этот браузер не может показать 3D: WebGL выключен или не поддерживается. Попробуйте другой браузер.",
  loading3d: "Загружаем 3D…",
  note3d: "Модель примерная: потолки 2,7 м, подоконник 85 см, мебель — типовых размеров.",
  stick: "Джойстик: идти",
  presets: "Примеры квартир",
  presetsHint:
    "Нет плана под рукой? Откройте готовую квартиру с мебелью и посмотрите, как всё работает — её можно сразу менять.",
  presetsClose: "Скрыть примеры",
  presetConfirm: "Заменить ваш план примером? Вернуть его можно кнопкой «Отменить».",
  presetImageNote: "Картинку плана после этого придётся загрузить заново.",
  presetNames: { one: "Однушка", two: "Двушка", three: "Трёшка", office: "Двушка с кабинетом" },
  presetMeta: (n, m2) => `${n} ${n === 1 ? "комната" : n < 5 ? "комнаты" : "комнат"} · ${m2} м²`,
  rooms: {
    living: "Гостиная",
    bedroom: "Спальня",
    kids: "Детская",
    office: "Кабинет",
    kitchen: "Кухня",
    bathroom: "Ванная",
    toilet: "Туалет",
    hallway: "Прихожая",
    other: "Комната",
  },
  furniture: {
    "bed-double": "Двуспальная кровать",
    "bed-single": "Односпальная кровать",
    nightstand: "Тумбочка",
    wardrobe: "Шкаф",
    dresser: "Комод",
    desk: "Стол",
    sofa: "Диван",
    armchair: "Кресло",
    "coffee-table": "Журнальный столик",
    "tv-unit": "Тумба под ТВ",
    shelving: "Стеллаж",
    "kitchen-counter": "Кухонный гарнитур",
    fridge: "Холодильник",
    "dining-table": "Обеденный стол",
    bathtub: "Ванна",
    shower: "Душевая",
    sink: "Раковина",
    toilet: "Унитаз",
    washer: "Стиральная машина",
    "hall-wardrobe": "Шкаф в прихожую",
    "shoe-bench": "Обувница",
  },
  sides: { n: "Верхняя", e: "Правая", s: "Нижняя", w: "Левая" },
  tips: {
    living: [
      "Между диваном и телевизором — 2–3 м: примерно три диагонали экрана.",
      "Главный проход шириной от 80 см не должен идти между диваном и телевизором.",
      "Журнальный столик — в 40 см от дивана, чтобы дотянуться.",
    ],
    bedroom: [
      "К кровати подходят с двух сторон: проходы по 60–70 см.",
      "Изголовье — к глухой стене, не под окном и не напротив двери.",
      "Перед шкафом — 80 см, чтобы открыть створки и ящики.",
    ],
    kids: [
      "Стол — у окна, свет слева для правши.",
      "Кровать — у стены: так спокойнее и больше места для игр.",
      "Оставьте свободный центр комнаты для игр.",
    ],
    office: [
      "Стол — у окна или боком к нему, чтобы монитор не бликовал.",
      "За креслом — 90 см, чтобы отодвинуться.",
      "Стеллаж — в пределах вытянутой руки от стола.",
    ],
    kitchen: [
      "Рабочий треугольник: мойка, плита и холодильник в 1,2–2,7 м друг от друга.",
      "Перед гарнитуром — 90–120 см, чтобы открыть духовку и посудомойку.",
      "Вокруг обеденного стола — 60–75 см на стулья.",
    ],
    bathroom: [
      "Перед унитазом и раковиной — по 60 см свободного места.",
      "От оси унитаза до стены или ванны — не меньше 40 см.",
      "Стиральной машине нужны розетка с УЗО и слив рядом.",
    ],
    toilet: ["Перед унитазом — 60 см.", "Мини-раковина 40–45 см помещается в узкий туалет."],
    hallway: [
      "Проход — не уже 90 см, а у входной двери — 120 × 120 см свободно.",
      "Неглубокий шкаф 35–45 см сохранит проход.",
    ],
    other: ["Выберите тип комнаты — появятся советы и готовые варианты расстановки."],
  },
  problems: {
    outside: "выходит за стены",
    overlap: "стоит на другой мебели",
    door: "мешает двери открываться",
    window: "закрывает окно",
  },

  upload: "Загрузить план",
  replaceImage: "Другой план",
  removeImage: "Убрать картинку",
  imageError: "Не получилось открыть картинку. Подойдёт JPG, PNG или WebP.",
  scale: "Масштаб",
  scaleHelp: "Нажмите на два конца стены, длину которой знаете (она подписана на плане).",
  scaleLength: "Длина этой стены, см",
  scaleApply: "Применить",
  scaleCancel: "Отмена",
  drawHelp: "Ведите по плану, чтобы обвести комнату прямоугольником. Углы комнаты можно тянуть.",
  emptyHelp: "Загрузите картинку плана (фото, скан, скриншот) или сразу рисуйте комнаты на сетке.",
  addRoom: "Добавить комнату",
  undo: "Отменить",
  zoomIn: "Приблизить",
  zoomOut: "Отдалить",
  fit: "Показать всё",
  clearPlan: "Начать заново",
  clearConfirm: "Удалить весь план с комнатами и мебелью?",

  room: "Комната",
  roomType: "Тип",
  roomName: "Название",
  widthCm: "Ширина, см",
  lengthCm: "Длина, см",
  area: (m2) => `${m2} м²`,
  deleteRoom: "Удалить комнату",
  openings: "Двери и окна",
  addDoor: "+ Дверь",
  addWindow: "+ Окно",
  door: "Дверь",
  window: "Окно",
  wall: "Стена",
  offsetCm: "От угла, см",
  openingWidthCm: "Ширина, см",
  remove: "Убрать",

  pickRoom: "Нажмите на комнату на плане.",
  suggest: "Предложить расстановку",
  suggestNote: "Учитываем двери, окна и проходы. Выберите вариант — потом мебель можно подвинуть.",
  variant: (n) => `Вариант ${n}`,
  apply: "Поставить так",
  missing: (names) => `Не поместилось: ${names}`,
  noRecipe: "Для этого типа комнаты готовых вариантов нет — добавьте мебель вручную.",
  noRoomForMain: "Комната слишком мала для основной мебели. Проверьте размеры и масштаб.",
  addFurniture: "Добавить мебель",
  moreFurniture: (n) => `Вся мебель (ещё ${n})`,
  lessFurniture: "Свернуть",
  add: "Добавить",
  item: "Мебель",
  itemW: "Ширина, см",
  itemD: "Глубина, см",
  rotate: "Повернуть",
  clearRoom: "Убрать всю мебель",
  howTo: "Советы",
  saved: "План сохранён в аккаунте.",
  savedLocal: "План сохранён в этом браузере. Войдите, чтобы он был и на других устройствах.",
  disclaimer: "Подсказки общие: перед покупкой мебели перемерьте комнату рулеткой и учтите батареи, розетки и откосы.",
};

const en: PlannerDict = {
  title: "Furniture planner",
  intro:
    "Upload your floor plan, trace the rooms, mark doors and windows, and the site suggests where furniture can go. You can move and turn every piece, then see the flat in 3D.",
  homeTitle: "Furniture planner",
  homeNote: "Upload your floor plan and see where furniture fits",
  stepPlan: "1. Plan",
  stepFurniture: "2. Furniture",
  step3d: "3. 3D",
  view3dIntro: "Your flat in 3D with the furniture you placed. Look at it from above or walk through the rooms.",
  orbit: "Overview",
  walk: "Walk",
  orbitHelp: "Drag to turn; scroll or pinch to zoom; right mouse button or two fingers to pan.",
  walkHelp:
    "W and S or ↑ and ↓ to go forward and back, A and D to step aside, ← and → to turn, Shift to go faster. Drag with the mouse or a finger to look around; on a phone walk with the stick at the bottom left.",
  goTo: "Go to:",
  fullscreen: "Full screen",
  exitFullscreen: "Exit full screen",
  empty3d: "First trace the rooms on the “1. Plan” tab and place furniture — your flat will appear here in 3D.",
  noWebgl: "This browser can’t show 3D: WebGL is off or not supported. Try another browser.",
  loading3d: "Loading 3D…",
  note3d: "An approximate model: 2.7 m ceilings, 85 cm window sills, furniture of typical sizes.",
  stick: "Joystick: walk",
  presets: "Sample flats",
  presetsHint: "No plan at hand? Open a furnished sample flat and see how it all works. You can change it right away.",
  presetsClose: "Hide samples",
  presetConfirm: "Replace your plan with a sample? Undo brings it back.",
  presetImageNote: "You will have to upload the picture of your plan again.",
  presetNames: {
    one: "One-room flat",
    two: "Two-room flat",
    three: "Three-room flat",
    office: "Two-room flat with a study",
  },
  presetMeta: (n, m2) => `${n} ${n === 1 ? "room" : "rooms"} · ${m2} m²`,
  rooms: {
    living: "Living room",
    bedroom: "Bedroom",
    kids: "Nursery",
    office: "Study",
    kitchen: "Kitchen",
    bathroom: "Bathroom",
    toilet: "Toilet",
    hallway: "Hallway",
    other: "Room",
  },
  furniture: {
    "bed-double": "Double bed",
    "bed-single": "Single bed",
    nightstand: "Bedside table",
    wardrobe: "Wardrobe",
    dresser: "Chest of drawers",
    desk: "Desk",
    sofa: "Sofa",
    armchair: "Armchair",
    "coffee-table": "Coffee table",
    "tv-unit": "TV unit",
    shelving: "Shelving",
    "kitchen-counter": "Kitchen units",
    fridge: "Fridge",
    "dining-table": "Dining table",
    bathtub: "Bath",
    shower: "Shower",
    sink: "Basin",
    toilet: "Toilet",
    washer: "Washing machine",
    "hall-wardrobe": "Hall wardrobe",
    "shoe-bench": "Shoe cabinet",
  },
  sides: { n: "Top", e: "Right", s: "Bottom", w: "Left" },
  tips: {
    living: [
      "Keep 2–3 m between sofa and TV: about three times the screen size.",
      "The main path, 80 cm or wider, shouldn't run between the sofa and the TV.",
      "A coffee table 40 cm from the sofa stays within reach.",
    ],
    bedroom: [
      "Leave 60–70 cm on both sides of the bed.",
      "Put the headboard on a solid wall, not under a window or facing the door.",
      "Keep 80 cm in front of a wardrobe to open doors and drawers.",
    ],
    kids: [
      "The desk goes by the window, with light from the left for right-handers.",
      "A bed against the wall feels safer and frees space to play.",
      "Leave the middle of the room free for play.",
    ],
    office: [
      "Put the desk by the window or side-on to it, so the screen doesn't glare.",
      "Leave 90 cm behind the chair to push back.",
      "Keep shelves within arm's reach of the desk.",
    ],
    kitchen: [
      "Work triangle: sink, hob and fridge 1.2–2.7 m apart.",
      "Leave 90–120 cm in front of the units to open the oven and dishwasher.",
      "Allow 60–75 cm around the table for chairs.",
    ],
    bathroom: [
      "Keep 60 cm free in front of the toilet and basin.",
      "At least 40 cm from the toilet's centre to a wall or the bath.",
      "A washing machine needs an RCD-protected socket and a drain nearby.",
    ],
    toilet: ["Keep 60 cm in front of the toilet.", "A 40–45 cm hand basin fits a narrow toilet."],
    hallway: [
      "Keep the path at least 90 cm wide, and 120 × 120 cm free at the front door.",
      "A shallow 35–45 cm wardrobe keeps the path clear.",
    ],
    other: ["Choose the room type to see tips and ready layouts."],
  },
  problems: {
    outside: "goes through a wall",
    overlap: "stands on other furniture",
    door: "blocks a door",
    window: "covers a window",
  },

  upload: "Upload plan",
  replaceImage: "Another plan",
  removeImage: "Remove picture",
  imageError: "Couldn't open the picture. Use JPG, PNG or WebP.",
  scale: "Scale",
  scaleHelp: "Tap both ends of a wall whose length you know (it's written on the plan).",
  scaleLength: "Length of this wall, cm",
  scaleApply: "Apply",
  scaleCancel: "Cancel",
  drawHelp: "Drag over the plan to trace a room as a rectangle. Pull its corners to adjust.",
  emptyHelp: "Upload a picture of your plan (photo, scan, screenshot), or draw rooms straight on the grid.",
  addRoom: "Add a room",
  undo: "Undo",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fit: "Show all",
  clearPlan: "Start over",
  clearConfirm: "Delete the whole plan with its rooms and furniture?",

  room: "Room",
  roomType: "Type",
  roomName: "Name",
  widthCm: "Width, cm",
  lengthCm: "Length, cm",
  area: (m2) => `${m2} m²`,
  deleteRoom: "Delete room",
  openings: "Doors and windows",
  addDoor: "+ Door",
  addWindow: "+ Window",
  door: "Door",
  window: "Window",
  wall: "Wall",
  offsetCm: "From corner, cm",
  openingWidthCm: "Width, cm",
  remove: "Remove",

  pickRoom: "Tap a room on the plan.",
  suggest: "Suggest a layout",
  suggestNote: "Doors, windows and walkways are taken into account. Pick one — you can move things afterwards.",
  variant: (n) => `Option ${n}`,
  apply: "Use this",
  missing: (names) => `Didn't fit: ${names}`,
  noRecipe: "No ready layouts for this room type — add furniture by hand.",
  noRoomForMain: "The room is too small for its main furniture. Check its size and the scale.",
  addFurniture: "Add furniture",
  moreFurniture: (n) => `All furniture (${n} more)`,
  lessFurniture: "Show less",
  add: "Add",
  item: "Furniture",
  itemW: "Width, cm",
  itemD: "Depth, cm",
  rotate: "Turn",
  clearRoom: "Remove all furniture",
  howTo: "Tips",
  saved: "Plan saved to your account.",
  savedLocal: "Plan saved in this browser. Sign in to have it on your other devices too.",
  disclaimer:
    "The suggestions are general: measure the room with a tape before buying, and mind radiators, sockets and window reveals.",
};

const kk: PlannerDict = {
  title: "Жиһаз жоспарлағыш",
  intro:
    "Пәтер жоспарын жүктеңіз, бөлмелерді сызып, есіктер мен терезелерді белгілеңіз — сайт жиһазды қалай қоюға болатынын ұсынады. Жиһазды жылжытып, бұруға, содан кейін пәтерді 3D түрінде көруге болады.",
  homeTitle: "Жиһаз жоспарлағыш",
  homeNote: "Пәтер жоспарын жүктеңіз — жиһазды қайда қою керегін айтамыз",
  stepPlan: "1. Жоспар",
  stepFurniture: "2. Жиһаз",
  step3d: "3. 3D",
  view3dIntro: "Сіз қойған жиһазбен пәтер 3D түрінде. Жоғарыдан қараңыз немесе бөлмелерді аралаңыз.",
  orbit: "Шолу",
  walk: "Серуен",
  orbitHelp:
    "Бұру үшін тартыңыз; дөңгелекше немесе екі саусақ — жақындату; тінтуірдің оң батырмасы немесе екі саусақ — жылжыту.",
  walkHelp:
    "W және S немесе ↑ және ↓ — алға және артқа, A және D — бүйірге қадам, ← және → — бұрылу, Shift — жылдамырақ. Айналаға қарау үшін тінтуірмен немесе саусақпен тартыңыз; телефонда төменгі сол жақтағы джойстикпен жүріңіз.",
  goTo: "Өту:",
  fullscreen: "Толық экран",
  exitFullscreen: "Кішірейту",
  empty3d: "Алдымен «1. Жоспар» қойындысында бөлмелерді сызып, жиһазды қойыңыз — пәтер осында 3D түрінде пайда болады.",
  noWebgl:
    "Бұл браузер 3D көрсете алмайды: WebGL өшірулі немесе қолдау көрсетілмейді. Басқа браузерді қолданып көріңіз.",
  loading3d: "3D жүктелуде…",
  note3d: "Модель шамамен: төбе биіктігі 2,7 м, терезе алды 85 см, жиһаз — әдеттегі өлшемдерде.",
  stick: "Джойстик: жүру",
  presets: "Пәтер үлгілері",
  presetsHint:
    "Жоспар қолыңызда жоқ па? Жиһазы бар дайын пәтерді ашып, бәрі қалай жұмыс істейтінін көріңіз. Оны бірден өзгертуге болады.",
  presetsClose: "Үлгілерді жасыру",
  presetConfirm: "Жоспарыңызды үлгімен ауыстыру керек пе? Оны «Болдырмау» батырмасы қайтарады.",
  presetImageNote: "Жоспар суретін кейін қайта жүктеу керек болады.",
  presetNames: { one: "Бір бөлмелі", two: "Екі бөлмелі", three: "Үш бөлмелі", office: "Кабинеті бар екі бөлмелі" },
  presetMeta: (n, m2) => `${n} бөлме · ${m2} м²`,
  rooms: {
    living: "Қонақ бөлме",
    bedroom: "Жатын бөлме",
    kids: "Балалар бөлмесі",
    office: "Жұмыс бөлмесі",
    kitchen: "Ас үй",
    bathroom: "Жуынатын бөлме",
    toilet: "Дәретхана",
    hallway: "Кіреберіс",
    other: "Бөлме",
  },
  furniture: {
    "bed-double": "Екі орындық төсек",
    "bed-single": "Бір орындық төсек",
    nightstand: "Төсек жанындағы тумба",
    wardrobe: "Шкаф",
    dresser: "Комод",
    desk: "Үстел",
    sofa: "Диван",
    armchair: "Кресло",
    "coffee-table": "Журнал үстелі",
    "tv-unit": "ТД тумбасы",
    shelving: "Сөре",
    "kitchen-counter": "Ас үй гарнитуры",
    fridge: "Тоңазытқыш",
    "dining-table": "Ас үстелі",
    bathtub: "Ванна",
    shower: "Душ",
    sink: "Қолжуғыш",
    toilet: "Унитаз",
    washer: "Кір жуғыш машина",
    "hall-wardrobe": "Кіреберіс шкафы",
    "shoe-bench": "Аяқ киім сөресі",
  },
  sides: { n: "Жоғарғы", e: "Оң", s: "Төменгі", w: "Сол" },
  tips: {
    living: [
      "Диван мен теледидар арасы — 2–3 м: экран диагоналінің шамамен үш еселенгені.",
      "Ені 80 см-ден басталатын негізгі өту жолы диван мен теледидар арасынан өтпеуі керек.",
      "Журнал үстелі диваннан 40 см жерде тұрса, қол жетеді.",
    ],
    bedroom: [
      "Төсекке екі жақтан жақындайды: өту жолы 60–70 см-ден.",
      "Бас жағы — тұтас қабырғаға, терезе астына емес және есікке қарсы емес.",
      "Шкаф алдында 80 см қалдырыңыз: есіктері мен жәшіктері ашылуы үшін.",
    ],
    kids: [
      "Үстел — терезе жанында, оң қолдыға жарық сол жақтан түседі.",
      "Төсек қабырға жанында тұрса, тыныш әрі ойынға орын көп.",
      "Бөлменің ортасын ойынға бос қалдырыңыз.",
    ],
    office: [
      "Үстел — терезе жанында немесе оған бүйірімен, монитор жарқырамас үшін.",
      "Орындық артында 90 см болсын, кейін шегіну үшін.",
      "Сөре үстелден қол созым жерде болсын.",
    ],
    kitchen: [
      "Жұмыс үшбұрышы: жуғыш, плита және тоңазытқыш бір-бірінен 1,2–2,7 м.",
      "Гарнитур алдында 90–120 см: пеш пен ыдыс жуғышты ашу үшін.",
      "Ас үстелінің айналасында орындықтарға 60–75 см.",
    ],
    bathroom: [
      "Унитаз бен қолжуғыш алдында 60 см бос орын.",
      "Унитаз осінен қабырғаға немесе ваннаға дейін кемінде 40 см.",
      "Кір жуғыш машинаға ҚАҚ бар розетка мен жанында ағызу керек.",
    ],
    toilet: ["Унитаз алдында 60 см.", "40–45 см шағын қолжуғыш тар дәретханаға сыяды."],
    hallway: [
      "Өту жолы 90 см-ден тар болмасын, кіре берістегі есік алдында 120 × 120 см бос болсын.",
      "Тереңдігі 35–45 см шкаф өту жолын сақтайды.",
    ],
    other: ["Бөлме түрін таңдаңыз — кеңестер мен дайын нұсқалар шығады."],
  },
  problems: {
    outside: "қабырғадан шығып тұр",
    overlap: "басқа жиһаздың үстінде тұр",
    door: "есіктің ашылуына кедергі",
    window: "терезені жауып тұр",
  },

  upload: "Жоспарды жүктеу",
  replaceImage: "Басқа жоспар",
  removeImage: "Суретті алып тастау",
  imageError: "Суретті ашу мүмкін болмады. JPG, PNG немесе WebP жарайды.",
  scale: "Масштаб",
  scaleHelp: "Ұзындығы белгілі қабырғаның екі ұшын басыңыз (ол жоспарда жазылған).",
  scaleLength: "Осы қабырғаның ұзындығы, см",
  scaleApply: "Қолдану",
  scaleCancel: "Болдырмау",
  drawHelp: "Бөлмені тіктөртбұрышпен сызу үшін жоспар бойымен жүргізіңіз. Бұрыштарын тартуға болады.",
  emptyHelp: "Жоспар суретін жүктеңіз (фото, скан, скриншот) немесе бөлмелерді бірден торға сызыңыз.",
  addRoom: "Бөлме қосу",
  undo: "Болдырмау",
  zoomIn: "Жақындату",
  zoomOut: "Алыстату",
  fit: "Барлығын көрсету",
  clearPlan: "Басынан бастау",
  clearConfirm: "Бөлмелері мен жиһазы бар бүкіл жоспарды жою керек пе?",

  room: "Бөлме",
  roomType: "Түрі",
  roomName: "Атауы",
  widthCm: "Ені, см",
  lengthCm: "Ұзындығы, см",
  area: (m2) => `${m2} м²`,
  deleteRoom: "Бөлмені жою",
  openings: "Есіктер мен терезелер",
  addDoor: "+ Есік",
  addWindow: "+ Терезе",
  door: "Есік",
  window: "Терезе",
  wall: "Қабырға",
  offsetCm: "Бұрыштан, см",
  openingWidthCm: "Ені, см",
  remove: "Алып тастау",

  pickRoom: "Жоспардағы бөлмені басыңыз.",
  suggest: "Орналастыруды ұсыну",
  suggestNote: "Есіктер, терезелер және өту жолдары ескеріледі. Нұсқаны таңдаңыз — кейін жиһазды жылжытуға болады.",
  variant: (n) => `${n}-нұсқа`,
  apply: "Осылай қою",
  missing: (names) => `Сыймады: ${names}`,
  noRecipe: "Бұл бөлме түріне дайын нұсқа жоқ — жиһазды қолмен қосыңыз.",
  noRoomForMain: "Бөлме негізгі жиһазға тым кішкентай. Өлшемдері мен масштабты тексеріңіз.",
  addFurniture: "Жиһаз қосу",
  moreFurniture: (n) => `Барлық жиһаз (тағы ${n})`,
  lessFurniture: "Жасыру",
  add: "Қосу",
  item: "Жиһаз",
  itemW: "Ені, см",
  itemD: "Тереңдігі, см",
  rotate: "Бұру",
  clearRoom: "Барлық жиһазды алып тастау",
  howTo: "Кеңестер",
  saved: "Жоспар аккаунтта сақталды.",
  savedLocal: "Жоспар осы браузерде сақталды. Басқа құрылғыларда да болуы үшін кіріңіз.",
  disclaimer:
    "Кеңестер жалпы: жиһаз сатып алар алдында бөлмені рулеткамен қайта өлшеп, радиаторлар, розеткалар мен терезе беткейлерін ескеріңіз.",
};

const uk: PlannerDict = {
  title: "Планувальник меблів",
  intro:
    "Завантажте планування квартири, обведіть кімнати, позначте двері й вікна — сайт запропонує, як розставити меблі. Меблі можна пересувати й повертати, а потім подивитися квартиру в 3D.",
  homeTitle: "Планувальник меблів",
  homeNote: "Завантажте план квартири — підкажемо, куди поставити меблі",
  stepPlan: "1. План",
  stepFurniture: "2. Меблі",
  step3d: "3. 3D",
  view3dIntro: "Квартира в 3D з меблями, які ви розставили. Подивіться згори або пройдіться кімнатами.",
  orbit: "Огляд",
  walk: "Прогулянка",
  orbitHelp:
    "Тягніть, щоб повернути; коліщатко або два пальці — наблизити; права кнопка миші або два пальці — зсунути.",
  walkHelp:
    "W і S або ↑ і ↓ — вперед і назад, A і D — крок убік, ← і → — поворот, Shift — швидше. Тягніть мишею або пальцем, щоб роззирнутися; на телефоні йдіть джойстиком унизу ліворуч.",
  goTo: "Перейти:",
  fullscreen: "На весь екран",
  exitFullscreen: "Згорнути",
  empty3d: "Спершу обведіть кімнати на вкладці «1. План» і розставте меблі — тут з’явиться квартира в 3D.",
  noWebgl: "Цей браузер не може показати 3D: WebGL вимкнено або не підтримується. Спробуйте інший браузер.",
  loading3d: "Завантажуємо 3D…",
  note3d: "Модель приблизна: стелі 2,7 м, підвіконня 85 см, меблі — типових розмірів.",
  stick: "Джойстик: іти",
  presets: "Приклади квартир",
  presetsHint:
    "Немає плану під рукою? Відкрийте готову квартиру з меблями й подивіться, як усе працює — її можна одразу змінювати.",
  presetsClose: "Сховати приклади",
  presetConfirm: "Замінити ваш план прикладом? Повернути його можна кнопкою «Скасувати».",
  presetImageNote: "Картинку плану після цього доведеться завантажити знову.",
  presetNames: { one: "Однокімнатна", two: "Двокімнатна", three: "Трикімнатна", office: "Двокімнатна з кабінетом" },
  presetMeta: (n, m2) => `${n} ${n === 1 ? "кімната" : n < 5 ? "кімнати" : "кімнат"} · ${m2} м²`,
  rooms: {
    living: "Вітальня",
    bedroom: "Спальня",
    kids: "Дитяча",
    office: "Кабінет",
    kitchen: "Кухня",
    bathroom: "Ванна кімната",
    toilet: "Туалет",
    hallway: "Передпокій",
    other: "Кімната",
  },
  furniture: {
    "bed-double": "Двоспальне ліжко",
    "bed-single": "Односпальне ліжко",
    nightstand: "Приліжкова тумба",
    wardrobe: "Шафа",
    dresser: "Комод",
    desk: "Стіл",
    sofa: "Диван",
    armchair: "Крісло",
    "coffee-table": "Журнальний столик",
    "tv-unit": "Тумба під ТБ",
    shelving: "Стелаж",
    "kitchen-counter": "Кухонний гарнітур",
    fridge: "Холодильник",
    "dining-table": "Обідній стіл",
    bathtub: "Ванна",
    shower: "Душова",
    sink: "Умивальник",
    toilet: "Унітаз",
    washer: "Пральна машина",
    "hall-wardrobe": "Шафа в передпокій",
    "shoe-bench": "Взуттєва шафка",
  },
  sides: { n: "Верхня", e: "Права", s: "Нижня", w: "Ліва" },
  tips: {
    living: [
      "Між диваном і телевізором — 2–3 м: приблизно три діагоналі екрана.",
      "Головний прохід шириною від 80 см не має йти між диваном і телевізором.",
      "Журнальний столик — за 40 см від дивана, щоб дотягнутися.",
    ],
    bedroom: [
      "До ліжка підходять з двох боків: проходи по 60–70 см.",
      "Узголів’я — до глухої стіни, не під вікном і не навпроти дверей.",
      "Перед шафою — 80 см, щоб відчинити дверцята й шухляди.",
    ],
    kids: [
      "Стіл — біля вікна, світло зліва для правші.",
      "Ліжко — біля стіни: так спокійніше й більше місця для ігор.",
      "Залиште вільним центр кімнати для ігор.",
    ],
    office: [
      "Стіл — біля вікна або боком до нього, щоб монітор не відблискував.",
      "За кріслом — 90 см, щоб відсунутися.",
      "Стелаж — на відстані витягнутої руки від столу.",
    ],
    kitchen: [
      "Робочий трикутник: мийка, плита й холодильник за 1,2–2,7 м один від одного.",
      "Перед гарнітуром — 90–120 см, щоб відчинити духовку й посудомийку.",
      "Навколо обіднього столу — 60–75 см на стільці.",
    ],
    bathroom: [
      "Перед унітазом і умивальником — по 60 см вільного місця.",
      "Від осі унітаза до стіни або ванни — не менше 40 см.",
      "Пральній машині потрібні розетка з ПЗВ і злив поруч.",
    ],
    toilet: ["Перед унітазом — 60 см.", "Міні-умивальник 40–45 см вміщується у вузький туалет."],
    hallway: [
      "Прохід — не вужчий за 90 см, а біля вхідних дверей — 120 × 120 см вільно.",
      "Неглибока шафа 35–45 см збереже прохід.",
    ],
    other: ["Виберіть тип кімнати — з’являться поради й готові варіанти розстановки."],
  },
  problems: {
    outside: "виходить за стіни",
    overlap: "стоїть на інших меблях",
    door: "заважає дверям відчинятися",
    window: "закриває вікно",
  },

  upload: "Завантажити план",
  replaceImage: "Інший план",
  removeImage: "Прибрати картинку",
  imageError: "Не вдалося відкрити картинку. Підійде JPG, PNG або WebP.",
  scale: "Масштаб",
  scaleHelp: "Натисніть на два кінці стіни, довжину якої знаєте (вона підписана на плані).",
  scaleLength: "Довжина цієї стіни, см",
  scaleApply: "Застосувати",
  scaleCancel: "Скасувати",
  drawHelp: "Ведіть по плану, щоб обвести кімнату прямокутником. Кути кімнати можна тягнути.",
  emptyHelp: "Завантажте картинку плану (фото, скан, скриншот) або одразу малюйте кімнати на сітці.",
  addRoom: "Додати кімнату",
  undo: "Скасувати",
  zoomIn: "Наблизити",
  zoomOut: "Віддалити",
  fit: "Показати все",
  clearPlan: "Почати заново",
  clearConfirm: "Видалити весь план з кімнатами й меблями?",

  room: "Кімната",
  roomType: "Тип",
  roomName: "Назва",
  widthCm: "Ширина, см",
  lengthCm: "Довжина, см",
  area: (m2) => `${m2} м²`,
  deleteRoom: "Видалити кімнату",
  openings: "Двері й вікна",
  addDoor: "+ Двері",
  addWindow: "+ Вікно",
  door: "Двері",
  window: "Вікно",
  wall: "Стіна",
  offsetCm: "Від кута, см",
  openingWidthCm: "Ширина, см",
  remove: "Прибрати",

  pickRoom: "Натисніть на кімнату на плані.",
  suggest: "Запропонувати розстановку",
  suggestNote: "Враховуємо двері, вікна й проходи. Виберіть варіант — потім меблі можна посунути.",
  variant: (n) => `Варіант ${n}`,
  apply: "Поставити так",
  missing: (names) => `Не вмістилося: ${names}`,
  noRecipe: "Для цього типу кімнати готових варіантів немає — додайте меблі вручну.",
  noRoomForMain: "Кімната замала для основних меблів. Перевірте розміри й масштаб.",
  addFurniture: "Додати меблі",
  moreFurniture: (n) => `Усі меблі (ще ${n})`,
  lessFurniture: "Згорнути",
  add: "Додати",
  item: "Меблі",
  itemW: "Ширина, см",
  itemD: "Глибина, см",
  rotate: "Повернути",
  clearRoom: "Прибрати всі меблі",
  howTo: "Поради",
  saved: "План збережено в акаунті.",
  savedLocal: "План збережено в цьому браузері. Увійдіть, щоб він був і на інших пристроях.",
  disclaimer:
    "Підказки загальні: перед купівлею меблів переміряйте кімнату рулеткою й врахуйте батареї, розетки та укоси.",
};

const dicts: Record<Lang, PlannerDict> = { ru, en, kk, uk };

export function usePlannerT() {
  const { lang } = useI18n();
  return dicts[lang];
}
