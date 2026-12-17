import { useI18n, type Lang } from "./i18n";
import { ApiError } from "./api";

/** Texts for sign-in and the account pages. Kept apart from the main dictionary to stay readable. */
type AccountDict = {
  navLogin: string;
  navAccount: string;

  loginTitle: string;
  loginField: string;
  loginHint: string;
  password: string;
  passwordHint: string;
  showPassword: string;
  hidePassword: string;
  show: string;
  hide: string;
  loginSubmit: string;
  forgot: string;
  noAccount: string;
  toRegister: string;

  registerTitle: string;
  registerNote: string;
  nameField: string;
  optional: string;
  registerSubmit: string;
  haveAccount: string;
  toLogin: string;

  verifyTitle: string;
  verifySent: (to: string) => string;
  codeField: string;
  verifySubmit: string;
  resend: string;
  resendIn: (s: number) => string;
  later: string;
  verifiedDone: string;

  forgotTitle: string;
  forgotNote: string;
  forgotSend: string;
  forgotSentTo: (to: string) => string;
  newPassword: string;
  forgotSubmit: string;
  otherLogin: string;

  accountTitle: string;
  accountId: (id: number) => string;
  profile: string;
  save: string;
  savedOk: string;
  contacts: string;
  email: string;
  phone: string;
  verified: string;
  notVerified: string;
  confirm: string;
  change: string;
  add: string;
  remove: string;
  cancel: string;
  newEmail: string;
  newPhone: string;
  sendCode: string;
  codeSentTo: (to: string) => string;
  changePassword: string;
  currentPassword: string;
  passwordChanged: string;
  languageNote: string;
  inProgress: string;
  inProgressEmpty: string;
  stepsDone: (done: number, total: number) => string;
  logout: string;
  deleteTitle: string;
  deleteNote: string;
  deleteSubmit: string;

  accountMenu: string;
  back: string;
  contactsMenu: string;
  nameEmpty: string;

  savedSynced: string;
  savedSignIn: string;
  verifyBanner: string;
  verifyBannerLink: string;

  errors: Record<string, string>;
  tooSoon: (s: number) => string;
};

