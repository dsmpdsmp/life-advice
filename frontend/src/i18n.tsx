import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export const LANGS = ["ru", "en", "kk", "uk"] as const;
export type Lang = (typeof LANGS)[number];

/** Short labels for the switcher. Kazakh and Ukrainian use the familiar country codes. */
export const LANG_LABELS: Record<Lang, { short: string; name: string }> = {
  ru: { short: "RU", name: "Русский" },
  en: { short: "EN", name: "English" },
  kk: { short: "KZ", name: "Қазақша" },
  uk: { short: "UA", name: "Українська" },
};

/** Locale tags for dates and numbers (Intl). */
export const INTL_LOCALES: Record<Lang, string> = { ru: "ru-RU", en: "en-GB", kk: "kk-KZ", uk: "uk-UA" };

type Dict = {
  metaTitle: string;
  navTopics: string;
  navSaved: string;
  langLabel: string;
  themeToDark: string;
  themeToLight: string;
  skipToContent: string;
  homeTitle: string;
  /** The home heading cycles through these, after homeTitle */
  homeTitles: string[];
  homeSubtitle: string;
  homePopular: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchResults: (n: number) => string;
  searchEmpty: (q: string) => string;
  /** The hint is split around the link to all sections. */
  searchHint: [before: string, link: string, after: string];
  /** Suggestions under the search box */
  suggestNone: string;
  suggestAll: (n: number) => string;
  guidesCount: (n: number) => string;
  difficulty: [string, string, string];
  minutes: (m: number) => string;
  hours: (h: number) => string;
  save: string;
  saved: string;
  copyLink: string;
  linkCopied: string;
  linkPrompt: string;
  important: string;
  tools: string;
  steps: string;
  stepsHint: string;
  savedTitle: string;
  savedNote: string;
  savedEmptyTitle: string;
  savedEmptyText: string;
  toHome: string;
  notFoundTitle: string;
  notFoundText: string;
  loadError: string;
  footer: string;
};

/** Russian and Ukrainian share these rules: 1 інструкція, 2 інструкції, 5 інструкцій. */
function ruPlural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
  return `${n} ${word}`;
}

