import { useI18n, type Lang } from "./i18n";
import type { Phase } from "./renovation";

/** Texts for the flat renovation planner (/topics/renovation) and its stage pages. */
type RenovationDict = {
  title: string;
  intro: string;
  startTitle: string;
  fromScratch: string;
  fromScratchNote: string;
  hasProgress: string;
  hasProgressNote: string;
  resume: (done: number, total: number) => string;
  resumeNote: string;
  phases: Record<Phase, string>;
  stage: (n: number) => string;
  stageOf: (n: number, total: number) => string;
  markTitle: string;
  markHint: string;
  marked: (n: number, total: number) => string;
  showNext: string;
  planTitle: string;
  doneOf: (done: number, total: number) => string;
  nextStage: string;
  parallel: string;
  parallelNote: string;
  openGuide: string;
  allDone: string;
  allDoneNote: string;
  fullPlan: string;
  statusDone: string;
  statusNow: string;
  editMarks: string;
  restart: string;
  back: string;
  storedNote: string;
  storedNoteAccount: string;
  stageDone: string;
  stageMarked: string;
  unmark: string;
  whatNext: string;
  prevStage: string;
  nextStageLink: string;
  planLink: string;
  homeTitle: string;
  homeNote: string;
  homeCta: string;
  moreInSection: string;
};