const dicts: Record<Lang, AccountDict> = {
  ru: {
    navLogin: "Войти",
    navAccount: "Аккаунт",

    loginTitle: "Вход",
    loginField: "Почта или телефон",
    loginHint: "Например: name@mail.kz или +7 701 123 45 67",
    password: "Пароль",
    passwordHint: "Не меньше 8 символов",
    showPassword: "Показать пароль",
    hidePassword: "Скрыть пароль",
    show: "Показать",
    hide: "Скрыть",
    loginSubmit: "Войти",
    forgot: "Забыли пароль?",
    noAccount: "Нет аккаунта?",
    toRegister: "Зарегистрироваться",

    registerTitle: "Регистрация",
    registerNote: "Сохранённые инструкции и отмеченные шаги будут доступны на всех ваших устройствах.",
    nameField: "Имя",
    optional: "необязательно",
    registerSubmit: "Создать аккаунт",
    haveAccount: "Уже есть аккаунт?",
    toLogin: "Войти",

    verifyTitle: "Подтвердите контакт",
    verifySent: (to) => `Мы отправили 6-значный код на ${to}.`,
    codeField: "Код",
    verifySubmit: "Подтвердить",
    resend: "Отправить код ещё раз",
    resendIn: (s) => `Отправить ещё раз через ${s} с`,
    later: "Подтвердить позже",
    verifiedDone: "Контакт подтверждён",

    forgotTitle: "Восстановление пароля",
    forgotNote: "Укажите почту или телефон аккаунта, и мы пришлём код.",
    forgotSend: "Получить код",
    forgotSentTo: (to) => `Если аккаунт с ${to} существует, мы отправили на него код.`,
    newPassword: "Новый пароль",
    forgotSubmit: "Сменить пароль и войти",
    otherLogin: "Указать другой контакт",

    accountTitle: "Аккаунт",
    accountId: (id) => `ID ${id}`,
    profile: "Профиль",
    save: "Сохранить",
    savedOk: "Сохранено",
    contacts: "Вход",
    email: "Почта",
    phone: "Телефон",
    verified: "подтверждено",
    notVerified: "не подтверждено",
    confirm: "Подтвердить",
    change: "Изменить",
    add: "Добавить",
    remove: "Удалить",
    cancel: "Отмена",
    newEmail: "Новая почта",
    newPhone: "Новый телефон",
    sendCode: "Отправить код",
    codeSentTo: (to) => `Код отправлен на ${to}.`,
    changePassword: "Сменить пароль",
    currentPassword: "Текущий пароль",
    passwordChanged: "Пароль изменён. На других устройствах нужно войти заново.",
    languageNote: "Язык писем и SMS совпадает с языком сайта.",
    inProgress: "Начатые инструкции",
    inProgressEmpty: "Отметьте шаги в любой инструкции, и она появится здесь.",
    stepsDone: (d, t) => `${d} из ${t} шагов`,
    logout: "Выйти",
    deleteTitle: "Удалить аккаунт",
    deleteNote: "Профиль, сохранённые и прогресс удалятся навсегда. Введите пароль для подтверждения.",
    deleteSubmit: "Удалить навсегда",

    accountMenu: "Меню аккаунта",
    back: "Назад",
    contactsMenu: "Почта и телефон",
    nameEmpty: "Имя не указано",

    savedSynced: "Синхронизируются с аккаунтом.",
    savedSignIn: "Войдите, чтобы они были на всех устройствах.",
    verifyBanner: "Контакт не подтверждён: без него не получится восстановить пароль.",
    verifyBannerLink: "Подтвердить",

    errors: {
      invalid_login: "Введите почту или номер телефона.",
      weak_password: "Пароль должен быть не короче 8 символов.",
      already_registered: "Этот контакт уже зарегистрирован. Войдите или восстановите пароль.",
      invalid_credentials: "Неверный логин или пароль.",
      blocked: "Аккаунт заблокирован администратором.",
      too_many: "Слишком много кодов. Попробуйте через час.",
      code_invalid: "Неверный код.",
      code_expired: "Код устарел или попыток больше нет. Запросите новый.",
      delivery_failed: "Не удалось отправить код. Попробуйте позже.",
      already_verified: "Уже подтверждено.",
      wrong_password: "Неверный пароль.",
      same_contact: "Это ваш текущий контакт.",
      contact_taken: "Этот контакт уже привязан к другому аккаунту.",
      last_contact: "Нельзя удалить единственный подтверждённый контакт.",
      rate_limited: "Слишком много попыток. Подождите немного.",
      unauthorized: "Нужно войти заново.",
      network: "Нет связи с сервером.",
      server_error: "Что-то пошло не так. Попробуйте позже.",
    },
    tooSoon: (s) => `Новый код можно запросить через ${s} с.`,
  },
  en: {
    navLogin: "Sign in",
    navAccount: "Account",

    loginTitle: "Sign in",
    loginField: "Email or phone",
    loginHint: "For example: name@mail.com or +7 701 123 45 67",
    password: "Password",
    passwordHint: "At least 8 characters",
    showPassword: "Show password",
    hidePassword: "Hide password",
    show: "Show",
    hide: "Hide",
    loginSubmit: "Sign in",
    forgot: "Forgot password?",
    noAccount: "No account?",
    toRegister: "Sign up",

    registerTitle: "Sign up",
    registerNote: "Your saved guides and ticked steps will be on all your devices.",
    nameField: "Name",
    optional: "optional",
    registerSubmit: "Create account",
    haveAccount: "Already have an account?",
    toLogin: "Sign in",

    verifyTitle: "Confirm your contact",
    verifySent: (to) => `We sent a 6-digit code to ${to}.`,
    codeField: "Code",
    verifySubmit: "Confirm",
    resend: "Send the code again",
    resendIn: (s) => `Send again in ${s} s`,
    later: "Confirm later",
    verifiedDone: "Contact confirmed",

    forgotTitle: "Reset password",
    forgotNote: "Enter the email or phone of your account and we'll send a code.",
    forgotSend: "Get a code",
    forgotSentTo: (to) => `If there is an account with ${to}, we've sent a code to it.`,
    newPassword: "New password",
    forgotSubmit: "Change password and sign in",
    otherLogin: "Use another contact",

    accountTitle: "Account",
    accountId: (id) => `ID ${id}`,
    profile: "Profile",
    save: "Save",
    savedOk: "Saved",
    contacts: "Sign-in",
    email: "Email",
    phone: "Phone",
    verified: "confirmed",
    notVerified: "not confirmed",
    confirm: "Confirm",
    change: "Change",
    add: "Add",
    remove: "Remove",
    cancel: "Cancel",
    newEmail: "New email",
    newPhone: "New phone",
    sendCode: "Send code",
    codeSentTo: (to) => `Code sent to ${to}.`,
    changePassword: "Change password",
    currentPassword: "Current password",
    passwordChanged: "Password changed. Other devices will need to sign in again.",
    languageNote: "Emails and SMS come in the site's language.",
    inProgress: "Guides in progress",
    inProgressEmpty: "Tick steps in any guide and it will show up here.",
    stepsDone: (d, t) => `${d} of ${t} steps`,
    logout: "Sign out",
    deleteTitle: "Delete account",
    deleteNote: "Your profile, saved guides and progress will be gone for good. Enter your password to confirm.",
    deleteSubmit: "Delete forever",

    accountMenu: "Account menu",
    back: "Back",
    contactsMenu: "Email and phone",
    nameEmpty: "No name set",

    savedSynced: "Synced with your account.",
    savedSignIn: "Sign in to have them on all your devices.",
    verifyBanner: "Your contact isn't confirmed, so you couldn't reset your password.",
    verifyBannerLink: "Confirm",

    errors: {
      invalid_login: "Enter an email or a phone number.",
      weak_password: "The password must be at least 8 characters.",
      already_registered: "This contact is already registered. Sign in or reset your password.",
      invalid_credentials: "Wrong login or password.",
      blocked: "This account has been blocked by an administrator.",
      too_many: "Too many codes. Try again in an hour.",
      code_invalid: "Wrong code.",
      code_expired: "The code has expired or has no tries left. Ask for a new one.",
      delivery_failed: "Couldn't send the code. Try again later.",
      already_verified: "Already confirmed.",
      wrong_password: "Wrong password.",
      same_contact: "That's your current contact.",
      contact_taken: "This contact belongs to another account.",
      last_contact: "You can't remove your only confirmed contact.",
      rate_limited: "Too many attempts. Wait a little.",
      unauthorized: "Please sign in again.",
      network: "Can't reach the server.",
      server_error: "Something went wrong. Try again later.",
    },
    tooSoon: (s) => `You can ask for a new code in ${s} s.`,
  },
  kk: {
    navLogin: "Кіру",
    navAccount: "Аккаунт",

    loginTitle: "Кіру",
    loginField: "Пошта немесе телефон",
    loginHint: "Мысалы: name@mail.kz немесе +7 701 123 45 67",
    password: "Құпиясөз",
    passwordHint: "Кемінде 8 таңба",
    showPassword: "Құпиясөзді көрсету",
    hidePassword: "Құпиясөзді жасыру",
    show: "Көрсету",
    hide: "Жасыру",
    loginSubmit: "Кіру",
    forgot: "Құпиясөзді ұмыттыңыз ба?",
    noAccount: "Аккаунтыңыз жоқ па?",
    toRegister: "Тіркелу",

    registerTitle: "Тіркелу",
    registerNote: "Сақталған нұсқаулықтар мен белгіленген қадамдар барлық құрылғыларыңызда қолжетімді болады.",
    nameField: "Аты",
    optional: "міндетті емес",
    registerSubmit: "Аккаунт құру",
    haveAccount: "Аккаунтыңыз бар ма?",
    toLogin: "Кіру",

    verifyTitle: "Байланысты растаңыз",
    verifySent: (to) => `6 таңбалы код жібердік: ${to}.`,
    codeField: "Код",
    verifySubmit: "Растау",
    resend: "Кодты қайта жіберу",
    resendIn: (s) => `${s} с кейін қайта жіберу`,
    later: "Кейінірек растау",
    verifiedDone: "Байланыс расталды",

    forgotTitle: "Құпиясөзді қалпына келтіру",
    forgotNote: "Аккаунттың поштасын немесе телефонын жазыңыз, біз код жібереміз.",
    forgotSend: "Код алу",
    forgotSentTo: (to) => `Егер ${to} тіркелген болса, оған код жібердік.`,
    newPassword: "Жаңа құпиясөз",
    forgotSubmit: "Құпиясөзді өзгертіп, кіру",
    otherLogin: "Басқа байланысты көрсету",

    accountTitle: "Аккаунт",
    accountId: (id) => `ID ${id}`,
    profile: "Профиль",
    save: "Сақтау",
    savedOk: "Сақталды",
    contacts: "Кіру деректері",
    email: "Пошта",
    phone: "Телефон",
    verified: "расталған",
    notVerified: "расталмаған",
    confirm: "Растау",
    change: "Өзгерту",
    add: "Қосу",
    remove: "Жою",
    cancel: "Болдырмау",
    newEmail: "Жаңа пошта",
    newPhone: "Жаңа телефон",
    sendCode: "Код жіберу",
    codeSentTo: (to) => `Код жіберілді: ${to}.`,
    changePassword: "Құпиясөзді өзгерту",
    currentPassword: "Ағымдағы құпиясөз",
    passwordChanged: "Құпиясөз өзгерді. Басқа құрылғыларда қайта кіру керек.",
    languageNote: "Хаттар мен SMS сайт тілінде келеді.",
    inProgress: "Басталған нұсқаулықтар",
    inProgressEmpty: "Кез келген нұсқаулықта қадамдарды белгілеңіз, сонда ол осында пайда болады.",
    stepsDone: (d, t) => `${d} / ${t} қадам`,
    logout: "Шығу",
    deleteTitle: "Аккаунтты жою",
    deleteNote: "Профиль, сақталғандар мен прогресс біржола жойылады. Растау үшін құпиясөзді енгізіңіз.",
    deleteSubmit: "Біржола жою",

    accountMenu: "Аккаунт мәзірі",
    back: "Артқа",
    contactsMenu: "Пошта және телефон",
    nameEmpty: "Аты көрсетілмеген",

    savedSynced: "Аккаунтпен синхрондалады.",
    savedSignIn: "Барлық құрылғыда болуы үшін кіріңіз.",
    verifyBanner: "Байланыс расталмаған: онсыз құпиясөзді қалпына келтіру мүмкін емес.",
    verifyBannerLink: "Растау",

    errors: {
      invalid_login: "Поштаны немесе телефон нөмірін енгізіңіз.",
      weak_password: "Құпиясөз кемінде 8 таңбадан тұруы керек.",
      already_registered: "Бұл байланыс тіркелген. Кіріңіз немесе құпиясөзді қалпына келтіріңіз.",
      invalid_credentials: "Логин немесе құпиясөз қате.",
      blocked: "Аккаунтты әкімші бұғаттаған.",
      too_many: "Кодтар тым көп. Бір сағаттан кейін қайталаңыз.",
      code_invalid: "Код қате.",
      code_expired: "Кодтың мерзімі өтті немесе әрекеттер таусылды. Жаңасын сұраңыз.",
      delivery_failed: "Кодты жіберу мүмкін болмады. Кейінірек қайталаңыз.",
      already_verified: "Расталған.",
      wrong_password: "Құпиясөз қате.",
      same_contact: "Бұл сіздің қазіргі байланысыңыз.",
      contact_taken: "Бұл байланыс басқа аккаунтқа тіркелген.",
      last_contact: "Жалғыз расталған байланысты жоюға болмайды.",
      rate_limited: "Әрекеттер тым көп. Біраз күтіңіз.",
      unauthorized: "Қайта кіру керек.",
      network: "Сервермен байланыс жоқ.",
      server_error: "Бірдеңе дұрыс болмады. Кейінірек қайталаңыз.",
    },
    tooSoon: (s) => `Жаңа кодты ${s} с кейін сұрауға болады.`,
  },
  uk: {
    navLogin: "Увійти",
    navAccount: "Акаунт",

    loginTitle: "Вхід",
    loginField: "Пошта або телефон",
    loginHint: "Наприклад: name@ukr.net або +380 67 123 45 67",
    password: "Пароль",
    passwordHint: "Щонайменше 8 символів",
    showPassword: "Показати пароль",
    hidePassword: "Сховати пароль",
    show: "Показати",
    hide: "Сховати",
    loginSubmit: "Увійти",
    forgot: "Забули пароль?",
    noAccount: "Немає акаунта?",
    toRegister: "Зареєструватися",

    registerTitle: "Реєстрація",
    registerNote: "Збережені інструкції та позначені кроки будуть доступні на всіх ваших пристроях.",
    nameField: "Ім’я",
    optional: "необов’язково",
    registerSubmit: "Створити акаунт",
    haveAccount: "Уже маєте акаунт?",
    toLogin: "Увійти",

    verifyTitle: "Підтвердьте контакт",
    verifySent: (to) => `Ми надіслали 6-значний код на ${to}.`,
    codeField: "Код",
    verifySubmit: "Підтвердити",
    resend: "Надіслати код ще раз",
    resendIn: (s) => `Надіслати ще раз через ${s} с`,
    later: "Підтвердити пізніше",
    verifiedDone: "Контакт підтверджено",

    forgotTitle: "Відновлення пароля",
    forgotNote: "Вкажіть пошту або телефон акаунта, і ми надішлемо код.",
    forgotSend: "Отримати код",
    forgotSentTo: (to) => `Якщо акаунт із ${to} існує, ми надіслали на нього код.`,
    newPassword: "Новий пароль",
    forgotSubmit: "Змінити пароль і увійти",
    otherLogin: "Вказати інший контакт",

    accountTitle: "Акаунт",
    accountId: (id) => `ID ${id}`,
    profile: "Профіль",
    save: "Зберегти",
    savedOk: "Збережено",
    contacts: "Вхід",
    email: "Пошта",
    phone: "Телефон",
    verified: "підтверджено",
    notVerified: "не підтверджено",
    confirm: "Підтвердити",
    change: "Змінити",
    add: "Додати",
    remove: "Видалити",
    cancel: "Скасувати",
    newEmail: "Нова пошта",
    newPhone: "Новий телефон",
    sendCode: "Надіслати код",
    codeSentTo: (to) => `Код надіслано на ${to}.`,
    changePassword: "Змінити пароль",
    currentPassword: "Поточний пароль",
    passwordChanged: "Пароль змінено. На інших пристроях потрібно увійти знову.",
    languageNote: "Мова листів і SMS збігається з мовою сайту.",
    inProgress: "Розпочаті інструкції",
    inProgressEmpty: "Позначте кроки в будь-якій інструкції, і вона з’явиться тут.",
    stepsDone: (d, t) => `${d} із ${t} кроків`,
    logout: "Вийти",
    deleteTitle: "Видалити акаунт",
    deleteNote: "Профіль, збережені інструкції та прогрес буде видалено назавжди. Введіть пароль для підтвердження.",
    deleteSubmit: "Видалити назавжди",

    accountMenu: "Меню акаунта",
    back: "Назад",
    contactsMenu: "Пошта і телефон",
    nameEmpty: "Ім’я не вказано",

    savedSynced: "Синхронізуються з акаунтом.",
    savedSignIn: "Увійдіть, щоб вони були на всіх пристроях.",
    verifyBanner: "Контакт не підтверджено: без нього не вийде відновити пароль.",
    verifyBannerLink: "Підтвердити",

    errors: {
      invalid_login: "Введіть пошту або номер телефону.",
      weak_password: "Пароль має бути не коротшим за 8 символів.",
      already_registered: "Цей контакт уже зареєстровано. Увійдіть або відновіть пароль.",
      invalid_credentials: "Неправильний логін або пароль.",
      blocked: "Акаунт заблоковано адміністратором.",
      too_many: "Забагато кодів. Спробуйте за годину.",
      code_invalid: "Неправильний код.",
      code_expired: "Код застарів або спроб більше немає. Запросіть новий.",
      delivery_failed: "Не вдалося надіслати код. Спробуйте пізніше.",
      already_verified: "Уже підтверджено.",
      wrong_password: "Неправильний пароль.",
      same_contact: "Це ваш поточний контакт.",
      contact_taken: "Цей контакт уже прив’язано до іншого акаунта.",
      last_contact: "Не можна видалити єдиний підтверджений контакт.",
      rate_limited: "Забагато спроб. Зачекайте трохи.",
      unauthorized: "Потрібно увійти знову.",
      network: "Немає зв’язку із сервером.",
      server_error: "Щось пішло не так. Спробуйте пізніше.",
    },
    tooSoon: (s) => `Новий код можна запросити через ${s} с.`,
  },
};

export function useAccountT() {
  const { lang } = useI18n();
  const a = dicts[lang];
  /** A readable message for any error thrown by the API helpers. */
  const errorText = (err: unknown) => {
    if (err instanceof ApiError) {
      if (err.key === "too_soon") return a.tooSoon(err.retryAfter ?? 60);
      return a.errors[err.key] ?? a.errors.server_error;
    }
    return a.errors.server_error;
  };
  return { a, errorText };
}
