import { useI18n, type Lang } from "./i18n";
import type { MaterialGroup } from "./materials";

/** Texts around the materials reference (the advice itself lives in src/materials). */
type MaterialsDict = {
  title: string;
  intro: string;
  groups: Record<MaterialGroup, string>;
  kinds: string;
  note: string;
  tips: string;
  toCalc: string;
  guides: string;
  all: string;
  homeTitle: string;
  homeNote: string;
  inSearch: string;
  whichOne: string;
  forGuide: string;
  label: string;
};

const dicts: Record<Lang, MaterialsDict> = {
  ru: {
    title: "Какой материал выбрать",
    intro:
      "Краска, грунтовка, клей, затирка, ламинат и другие материалы: какие бывают, для чего каждый и что смотреть на этикетке.",
    groups: { walls: "Стены и потолок", floor: "Пол", tile: "Плитка, ванная и швы", install: "Электрика и крепёж" },
    kinds: "Какие бывают",
    note: "Учтите:",
    tips: "Как выбрать",
    toCalc: "Посчитать количество в калькуляторе",
    guides: "Инструкции, где это пригодится",
    all: "Все материалы",
    homeTitle: "Какой материал выбрать",
    homeNote: "Краска, клей, затирка, ламинат: какие бывают и что для чего",
    inSearch: "В справочнике материалов",
    whichOne: "Какую выбрать?",
    forGuide: "Какие материалы выбрать",
    label: "Советы общие: расход, сроки и совместимость сверяйте с упаковкой выбранного материала.",
  },
  en: {
    title: "Which material to choose",
    intro: "Paint, primer, adhesive, grout, laminate and more: the kinds, what each is for and what to check on the label.",
    groups: { walls: "Walls and ceiling", floor: "Floor", tile: "Tiles, bathroom and joints", install: "Electrics and fixings" },
    kinds: "Kinds",
    note: "Keep in mind:",
    tips: "How to choose",
    toCalc: "Work out the amount in the calculator",
    guides: "Guides where it's used",
    all: "All materials",
    homeTitle: "Which material to choose",
    homeNote: "Paint, adhesive, grout, laminate: the kinds and what each is for",
    inSearch: "In the materials guide",
    whichOne: "Which one?",
    forGuide: "Which materials to choose",
    label: "General advice: check coverage, drying times and compatibility on the pack of the product you buy.",
  },
  kk: {
    title: "Қай материалды таңдау керек",
    intro: "Бояу, грунтовка, желім, затирка, ламинат және басқа материалдар: қандай түрлері бар, әрқайсысы не үшін және затбелгіде не қарау керек.",
    groups: { walls: "Қабырға мен төбе", floor: "Еден", tile: "Плитка, ванна және жіктер", install: "Электрика және бекіткіштер" },
    kinds: "Түрлері",
    note: "Ескеріңіз:",
    tips: "Қалай таңдау керек",
    toCalc: "Мөлшерін калькуляторда есептеу",
    guides: "Пайдаланылатын нұсқаулықтар",
    all: "Барлық материалдар",
    homeTitle: "Қай материалды таңдау керек",
    homeNote: "Бояу, желім, затирка, ламинат: қандай түрлері бар және не үшін",
    inSearch: "Материалдар анықтамалығында",
    whichOne: "Қайсысын таңдау?",
    forGuide: "Қай материалдарды таңдау керек",
    label: "Кеңестер жалпы: шығынды, мерзімді және үйлесімділікті таңдаған материалдың қаптамасынан тексеріңіз.",
  },
  uk: {
    title: "Який матеріал обрати",
    intro: "Фарба, ґрунтовка, клей, затирка, ламінат та інші матеріали: які бувають, для чого кожен і що дивитися на етикетці.",
    groups: { walls: "Стіни й стеля", floor: "Підлога", tile: "Плитка, ванна й шви", install: "Електрика й кріплення" },
    kinds: "Які бувають",
    note: "Зважте:",
    tips: "Як обрати",
    toCalc: "Порахувати кількість у калькуляторі",
    guides: "Інструкції, де це знадобиться",
    all: "Усі матеріали",
    homeTitle: "Який матеріал обрати",
    homeNote: "Фарба, клей, затирка, ламінат: які бувають і що для чого",
    inSearch: "У довіднику матеріалів",
    whichOne: "Яку обрати?",
    forGuide: "Які матеріали обрати",
    label: "Поради загальні: витрату, строки й сумісність звіряйте з упаковкою обраного матеріалу.",
  },
};

export function useMaterialsT() {
  const { lang } = useI18n();
  return dicts[lang];
}
