import { LANG_LABELS, useI18n, type Lang } from "./i18n";
import { ApiError } from "./api";

/** Texts for the admin panel. */
type AdminDict = {
  nav: string;
  title: string;
  tabStats: string;
  tabGuides: string;
  tabCategories: string;
  tabUsers: string;

  // Stats
  users: string;
  verifiedUsers: string;
  newUsers7: string;
  newUsers30: string;
  guides: string;
  hiddenGuides: string;
  views: string;
  saves: string;
  inProgress: string;
  signupsTitle: string;
  signupsTotal: (n: number) => string;
  signupsTooltip: (day: string, n: number) => string;
  tableView: string;
  day: string;
  count: string;
  topViewed: string;
  topSaved: string;
  nothingYet: string;
  hiddenMark: string;

  // Guides
  newGuide: string;
  search: string;
  allCategories: string;
  allStatuses: string;
  visible: string;
  hidden: string;
  show: string;
  hide: string;
  edit: string;
  delete: string;
  confirmDeleteGuide: (title: string) => string;
  colTitle: string;
  colCategory: string;
  colLanguages: string;
  colViews: string;
  colSaves: string;
  noGuides: string;

  // Guide editor
  editGuide: string;
  createGuide: string;
  back: string;
  category: string;
  difficulty: string;
  minutes: string;
  hiddenCheckbox: string;
  hiddenHint: string;
  language: string;
  langRequired: string;
  langOptional: string;
  langEmpty: string;
  fTitle: string;
  fSummary: string;
  fWarning: string;
  fTools: string;
  fSteps: string;
  oneLine: string;
  stepsCount: (n: number) => string;
  stepsMismatch: string;
  save: string;
  saved: string;
  view: string;

  // Categories
  newCategory: string;
  slug: string;
  slugHint: string;
  nameIn: (lang: string) => string;
  guidesIn: (n: number) => string;
  add: string;
  cancel: string;
  confirmDeleteCategory: (name: string) => string;

  // Users
  searchUsers: string;
  colUser: string;
  colJoined: string;
  colActivity: string;
  admin: string;
  blocked: string;
  you: string;
  makeAdmin: string;
  removeAdmin: string;
  block: string;
  unblock: string;
  confirmBlock: (who: string) => string;
  confirmDeleteUser: (who: string) => string;
  activity: (saved: number, progress: number) => string;
  totalUsers: (n: number) => string;
  more: string;

  errors: Record<string, string>;
  fields: Record<string, string>;
};

