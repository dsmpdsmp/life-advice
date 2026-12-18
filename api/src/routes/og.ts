import type { FastifyInstance, FastifyRequest } from "fastify";
import { prisma } from "../db.js";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "../content/structure.js";
import { isSlug, positiveInt } from "../validate.js";

/**
 * Link previews. Telegram, WhatsApp, Facebook and other messengers fetch a shared link
 * without running JavaScript, so the React site would show them an empty page. nginx sends
 * their requests here (see frontend/nginx.conf) with the page's path in X-OG-Path, and this
 * answers with a small HTML page whose Open Graph tags carry the page's title, text and picture.
 */

type Page = { title: string; description: string };

type Texts = {
  site: string;
  home: Page;
  topics: Page;
  renovation: Page;
  calculator: Page;
  materials: Page;
  planner: Page;
  /** A section's page: "Сантехника" → its title and text */
  topic: (name: string) => Page;
};

const TEXTS: Record<Locale, Texts> = {
  ru: {
    site: "life advice — как сделать дома своими руками",
    home: {
      title: "life advice — как сделать дома своими руками",
      description:
        "Пошаговые инструкции для дома, план ремонта со сметой и планировщик мебели с 3D-моделью вашей квартиры.",
    },
    topics: { title: "Разделы", description: "Сантехника, электрика, окна, уборка и другие домашние дела — по шагам." },
    renovation: {
      title: "Ремонт квартиры по шагам",
      description: "17 этапов от сметы до уборки. Отметьте, что уже сделано, — подскажем, что дальше.",
    },
    calculator: {
      title: "Калькулятор материалов",
      description: "Введите размеры комнаты — посчитаем краску, обои, штукатурку, плитку и ламинат с запасом.",
    },
    materials: {
      title: "Какой материал выбрать",
      description:
        "Краска, грунтовка, клей, затирка, ламинат и другие материалы: какие бывают, для чего каждый и что смотреть на этикетке.",
    },
    planner: {
      title: "Планировщик мебели",
      description:
        "Загрузите планировку квартиры, обведите комнаты, отметьте двери и окна — сайт предложит, как расставить мебель. Мебель можно двигать и поворачивать, а потом посмотреть квартиру в 3D.",
    },
    topic: (name) => ({ title: name, description: `${name}: короткие пошаговые инструкции для дома.` }),
  },
  en: {
    site: "life advice — DIY guides for the home",
    home: {
      title: "life advice — DIY guides for the home",
      description:
        "Step-by-step home guides, a renovation plan with a cost estimate and a furniture planner with a 3D model of your flat.",
    },
    topics: {
      title: "Sections",
      description: "Plumbing, electrics, windows, cleaning and other home jobs, step by step.",
    },
    renovation: {
      title: "Flat renovation, step by step",
      description: "17 stages from the budget to the final clean. Tick what's done and we'll suggest what's next.",
    },
    calculator: {
      title: "Materials calculator",
      description:
        "Enter the room's size and we'll work out paint, wallpaper, plaster, tiles and laminate with a margin.",
    },
    materials: {
      title: "Which material to choose",
      description:
        "Paint, primer, adhesive, grout, laminate and more: the kinds, what each is for and what to check on the label.",
    },
    planner: {
      title: "Furniture planner",
      description:
        "Upload your floor plan, trace the rooms, mark doors and windows, and the site suggests where furniture can go. You can move and turn every piece, then see the flat in 3D.",
    },
    topic: (name) => ({ title: name, description: `${name}: short step-by-step guides for the home.` }),
  },
  kk: {
    site: "life advice — үйдегі істер өз қолыңызбен",
    home: {
      title: "life advice — үйдегі істер өз қолыңызбен",
      description:
        "Үйге арналған қадамдық нұсқаулықтар, сметасы бар жөндеу жоспары және пәтеріңіздің 3D моделі бар жиһаз жоспарлағыш.",
    },
    topics: {
      title: "Бөлімдер",
      description: "Сантехника, электрика, терезелер, тазалау және басқа үй істері — қадам бойынша.",
    },
    renovation: {
      title: "Пәтер жөндеу қадам бойынша",
      description: "Сметадан тазалауға дейін 17 кезең. Не істелгенін белгілеңіз — әрі қарай не керегін айтамыз.",
    },
    calculator: {
      title: "Материал калькуляторы",
      description: "Бөлменің өлшемін енгізіңіз — бояу, тұсқағаз, сылақ, плитка мен ламинатты қорымен есептейміз.",
    },
    materials: {
      title: "Қай материалды таңдау керек",
      description:
        "Бояу, грунтовка, желім, затирка, ламинат және басқа материалдар: қандай түрлері бар, әрқайсысы не үшін және затбелгіде не қарау керек.",
    },
    planner: {
      title: "Жиһаз жоспарлағыш",
      description:
        "Пәтер жоспарын жүктеңіз, бөлмелерді сызып, есіктер мен терезелерді белгілеңіз — сайт жиһазды қалай қоюға болатынын ұсынады. Жиһазды жылжытып, бұруға, содан кейін пәтерді 3D түрінде көруге болады.",
    },
    topic: (name) => ({ title: name, description: `${name}: үйге арналған қысқа қадамдық нұсқаулықтар.` }),
  },
  uk: {
    site: "life advice — як зробити вдома власноруч",
    home: {
      title: "life advice — як зробити вдома власноруч",
      description:
        "Покрокові інструкції для дому, план ремонту з кошторисом і планувальник меблів із 3D-моделлю вашої квартири.",
    },
    topics: {
      title: "Розділи",
      description: "Сантехніка, електрика, вікна, прибирання та інші домашні справи — крок за кроком.",
    },
    renovation: {
      title: "Ремонт квартири крок за кроком",
      description: "17 етапів від кошторису до прибирання. Позначте, що вже зроблено, — підкажемо, що далі.",
    },
    calculator: {
      title: "Калькулятор матеріалів",
      description: "Введіть розміри кімнати — порахуємо фарбу, шпалери, штукатурку, плитку й ламінат із запасом.",
    },
    materials: {
      title: "Який матеріал обрати",
      description:
        "Фарба, ґрунтовка, клей, затирка, ламінат та інші матеріали: які бувають, для чого кожен і що дивитися на етикетці.",
    },
    planner: {
      title: "Планувальник меблів",
      description:
        "Завантажте планування квартири, обведіть кімнати, позначте двері й вікна — сайт запропонує, як розставити меблі. Меблі можна пересувати й повертати, а потім подивитися квартиру в 3D.",
    },
    topic: (name) => ({ title: name, description: `${name}: короткі покрокові інструкції для дому.` }),
  },
};

