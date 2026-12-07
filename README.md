# life advice

Пошаговые инструкции для дома: как починить унитаз, заменить розетку, отрегулировать окно
и отмыть то, что не отмывается. Поиск, разделы, отметка выполненных шагов и сохранённые инструкции.
Минималистичный дизайн: светлая тема и тёмная, если она включена в системе.

| Часть | Технологии |
|---|---|
| Фронтенд | React 19, Vite, TypeScript, Tailwind CSS 4, React Router |
| Бэкенд | Node.js 24, Fastify 5, Prisma 7 |
| База | PostgreSQL 17 |
| Запуск | Docker Compose: `db`, `api`, `web` (nginx), `tunnel` (Cloudflare, по желанию) |

```
life-advice/
├── api/                 # Fastify + Prisma
│   ├── prisma/          # схема и миграции
│   └── src/             # server.ts, seed.ts, seed-data.ts
├── frontend/            # React + Tailwind, nginx.conf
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

При первом запуске API сам создаст таблицы и добавит 24 стартовые инструкции.
Данные базы хранятся в томе `db-data` и переживают перезапуск.

Полезные команды:

```powershell
docker compose logs -f api      # логи API
docker compose down             # остановить (данные сохранятся)
docker compose up -d --build    # пересобрать после изменений в коде
```

Контейнеры перезапускаются сами после перезагрузки ПК, если в Docker Desktop включено
«Start Docker Desktop when you sign in».

## Публикация в интернет (Cloudflare Tunnel)

Порты на роутере открывать не нужно, белый IP не нужен, HTTPS бесплатный.
Нужен домен, подключённый к Cloudflare.

1. В [Cloudflare Zero Trust](https://one.dash.cloudflare.com/) откройте Networks → Tunnels → Create a tunnel → Cloudflared.
2. Скопируйте токен из команды установки (длинная строка после `--token`) в `.env`, в `CLOUDFLARE_TUNNEL_TOKEN`.
3. На вкладке Public Hostname добавьте свой домен, сервис `HTTP`, адрес `web:80`.
4. Запустите вместе с туннелем:

   ```powershell
   docker compose --profile tunnel up -d --build
   ```

Сайт работает, пока включён ПК и запущен Docker Desktop.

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

## API

| Метод | Путь | Что возвращает |
|---|---|---|
| GET | `/api/health` | `{ ok: true }` |
| GET | `/api/categories` | разделы с количеством инструкций |
| GET | `/api/guides?q=&category=&limit=&offset=` | список `{ items, total }`, `q` — поиск по названию и описанию |
| GET | `/api/guides/:id` | инструкция целиком: шаги, инструменты, предупреждение |

Поиск не различает регистр и «е/ё», понимает разные окончания длинных слов
и, если ни одна инструкция не подходит под все слова, показывает подходящие хотя бы под одно.

Новые инструкции пока добавляются через `api/src/seed-data.ts` (только в пустые разделы)
или напрямую в базу, например через `npx prisma studio`.