const dicts: Record<Lang, AdminDict> = {
  ru: {
    nav: "Админ",
    title: "Админ-панель",
    tabStats: "Статистика",
    tabGuides: "Инструкции",
    tabCategories: "Разделы",
    tabUsers: "Пользователи",

    users: "Пользователей",
    verifiedUsers: "С подтверждённым контактом",
    newUsers7: "Новых за 7 дней",
    newUsers30: "Новых за 30 дней",
    guides: "Инструкций",
    hiddenGuides: "Скрытых",
    views: "Просмотров",
    saves: "Сохранений",
    inProgress: "Начато прохождений",
    signupsTitle: "Регистрации за 30 дней",
    signupsTotal: (n) => `всего ${n}`,
    signupsTooltip: (d, n) => `${d}: ${n}`,
    tableView: "Таблицей",
    day: "День",
    count: "Количество",
    topViewed: "Чаще всего смотрят",
    topSaved: "Чаще всего сохраняют",
    nothingYet: "Пока нет данных.",
    hiddenMark: "скрыта",

    newGuide: "Новая инструкция",
    search: "Поиск по названию",
    allCategories: "Все разделы",
    allStatuses: "Все",
    visible: "Опубликованные",
    hidden: "Скрытые",
    show: "Показать",
    hide: "Скрыть",
    edit: "Изменить",
    delete: "Удалить",
    confirmDeleteGuide: (t) => `Удалить инструкцию «${t}»? Она пропадёт и из сохранённых у пользователей. Отменить нельзя.`,
    colTitle: "Название",
    colCategory: "Раздел",
    colLanguages: "Языки",
    colViews: "Просмотры",
    colSaves: "Сохр.",
    noGuides: "Ничего не найдено.",

    editGuide: "Редактирование инструкции",
    createGuide: "Новая инструкция",
    back: "← Все инструкции",
    category: "Раздел",
    difficulty: "Сложность",
    minutes: "Время, минут",
    hiddenCheckbox: "Скрыть с сайта",
    hiddenHint: "Скрытую инструкцию видят только админы. Удобно для черновиков.",
    language: "Язык текста",
    langRequired: "обязательно",
    langOptional: "необязательно: без перевода покажется русский текст",
    langEmpty: "не заполнен",
    fTitle: "Название",
    fSummary: "Короткое описание",
    fWarning: "Предупреждение",
    fTools: "Что понадобится",
    fSteps: "Шаги",
    oneLine: "по одному на строку",
    stepsCount: (n) => `шагов: ${n}`,
    stepsMismatch: "Во всех языках должно быть одинаковое число шагов: по номерам шагов хранится прогресс пользователей.",
    save: "Сохранить",
    saved: "Сохранено",
    view: "Открыть на сайте",

    newCategory: "Новый раздел",
    slug: "Адрес",
    slugHint: "Латиница, цифры и дефис: попадает в ссылку /topics/адрес",
    nameIn: (l) => `Название (${l})`,
    guidesIn: (n) => `инструкций: ${n}`,
    add: "Добавить",
    cancel: "Отмена",
    confirmDeleteCategory: (n) => `Удалить раздел «${n}»?`,

    searchUsers: "Почта, телефон или имя",
    colUser: "Пользователь",
    colJoined: "Регистрация",
    colActivity: "Активность",
    admin: "админ",
    blocked: "заблокирован",
    you: "это вы",
    makeAdmin: "Сделать админом",
    removeAdmin: "Снять админа",
    block: "Заблокировать",
    unblock: "Разблокировать",
    confirmBlock: (w) => `Заблокировать ${w}? Он сразу выйдет со всех устройств и не сможет войти.`,
    confirmDeleteUser: (w) => `Удалить аккаунт ${w} со всеми сохранёнными и прогрессом? Отменить нельзя.`,
    activity: (s, p) => `сохранено ${s}, начато ${p}`,
    totalUsers: (n) => `Всего: ${n}`,
    more: "Показать ещё",

    errors: {
      forbidden: "Нет прав администратора.",
      invalid_guide: "Проверьте поле",
      steps_mismatch: "Во всех языках должно быть одинаковое число шагов.",
      invalid_category: "Проверьте поле",
      slug_taken: "Такой адрес уже занят другим разделом.",
      category_not_empty: "В разделе есть инструкции. Перенесите или удалите их сначала.",
      self: "Это действие нельзя применить к своему аккаунту.",
      not_found: "Не найдено. Возможно, уже удалено.",
    },
    fields: {
      category: "раздел",
      difficulty: "сложность",
      minutes: "время (1–1440 минут)",
      slug: "адрес",
      title: "название",
      summary: "описание",
      warning: "предупреждение",
      tools: "что понадобится",
      steps: "шаги (от 1 до 50)",
    },
  },
  en: {
    nav: "Admin",
    title: "Admin panel",
    tabStats: "Statistics",
    tabGuides: "Guides",
    tabCategories: "Sections",
    tabUsers: "Users",

    users: "Users",
    verifiedUsers: "With a confirmed contact",
    newUsers7: "New in 7 days",
    newUsers30: "New in 30 days",
    guides: "Guides",
    hiddenGuides: "Hidden",
    views: "Views",
    saves: "Saves",
    inProgress: "Guides started",
    signupsTitle: "Sign-ups in the last 30 days",
    signupsTotal: (n) => `${n} total`,
    signupsTooltip: (d, n) => `${d}: ${n}`,
    tableView: "As a table",
    day: "Day",
    count: "Count",
    topViewed: "Most viewed",
    topSaved: "Most saved",
    nothingYet: "No data yet.",
    hiddenMark: "hidden",

    newGuide: "New guide",
    search: "Search by title",
    allCategories: "All sections",
    allStatuses: "All",
    visible: "Published",
    hidden: "Hidden",
    show: "Show",
    hide: "Hide",
    edit: "Edit",
    delete: "Delete",
    confirmDeleteGuide: (t) => `Delete “${t}”? It will also disappear from users' saved guides. This can't be undone.`,
    colTitle: "Title",
    colCategory: "Section",
    colLanguages: "Languages",
    colViews: "Views",
    colSaves: "Saves",
    noGuides: "Nothing found.",

    editGuide: "Edit guide",
    createGuide: "New guide",
    back: "← All guides",
    category: "Section",
    difficulty: "Difficulty",
    minutes: "Time, minutes",
    hiddenCheckbox: "Hide from the site",
    hiddenHint: "Only admins see a hidden guide. Handy for drafts.",
    language: "Text language",
    langRequired: "required",
    langOptional: "optional: without it the Russian text is shown",
    langEmpty: "empty",
    fTitle: "Title",
    fSummary: "Short description",
    fWarning: "Warning",
    fTools: "You'll need",
    fSteps: "Steps",
    oneLine: "one per line",
    stepsCount: (n) => `steps: ${n}`,
    stepsMismatch: "Every language needs the same number of steps: users' progress is stored by step number.",
    save: "Save",
    saved: "Saved",
    view: "Open on the site",

    newCategory: "New section",
    slug: "Address",
    slugHint: "Latin letters, digits and hyphens: used in the link /topics/address",
    nameIn: (l) => `Name (${l})`,
    guidesIn: (n) => `guides: ${n}`,
    add: "Add",
    cancel: "Cancel",
    confirmDeleteCategory: (n) => `Delete the section “${n}”?`,

    searchUsers: "Email, phone or name",
    colUser: "User",
    colJoined: "Joined",
    colActivity: "Activity",
    admin: "admin",
    blocked: "blocked",
    you: "you",
    makeAdmin: "Make admin",
    removeAdmin: "Remove admin",
    block: "Block",
    unblock: "Unblock",
    confirmBlock: (w) => `Block ${w}? They'll be signed out everywhere and won't be able to sign in.`,
    confirmDeleteUser: (w) => `Delete ${w} with all their saved guides and progress? This can't be undone.`,
    activity: (s, p) => `${s} saved, ${p} started`,
    totalUsers: (n) => `Total: ${n}`,
    more: "Show more",

    errors: {
      forbidden: "You don't have admin rights.",
      invalid_guide: "Check the field",
      steps_mismatch: "Every language needs the same number of steps.",
      invalid_category: "Check the field",
      slug_taken: "Another section already uses this address.",
      category_not_empty: "This section has guides. Move or delete them first.",
      self: "You can't do this to your own account.",
      not_found: "Not found. It may have been deleted.",
    },
    fields: {
      category: "section",
      difficulty: "difficulty",
      minutes: "time (1–1440 minutes)",
      slug: "address",
      title: "title",
      summary: "description",
      warning: "warning",
      tools: "you'll need",
      steps: "steps (1 to 50)",
    },
  },
  kk: {
    nav: "Админ",
    title: "Админ панелі",
    tabStats: "Статистика",
    tabGuides: "Нұсқаулықтар",
    tabCategories: "Бөлімдер",
    tabUsers: "Пайдаланушылар",

    users: "Пайдаланушылар",
    verifiedUsers: "Байланысы расталғандар",
    newUsers7: "7 күндегі жаңалар",
    newUsers30: "30 күндегі жаңалар",
    guides: "Нұсқаулықтар",
    hiddenGuides: "Жасырылған",
    views: "Қаралым",
    saves: "Сақтау",
    inProgress: "Басталған нұсқаулықтар",
    signupsTitle: "Соңғы 30 күндегі тіркелулер",
    signupsTotal: (n) => `барлығы ${n}`,
    signupsTooltip: (d, n) => `${d}: ${n}`,
    tableView: "Кесте түрінде",
    day: "Күн",
    count: "Саны",
    topViewed: "Ең көп қаралғандар",
    topSaved: "Ең көп сақталғандар",
    nothingYet: "Әзірге дерек жоқ.",
    hiddenMark: "жасырылған",

    newGuide: "Жаңа нұсқаулық",
    search: "Атауы бойынша іздеу",
    allCategories: "Барлық бөлімдер",
    allStatuses: "Барлығы",
    visible: "Жарияланғандар",
    hidden: "Жасырылғандар",
    show: "Көрсету",
    hide: "Жасыру",
    edit: "Өзгерту",
    delete: "Жою",
    confirmDeleteGuide: (t) => `«${t}» нұсқаулығын жою керек пе? Ол пайдаланушылардың сақталғандарынан да жоғалады. Қайтару мүмкін емес.`,
    colTitle: "Атауы",
    colCategory: "Бөлім",
    colLanguages: "Тілдер",
    colViews: "Қаралым",
    colSaves: "Сақт.",
    noGuides: "Ештеңе табылмады.",

    editGuide: "Нұсқаулықты өзгерту",
    createGuide: "Жаңа нұсқаулық",
    back: "← Барлық нұсқаулықтар",
    category: "Бөлім",
    difficulty: "Күрделілігі",
    minutes: "Уақыты, минут",
    hiddenCheckbox: "Сайттан жасыру",
    hiddenHint: "Жасырылған нұсқаулықты тек админдер көреді. Жоба үшін ыңғайлы.",
    language: "Мәтін тілі",
    langRequired: "міндетті",
    langOptional: "міндетті емес: аудармасыз орысша мәтін көрсетіледі",
    langEmpty: "толтырылмаған",
    fTitle: "Атауы",
    fSummary: "Қысқаша сипаттама",
    fWarning: "Ескерту",
    fTools: "Қажет болады",
    fSteps: "Қадамдар",
    oneLine: "әр жолға біреуден",
    stepsCount: (n) => `қадам: ${n}`,
    stepsMismatch: "Барлық тілде қадам саны бірдей болуы керек: пайдаланушылардың прогресі қадам нөмірі бойынша сақталады.",
    save: "Сақтау",
    saved: "Сақталды",
    view: "Сайтта ашу",

    newCategory: "Жаңа бөлім",
    slug: "Мекенжай",
    slugHint: "Латын әріптері, сандар және сызықша: /topics/мекенжай сілтемесінде қолданылады",
    nameIn: (l) => `Атауы (${l})`,
    guidesIn: (n) => `нұсқаулық: ${n}`,
    add: "Қосу",
    cancel: "Болдырмау",
    confirmDeleteCategory: (n) => `«${n}» бөлімін жою керек пе?`,

    searchUsers: "Пошта, телефон немесе аты",
    colUser: "Пайдаланушы",
    colJoined: "Тіркелген",
    colActivity: "Белсенділік",
    admin: "админ",
    blocked: "бұғатталған",
    you: "бұл сіз",
    makeAdmin: "Админ ету",
    removeAdmin: "Админнен алу",
    block: "Бұғаттау",
    unblock: "Бұғаттан шығару",
    confirmBlock: (w) => `${w} бұғаттау керек пе? Ол барлық құрылғыдан шығып, қайта кіре алмайды.`,
    confirmDeleteUser: (w) => `${w} аккаунтын сақталғандары мен прогресімен бірге жою керек пе? Қайтару мүмкін емес.`,
    activity: (s, p) => `сақталған ${s}, басталған ${p}`,
    totalUsers: (n) => `Барлығы: ${n}`,
    more: "Тағы көрсету",

    errors: {
      forbidden: "Әкімші құқығы жоқ.",
      invalid_guide: "Өрісті тексеріңіз",
      steps_mismatch: "Барлық тілде қадам саны бірдей болуы керек.",
      invalid_category: "Өрісті тексеріңіз",
      slug_taken: "Бұл мекенжайды басқа бөлім қолданып тұр.",
      category_not_empty: "Бөлімде нұсқаулықтар бар. Алдымен оларды көшіріңіз немесе жойыңыз.",
      self: "Мұны өз аккаунтыңызға қолдануға болмайды.",
      not_found: "Табылмады. Мүмкін, жойылған.",
    },
    fields: {
      category: "бөлім",
      difficulty: "күрделілігі",
      minutes: "уақыты (1–1440 минут)",
      slug: "мекенжай",
      title: "атауы",
      summary: "сипаттама",
      warning: "ескерту",
      tools: "қажет болады",
      steps: "қадамдар (1-ден 50-ге дейін)",
    },
  },
  uk: {
    nav: "Адмін",
    title: "Адмін-панель",
    tabStats: "Статистика",
    tabGuides: "Інструкції",
    tabCategories: "Розділи",
    tabUsers: "Користувачі",

    users: "Користувачів",
    verifiedUsers: "З підтвердженим контактом",
    newUsers7: "Нових за 7 днів",
    newUsers30: "Нових за 30 днів",
    guides: "Інструкцій",
    hiddenGuides: "Прихованих",
    views: "Переглядів",
    saves: "Збережень",
    inProgress: "Розпочато проходжень",
    signupsTitle: "Реєстрації за 30 днів",
    signupsTotal: (n) => `усього ${n}`,
    signupsTooltip: (d, n) => `${d}: ${n}`,
    tableView: "Таблицею",
    day: "День",
    count: "Кількість",
    topViewed: "Найчастіше переглядають",
    topSaved: "Найчастіше зберігають",
    nothingYet: "Поки що немає даних.",
    hiddenMark: "прихована",

    newGuide: "Нова інструкція",
    search: "Пошук за назвою",
    allCategories: "Усі розділи",
    allStatuses: "Усі",
    visible: "Опубліковані",
    hidden: "Приховані",
    show: "Показати",
    hide: "Приховати",
    edit: "Змінити",
    delete: "Видалити",
    confirmDeleteGuide: (t) => `Видалити інструкцію «${t}»? Вона зникне й зі збережених у користувачів. Скасувати не можна.`,
    colTitle: "Назва",
    colCategory: "Розділ",
    colLanguages: "Мови",
    colViews: "Перегляди",
    colSaves: "Збер.",
    noGuides: "Нічого не знайдено.",

    editGuide: "Редагування інструкції",
    createGuide: "Нова інструкція",
    back: "← Усі інструкції",
    category: "Розділ",
    difficulty: "Складність",
    minutes: "Час, хвилин",
    hiddenCheckbox: "Приховати із сайту",
    hiddenHint: "Приховану інструкцію бачать лише адміни. Зручно для чернеток.",
    language: "Мова тексту",
    langRequired: "обов’язково",
    langOptional: "необов’язково: без перекладу буде показано російський текст",
    langEmpty: "не заповнено",
    fTitle: "Назва",
    fSummary: "Короткий опис",
    fWarning: "Попередження",
    fTools: "Що знадобиться",
    fSteps: "Кроки",
    oneLine: "по одному на рядок",
    stepsCount: (n) => `кроків: ${n}`,
    stepsMismatch: "У всіх мовах має бути однакова кількість кроків: за номерами кроків зберігається прогрес користувачів.",
    save: "Зберегти",
    saved: "Збережено",
    view: "Відкрити на сайті",

    newCategory: "Новий розділ",
    slug: "Адреса",
    slugHint: "Латиниця, цифри й дефіс: потрапляє в посилання /topics/адреса",
    nameIn: (l) => `Назва (${l})`,
    guidesIn: (n) => `інструкцій: ${n}`,
    add: "Додати",
    cancel: "Скасувати",
    confirmDeleteCategory: (n) => `Видалити розділ «${n}»?`,

    searchUsers: "Пошта, телефон або ім’я",
    colUser: "Користувач",
    colJoined: "Реєстрація",
    colActivity: "Активність",
    admin: "адмін",
    blocked: "заблоковано",
    you: "це ви",
    makeAdmin: "Зробити адміном",
    removeAdmin: "Зняти адміна",
    block: "Заблокувати",
    unblock: "Розблокувати",
    confirmBlock: (w) => `Заблокувати ${w}? Користувач одразу вийде з усіх пристроїв і не зможе увійти.`,
    confirmDeleteUser: (w) => `Видалити акаунт ${w} з усіма збереженими й прогресом? Скасувати не можна.`,
    activity: (s, p) => `збережено ${s}, розпочато ${p}`,
    totalUsers: (n) => `Усього: ${n}`,
    more: "Показати ще",

    errors: {
      forbidden: "Немає прав адміністратора.",
      invalid_guide: "Перевірте поле",
      steps_mismatch: "У всіх мовах має бути однакова кількість кроків.",
      invalid_category: "Перевірте поле",
      slug_taken: "Цю адресу вже зайнято іншим розділом.",
      category_not_empty: "У розділі є інструкції. Спершу перенесіть або видаліть їх.",
      self: "Цю дію не можна застосувати до свого акаунта.",
      not_found: "Не знайдено. Можливо, уже видалено.",
    },
    fields: {
      category: "розділ",
      difficulty: "складність",
      minutes: "час (1–1440 хвилин)",
      slug: "адреса",
      title: "назва",
      summary: "опис",
      warning: "попередження",
      tools: "що знадобиться",
      steps: "кроки (від 1 до 50)",
    },
  },
};

export function useAdminT() {
  const { lang } = useI18n();
  const d = dicts[lang];
  /** Message for an admin API error; field errors name the language and the field. */
  const errorText = (err: unknown, fallback: string) => {
    if (!(err instanceof ApiError)) return fallback;
    const base = d.errors[err.key];
    if (!base) return fallback;
    const field = err.field;
    if (!field) return base;
    const [a, b] = field.split(".");
    const name = d.fields[b ?? a] ?? field;
    const langLabel = LANG_LABELS[a as Lang]?.short ?? a.toUpperCase();
    return `${base}: ${b ? `${langLabel} — ` : ""}${name}.`;
  };
  return { d, errorText };
}