const dicts: Record<Lang, RenovationDict> = {
  ru: {
    title: "Ремонт квартиры",
    intro: "Весь ремонт по шагам: от плана и сметы до уборки. Этапы идут в том порядке, в котором их делают.",
    startTitle: "С чего начинаете?",
    fromScratch: "С самого начала",
    fromScratchNote: "Покажем весь план и первый этап.",
    hasProgress: "Часть уже сделана",
    hasProgressNote: "Отметьте готовые этапы — подскажем, что делать дальше.",
    resume: (d, t) => `Продолжить: готово ${d} из ${t}`,
    resumeNote: "Вернуться к вашему плану.",
    phases: { prep: "Подготовка", rough: "Черновые работы", finish: "Отделка", final: "Финиш" },
    stage: (n) => `Этап ${n}`,
    stageOf: (n, t) => `Этап ${n} из ${t}`,
    markTitle: "Что уже сделано?",
    markHint: "Отметьте этапы, которые уже позади. Этапы, без которых отмеченный невозможен, отметятся сами.",
    marked: (n, t) => `Отмечено ${n} из ${t}`,
    showNext: "Что делать дальше",
    planTitle: "Ваш ремонт",
    doneOf: (d, t) => `Готово ${d} из ${t}`,
    nextStage: "Следующий этап",
    parallel: "Можно делать параллельно",
    parallelNote: "Эти этапы не зависят друг от друга — порядок выбирайте сами.",
    openGuide: "Открыть инструкцию",
    allDone: "Ремонт завершён",
    allDoneNote: "Все этапы отмечены. Осталось расставить вещи и наслаждаться результатом.",
    fullPlan: "Весь план",
    statusDone: "готово",
    statusNow: "сейчас",
    editMarks: "Изменить отметки",
    restart: "Начать сначала",
    back: "Назад",
    storedNote: "Отметки сохраняются в этом браузере.",
    storedNoteAccount: "Отметки сохраняются в аккаунте и видны на всех ваших устройствах.",
    stageDone: "Этап выполнен — что дальше?",
    stageMarked: "Этап отмечен как выполненный",
    unmark: "Снять отметку",
    whatNext: "Что дальше",
    prevStage: "Предыдущий этап",
    nextStageLink: "Следующий этап",
    planLink: "Весь план ремонта",
    homeTitle: "Ремонт квартиры по шагам",
    homeNote: "17 этапов от сметы до уборки. Отметьте, что уже сделано, — подскажем, что дальше.",
    homeCta: "Открыть план",
    moreInSection: "Ещё в разделе",
  },
  en: {
    title: "Flat renovation",
    intro: "The whole renovation step by step, from the plan and budget to the final clean. Stages come in the order the work is done.",
    startTitle: "Where are you starting from?",
    fromScratch: "From the very beginning",
    fromScratchNote: "See the whole plan and the first stage.",
    hasProgress: "Some of it is done",
    hasProgressNote: "Tick the finished stages and we'll suggest what's next.",
    resume: (d, t) => `Continue: ${d} of ${t} done`,
    resumeNote: "Back to your plan.",
    phases: { prep: "Preparation", rough: "First fix", finish: "Finishing", final: "Final touches" },
    stage: (n) => `Stage ${n}`,
    stageOf: (n, t) => `Stage ${n} of ${t}`,
    markTitle: "What's done already?",
    markHint: "Tick the stages that are behind you. Stages the ticked one can't happen without are ticked automatically.",
    marked: (n, t) => `${n} of ${t} ticked`,
    showNext: "What to do next",
    planTitle: "Your renovation",
    doneOf: (d, t) => `${d} of ${t} done`,
    nextStage: "Next stage",
    parallel: "Can be done in parallel",
    parallelNote: "These stages don't depend on each other — pick the order yourself.",
    openGuide: "Open the guide",
    allDone: "Renovation complete",
    allDoneNote: "Every stage is ticked. All that's left is to move in and enjoy it.",
    fullPlan: "The whole plan",
    statusDone: "done",
    statusNow: "now",
    editMarks: "Change ticks",
    restart: "Start over",
    back: "Back",
    storedNote: "Ticks are saved in this browser.",
    storedNoteAccount: "Ticks are saved to your account and show on all your devices.",
    stageDone: "Stage done — what's next?",
    stageMarked: "Stage marked as done",
    unmark: "Untick",
    whatNext: "What's next",
    prevStage: "Previous stage",
    nextStageLink: "Next stage",
    planLink: "The whole renovation plan",
    homeTitle: "Flat renovation, step by step",
    homeNote: "17 stages from the budget to the final clean. Tick what's done and we'll suggest what's next.",
    homeCta: "Open the plan",
    moreInSection: "More in this section",
  },
  kk: {
    title: "Пәтер жөндеу",
    intro: "Бүкіл жөндеу қадам бойынша: жоспар мен сметадан тазалауға дейін. Кезеңдер жұмыс істелетін ретпен берілген.",
    startTitle: "Неден бастайсыз?",
    fromScratch: "Ең басынан",
    fromScratchNote: "Бүкіл жоспар мен бірінші кезеңді көрсетеміз.",
    hasProgress: "Бір бөлігі істелді",
    hasProgressNote: "Біткен кезеңдерді белгілеңіз — әрі қарай не істеу керегін айтамыз.",
    resume: (d, t) => `Жалғастыру: ${t} кезеңнің ${d} дайын`,
    resumeNote: "Жоспарыңызға оралу.",
    phases: { prep: "Дайындық", rough: "Қара жұмыстар", finish: "Әрлеу", final: "Соңғы жұмыстар" },
    stage: (n) => `${n}-кезең`,
    stageOf: (n, t) => `${t} кезеңнің ${n}-і`,
    markTitle: "Не істеліп қойды?",
    markHint: "Артта қалған кезеңдерді белгілеңіз. Белгіленген кезеңге қажет алдыңғы кезеңдер өздігінен белгіленеді.",
    marked: (n, t) => `${t} кезеңнің ${n} белгіленді`,
    showNext: "Әрі қарай не істеу керек",
    planTitle: "Сіздің жөндеуіңіз",
    doneOf: (d, t) => `${t} кезеңнің ${d} дайын`,
    nextStage: "Келесі кезең",
    parallel: "Қатар істеуге болады",
    parallelNote: "Бұл кезеңдер бір-біріне тәуелді емес — ретін өзіңіз таңдаңыз.",
    openGuide: "Нұсқаулықты ашу",
    allDone: "Жөндеу аяқталды",
    allDoneNote: "Барлық кезең белгіленді. Заттарды орналастырып, нәтижені тамашалау ғана қалды.",
    fullPlan: "Бүкіл жоспар",
    statusDone: "дайын",
    statusNow: "қазір",
    editMarks: "Белгілерді өзгерту",
    restart: "Басынан бастау",
    back: "Артқа",
    storedNote: "Белгілер осы браузерде сақталады.",
    storedNoteAccount: "Белгілер аккаунтта сақталып, барлық құрылғыңызда көрінеді.",
    stageDone: "Кезең бітті — әрі қарай не?",
    stageMarked: "Кезең орындалды деп белгіленді",
    unmark: "Белгіні алу",
    whatNext: "Әрі қарай",
    prevStage: "Алдыңғы кезең",
    nextStageLink: "Келесі кезең",
    planLink: "Бүкіл жөндеу жоспары",
    homeTitle: "Пәтер жөндеу қадам бойынша",
    homeNote: "Сметадан тазалауға дейін 17 кезең. Не істелгенін белгілеңіз — әрі қарай не керегін айтамыз.",
    homeCta: "Жоспарды ашу",
    moreInSection: "Бөлімде тағы бар",
  },
  uk: {
    title: "Ремонт квартири",
    intro: "Весь ремонт крок за кроком: від плану й кошторису до прибирання. Етапи йдуть у тому порядку, у якому їх роблять.",
    startTitle: "З чого починаєте?",
    fromScratch: "Із самого початку",
    fromScratchNote: "Покажемо весь план і перший етап.",
    hasProgress: "Частину вже зроблено",
    hasProgressNote: "Позначте готові етапи — підкажемо, що робити далі.",
    resume: (d, t) => `Продовжити: готово ${d} з ${t}`,
    resumeNote: "Повернутися до вашого плану.",
    phases: { prep: "Підготовка", rough: "Чорнові роботи", finish: "Оздоблення", final: "Фініш" },
    stage: (n) => `Етап ${n}`,
    stageOf: (n, t) => `Етап ${n} з ${t}`,
    markTitle: "Що вже зроблено?",
    markHint: "Позначте етапи, які вже позаду. Етапи, без яких позначений неможливий, позначаться самі.",
    marked: (n, t) => `Позначено ${n} з ${t}`,
    showNext: "Що робити далі",
    planTitle: "Ваш ремонт",
    doneOf: (d, t) => `Готово ${d} з ${t}`,
    nextStage: "Наступний етап",
    parallel: "Можна робити паралельно",
    parallelNote: "Ці етапи не залежать один від одного — порядок обирайте самі.",
    openGuide: "Відкрити інструкцію",
    allDone: "Ремонт завершено",
    allDoneNote: "Усі етапи позначено. Лишилося розставити речі й насолоджуватися результатом.",
    fullPlan: "Весь план",
    statusDone: "готово",
    statusNow: "зараз",
    editMarks: "Змінити позначки",
    restart: "Почати спочатку",
    back: "Назад",
    storedNote: "Позначки зберігаються в цьому браузері.",
    storedNoteAccount: "Позначки зберігаються в акаунті й видні на всіх ваших пристроях.",
    stageDone: "Етап виконано — що далі?",
    stageMarked: "Етап позначено як виконаний",
    unmark: "Зняти позначку",
    whatNext: "Що далі",
    prevStage: "Попередній етап",
    nextStageLink: "Наступний етап",
    planLink: "Весь план ремонту",
    homeTitle: "Ремонт квартири крок за кроком",
    homeNote: "17 етапів від кошторису до прибирання. Позначте, що вже зроблено, — підкажемо, що далі.",
    homeCta: "Відкрити план",
    moreInSection: "Ще в розділі",
  },
};

export function useRenovationT() {
  const { lang } = useI18n();
  return dicts[lang];
}
