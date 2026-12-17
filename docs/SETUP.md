# Налаштування з нуля: покроково

Порядок важливий. Секрети й runner налаштовуються **до** першого push, бо push у `main` одразу запускає конвеєр. Якщо push зробити раніше, перший запуск просто буде червоним, і його можна перезапустити пізніше.

Деталі встановлення runner описано в [`RUNNER.md`](RUNNER.md). Цей файл лише задає послідовність.

## Крок 1. Порожній репозиторій на GitHub

1. GitHub → **New repository**.
2. Назва, наприклад `weather-dashboard`. Видимість **Private** (див. `RUNNER.md`, розділ 6).
3. **Не** додавати README, `.gitignore` і ліцензію: вони вже є в проєкті.
4. Скопіювати адресу репозиторію, `https://github.com/<user>/<repo>.git`.

## Крок 2. Docker Hub

1. Увійти на <https://hub.docker.com> (або зареєструватися).
2. **Create repository** → назва `weather-dashboard`, видимість **Public**.
3. Account settings → **Personal access tokens** → Generate new token. Опис `github-actions`, права **Read & Write**. Скопіювати токен одразу, бо він показується один раз.

## Крок 3. Секрети в репозиторії GitHub

Репозиторій → Settings → Secrets and variables → Actions → **New repository secret**:

| Name | Secret |
|---|---|
| `DOCKERHUB_USERNAME` | логін Docker Hub (не email) |
| `DOCKERHUB_TOKEN` | токен з кроку 2 |

## Крок 4. Runner на машині розгортання

На комп'ютері, де має працювати сайт, виконати `RUNNER.md`:

- розділ 2, якщо там Linux;
- розділ 3, якщо там Windows.

Наприкінці в GitHub (Settings → Actions → Runners) агент повинен мати статус **Idle**.

## Крок 5. Перший push

На комп'ютері, де є робоча копія проєкту з історією комітів:

```bash
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Якщо GitHub попросить увійти, використати браузер або Personal Access Token GitHub (не пароль).

## Крок 6. Перевірка першого запуску

1. Репозиторій → **Actions** → запуск `CI/CD` для щойно запушеного коміту.
2. Задачі **test**, **publish** і **deploy** зелені.
3. На Docker Hub у репозиторії `weather-dashboard` з'явилися теги `latest` і `<sha коміту>`.
4. На машині розгортання сайт відкривається за адресою `http://localhost:8080`, а `docker ps` показує `weather-dashboard-web-1 ... (healthy)`.
5. Запустити конвеєр ще раз вручну: Actions → CI/CD → **Run workflow** → `main`. Це другий запуск з «теплим» кешем, і його тривалість потрібна для порівняння в `METRICS.md`.

Якщо щось червоне, допоможе таблиця типових проблем у `RUNNER.md`, розділ 7.

## Важливо: клон проєкту на машині розгортання

Runner **сам** завантажує код у свій робочий каталог (`_work/<repo>/<repo>`), тож клонувати репозиторій для розгортання не потрібно.

Якщо клон потрібен для роботи з кодом, **не запускайте в ньому `docker compose up`**, поки працює розгорнута версія. Обидва запуски використовують ту саму назву проєкту Compose (`weather-dashboard`) і порт 8080. Ручний запуск замінить контейнер, який розгорнув конвеєр, на локально зібраний образ. Щоб повернути розгорнуту версію, перезапустіть останню задачу deploy в Actions.

Для локальної перевірки поруч з розгорнутою версією зберіть образ під іншим ім'ям і запустіть його на іншому порту:

```bash
docker build -t wd-local .
docker run --rm -p 8081:80 wd-local      # http://localhost:8081, зупинка: Ctrl+C
```

Або просто запускайте застосунок у режимі розробки: `cd app && npm ci && npm run dev`.
