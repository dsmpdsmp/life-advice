import { useI18n, type Lang } from "./i18n";

/**
 * Texts for offline mode, reader feedback, the shopping list, the materials calculator,
 * the step pictures and the matching admin screens.
 */
type FeaturesDict = {
  offline: {
    banner: string;
    guideTitle: string;
    guideText: string;
    savedNote: string;
  };
  feedback: {
    question: string;
    yes: string;
    no: string;
    thanks: string;
    askYes: string;
    askNo: string;
    placeholder: string;
    send: string;
    sent: string;
    failed: string;
  };
  shop: {
    title: string;
    tabGuides: string;
    tabShopping: string;
    addAll: string;
    added: string;
    open: string;
    emptyTitle: string;
    emptyText: string;
    toCalc: string;
    addPlaceholder: string;
    add: string;
    clearBought: string;
    share: string;
    copied: string;
    remove: string;
    own: string;
    calc: string;
    left: (n: number) => string;
    note: string;
    addItem: string;
    addedItem: string;
  };
  calc: {
    title: string;
    intro: string;
    room: string;
    length: string;
    width: string;
    height: string;
    doors: string;
    windows: string;
    openingsNote: string;
    floor: string;
    walls: string;
    perimeter: string;
    m: string;
    m2: string;
    l: string;
    kg: string;
    pcs: (n: number) => string;
    rolls: (n: number) => string;
    packs: (n: number) => string;
    bags: (n: number, kg: number) => string;
    paintWalls: string;
    paintCeiling: string;
    coverage: string;
    coats: string;
    primer: string;
    primerCoverage: string;
    wallpaper: string;
    rollWidth: string;
    rollLength: string;
    wallpaperNote: string;
    plaster: string;
    layerMm: string;
    putty: string;
    puttyLayers: string;
    screed: string;
    thicknessCm: string;
    tile: string;
    tileArea: string;
    reserve: string;
    tileAdhesive: (kg: number, bags: number) => string;
    laminate: string;
    packArea: string;
    skirting: string;
    plankLength: string;
    note: string;
    toShop: string;
    linkTitle: string;
    linkNote: string;
  };
  images: {
    title: string;
    hint: string;
    saveFirst: string;
    upload: string;
    replace: string;
    remove: string;
    uploading: string;
    tooLarge: string;
    stepN: (n: number) => string;
  };
  stats: {
    feedbackTitle: string;
    helpfulShare: (yes: number, total: number) => string;
    noVotes: string;
    worstTitle: string;
    worstRow: (no: number, yes: number) => string;
    commentsTitle: string;
    commentsEmpty: string;
    helpful: string;
    notHelpful: string;
    missesTitle: string;
    missesNote: string;
    missesEmpty: string;
    times: (n: number) => string;
    dismiss: string;
    delete: string;
    more: string;
  };
};

const ruPlural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};

