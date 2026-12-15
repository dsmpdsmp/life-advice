# life advice

Пошаговые инструкции для дома: как починить унитаз, заменить розетку, отрегулировать окно
и отмыть то, что не отмывается. Поиск, разделы, отметка выполненных шагов и сохранённые инструкции.
Минималистичный дизайн: светлая тема и тёмная, если она включена в системе.
Три языка: русский, английский и казахский (переключатель RU / EN / KZ в шапке).
Аккаунты по почте или телефону: сохранённые инструкции и отмеченные шаги синхронизируются между устройствами.
Админ-панель: инструкции и разделы, пользователи, статистика.
Мобильные приложения для iOS и Android из того же кода (Capacitor).

| Часть | Технологии |
|---|---|
| Фронтенд | React 19, Vite, TypeScript, Tailwind CSS 4, React Router |
| Бэкенд | Node.js 24, Fastify 5, Prisma 7 |
| База | PostgreSQL 17 |
| Мобильные приложения | Capacitor 9: iOS и Android |
| Запуск | Docker Compose: `db`, `api`, `web` (nginx), `tunnel` (Cloudflare, по желанию) |

```
life-advice/
├── api/                 # Fastify + Prisma
│   ├── prisma/          # схема и миграции
│   └── src/
│       ├── server.ts    # настройка Fastify, подключение маршрутов
│       ├── routes/      # guides.ts, auth.ts (вход и коды), account.ts (профиль, сохранённые, прогресс), admin.ts
│       ├── make-admin.ts # назначение админов из консоли
│       ├── auth/        # пароли, сеансы, коды подтверждения
│       ├── notify/      # отправка кодов: почта (SMTP) и SMS (Mobizon)
│       ├── seed.ts
│       └── content/     # стартовые инструкции: structure.ts + ru.ts, en.ts, kk.ts
├── frontend/            # React + Tailwind, nginx.conf; тексты в src/i18n.tsx и src/i18n-account.ts
│   ├── android/         # проект Android Studio (Capacitor)
│   ├── ios/             # проект Xcode (Capacitor)
│   └── assets/          # исходники иконки и заставки приложения
├── docker-compose.yml
└── .env.example
```

## Запуск на своём ПК через Docker