/** Open Graph wants a region with the language */
const OG_LOCALE: Record<Locale, string> = { ru: "ru_RU", en: "en_US", kk: "kk_KZ", uk: "uk_UA" };

const isLocale = (v: unknown): v is Locale => (LOCALES as readonly unknown[]).includes(v);

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Messengers cut long texts anyway; a whole word and "…" reads better than a cut word. */
function clip(s: string, max = 200): string {
  const one = s.replace(/\s+/g, " ").trim();
  if (one.length <= max) return one;
  const cut = one.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)) + "…";
}

/**
 * The site's own address, for absolute links (Open Graph needs them).
 * PUBLIC_URL when set; otherwise from the request, which works behind a quick tunnel whose
 * address changes. The host only goes into this page's links, escaped, so a forged one fools
 * no one but the sender.
 */
function origin(req: FastifyRequest): string {
  const fixed = process.env.PUBLIC_URL?.replace(/\/+$/, "");
  if (fixed) return fixed;
  const proto = String(req.headers["x-og-proto"] ?? "")
    .split(",")[0]
    .trim();
  const host = String(req.headers.host ?? "").trim();
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return "";
  return `${proto === "https" ? "https" : "http"}://${host}`;
}

/** The language: ?lang= in the shared link (the site adds it), else the bot's Accept-Language, else Russian. */
function langOf(query: URLSearchParams, acceptLanguage: string | undefined): Locale {
  const asked = query.get("lang");
  if (isLocale(asked)) return asked;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const base = part.split(";")[0].trim().toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

type Preview = Page & { image?: string; type?: "website" | "article" };

async function previewFor(path: string, lang: Locale, texts: Texts): Promise<Preview> {
  const parts = path.split("/").filter(Boolean);
  const [first, second] = parts;
  if (parts.length === 0) return texts.home;

  if (first === "guides" && parts.length === 2) {
    const id = positiveInt(second);
    if (!id) return texts.home;
    const g = await prisma.guide.findUnique({
      where: { id, hidden: false },
      select: {
        translations: {
          where: { locale: { in: [lang, DEFAULT_LOCALE] } },
          select: { locale: true, title: true, summary: true },
        },
        images: { select: { id: true }, orderBy: { step: "asc" }, take: 1 },
      },
    });
    const t =
      g?.translations.find((r) => r.locale === lang) ?? g?.translations.find((r) => r.locale === DEFAULT_LOCALE);
    if (!g || !t) return texts.home;
    return {
      title: t.title,
      description: t.summary,
      image: g.images[0] ? `/api/images/${g.images[0].id}` : undefined,
      type: "article",
    };
  }

  if (first === "topics" && parts.length === 1) return texts.topics;
  if (first === "topics" && second === "renovation" && parts.length === 2) return texts.renovation;
  if (first === "topics" && parts.length === 2 && isSlug(second)) {
    const c = await prisma.category.findUnique({
      where: { slug: second },
      select: {
        translations: { where: { locale: { in: [lang, DEFAULT_LOCALE] } }, select: { locale: true, name: true } },
      },
    });
    const name = c?.translations.find((r) => r.locale === lang)?.name ?? c?.translations[0]?.name;
    return name ? texts.topic(name) : texts.topics;
  }

  if (first === "calculator" && parts.length === 1) return texts.calculator;
  if (first === "materials" && parts.length <= 2) return texts.materials;
  if (first === "planner" && parts.length === 1) return texts.planner;
  return texts.home;
}

export async function ogRoutes(app: FastifyInstance) {
  app.get("/api/og", async (req, reply) => {
    const raw = String(req.headers["x-og-path"] ?? "/").slice(0, 500);
    let url: URL;
    try {
      url = new URL(raw, "http://x");
    } catch {
      url = new URL("/", "http://x");
    }
    const lang = langOf(url.searchParams, req.headers["accept-language"]);
    const texts = TEXTS[lang];
    const page = await previewFor(url.pathname, lang, texts);
    const site = origin(req);
    const isHome = page === texts.home;
    const title = isHome ? page.title : `${page.title} — life advice`;
    const description = clip(page.description);
    const image = site + (page.image ?? "/og.png");
    const pageUrl = site + url.pathname + url.search;

    const meta = (attr: "property" | "name", key: string, value: string) =>
      `<meta ${attr}="${key}" content="${escape(value)}">`;
    const tags = [
      `<title>${escape(title)}</title>`,
      meta("name", "description", description),
      meta("property", "og:type", page.type ?? "website"),
      meta("property", "og:site_name", "life advice"),
      meta("property", "og:locale", OG_LOCALE[lang]),
      meta("property", "og:title", title),
      meta("property", "og:description", description),
      meta("property", "og:url", pageUrl),
      meta("property", "og:image", image),
      ...(page.image ? [] : [meta("property", "og:image:width", "1200"), meta("property", "og:image:height", "630")]),
      meta("property", "og:image:alt", title),
      meta("name", "twitter:card", "summary_large_image"),
      meta("name", "twitter:title", title),
      meta("name", "twitter:description", description),
      meta("name", "twitter:image", image),
    ];
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
${tags.join("\n")}
</head>
<body>
<h1>${escape(title)}</h1>
<p>${escape(description)}</p>
<p><a href="${escape(pageUrl)}">${escape(texts.site)}</a></p>
</body>
</html>
`;
    return reply
      .header("Content-Type", "text/html; charset=utf-8")
      .header("Cache-Control", "public, max-age=600")
      .header("Vary", "Accept-Language")
      .send(html);
  });
}
