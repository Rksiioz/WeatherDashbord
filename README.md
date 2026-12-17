# Погодна панель

[![CI/CD](https://github.com/Rksiioz/WeatherDashbord/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/Rksiioz/WeatherDashbord/actions/workflows/ci-cd.yml)

Односторінковий вебзастосунок на Vue 3, який показує поточну погоду й прогноз на 5 днів для будь-якого міста. Дані надає [Open-Meteo](https://open-meteo.com/), ключ API не потрібен. Застосунок збирається в Docker-образ з NGINX, публікується в Docker Hub і автоматично розгортається конвеєром GitHub Actions на власній машині з перевіркою працездатності та відкатом.

Курсова робота з дисципліни «Розгортання інформаційних систем», варіант 12: Vue + Docker.

## Функціональні можливості

- Пошук міста за назвою кирилицею або латиницею. Якщо назві відповідає кілька міст, видно країну й область кожного.
- Поточна погода: температура, температура за відчуттями, вологість, вітер, текстовий опис.
- Прогноз на 5 днів з мінімальною й максимальною температурою.
- Перемикання °C / °F.
- Історія з 5 останніх міст. Під час відкриття сторінки показується погода для останнього з них.
- Повідомлення, коли місто не знайдено або Open-Meteo недоступний.

Історія й одиниці температури зберігаються в `localStorage`. Власного бекенду й бази даних немає.

## Архітектура

```mermaid
flowchart LR
    dev[Розробник] -- git push --> gh[(GitHub)]
    gh --> gha[GitHub Actions<br/>test → publish]
    gha -- docker push --> hub[(Docker Hub)]
    gha -- задача deploy --> runner

    subgraph host[Машина розгортання]
        runner[Self-hosted runner<br/>deploy.sh] -- compose pull / up --> nginx
        subgraph c[Контейнер weather-dashboard]
            nginx[NGINX]
            static[Статичні файли<br/>Vue SPA]
            nginx --- static
        end
    end

    hub -. pull .-> runner
    user[Браузер] -- "/, /assets/" --> nginx
    user -- "/api/geocoding, /api/forecast" --> nginx
    nginx -- HTTPS --> om[(Open-Meteo API)]
```

Застосунок звертається лише до відносних адрес `/api/...`. Під час розробки їх перенаправляє на Open-Meteo сервер Vite, а в робочому образі NGINX. Тому браузер працює з одним джерелом, і код не залежить від того, де його запущено.

| Компонент | Чому саме він |
|---|---|
| Vue 3 + Vite | Вимога варіанта. Vite збирає статичні файли за секунду, і їх можна віддавати будь-яким вебсервером. |
| Docker, багатоетапне збирання | Етап `node:22-alpine` збирає застосунок, у робочий образ `nginx:1.31-alpine` потрапляють лише файли з `dist/`. Образ займає 102 МБ замість 1,79 ГБ в одноетапному варіанті. |
| NGINX | Віддає SPA з поверненням до `index.html`, кешує `/assets/`, проксіює `/api/geocoding` і `/api/forecast` на Open-Meteo, відповідає на `/healthz` без звертання до зовнішнього API. |
| GitHub Actions | Конвеєр зберігається разом із кодом. Виконавці GitHub перевіряють і збирають образ, а власний агент розгортає його. |
| Docker Hub | Реєстр образів з тегами `:<sha>` (незмінний тег коміту) і `:latest`. |
| Vitest, ESLint | Модульні тести логіки й статичний аналіз у кожному запуску конвеєра. |

## Структура репозиторію

| Шлях | Вміст |
|---|---|
| `app/` | Застосунок Vue: компоненти, логіка в `src/lib/`, модульні тести й фікстури |
| `Dockerfile`, `nginx.conf`, `.dockerignore` | Робочий образ |
| `compose.yaml` | Запуск контейнера локально й на машині розгортання |
| `deploy/deploy.sh` | Розгортання тегу з перевіркою працездатності й відкатом |
| `.github/workflows/ci-cd.yml` | Конвеєр CI/CD |

## Запуск локально

Потрібен Node.js 22.

```bash
cd app
npm ci
npm run dev        # http://localhost:5173
npm run lint
npm test           # 16 модульних тестів
npm run coverage   # звіт покриття в app/coverage/
npm run build      # статичні файли в app/dist/
```

## Запуск у Docker

Потрібен Docker з Compose. Образ збирається з поточного коду:

```bash
docker compose up --build -d --wait
```

Сайт відкривається на <http://localhost:8080>, перевірка працездатності на <http://localhost:8080/healthz>. Зупинити: `docker compose down`.

Готовий образ із Docker Hub запускається без збирання:

```bash
docker run --rm -p 8080:80 rksiioz/weather-dashboard:latest
```

## Конвеєр CI/CD

Файл `.github/workflows/ci-cd.yml` запускається на push і pull request у `main`, а також вручну (`workflow_dispatch`).

1. **test** (`ubuntu-latest`): `npm ci`, ESLint, Vitest з покриттям, збирання. Звіт покриття зберігається як артефакт `coverage-report` навіть тоді, коли тести впали.
2. **publish** (лише push у `main`): збирання образу з кешем шарів GitHub Actions, smoke-тест (`curl -f` на `/healthz` і `/` без звертання до Open-Meteo), push тегів `:<sha>` і `:latest` у Docker Hub.
3. **deploy** (лише push у `main`, `runs-on: self-hosted`): `deploy/deploy.sh <sha>` на машині розгортання.

Секрети репозиторію (Settings → Secrets and variables → Actions):

| Секрет | Значення |
|---|---|
| `DOCKERHUB_USERNAME` | логін Docker Hub |
| `DOCKERHUB_TOKEN` | персональний токен Docker Hub з правами Read & Write |

Токен потрібен лише задачі publish. Образ публічний, тому машина розгортання завантажує його без входу в реєстр.

## Розгортання і відкат

Машина розгортання — будь-який комп'ютер з Linux або Windows, де встановлено Docker і агент GitHub Actions (self-hosted runner). Агент сам підключається до GitHub вихідним з'єднанням HTTPS, тому публічна IP-адреса не потрібна. Образ на Docker Hub публічний, тож вхід у реєстр на цій машині не потрібен.

Встановлення агента:

1. Встановити Docker з Compose (на Windows — Docker Desktop і Git for Windows: конвеєр викликає `C:\Program Files\Git\bin\bash.exe`).
2. У GitHub відкрити Settings → Actions → Runners → **New self-hosted runner**, вибрати ОС і виконати показані команди. Вони завантажують агент і реєструють його: `./config.sh` (Linux) або `.\config.cmd` (Windows) з адресою репозиторію й одноразовим токеном.
3. Запустити агент: `./run.sh` або `.\run.cmd`, або встановити його як сервіс. На Windows сервіс має працювати від облікового запису користувача, який входить до групи `docker-users`.
4. Перевірити, що агент має статус **Idle** у Settings → Actions → Runners. Комп'ютер не повинен засинати, поки очікується розгортання.

Агент сам завантажує код у свій робочий каталог (`_work/<repo>/<repo>`), окремо клонувати репозиторій не потрібно.

`deploy/deploy.sh <тег>` робить таке:

1. читає з `deploy/.deployed_tag` тег версії, яка працює зараз;
2. завантажує новий образ (`docker compose pull`);
3. запускає його (`docker compose up -d --no-build --wait`) і чекає статусу `healthy`, але не довше 60 с;
4. якщо контейнер здоровий, записує новий тег і завершується з кодом 0;
5. інакше запускає попередній тег і завершується з кодом 1, тож задача deploy стає червоною.

Ручне розгортання або відкат до будь-якої опублікованої версії на машині розгортання (на Windows у Git Bash):

```bash
DOCKERHUB_USERNAME=<логін> deploy/deploy.sh <sha-коміту>
```

Задача deploy ніколи не запускається для pull request. Репозиторій публічний, тому запуски з pull request від сторонніх учасників потребують схвалення власника (Settings → Actions → General).

## Результати

Перевірено три сценарії:

| Сценарій | Результат |
|---|---|
| Push зі зміною | Усі задачі зелені, нова версія працює через 71–76 с після push |
| Помилка в коді | 2 з 16 тестів упали, publish і deploy пропущено |
| Несправний реліз | Контейнер `unhealthy`, автоматичний відкат за 12 с, задача deploy червона |
