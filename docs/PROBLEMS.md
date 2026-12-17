# Журнал проблем

Проблеми, що виникли під час розробки й налагодження, з причиною та рішенням. Записи додаються в міру появи.

| № | Дата | Проблема | Причина | Рішення |
|---|---|---|---|---|
| 1 | 2026-12-17 | Після ввімкнення `proxy_ssl_verify on` NGINX повертав 502 на `/api/forecast`; у журналі `upstream SSL certificate verify error: (20:unable to get local issuer certificate)`. | `proxy_ssl_verify_depth` за замовчуванням 1, а ланцюжок сертифікатів Open-Meteo містить проміжний сертифікат. | `proxy_ssl_verify_depth 3;` у `nginx.conf`. Після перезбирання геокодинг і прогноз відповідають 200. |
| 2 | 2026-12-17 | `docker: command not found` у терміналі редактора, хоча Docker Desktop запущено. | Docker Desktop встановлено для одного користувача (`%LOCALAPPDATA%\Programs\DockerDesktop`); шлях `resources\bin` потрапив у PATH користувача, а редактор запущено раніше. | Перезапустити редактор або додати шлях у PATH поточного сеансу. Для self-hosted runner як сервісу перевірити, що `docker` є в PATH облікового запису сервісу. |
| 3 | 2026-12-17 | `docker exec <id> grep resolver /etc/nginx/conf.d/default.conf` у Git Bash шукав `C:/Program Files/Git/etc/nginx/...`. | Git Bash (MSYS) автоматично перетворює аргументи, схожі на POSIX-шляхи, на шляхи Windows. | `MSYS_NO_PATHCONV=1` перед командою. Врахувати в `deploy.sh`, якщо runner працюватиме з Git Bash. |
| 4 | 2026-12-17 | `shell: bash` у задачі deploy на Windows-runner виконав би `deploy.sh` у WSL, а не в Git Bash (там немає ні робочого каталогу агента, ні гарантованого `docker`). | `where bash` показав першим `C:\Windows\System32\bash.exe` (WSL), а Git Bash (`C:\Program Files\Git\bin`) у PATH відсутній. | Два кроки в задачі deploy з умовою `runner.os`: на Linux `shell: bash`, на Windows `shell: powershell` з викликом `& "$env:ProgramFiles\Git\bin\bash.exe" deploy/deploy.sh`. Коди виходу 0/1 перевірено. |
