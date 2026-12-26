# Публикация «Шпиля Таверны» для HSRegina

При готовых аккаунтах настройка занимает около пяти минут. Создание базы и первая публикация могут занять дополнительное время. GitHub Pages раздаёт игру по HTTPS, Supabase хранит общий рейтинг. После публикации домашний компьютер можно выключить.

## 1. Создайте рейтинг в Supabase

1. В [Supabase](https://supabase.com/dashboard) выберите **New project** и тариф Free. Для игры создайте отдельный проект. Сохраните пароль базы в менеджере паролей.
2. Откройте **SQL Editor → New query**, вставьте целиком содержимое [supabase/schema.sql](supabase/schema.sql) и нажмите **Run**. Схема создаст таблицы, ограничит доступ к ним через RLS и откроет функции рейтинга.
3. В **Connect** скопируйте **Project URL**. В **Settings → API Keys** возьмите публичный ключ **Publishable** (`sb_publishable_…`) или **Legacy anon**.
4. Откройте [docs/js/config.js](docs/js/config.js). Вставьте значения между имеющимися кавычками и сохраните файл.

| Переменная | Что указать |
|---|---|
| `SUPABASE_URL` | HTTPS-адрес вида `https://<project-ref>.supabase.co` без пути и без `/rest/v1` |
| `SUPABASE_ANON_KEY` | Публичный ключ из шага 3 |
| `VERIFY_TELEGRAM` | Для первого запуска оставьте `false` |

**Всё в папке `docs/` видно посетителям.** Никогда не помещайте в репозиторий токен бота, пароль базы, `service_role` или `sb_secret_…`. Если оставить оба поля Supabase пустыми, игра запустится с личным рейтингом на устройстве.

## 2. Загрузите проект на GitHub

Распакуйте архив. Убедитесь, что рядом с `README.md` лежат папки `docs/`, `supabase/`, `tests/` и скрытая `.github/workflows/`. Сохраните файлы `.gitignore` и `docs/.nojekyll`. Загружайте исходники целиком, без внешнего каталога архива. В репозитории путь к игре должен быть `docs/index.html`.

**Через GitHub Desktop.** Создайте новый репозиторий через **File → New repository**. Скопируйте в него всё содержимое распакованного проекта, включая скрытые файлы, кроме локальной папки `.git`, если она есть. Проверьте список изменений. Выберите **Commit to main → Publish repository**. Для GitHub Free снимите флажок **Keep this code private**.

**Через Git CLI.** Создайте [пустой публичный репозиторий](https://github.com/new) без README и лицензии. В PowerShell из папки распакованного проекта выполните команды ниже. Перед коммитом проверьте вывод `git status`. В нём не должно быть `.env`, базы данных или виртуального окружения.

```powershell
git init -b main
git add .
git status --short
git commit -m "Шпиль Таверны HSRegina"
$remote = Read-Host "Вставьте HTTPS-адрес пустого репозитория с окончанием .git"
git remote add origin $remote
git push -u origin main
```

## 3. Опубликуйте сайт и проверьте рейтинг

1. На GitHub откройте **Settings → Pages → Build and deployment → Source → GitHub Actions**. Готовый процесс публикации уже есть в [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml).
2. Откройте **Actions → Deploy Tavern Spire → Run workflow**, выберите `main` и подтвердите запуск. Это также исправит неудачную первую публикацию, если она стартовала до включения Pages. Дальше каждый push в `main` автоматически публикует содержимое `docs/`.
3. Скопируйте адрес из задания **deploy** или **Settings → Pages**. Обычно он выглядит как `https://<владелец>.github.io/<репозиторий>/`. Откройте его на телефоне. Отдельно проверьте результат процесса **Проверка игры и схемы** во вкладке Actions.
4. В **Settings → Secrets and variables → Actions → New repository secret** добавьте два секрета с именами `SUPABASE_URL` и `SUPABASE_ANON_KEY`. Используйте те же публичные значения, что в шаге 1. Они нужны процессу проверки доступности. Настройки самой игры по-прежнему берутся из `docs/js/config.js`.
5. Запустите **Actions → Supabase keepalive → Run workflow** на ветке `main`. Успешный запуск выведет дату игрового дня. Завершите забег дня и проверьте результат в рейтинге с другого устройства.

[Проверка доступности](.github/workflows/supabase-keepalive.yml) вызывает `keepalive()` примерно раз в три дня в 04:17 UTC, или 07:17 по Москве. Расписание работает с основной ветки и допускает задержки. После 60 дней без активности в публичном репозитории GitHub отключает автоматические запуски по расписанию. Для возобновления выберите **Actions → Supabase keepalive → Enable workflow**.

Проверка **не гарантирует непрерывную работу** бесплатной базы. Supabase может приостановить проект при низкой активности за семь дней. Следите за письмами сервиса. При необходимости восстановите проект в панели Supabase и повторите ручную проверку.

## 4. Создайте Mini App и закрепите ссылку

1. В [@BotFather](https://t.me/BotFather) отправьте `/newbot`, задайте название и свободный ник с окончанием `bot`. Сохраните выданный токен в менеджере паролей. Для существующего бота этот шаг пропустите.
2. Отправьте `/newapp`, выберите бота, укажите название «Шпиль Таверны», описание и обложку по запросу BotFather. В поле URL вставьте **полный адрес игры из GitHub Pages**, включая путь репозитория.
3. Задайте короткое имя приложения `game`. Получится ссылка `https://t.me/<BotName>/game`, где `<BotName>` заменяется ником без `@`. Проверьте ссылку из Telegram на телефоне.
4. Вставьте полученную ссылку в пост канала и закрепите его. Например, «⚔️ Шпиль Таверны открыт! У всех один герой и маршрут дня. Кто заберёт Топ-1?»

Прямая ссылка работает без отдельного обработчика бота. Для команд `/start` и `/top` воспользуйтесь [инструкцией по настройке webhook](supabase/BOT_RU.md).

## По желанию. Рейтинг с проверкой Telegram

По умолчанию игрок получает псевдоним по случайному ключу профиля. База проверяет сид дня, героя, этажи и формулу очков. Для соревнований можно дополнительно проверять подпись Telegram. Это подтверждает личность участника, но не воспроизводит сыгранные бои на сервере.

1. В **Supabase → Edge Functions → Secrets** добавьте `TELEGRAM_BOT_TOKEN` от того же бота. Серверный ключ Supabase функция получает из окружения платформы.
2. Установите [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started). Выполните в PowerShell из корня проекта команды ниже. Функция проверяет подписанную строку Telegram `initData`, поэтому проверку JWT на входе отключаем.

```powershell
supabase login
$projectRef = Read-Host "Введите project ref из Project URL"
supabase functions deploy verify-telegram-score --project-ref $projectRef --no-verify-jwt
```

3. В `docs/js/config.js` измените `VERIFY_TELEGRAM` на `true`, сохраните, сделайте коммит и отправьте его в `main`. После публикации завершите забег через ссылку Telegram и проверьте, что результат появился.
4. Чтобы база также отклоняла прямую отправку гостевых результатов и скрыла их из общего рейтинга, выполните в SQL Editor следующий запрос.

```sql
update private.spire_settings set verified_only = true where singleton;
```

Для возврата гостевого режима выполните тот же запрос с `false` и опубликуйте `VERIFY_TELEGRAM = false`. Ранее сохранённые результаты останутся в базе.

## Справка

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Расписание Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) · [Ключи Supabase](https://supabase.com/docs/guides/getting-started/api-keys) · [Приостановка Free](https://supabase.com/docs/guides/platform/free-project-pausing) · [Ссылки Telegram Mini Apps](https://core.telegram.org/bots/webapps#direct-link-mini-apps)