const dicts: Record<Lang, Dict> = {
  ru: {
    metaTitle: "life advice — как сделать дома своими руками",
    navTopics: "Разделы",
    navSaved: "Сохранённые",
    langLabel: "Язык",
    themeToDark: "Тёмная тема",
    themeToLight: "Светлая тема",
    skipToContent: "Перейти к содержанию",
    homeTitle: "Как починить, заменить и отмыть дома",
    homeTitles: [
      "Ремонт квартиры\u00a0— шаг за шагом",
      "Сколько краски и плитки купить",
      "Расставьте мебель и пройдитесь по квартире в 3D",
      "Какой материал выбрать для ремонта",
    ],
    homeSubtitle: "Короткие пошаговые инструкции для бытовых задач.",
    homePopular: "Популярные инструкции",
    searchLabel: "Поиск инструкции",
    searchPlaceholder: "Например: течёт кран",
    searchResults: (n) => ruPlural(n, "результат", "результата", "результатов"),
    searchEmpty: (q) => `По запросу «${q}» ничего нет`,
    searchHint: ["Попробуйте другие слова, например «унитаз», «розетка» или «окно», или посмотрите ", "все разделы", "."],
    guidesCount: (n) => ruPlural(n, "инструкция", "инструкции", "инструкций"),
    suggestNone: "Ничего не нашлось",
    suggestAll: (n) => `Все результаты (${n})`,
    difficulty: ["Легко", "Средне", "Сложно"],
    minutes: (m) => `${m} мин`,
    hours: (h) => `${h} ч`,
    save: "Сохранить",
    saved: "Сохранено",
    copyLink: "Скопировать ссылку",
    linkCopied: "Ссылка скопирована",
    linkPrompt: "Ссылка на инструкцию",
    important: "Важно",
    tools: "Понадобится",
    steps: "Что делать",
    stepsHint: "Нажмите на шаг, чтобы отметить его выполненным.",
    savedTitle: "Сохранённые",
    savedNote: "Хранятся в этом браузере.",
    savedEmptyTitle: "Пока пусто",
    savedEmptyText: "Нажмите «Сохранить» на странице инструкции, чтобы она появилась здесь.",
    toHome: "На главную",
    notFoundTitle: "Такой страницы нет",
    notFoundText: "Возможно, ссылка устарела.",
    loadError: "Не удалось загрузить. Обновите страницу или попробуйте позже.",
    footer: "Инструкции для справки. Если сомневаетесь, особенно с электрикой и газом, позовите мастера.",
  },
  en: {
    metaTitle: "life advice — DIY guides for the home",
    navTopics: "Sections",
    navSaved: "Saved",
    langLabel: "Language",
    themeToDark: "Dark theme",
    themeToLight: "Light theme",
    skipToContent: "Skip to content",
    homeTitle: "Fix, replace and clean things at home",
    homeTitles: [
      "Renovate your flat, step by step",
      "How much paint and tile to buy",
      "Place furniture and walk through your flat in 3D",
      "Which material to choose for the job",
    ],
    homeSubtitle: "Short step-by-step guides for everyday household jobs.",
    homePopular: "Popular guides",
    searchLabel: "Search guides",
    searchPlaceholder: "For example: leaking faucet",
    searchResults: (n) => `${n} ${n === 1 ? "result" : "results"}`,
    searchEmpty: (q) => `Nothing found for “${q}”`,
    searchHint: ["Try other words, like “toilet”, “outlet” or “window”, or browse ", "all sections", "."],
    guidesCount: (n) => `${n} ${n === 1 ? "guide" : "guides"}`,
    suggestNone: "Nothing found",
    suggestAll: (n) => `All results (${n})`,
    difficulty: ["Easy", "Medium", "Hard"],
    minutes: (m) => `${m} min`,
    hours: (h) => `${h} h`,
    save: "Save",
    saved: "Saved",
    copyLink: "Copy link",
    linkCopied: "Link copied",
    linkPrompt: "Link to this guide",
    important: "Important",
    tools: "You'll need",
    steps: "What to do",
    stepsHint: "Tap a step to mark it done.",
    savedTitle: "Saved",
    savedNote: "Stored in this browser.",
    savedEmptyTitle: "Nothing saved yet",
    savedEmptyText: "Press “Save” on a guide and it will show up here.",
    toHome: "Go to home page",
    notFoundTitle: "This page doesn't exist",
    notFoundText: "The link may be out of date.",
    loadError: "Couldn't load. Refresh the page or try again later.",
    footer: "Guides are for reference. If in doubt, especially with electrics and gas, call a professional.",
  },
  kk: {
    metaTitle: "life advice — үйдегі істер өз қолыңызбен",
    navTopics: "Бөлімдер",
    navSaved: "Сақталғандар",
    langLabel: "Тіл",
    themeToDark: "Қараңғы тақырып",
    themeToLight: "Ашық тақырып",
    skipToContent: "Мазмұнға өту",
    homeTitle: "Үйде жөндеу, ауыстыру және тазалау",
    homeTitles: [
      "Пәтер жөндеу\u00a0— қадам бойынша",
      "Қанша бояу мен плитка алу керек",
      "Жиһазды орналастырып, пәтерді 3D-да аралаңыз",
      "Жөндеуге қай материалды таңдау керек",
    ],
    homeSubtitle: "Тұрмыстық істерге арналған қысқа қадамдық нұсқаулықтар.",
    homePopular: "Танымал нұсқаулықтар",
    searchLabel: "Нұсқаулықты іздеу",
    searchPlaceholder: "Мысалы: кран ағып тұр",
    searchResults: (n) => `${n} нәтиже`,
    searchEmpty: (q) => `«${q}» бойынша ештеңе табылмады`,
    searchHint: ["Басқа сөздерді жазып көріңіз, мысалы «унитаз», «розетка» немесе «терезе», не болмаса ", "барлық бөлімдерді", " қараңыз."],
    guidesCount: (n) => `${n} нұсқаулық`,
    suggestNone: "Ештеңе табылмады",
    suggestAll: (n) => `Барлық нәтижелер (${n})`,
    difficulty: ["Оңай", "Орташа", "Күрделі"],
    minutes: (m) => `${m} мин`,
    hours: (h) => `${h} сағ`,
    save: "Сақтау",
    saved: "Сақталды",
    copyLink: "Сілтемені көшіру",
    linkCopied: "Сілтеме көшірілді",
    linkPrompt: "Нұсқаулыққа сілтеме",
    important: "Маңызды",
    tools: "Қажет болады",
    steps: "Не істеу керек",
    stepsHint: "Қадамды орындалды деп белгілеу үшін оны басыңыз.",
    savedTitle: "Сақталғандар",
    savedNote: "Осы браузерде сақталады.",
    savedEmptyTitle: "Әзірге бос",
    savedEmptyText: "Нұсқаулық бетінде «Сақтау» түймесін басыңыз, сонда ол осында пайда болады.",
    toHome: "Басты бетке",
    notFoundTitle: "Мұндай бет жоқ",
    notFoundText: "Сілтеме ескірген болуы мүмкін.",
    loadError: "Жүктеу мүмкін болмады. Бетті жаңартыңыз немесе кейінірек қайталап көріңіз.",
    footer: "Нұсқаулықтар анықтама үшін берілген. Күмәндансаңыз, әсіресе электр мен газға қатысты, шеберді шақырыңыз.",
  },
  uk: {
    metaTitle: "life advice — як зробити вдома власноруч",
    navTopics: "Розділи",
    navSaved: "Збережені",
    langLabel: "Мова",
    themeToDark: "Темна тема",
    themeToLight: "Світла тема",
    skipToContent: "Перейти до змісту",
    homeTitle: "Як полагодити, замінити й відмити вдома",
    homeTitles: [
      "Ремонт квартири\u00a0— крок за кроком",
      "Скільки фарби й плитки купити",
      "Розставте меблі й пройдіться квартирою в 3D",
      "Який матеріал обрати для ремонту",
    ],
    homeSubtitle: "Короткі покрокові інструкції для побутових справ.",
    homePopular: "Популярні інструкції",
    searchLabel: "Пошук інструкції",
    searchPlaceholder: "Наприклад: тече кран",
    searchResults: (n) => ruPlural(n, "результат", "результати", "результатів"),
    searchEmpty: (q) => `За запитом «${q}» нічого немає`,
    searchHint: ["Спробуйте інші слова, наприклад «унітаз», «розетка» або «вікно», або перегляньте ", "усі розділи", "."],
    guidesCount: (n) => ruPlural(n, "інструкція", "інструкції", "інструкцій"),
    suggestNone: "Нічого не знайшлося",
    suggestAll: (n) => `Усі результати (${n})`,
    difficulty: ["Легко", "Середньо", "Складно"],
    minutes: (m) => `${m} хв`,
    hours: (h) => `${h} год`,
    save: "Зберегти",
    saved: "Збережено",
    copyLink: "Скопіювати посилання",
    linkCopied: "Посилання скопійовано",
    linkPrompt: "Посилання на інструкцію",
    important: "Важливо",
    tools: "Знадобиться",
    steps: "Що робити",
    stepsHint: "Натисніть на крок, щоб позначити його виконаним.",
    savedTitle: "Збережені",
    savedNote: "Зберігаються в цьому браузері.",
    savedEmptyTitle: "Поки що порожньо",
    savedEmptyText: "Натисніть «Зберегти» на сторінці інструкції, щоб вона з’явилася тут.",
    toHome: "На головну",
    notFoundTitle: "Такої сторінки немає",
    notFoundText: "Можливо, посилання застаріло.",
    loadError: "Не вдалося завантажити. Оновіть сторінку або спробуйте пізніше.",
    footer: "Інструкції для довідки. Якщо сумніваєтеся, особливо з електрикою та газом, покличте майстра.",
  },
};

const KEY = "life-advice:lang";

const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);

/** ?lang= in the link first (shared links carry it), then the saved choice, then the browser's languages, then Russian. */
function initialLang(): Lang {
  const fromLink = new URLSearchParams(location.search).get("lang");
  if (isLang(fromLink)) {
    localStorage.setItem(KEY, fromLink);
    return fromLink;
  }
  const stored = localStorage.getItem(KEY);
  if (isLang(stored)) return stored;
  for (const l of navigator.languages ?? [navigator.language]) {
    const base = l.toLowerCase().split("-")[0];
    if (isLang(base)) return base;
  }
  return "ru";
}

type I18n = { lang: Lang; setLang: (l: Lang) => void; t: Dict; duration: (m: number) => string };

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(KEY, l);
    setLangState(l);
  }, []);

  const t = dicts[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.metaTitle;
  }, [lang, t]);

  const value = useMemo(() => {
    const duration = (m: number) => {
      if (m < 60) return t.minutes(m);
      const h = Math.floor(m / 60);
      return m % 60 ? `${t.hours(h)} ${t.minutes(m % 60)}` : t.hours(h);
    };
    return { lang, setLang, t, duration };
  }, [lang, setLang, t]);

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