const dicts: Record<Lang, FeaturesDict> = {
  ru: {
    offline: {
      banner: "Нет интернета — показаны сохранённые копии",
      guideTitle: "Эта инструкция не сохранена",
      guideText: "Без интернета открываются инструкции, которые вы уже открывали, сохранённые и все этапы ремонта.",
      savedNote: "Сохранённые инструкции и этапы ремонта доступны без интернета.",
    },
    feedback: {
      question: "Инструкция помогла?",
      yes: "Да",
      no: "Нет",
      thanks: "Спасибо за ответ!",
      askYes: "Хотите что-то добавить?",
      askNo: "Что пошло не так? Это поможет исправить инструкцию.",
      placeholder: "Например: непонятно, где искать кран в шаге 2",
      send: "Отправить",
      sent: "Спасибо, мы прочитаем.",
      failed: "Не получилось отправить. Попробуйте позже.",
    },
    shop: {
      title: "Список покупок",
      tabGuides: "Инструкции",
      tabShopping: "Покупки",
      addAll: "Добавить в список покупок",
      added: "В списке покупок",
      open: "Открыть список",
      emptyTitle: "Список пуст",
      emptyText: "Добавляйте инструменты из инструкций или материалы из калькулятора.",
      toCalc: "Посчитать материалы",
      addPlaceholder: "Свой пункт, например: перчатки",
      add: "Добавить",
      clearBought: "Убрать купленное",
      share: "Поделиться",
      copied: "Список скопирован",
      remove: "Убрать",
      own: "Своё",
      calc: "Калькулятор материалов",
      left: (n) => `Осталось купить: ${n}`,
      note: "Список хранится в этом браузере.",
      addItem: "В список покупок",
      addedItem: "В списке",
    },
    calc: {
      title: "Калькулятор материалов",
      intro: "Введите размеры комнаты — посчитаем краску, обои, штукатурку, плитку и ламинат с запасом.",
      room: "Комната",
      length: "Длина, м",
      width: "Ширина, м",
      height: "Высота потолка, м",
      doors: "Дверей",
      windows: "Окон",
      openingsNote: "Проёмы считаем стандартными: дверь 0,9 × 2 м, окно 1,4 × 1,5 м.",
      floor: "Пол и потолок",
      walls: "Стены без проёмов",
      perimeter: "Периметр",
      m: "м",
      m2: "м²",
      l: "л",
      kg: "кг",
      pcs: (n) => `${n} ${ruPlural(n, "штука", "штуки", "штук")}`,
      rolls: (n) => `${n} ${ruPlural(n, "рулон", "рулона", "рулонов")}`,
      packs: (n) => `${n} ${ruPlural(n, "упаковка", "упаковки", "упаковок")}`,
      bags: (n, kg) => `${n} ${ruPlural(n, "мешок", "мешка", "мешков")} по ${kg} кг`,
      paintWalls: "Краска для стен",
      paintCeiling: "Краска для потолка",
      coverage: "Расход, м² на литр",
      coats: "Слоёв",
      primer: "Грунтовка для стен и потолка",
      primerCoverage: "Расход, м² на литр",
      wallpaper: "Обои",
      rollWidth: "Ширина рулона, м",
      rollLength: "Длина рулона, м",
      wallpaperNote: "Для обоев с крупным рисунком возьмите ещё 1–2 рулона на подгонку.",
      plaster: "Гипсовая штукатурка",
      layerMm: "Средний слой, мм",
      putty: "Финишная шпаклёвка",
      puttyLayers: "Слоёв по 1 мм",
      screed: "Стяжка: цементно-песчаная смесь",
      thicknessCm: "Толщина, см",
      tile: "Плитка",
      tileArea: "Площадь укладки, м²",
      reserve: "Запас, %",
      tileAdhesive: (kg, bags) => `Плиточный клей: ≈ ${kg} кг, ${bags} ${ruPlural(bags, "мешок", "мешка", "мешков")} по 25 кг`,
      laminate: "Ламинат",
      packArea: "Площадь упаковки, м²",
      skirting: "Плинтус",
      plankLength: "Длина планки, м",
      note: "Расчёт приблизительный. Сверьте расход с упаковкой выбранного материала.",
      toShop: "В список покупок",
      linkTitle: "Калькулятор материалов",
      linkNote: "Сколько нужно краски, обоев, штукатурки, плитки и ламината.",
    },
    images: {
      title: "Картинки к шагам",
      hint: "Одна картинка на шаг, общая для всех языков. JPEG, PNG или WebP; большие фото уменьшаются автоматически.",
      saveFirst: "Картинки можно добавить после того, как инструкция сохранена.",
      upload: "Добавить картинку",
      replace: "Заменить",
      remove: "Удалить",
      uploading: "Загружаем…",
      tooLarge: "Файл слишком большой или это не картинка.",
      stepN: (n) => `Шаг ${n}`,
    },
    stats: {
      feedbackTitle: "Помогли ли инструкции",
      helpfulShare: (yes, total) => `«Да» ответили ${yes} из ${total}`,
      noVotes: "Ответов пока нет.",
      worstTitle: "Чаще всего не помогли",
      worstRow: (no, yes) => `нет: ${no} · да: ${yes}`,
      commentsTitle: "Комментарии читателей",
      commentsEmpty: "Комментариев пока нет.",
      helpful: "помогла",
      notHelpful: "не помогла",
      missesTitle: "Искали и не нашли",
      missesNote: "Запросы со страницы поиска, по которым ничего не нашлось: готовые темы для новых инструкций.",
      missesEmpty: "Все поиски что-то находили.",
      times: (n) => `${n} ${ruPlural(n, "раз", "раза", "раз")}`,
      dismiss: "Скрыть",
      delete: "Удалить",
      more: "Показать ещё",
    },
  },
  en: {
    offline: {
      banner: "No internet — showing saved copies",
      guideTitle: "This guide isn't saved",
      guideText: "Offline, you can open guides you've already opened, saved guides and every renovation stage.",
      savedNote: "Saved guides and renovation stages work without internet.",
    },
    feedback: {
      question: "Did this guide help?",
      yes: "Yes",
      no: "No",
      thanks: "Thanks for answering!",
      askYes: "Anything to add?",
      askNo: "What went wrong? It'll help us fix the guide.",
      placeholder: "For example: not clear where the valve is in step 2",
      send: "Send",
      sent: "Thank you, we'll read it.",
      failed: "Couldn't send it. Please try again later.",
    },
    shop: {
      title: "Shopping list",
      tabGuides: "Guides",
      tabShopping: "Shopping",
      addAll: "Add to shopping list",
      added: "On the shopping list",
      open: "Open the list",
      emptyTitle: "The list is empty",
      emptyText: "Add tools from guides or materials from the calculator.",
      toCalc: "Work out materials",
      addPlaceholder: "Your own item, e.g. gloves",
      add: "Add",
      clearBought: "Remove bought items",
      share: "Share",
      copied: "List copied",
      remove: "Remove",
      own: "Own items",
      calc: "Materials calculator",
      left: (n) => `Still to buy: ${n}`,
      note: "The list is kept in this browser.",
      addItem: "Add to list",
      addedItem: "On the list",
    },
    calc: {
      title: "Materials calculator",
      intro: "Enter the room's size and we'll work out paint, wallpaper, plaster, tiles and laminate with a margin.",
      room: "Room",
      length: "Length, m",
      width: "Width, m",
      height: "Ceiling height, m",
      doors: "Doors",
      windows: "Windows",
      openingsNote: "Openings are taken as standard: a door 0.9 × 2 m, a window 1.4 × 1.5 m.",
      floor: "Floor and ceiling",
      walls: "Walls without openings",
      perimeter: "Perimeter",
      m: "m",
      m2: "m²",
      l: "L",
      kg: "kg",
      pcs: (n) => `${n} ${n === 1 ? "piece" : "pieces"}`,
      rolls: (n) => `${n} ${n === 1 ? "roll" : "rolls"}`,
      packs: (n) => `${n} ${n === 1 ? "pack" : "packs"}`,
      bags: (n, kg) => `${n} × ${kg} kg ${n === 1 ? "bag" : "bags"}`,
      paintWalls: "Wall paint",
      paintCeiling: "Ceiling paint",
      coverage: "Coverage, m² per litre",
      coats: "Coats",
      primer: "Primer for walls and ceiling",
      primerCoverage: "Coverage, m² per litre",
      wallpaper: "Wallpaper",
      rollWidth: "Roll width, m",
      rollLength: "Roll length, m",
      wallpaperNote: "For a large pattern, get 1–2 extra rolls for matching.",
      plaster: "Gypsum plaster",
      layerMm: "Average layer, mm",
      putty: "Finishing filler",
      puttyLayers: "1 mm coats",
      screed: "Screed: sand-cement mix",
      thicknessCm: "Thickness, cm",
      tile: "Tiles",
      tileArea: "Area to tile, m²",
      reserve: "Margin, %",
      tileAdhesive: (kg, bags) => `Tile adhesive: ≈ ${kg} kg, ${bags} × 25 kg ${bags === 1 ? "bag" : "bags"}`,
      laminate: "Laminate",
      packArea: "Pack area, m²",
      skirting: "Skirting",
      plankLength: "Board length, m",
      note: "This is an estimate. Check the coverage on the pack of the product you choose.",
      toShop: "Add to shopping list",
      linkTitle: "Materials calculator",
      linkNote: "How much paint, wallpaper, plaster, tiles and laminate you need.",
    },
    images: {
      title: "Step pictures",
      hint: "One picture per step, shared by all languages. JPEG, PNG or WebP; large photos are shrunk automatically.",
      saveFirst: "Pictures can be added once the guide is saved.",
      upload: "Add a picture",
      replace: "Replace",
      remove: "Remove",
      uploading: "Uploading…",
      tooLarge: "The file is too large or not a picture.",
      stepN: (n) => `Step ${n}`,
    },
    stats: {
      feedbackTitle: "Did the guides help",
      helpfulShare: (yes, total) => `${yes} of ${total} said "yes"`,
      noVotes: "No answers yet.",
      worstTitle: "Most often didn't help",
      worstRow: (no, yes) => `no: ${no} · yes: ${yes}`,
      commentsTitle: "Reader comments",
      commentsEmpty: "No comments yet.",
      helpful: "helped",
      notHelpful: "didn't help",
      missesTitle: "Searched for, not found",
      missesNote: "Searches from the results page that found nothing: ready topics for new guides.",
      missesEmpty: "Every search found something.",
      times: (n) => `${n} ${n === 1 ? "time" : "times"}`,
      dismiss: "Hide",
      delete: "Delete",
      more: "Show more",
    },
  },
  kk: {
    offline: {
      banner: "Интернет жоқ — сақталған көшірмелер көрсетілуде",
      guideTitle: "Бұл нұсқаулық сақталмаған",
      guideText: "Интернетсіз бұрын ашқан, сақталған нұсқаулықтар мен жөндеудің барлық кезеңі ашылады.",
      savedNote: "Сақталған нұсқаулықтар мен жөндеу кезеңдері интернетсіз де ашылады.",
    },
    feedback: {
      question: "Нұсқаулық көмектесті ме?",
      yes: "Иә",
      no: "Жоқ",
      thanks: "Жауабыңызға рақмет!",
      askYes: "Бірдеңе қосқыңыз келе ме?",
      askNo: "Не дұрыс болмады? Бұл нұсқаулықты түзетуге көмектеседі.",
      placeholder: "Мысалы: 2-қадамда кранды қайдан іздеу керегі түсініксіз",
      send: "Жіберу",
      sent: "Рақмет, оқып шығамыз.",
      failed: "Жіберу мүмкін болмады. Кейінірек қайталаңыз.",
    },
    shop: {
      title: "Сатып алу тізімі",
      tabGuides: "Нұсқаулықтар",
      tabShopping: "Сатып алу",
      addAll: "Сатып алу тізіміне қосу",
      added: "Сатып алу тізімінде",
      open: "Тізімді ашу",
      emptyTitle: "Тізім бос",
      emptyText: "Нұсқаулықтардан құралдарды немесе калькулятордан материалдарды қосыңыз.",
      toCalc: "Материалдарды есептеу",
      addPlaceholder: "Өз тармағыңыз, мысалы: қолғап",
      add: "Қосу",
      clearBought: "Сатып алынғанды алып тастау",
      share: "Бөлісу",
      copied: "Тізім көшірілді",
      remove: "Алып тастау",
      own: "Өзіңіздікі",
      calc: "Материал калькуляторы",
      left: (n) => `Сатып алу қалды: ${n}`,
      note: "Тізім осы браузерде сақталады.",
      addItem: "Тізімге қосу",
      addedItem: "Тізімде",
    },
    calc: {
      title: "Материал калькуляторы",
      intro: "Бөлменің өлшемін енгізіңіз — бояу, тұсқағаз, сылақ, плитка мен ламинатты қорымен есептейміз.",
      room: "Бөлме",
      length: "Ұзындығы, м",
      width: "Ені, м",
      height: "Төбе биіктігі, м",
      doors: "Есік",
      windows: "Терезе",
      openingsNote: "Ойықтар стандартты деп алынады: есік 0,9 × 2 м, терезе 1,4 × 1,5 м.",
      floor: "Еден мен төбе",
      walls: "Ойықсыз қабырғалар",
      perimeter: "Периметр",
      m: "м",
      m2: "м²",
      l: "л",
      kg: "кг",
      pcs: (n) => `${n} дана`,
      rolls: (n) => `${n} орам`,
      packs: (n) => `${n} қаптама`,
      bags: (n, kg) => `${kg} кг-дық ${n} қап`,
      paintWalls: "Қабырға бояуы",
      paintCeiling: "Төбе бояуы",
      coverage: "Шығыны, литріне м²",
      coats: "Қабат саны",
      primer: "Қабырға мен төбеге грунт",
      primerCoverage: "Шығыны, литріне м²",
      wallpaper: "Тұсқағаз",
      rollWidth: "Орам ені, м",
      rollLength: "Орам ұзындығы, м",
      wallpaperNote: "Өрнегі ірі тұсқағазға сәйкестендіру үшін тағы 1–2 орам алыңыз.",
      plaster: "Гипс сылақ",
      layerMm: "Орташа қабат, мм",
      putty: "Әрлеу шпаклевкасы",
      puttyLayers: "1 мм-лік қабат саны",
      screed: "Стяжка: цемент-құм қоспасы",
      thicknessCm: "Қалыңдығы, см",
      tile: "Плитка",
      tileArea: "Төселетін аудан, м²",
      reserve: "Қор, %",
      tileAdhesive: (kg, bags) => `Плитка желімі: ≈ ${kg} кг, 25 кг-дық ${bags} қап`,
      laminate: "Ламинат",
      packArea: "Қаптама ауданы, м²",
      skirting: "Плинтус",
      plankLength: "Тақтайша ұзындығы, м",
      note: "Есеп шамамен. Шығынды таңдаған материалдың қаптамасымен салыстырыңыз.",
      toShop: "Сатып алу тізіміне",
      linkTitle: "Материал калькуляторы",
      linkNote: "Қанша бояу, тұсқағаз, сылақ, плитка және ламинат керек.",
    },
    images: {
      title: "Қадамдарға сурет",
      hint: "Әр қадамға бір сурет, барлық тілге ортақ. JPEG, PNG немесе WebP; үлкен фотолар өздігінен кішірейтіледі.",
      saveFirst: "Суреттерді нұсқаулық сақталған соң қосуға болады.",
      upload: "Сурет қосу",
      replace: "Ауыстыру",
      remove: "Жою",
      uploading: "Жүктелуде…",
      tooLarge: "Файл тым үлкен немесе сурет емес.",
      stepN: (n) => `${n}-қадам`,
    },
    stats: {
      feedbackTitle: "Нұсқаулықтар көмектесті ме",
      helpfulShare: (yes, total) => `«Иә» деп жауап бергендер: ${yes} / ${total}`,
      noVotes: "Әзірге жауап жоқ.",
      worstTitle: "Жиі көмектеспегендер",
      worstRow: (no, yes) => `жоқ: ${no} · иә: ${yes}`,
      commentsTitle: "Оқырман пікірлері",
      commentsEmpty: "Әзірге пікір жоқ.",
      helpful: "көмектесті",
      notHelpful: "көмектеспеді",
      missesTitle: "Іздеп, таппағандар",
      missesNote: "Іздеу бетінен ештеңе табылмаған сұраулар: жаңа нұсқаулықтарға дайын тақырыптар.",
      missesEmpty: "Барлық іздеу бірдеңе тапты.",
      times: (n) => `${n} рет`,
      dismiss: "Жасыру",
      delete: "Жою",
      more: "Тағы көрсету",
    },
  },
  uk: {
    offline: {
      banner: "Немає інтернету — показано збережені копії",
      guideTitle: "Цю інструкцію не збережено",
      guideText: "Без інтернету відкриваються інструкції, які ви вже відкривали, збережені й усі етапи ремонту.",
      savedNote: "Збережені інструкції та етапи ремонту доступні без інтернету.",
    },
    feedback: {
      question: "Інструкція допомогла?",
      yes: "Так",
      no: "Ні",
      thanks: "Дякуємо за відповідь!",
      askYes: "Хочете щось додати?",
      askNo: "Що пішло не так? Це допоможе виправити інструкцію.",
      placeholder: "Наприклад: незрозуміло, де шукати кран у кроці 2",
      send: "Надіслати",
      sent: "Дякуємо, ми прочитаємо.",
      failed: "Не вдалося надіслати. Спробуйте пізніше.",
    },
    shop: {
      title: "Список покупок",
      tabGuides: "Інструкції",
      tabShopping: "Покупки",
      addAll: "Додати до списку покупок",
      added: "У списку покупок",
      open: "Відкрити список",
      emptyTitle: "Список порожній",
      emptyText: "Додавайте інструменти з інструкцій або матеріали з калькулятора.",
      toCalc: "Порахувати матеріали",
      addPlaceholder: "Свій пункт, наприклад: рукавички",
      add: "Додати",
      clearBought: "Прибрати куплене",
      share: "Поділитися",
      copied: "Список скопійовано",
      remove: "Прибрати",
      own: "Своє",
      calc: "Калькулятор матеріалів",
      left: (n) => `Лишилося купити: ${n}`,
      note: "Список зберігається в цьому браузері.",
      addItem: "До списку покупок",
      addedItem: "У списку",
    },
    calc: {
      title: "Калькулятор матеріалів",
      intro: "Введіть розміри кімнати — порахуємо фарбу, шпалери, штукатурку, плитку й ламінат із запасом.",
      room: "Кімната",
      length: "Довжина, м",
      width: "Ширина, м",
      height: "Висота стелі, м",
      doors: "Дверей",
      windows: "Вікон",
      openingsNote: "Прорізи вважаємо стандартними: двері 0,9 × 2 м, вікно 1,4 × 1,5 м.",
      floor: "Підлога й стеля",
      walls: "Стіни без прорізів",
      perimeter: "Периметр",
      m: "м",
      m2: "м²",
      l: "л",
      kg: "кг",
      pcs: (n) => `${n} ${ruPlural(n, "штука", "штуки", "штук")}`,
      rolls: (n) => `${n} ${ruPlural(n, "рулон", "рулони", "рулонів")}`,
      packs: (n) => `${n} ${ruPlural(n, "упаковка", "упаковки", "упаковок")}`,
      bags: (n, kg) => `${n} ${ruPlural(n, "мішок", "мішки", "мішків")} по ${kg} кг`,
      paintWalls: "Фарба для стін",
      paintCeiling: "Фарба для стелі",
      coverage: "Витрата, м² на літр",
      coats: "Шарів",
      primer: "Ґрунтовка для стін і стелі",
      primerCoverage: "Витрата, м² на літр",
      wallpaper: "Шпалери",
      rollWidth: "Ширина рулону, м",
      rollLength: "Довжина рулону, м",
      wallpaperNote: "Для шпалер із великим візерунком візьміть ще 1–2 рулони на підгонку.",
      plaster: "Гіпсова штукатурка",
      layerMm: "Середній шар, мм",
      putty: "Фінішна шпаклівка",
      puttyLayers: "Шарів по 1 мм",
      screed: "Стяжка: цементно-піщана суміш",
      thicknessCm: "Товщина, см",
      tile: "Плитка",
      tileArea: "Площа укладання, м²",
      reserve: "Запас, %",
      tileAdhesive: (kg, bags) => `Плитковий клей: ≈ ${kg} кг, ${bags} ${ruPlural(bags, "мішок", "мішки", "мішків")} по 25 кг`,
      laminate: "Ламінат",
      packArea: "Площа упаковки, м²",
      skirting: "Плінтус",
      plankLength: "Довжина планки, м",
      note: "Розрахунок приблизний. Звірте витрату з упаковкою обраного матеріалу.",
      toShop: "До списку покупок",
      linkTitle: "Калькулятор матеріалів",
      linkNote: "Скільки потрібно фарби, шпалер, штукатурки, плитки й ламінату.",
    },
    images: {
      title: "Картинки до кроків",
      hint: "Одна картинка на крок, спільна для всіх мов. JPEG, PNG або WebP; великі фото зменшуються автоматично.",
      saveFirst: "Картинки можна додати після того, як інструкцію збережено.",
      upload: "Додати картинку",
      replace: "Замінити",
      remove: "Видалити",
      uploading: "Завантажуємо…",
      tooLarge: "Файл завеликий або це не картинка.",
      stepN: (n) => `Крок ${n}`,
    },
    stats: {
      feedbackTitle: "Чи допомогли інструкції",
      helpfulShare: (yes, total) => `«Так» відповіли ${yes} із ${total}`,
      noVotes: "Відповідей поки немає.",
      worstTitle: "Найчастіше не допомогли",
      worstRow: (no, yes) => `ні: ${no} · так: ${yes}`,
      commentsTitle: "Коментарі читачів",
      commentsEmpty: "Коментарів поки немає.",
      helpful: "допомогла",
      notHelpful: "не допомогла",
      missesTitle: "Шукали й не знайшли",
      missesNote: "Запити зі сторінки пошуку, за якими нічого не знайшлося: готові теми для нових інструкцій.",
      missesEmpty: "Усі пошуки щось знаходили.",
      times: (n) => `${n} ${ruPlural(n, "раз", "рази", "разів")}`,
      dismiss: "Сховати",
      delete: "Видалити",
      more: "Показати ще",
    },
  },
};

export function useFeaturesT() {
  const { lang } = useI18n();
  return dicts[lang];
}
