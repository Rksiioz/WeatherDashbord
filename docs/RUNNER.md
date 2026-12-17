# Машина розгортання та self-hosted runner

Задача `deploy` конвеєра виконується на окремому комп'ютері, де працює агент GitHub Actions (self-hosted runner). Агент сам підключається до GitHub вихідним з'єднанням HTTPS, тому машині не потрібні публічна IP-адреса чи відкриті вхідні порти. Підійде комп'ютер з Linux або Windows. Конвеєр сам визначає ОС і запускає `deploy/deploy.sh` у потрібній оболонці.

## 1. Що потрібно заздалегідь

1. Репозиторій на GitHub з цим кодом. Краще зробити його приватним (див. розділ 6).
2. Обліковий запис Docker Hub і **публічний** репозиторій `weather-dashboard`. Машина розгортання завантажує образ без входу в реєстр, тому репозиторій має бути публічним.
3. Access Token Docker Hub з правами **Read & Write**: Account settings → Personal access tokens → Generate new token. Токен показується лише один раз.
4. Секрети в GitHub (Settings → Secrets and variables → Actions → New repository secret):

   | Секрет | Значення |
   |---|---|
   | `DOCKERHUB_USERNAME` | логін Docker Hub |
   | `DOCKERHUB_TOKEN` | токен з п. 3 |

5. Машина розгортання має доступ до інтернету: до `github.com` і `*.actions.githubusercontent.com` для агента, до `registry-1.docker.io` для образів, до `*.open-meteo.com` для самого застосунку.

## 2. Варіант A: Linux (рекомендовано)

Перевірено для Ubuntu 22.04 і 24.04. Команди виконуються від звичайного користувача з правами `sudo`.

1. Встановити Docker Engine з Compose (офіційний скрипт Docker):

   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker "$USER"
   ```

   Вийти з системи й увійти знову, щоб група `docker` почала діяти. Перевірити:

   ```bash
   docker run --rm hello-world
   docker compose version
   ```

2. У GitHub відкрити Settings → Actions → Runners → **New self-hosted runner** → Linux, x64. GitHub покаже команди з одноразовим токеном. Виконати їх у домашньому каталозі. Блок «Download» створює `~/actions-runner` і розпаковує агент, блок «Configure» запускає:

   ```bash
   ./config.sh --url https://github.com/<user>/<repo> --token <TOKEN>
   ```

   На всі питання (група, ім'я, мітки, робочий каталог) досить натиснути Enter.

3. Встановити агент як сервіс від свого користувача. Цей користувач уже в групі `docker`:

   ```bash
   sudo ./svc.sh install "$USER"
   sudo ./svc.sh start
   sudo ./svc.sh status
   ```

   Сервіс запускається автоматично після перезавантаження.

4. Якщо ввімкнено брандмауер `ufw` і сайт має відкриватися з інших комп'ютерів мережі:

   ```bash
   sudo ufw allow 8080/tcp
   ```

## 3. Варіант B: Windows 10/11

1. Встановити:
   - **Docker Desktop** з бекендом WSL 2. У налаштуваннях увімкнути «Start Docker Desktop when you sign in».
   - **Git for Windows** зі стандартними параметрами. Конвеєр викликає `C:\Program Files\Git\bin\bash.exe` за повним шляхом.

2. Відкрити **новий** термінал PowerShell і перевірити:

   ```powershell
   docker version
   docker compose version
   & "$env:ProgramFiles\Git\bin\bash.exe" --version
   ```

   Якщо `docker` не знаходиться, перезайти в систему. Агент запам'ятовує PATH того терміналу, з якого його налаштовують (файл `.path` у каталозі агента).

3. У GitHub відкрити Settings → Actions → Runners → **New self-hosted runner** → Windows, x64. Виконати показані команди в PowerShell, **запущеному від імені адміністратора**: створити `C:\actions-runner`, завантажити й розпакувати архів, потім:

   ```powershell
   .\config.cmd --url https://github.com/<user>/<repo> --token <TOKEN>
   ```

4. На питання `Would you like to run the runner as service? (Y/N)` відповісти **Y**. На питання про обліковий запис сервісу ввести **свій** обліковий запис Windows і пароль, а не `NT AUTHORITY\NETWORK SERVICE`, який пропонується за замовчуванням. Docker Desktop приймає команди лише від користувачів групи `docker-users`, і працює він, тільки поки цей користувач увійшов у систему.

   Простіший варіант без сервісу: відповісти **N** і запускати агент вручну командою `.\run.cmd`. Тоді вікно терміналу має бути відкрите, коли відбувається розгортання.

5. Комп'ютер не повинен засинати, поки очікується розгортання: «Параметри → Живлення → Режим сну → Ніколи» (хоча б від мережі).

6. Щоб сайт відкривався з інших комп'ютерів, дозволити вхідні з'єднання на порт 8080 (PowerShell від адміністратора):

   ```powershell
   New-NetFirewallRule -DisplayName "weather-dashboard 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow
   ```

## 4. Перевірка

1. У GitHub (Settings → Actions → Runners) агент має статус **Idle**.
2. Зробити push у `main` або запустити конвеєр вручну: Actions → CI/CD → Run workflow.
3. Усі три задачі (test, publish, deploy) мають бути зелені. У журналі задачі deploy повинен з'явитися рядок `OK: <sha> is healthy`.
4. На машині розгортання:

   ```bash
   docker ps          # weather-dashboard-web-1 ... (healthy)
   curl http://localhost:8080/healthz   # ok
   ```

   Сайт відкривається за адресою `http://localhost:8080` або `http://<IP машини>:8080`.