1. Установите [Docker Desktop](https://www.docker.com/products/docker-desktop/) и запустите его.
   На Windows он сам предложит включить WSL2, соглашайтесь.
2. Склонируйте репозиторий и создайте `.env`:

   ```powershell
   git clone https://github.com/dsmpdsmp/life-advice.git
   cd life-advice
   copy .env.example .env
   ```

   Откройте `.env` и поменяйте `POSTGRES_PASSWORD` (только латинские буквы и цифры).
3. Соберите и запустите:

   ```powershell
   docker compose up -d --build
   ```

4. Откройте http://localhost:8080

При первом запуске API сам создаст таблицы и добавит 36 стартовых инструкций в 9 разделах на трёх языках.
Данные базы хранятся в томе `db-data` и переживают перезапуск.

Полезные команды:

```powershell
docker compose logs -f api      # логи API
docker compose down             # остановить (данные сохранятся)
docker compose up -d --build    # пересобрать после изменений в коде
```

Контейнеры перезапускаются сами после перезагрузки ПК, если в Docker Desktop включено
«Start Docker Desktop when you sign in».

## Быстрая ссылка без домена

Сайт можно открыть из интернета за минуту, без домена и аккаунта Cloudflare:

```powershell
docker compose --profile quick up -d
```

Ссылку вида `https://<слова>.trycloudflare.com` покажет команда:

```powershell
docker compose logs quick-tunnel | Select-String trycloudflare
```

Ссылка меняется при каждом перезапуске контейнера `quick-tunnel` (и ПК). Для постоянного адреса — варианты ниже.
В .env для работы через туннель должны стоять COOKIE_SECURE=true и TRUST_PROXY_HOPS=2.

## Постоянная ссылка без домена (Tailscale Funnel)

Бесплатный постоянный адрес вида `https://lifeadvice.<имя-сети>.ts.net`, домен покупать не нужно.
Подходит и для мобильного приложения. [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel)
есть на бесплатном тарифе Personal (он для некоммерческого использования); Funnel пока в статусе бета,
и у него есть ограничения по трафику, которые нельзя настроить.

1. Установите [Tailscale для Windows](https://tailscale.com/download/windows) и войдите
   (подойдёт аккаунт Google, Microsoft или GitHub).
2. В [списке устройств](https://login.tailscale.com/admin/machines) откройте меню «…» у этого ПК:
   - Edit machine name — впишите `lifeadvice`. Имя станет частью адреса, поэтому задайте его
     до сборки мобильного приложения: адрес вшивается в приложение.
   - Disable key expiry — иначе примерно через полгода ПК выйдет из сети Tailscale и ссылка перестанет работать.
3. В разделе [DNS](https://login.tailscale.com/admin/dns) включите HTTPS Certificates.
4. Откройте сайт в интернет (8080 — порт из `WEB_PORT`):

   ```powershell
   tailscale funnel --bg 8080
   ```

   Команда напечатает адрес сайта. Если Tailscale попросит что-то включить (HTTPS или Funnel),
   он покажет ссылку: откройте её, подтвердите и повторите команду. С `--bg` Funnel работает в фоне и сам включается
   после перезагрузки.
5. В .env поставьте COOKIE_SECURE=true и TRUST_PROXY_HOPS=2 (перед API теперь два прокси: Tailscale и nginx)
   и примените: `docker compose up -d`.

Проверить: `tailscale funnel status`. Выключить: `tailscale funnel reset`.
Сайт работает, пока включён ПК и запущен Docker Desktop.

## Публикация в интернет (Cloudflare Tunnel)

Порты на роутере открывать не нужно, белый IP не нужен, HTTPS бесплатный.
Нужен домен, подключённый к Cloudflare.

1. В [Cloudflare Zero Trust](https://one.dash.cloudflare.com/) откройте Networks → Tunnels → Create a tunnel → Cloudflared.
2. Скопируйте токен из команды установки (длинная строка после `--token`) в `.env`, в `CLOUDFLARE_TUNNEL_TOKEN`.
3. На вкладке Public Hostname добавьте свой домен, сервис `HTTP`, адрес `web:80`.
4. В .env поставьте COOKIE_SECURE=true и TRUST_PROXY_HOPS=2.
5. Запустите вместе с туннелем:

   ```powershell
   docker compose --profile tunnel up -d --build
   ```

Сайт работает, пока включён ПК и запущен Docker Desktop.

## Мобильное приложение (iOS и Android)

Приложения — это тот же сайт из `frontend/`, упакованный в нативную оболочку
[Capacitor](https://capacitorjs.com). Страницы лежат внутри приложения, а за инструкциями,
входом и сохранёнными приложение ходит в API опубликованного сайта. Поэтому сначала сайт
должен работать в интернете по постоянному HTTPS-адресу: бесплатный адрес Tailscale Funnel
или свой домен через Cloudflare Tunnel (см. выше). Ссылка `trycloudflare.com` не подходит:
она меняется при каждом запуске. Приложение работает, пока работает сервер: если сайт запущен
на вашем ПК, при выключенном ПК приложение не загрузит инструкции.

Что нужно:

- Node.js 24 или новее (этого требует Capacitor);
- для Android — [Android Studio](https://developer.android.com/studio);
- для iOS — Mac с Xcode: собрать iOS-приложение на Windows или Linux нельзя.

1. В `.env` сервера поставьте `COOKIE_SECURE=true`: сайт открывается по HTTPS.
2. Укажите адрес сайта для приложений:

   ```powershell
   cd frontend
   copy .env.mobile.example .env.mobile
   ```

   В `.env.mobile` впишите адрес сайта без `/` в конце, например
   `VITE_SERVER_URL=https://lifeadvice.<имя-сети>.ts.net`.
3. Соберите сайт и перенесите его в проекты приложений:

   ```powershell
   npm install
   npm run build:mobile
   ```

   Без правильного `VITE_SERVER_URL` сборка остановится с подсказкой.
4. Откройте проект и запустите на телефоне или эмуляторе кнопкой Run:

   ```powershell
   npm run android   # Android Studio
   npm run ios       # Xcode, только на Mac
   ```

После любых изменений в `frontend/src` снова выполните `npm run build:mobile`.

**Что отличается от сайта.** Запросы к API идут через нативный HTTP телефона
(`CapacitorHttp`), поэтому CORS настраивать не нужно, а cookie входа хранит система.
«Скопировать ссылку» на инструкции даёт адрес на сайте, а не внутри приложения.
Цвет значков статус-бара следует за темой сайта, отступы учитывают вырез экрана.

**Идентификатор приложения** — `kz.lifeadvice.app` (`frontend/capacitor.config.ts`).
Если нужен другой, смените его до первой публикации в магазинах: после публикации его не поменять.
Его нужно поменять и в нативных проектах: `applicationId` и `namespace` в `frontend/android/app/build.gradle`
(и папку `MainActivity.java` под новый пакет), Bundle Identifier в Xcode.

**Иконка и заставка** собраны из `frontend/assets/`. Поменяли картинки — пересоздайте их:

```powershell
npx @capacitor/assets generate --iconBackgroundColor "#141414" --iconBackgroundColorDark "#141414" --splashBackgroundColor "#ffffff" --splashBackgroundColorDark "#121212"
```

Команда заодно создаёт иконки для веб-приложения (`frontend/icons/` и `frontend/public/manifest.webmanifest`):
сайт их не использует, удалите их.

**Публикация.** Google Play: в Android Studio Build → Generate Signed App Bundle, затем загрузка
в Play Console (нужен аккаунт разработчика Google Play). App Store: в Xcode Product → Archive,
затем App Store Connect (нужна платная подписка Apple Developer Program).
Ключ подписи Android храните отдельно от репозитория: без него не выпустить обновление.

## Разработка без Docker

Нужен Node.js 22 или новее.

```powershell
# база: локальный Postgres от Prisma (печатает DATABASE_URL)
cd api
npm install
npx prisma dev --detach

# API на http://localhost:3000
$env:DATABASE_URL = "<адрес из prisma dev>"
npx prisma migrate deploy
npm run build
npm run seed
npm run dev

# фронтенд на http://localhost:5173 (в другом окне)
cd frontend
npm install
npm run dev
```

Vite проксирует `/api` на `http://localhost:3000`.

Изменили схему в `api/prisma/schema.prisma` → `npm run db:migrate` создаст новую миграцию.
Уже применённые миграции не меняйте: на работающей базе изменения вносятся только новыми.

## Аккаунты

Регистрация по почте или номеру телефона и паролю. После регистрации приходит 6-значный код
для подтверждения; забытый пароль сбрасывается кодом. В профиле можно сменить имя и пароль,
добавить или заменить почту и телефон, удалить аккаунт.

- Сохранённые инструкции, отмеченные до входа, при первом входе добавляются в аккаунт.
  После выхода список в этом браузере очищается: он остаётся в аккаунте.
- Отмеченные шаги хранятся в аккаунте, начатые инструкции видны на странице «Аккаунт».
- Номера `8 701 …`, `+7 (701) …` и `701 …` считаются одним и тем же `+7701…`.
- Письма и SMS приходят на языке, выбранном на сайте.

### Отправка кодов

Пока почта и SMS не настроены, коды пишутся в лог API, а при старте там же предупреждение:

```powershell
docker compose logs api | Select-String "configured"
```

**Почта.** Заполните в `.env` `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` и `MAIL_FROM`.
Например, для Gmail: `smtp.gmail.com`, порт `587`, логин — адрес Gmail, пароль — «пароль приложения»
из настроек безопасности Google (обычный пароль не подойдёт).

**SMS.** Зарегистрируйтесь в [Mobizon](https://mobizon.kz), пополните баланс и возьмите API-ключ
в разделе «Настройки → API». В `.env`: `SMS_PROVIDER=mobizon`, `MOBIZON_API_KEY=ключ`.
`MOBIZON_FROM` — имя отправителя, если оно зарегистрировано в Mobizon; без него SMS придёт
от стандартного отправителя.

После изменения `.env`: `docker compose up -d`.

### Защита

- Пароли хранятся как хеш scrypt, коды и токены сеансов — как SHA-256, сами значения в базе не лежат.
- Сеанс — httpOnly cookie на 30 дней, продлевается при использовании. Смена или сброс пароля
  завершает остальные сеансы.
- Код действует 10 минут и даёт 5 попыток; новый код — не чаще раза в минуту и не больше 5 в час.
- Ограничения по IP: вход — 10 попыток в минуту, регистрация — 5, отправка кодов — 5 за 10 минут.
- Вход и восстановление пароля не подсказывают, есть ли аккаунт с таким логином.
- Все изменяющие запросы к API принимаются только в JSON, поэтому чужой сайт не может отправить форму от имени посетителя.
## Админ-панель

Адрес: `/admin` (ссылка «Админ» в шапке и на странице аккаунта появляется только у админов).

- **Статистика:** пользователи, регистрации за 30 дней, просмотры, сохранения,
  самые просматриваемые и самые сохраняемые инструкции.
- **Инструкции:** создать, изменить, скрыть или показать, удалить. Тексты на трёх языках,
  русский обязателен (на него переключается сайт, если перевода нет). Во всех языках должно быть
  одинаковое число шагов: отмеченные шаги пользователей хранятся по номерам.
  Новая инструкция по умолчанию скрыта, как черновик.
- **Разделы:** создать, переименовать, удалить пустой. Раздел без видимых инструкций на сайте не показывается.
- **Пользователи:** поиск, выдать или снять права админа, заблокировать (сразу выходит
  со всех устройств и не может войти), удалить. Со своим аккаунтом этого сделать нельзя.

### Как стать админом

Права выдаются только из консоли, через сайт их получить нельзя.

У каждого аккаунта есть свой ID: он написан на странице «Аккаунт» рядом с почтой (например, «ID 1»).
Подтверждать почту для этого не нужно.

1. Зарегистрируйтесь на сайте и откройте страницу «Аккаунт», чтобы узнать свой ID.
2. Выполните, подставив свой ID:

   ```powershell
   docker compose exec api npm run make-admin -- 1
   ```

3. Обновите страницу: в шапке появится «Админ».

Вместо ID можно указать почту или телефон. ID — это число до 9 цифр, всё длиннее считается телефоном.
Знак `#` перед ID не ставьте: в PowerShell с него начинается комментарий.

```powershell
docker compose exec api npm run make-admin -- --users       # последние аккаунты с их ID
docker compose exec api npm run make-admin -- --list        # список админов
docker compose exec api npm run make-admin -- 1 --remove    # снять права
```

Без Docker (в папке `api`, с `DATABASE_URL`): `npm run build`, затем `npm run make-admin -- 1`.

Стартовые инструкции сид добавляет только один раз: изменённые или удалённые в админке
не возвращаются после перезапуска.
## API

| Метод | Путь | Что возвращает |
|---|---|---|
| GET | `/api/health` | `{ ok: true }` |
| GET | `/api/categories?lang=` | разделы с количеством инструкций |
| GET | `/api/guides?lang=&q=&category=&ids=&sort=&limit=&offset=` | список `{ items, total }`; `q` — поиск по названию, разделу, описанию, инструментам и шагам (с учётом окончаний, ё/е и неверной раскладки), результаты по релевантности, `ids=3,7` — конкретные инструкции, `sort=popular` — сначала самые просматриваемые |
| GET | `/api/guides/:id?lang=` | инструкция целиком: шаги, инструменты, предупреждение |
| POST | `/api/guides/:id/view` | засчитать просмотр (сайт отправляет его один раз за сеанс браузера) |
| POST | `/api/auth/register` | `{ login, password, name?, locale? }`: создать аккаунт, войти и отправить код |
| POST | `/api/auth/login` | `{ login, password }`: войти |
| POST | `/api/auth/logout` | выйти |
| POST | `/api/auth/verify/send`, `/api/auth/verify` | отправить код ещё раз / подтвердить контакт `{ code }` |
| POST | `/api/auth/reset/request`, `/api/auth/reset/confirm` | код для сброса `{ login }` / новый пароль `{ login, code, password }` |
| GET, PATCH, DELETE | `/api/me` | текущий пользователь (`{ user: null }`, если не вошёл) / имя и язык / удалить аккаунт `{ password }` |
| POST | `/api/me/password` | `{ current, next }` |
| POST, DELETE | `/api/me/contact`, `/api/me/contact/confirm` | добавить или сменить почту/телефон кодом; удалить `{ kind }` |
| GET, PUT, DELETE | `/api/me/saved`, `/api/me/saved/:id`; POST `/api/me/saved/merge` | сохранённые инструкции |
| GET, PUT | `/api/me/progress`, `/api/me/progress/:guideId` | отмеченные шаги `{ done: [0, 2] }` |
| GET, PATCH, PUT, DELETE, POST | `/api/admin/guides`, `/api/admin/guides/:id` | инструкции со всеми языками (только для админов) |
| GET, POST, PUT, DELETE | `/api/admin/categories`, `/api/admin/categories/:id` | разделы |
| GET, PATCH, DELETE | `/api/admin/users`, `/api/admin/users/:id` | пользователи: `{ role }`, `{ blocked }` |
| GET | `/api/admin/stats?lang=` | статистика |Изменяющие запросы отправляются с `Content-Type: application/json`, ошибки приходят как `{ error: "код" }`.
`lang` — `ru`, `en` или `kk`, по умолчанию `ru`. Если текста на нужном языке нет, отдаётся русский.

Поиск не различает регистр и «е/ё», понимает разные окончания длинных слов
и, если ни одна инструкция не подходит под все слова, показывает подходящие хотя бы под одно.

## Безопасность

- **SQL-инъекции.** Все запросы к базе идут через Prisma, которая передаёт значения параметрами, сырого SQL в коде нет. Поисковый запрос вообще не попадает в SQL: он разбирается на слова и сравнивается с текстами в памяти (`api/src/search.ts`).
- **Проверка данных.** Общие проверки — в `api/src/validate.ts`: id только из цифр, числа в заданных пределах, slug по шаблону, из текстов убираются управляющие и невидимые символы. Повторённый параметр (`?q=a&q=b`) превращается в одно значение, тело JSON-запроса должно быть объектом, ключи `__proto__`/`constructor` отклоняются.
- **XSS.** React экранирует весь текст, `dangerouslySetInnerHTML` не используется. nginx отправляет строгий Content-Security-Policy (только свои скрипты), `X-Frame-Options`, `nosniff` и `Referrer-Policy` (`frontend/security-headers.conf`).
- **CSRF.** Изменяющие запросы принимаются только с `Content-Type: application/json`, cookie сессии — `httpOnly`.

## Языки и новые инструкции

- Тексты интерфейса — в `frontend/src/i18n.tsx` и `frontend/src/i18n-account.ts` (вход и аккаунт), по словарю на язык.
  Тексты админ-панели — в `frontend/src/i18n-admin.ts`. Тексты писем и SMS с кодами — в `api/src/notify/messages.ts`.
- Инструкции удобнее добавлять через админ-панель: так не нужно пересобирать сайт.
- Стартовые инструкции — в `api/src/content/`: `structure.ts` описывает разделы и инструкции,
  а `ru.ts`, `en.ts`, `kk.ts` — их тексты. Если в каком-то языке не хватает инструкции,
  сборка API упадёт с ошибкой типов, так что перевод не забудется.
- Сид при каждом запуске добавляет только недостающее: новую инструкцию или новый язык.
  Тексты, исправленные прямо в базе (например через `npx prisma studio`), он не перезаписывает.
- Новый язык: добавьте код в `LOCALES` (`api/src/content/structure.ts`) и `LANGS` (`frontend/src/i18n.tsx`),
  файл с текстами в `api/src/content/` и словарь в `i18n.tsx`.
