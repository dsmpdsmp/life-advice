import { useI18n, type Lang } from "./i18n";
import type { Region, Unit } from "./prices";

/** Texts for prices: the region switch, prices in the reference, the estimate and the admin page. */
type PricesDict = {
  region: string;
  regions: Record<Region, string>;
  units: Record<Unit, string>;
  converted: (from: string) => string;
  priceNote: string;
  estimate: string;
  estimateIntro: string;
  inEstimate: string;
  total: string;
  noPrice: string;
  nothingChosen: string;
  estimateNote: string;

  // Admin
  tab: string;
  adminIntro: string;
  rates: string;
  perUsd: string;
  min: string;
  max: string;
  source: string;
  save: string;
  saved: string;
  clear: string;
  clearConfirm: string;
  checked: (date: string) => string;
  noOwnPrice: string;
  errors: { min: string; max: string; source: string; rate: string; other: string };
};

const dicts: Record<Lang, PricesDict> = {
  ru: {
    region: "Цены для",
    regions: { UA: "Украина", KZ: "Казахстан", RU: "Россия" },
    units: {
      l: "за л",
      kg: "за кг",
      m2: "за м²",
      m2roll: "за м² рулона",
      sheet: "за лист 2,5 × 1,2 м",
      m: "за м",
      pcs: "за шт.",
      tube: "за тюбик 280 мл",
      can: "за баллон 750 мл",
      pack: "за 100 шт.",
    },
    converted: (from) => `пересчитано по курсу из цен: ${from}`,
    priceNote:
      "Цены ориентировочные: от самого дешёвого до самого дорогого предложения в магазинах на дату проверки. В вашем городе и в конкретный день цена может отличаться.",
    estimate: "Смета",
    estimateIntro: "Отметьте материалы, которые будете покупать, — здесь появится примерная сумма.",
    inEstimate: "В смете",
    total: "Итого примерно",
    noPrice: "цены пока нет",
    nothingChosen: "Ничего не отмечено",
    estimateNote:
      "Считается по количеству к покупке (целые мешки, рулоны, упаковки) и ценам из справочника материалов. Работа, доставка и инструмент не входят.",
    tab: "Цены",
    adminIntro:
      "Цена указывается за единицу из справочника, в валюте региона. Если цены нет, на сайте показывается пересчёт из другого региона по курсу.",
    rates: "Курсы для пересчёта",
    perUsd: "за 1 $",
    min: "От",
    max: "До",
    source: "Источник",
    save: "Сохранить",
    saved: "Сохранено",
    clear: "Очистить",
    clearConfirm: "Удалить цену? На сайте будет показан пересчёт из другого региона.",
    checked: (date) => `проверено ${date}`,
    noOwnPrice: "нет цены — показывается пересчёт",
    errors: {
      min: "Укажите цену больше нуля",
      max: "«До» должно быть не меньше «От»",
      source: "Укажите, откуда цена",
      rate: "Укажите курс больше нуля",
      other: "Не удалось сохранить",
    },
  },
  en: {
    region: "Prices for",
    regions: { UA: "Ukraine", KZ: "Kazakhstan", RU: "Russia" },
    units: {
      l: "per l",
      kg: "per kg",
      m2: "per m²",
      m2roll: "per m² of roll",
      sheet: "per 2.5 × 1.2 m sheet",
      m: "per m",
      pcs: "each",
      tube: "per 280 ml tube",
      can: "per 750 ml can",
      pack: "per 100",
    },
    converted: (from) => `converted at the exchange rate from prices in ${from}`,
    priceNote:
      "Prices are a guide: from the cheapest to the dearest offer in stores on the date checked. In your town and on a given day the price may differ.",
    estimate: "Estimate",
    estimateIntro: "Tick the materials you'll buy and a rough total appears here.",
    inEstimate: "In the estimate",
    total: "Total, roughly",
    noPrice: "no price yet",
    nothingChosen: "Nothing ticked",
    estimateNote:
      "Based on the amount to buy (whole bags, rolls, packs) and the prices in the materials guide. Labour, delivery and tools are not included.",
    tab: "Prices",
    adminIntro:
      "A price is per unit from the materials guide, in the region's currency. Without one, the site shows a price converted from another region.",
    rates: "Exchange rates for converting",
    perUsd: "per $1",
    min: "From",
    max: "To",
    source: "Source",
    save: "Save",
    saved: "Saved",
    clear: "Clear",
    clearConfirm: "Remove this price? The site will show one converted from another region.",
    checked: (date) => `checked ${date}`,
    noOwnPrice: "no price — a converted one is shown",
    errors: {
      min: "Enter a price above zero",
      max: "“To” must not be less than “From”",
      source: "Say where the price is from",
      rate: "Enter a rate above zero",
      other: "Couldn't save",
    },
  },
  kk: {
    region: "Бағалар:",
    regions: { UA: "Украина", KZ: "Қазақстан", RU: "Ресей" },
    units: {
      l: "1 л үшін",
      kg: "1 кг үшін",
      m2: "1 м² үшін",
      m2roll: "орамның 1 м² үшін",
      sheet: "2,5 × 1,2 м парақ үшін",
      m: "1 м үшін",
      pcs: "1 дана үшін",
      tube: "280 мл түтік үшін",
      can: "750 мл баллон үшін",
      pack: "100 дана үшін",
    },
    converted: (from) => `бағам бойынша қайта есептелді, баға көзі: ${from}`,
    priceNote:
      "Бағалар шамамен: тексерілген күнгі дүкендердегі ең арзан ұсыныстан ең қымбатына дейін. Сіздің қалаңызда және нақты күні баға басқаша болуы мүмкін.",
    estimate: "Смета",
    estimateIntro: "Сатып алатын материалдарды белгілеңіз — мұнда шамамен сома шығады.",
    inEstimate: "Сметада",
    total: "Барлығы шамамен",
    noPrice: "әзірге баға жоқ",
    nothingChosen: "Ештеңе белгіленбеген",
    estimateNote:
      "Сатып алынатын мөлшер (бүтін қаптар, орамдар, қаптамалар) және материалдар анықтамалығындағы бағалар бойынша есептеледі. Жұмыс, жеткізу және құрал кірмейді.",
    tab: "Бағалар",
    adminIntro:
      "Баға анықтамалықтағы бірлік үшін, аймақ валютасында көрсетіледі. Баға болмаса, сайт басқа аймақтан бағам бойынша қайта есептеп көрсетеді.",
    rates: "Қайта есептеу бағамдары",
    perUsd: "1 $ үшін",
    min: "Бастап",
    max: "Дейін",
    source: "Дереккөз",
    save: "Сақтау",
    saved: "Сақталды",
    clear: "Тазарту",
    clearConfirm: "Бағаны жою керек пе? Сайт басқа аймақтан қайта есептелген бағаны көрсетеді.",
    checked: (date) => `тексерілді: ${date}`,
    noOwnPrice: "баға жоқ — қайта есептелгені көрсетіледі",
    errors: {
      min: "Нөлден үлкен баға енгізіңіз",
      max: "«Дейін» мәні «Бастап» мәнінен кем болмауы керек",
      source: "Баға қайдан алынғанын көрсетіңіз",
      rate: "Нөлден үлкен бағам енгізіңіз",
      other: "Сақтау мүмкін болмады",
    },
  },
  uk: {
    region: "Ціни для",
    regions: { UA: "Україна", KZ: "Казахстан", RU: "Росія" },
    units: {
      l: "за л",
      kg: "за кг",
      m2: "за м²",
      m2roll: "за м² рулону",
      sheet: "за аркуш 2,5 × 1,2 м",
      m: "за м",
      pcs: "за шт.",
      tube: "за тюбик 280 мл",
      can: "за балон 750 мл",
      pack: "за 100 шт.",
    },
    converted: (from) => `перераховано за курсом із цін: ${from}`,
    priceNote:
      "Ціни орієнтовні: від найдешевшої до найдорожчої пропозиції в магазинах на дату перевірки. У вашому місті й конкретного дня ціна може відрізнятися.",
    estimate: "Кошторис",
    estimateIntro: "Позначте матеріали, які купуватимете, — тут з’явиться приблизна сума.",
    inEstimate: "У кошторисі",
    total: "Разом приблизно",
    noPrice: "ціни поки немає",
    nothingChosen: "Нічого не позначено",
    estimateNote:
      "Рахується за кількістю до купівлі (цілі мішки, рулони, упаковки) і цінами з довідника матеріалів. Робота, доставка й інструмент не входять.",
    tab: "Ціни",
    adminIntro:
      "Ціну вказують за одиницю з довідника, у валюті регіону. Якщо ціни немає, сайт показує перерахунок з іншого регіону за курсом.",
    rates: "Курси для перерахунку",
    perUsd: "за 1 $",
    min: "Від",
    max: "До",
    source: "Джерело",
    save: "Зберегти",
    saved: "Збережено",
    clear: "Очистити",
    clearConfirm: "Видалити ціну? На сайті буде показано перерахунок з іншого регіону.",
    checked: (date) => `перевірено ${date}`,
    noOwnPrice: "ціни немає — показується перерахунок",
    errors: {
      min: "Вкажіть ціну, більшу за нуль",
      max: "«До» має бути не менше за «Від»",
      source: "Вкажіть, звідки ціна",
      rate: "Вкажіть курс, більший за нуль",
      other: "Не вдалося зберегти",
    },
  },
};

export function usePricesT() {
  const { lang } = useI18n();
  return dicts[lang];
}