5. Тег розгорнутої версії записано у файлі `deploy/.deployed_tag` у робочому каталозі агента: `~/actions-runner/_work/<repo>/<repo>/` на Linux, `C:\actions-runner\_work\<repo>\<repo>\` на Windows.

## 5. Розгортання й відкат

- **Звичайне розгортання:** push у `main`. Конвеєр перевіряє код, публікує образ `:<sha>` і запускає його на цій машині.
- **Автоматичний відкат:** якщо нова версія не отримала статус `healthy` за 60 с, `deploy.sh` запускає попередню версію з `deploy/.deployed_tag`, а задача deploy стає червоною.
- **Ручний відкат до будь-якої версії:**
  - через GitHub: відкрити в Actions запуск потрібного коміту й натиснути **Re-run jobs** → задача deploy. Буде розгорнуто образ `:<sha>` того коміту;
  - на машині розгортання, у робочому каталозі агента:

    ```bash
    DOCKERHUB_USERNAME=<логін> deploy/deploy.sh <sha>
    ```

    На Windows цю команду треба виконати в Git Bash.

## 6. Безпека

- Self-hosted runner виконує код з репозиторію на вашому комп'ютері. Задача deploy ніколи не запускається для pull request, але pull request зі стороннього форку може змінити сам файл конвеєра.
- Тому **або** репозиторій приватний, **або** в Settings → Actions → General, у розділі про запуск workflow з pull request форків, вибрано найсуворіший варіант: схвалення потрібне для **всіх** зовнішніх учасників.
- Токен Docker Hub зберігається лише в секретах GitHub і на машину розгортання не потрапляє.

## 7. Типові проблеми

| Симптом | Причина | Рішення |
|---|---|---|
| Задача deploy висить у стані «Waiting for a runner» | Агент вимкнений або комп'ютер спить | Запустити сервіс або `run.cmd`, вимкнути сон |
| `docker: command not found` / `docker: not recognized` у задачі deploy | Агент не бачить `docker` у PATH | Linux: перевірити `docker` від користувача сервісу. Windows: виправити PATH у файлі `C:\actions-runner\.path` і перезапустити сервіс |
| `permission denied ... docker.sock` (Linux) | Користувач сервісу не в групі `docker` | `sudo usermod -aG docker <user>`, перезапустити сервіс |
| `error during connect ... docker_engine` (Windows) | Docker Desktop не запущено або сервіс працює від `NETWORK SERVICE` | Запустити Docker Desktop; перевстановити сервіс від свого облікового запису |
| `cannot pull <sha>` | Задача publish не завершилася або репозиторій Docker Hub приватний | Перевірити задачу publish і видимість репозиторію |
| Відкату немає: `no previous version to roll back to` | Це перше розгортання на машині, `deploy/.deployed_tag` ще немає | Очікувано для першого запуску |
