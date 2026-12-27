# Команды Telegram без отдельного сервера

В личном чате `/start` открывает «Шпиль Таверны» кнопкой Web App. В группе кнопка ведёт в личный чат бота. Команда `/top` выводит десять лучших результатов дня по Москве. Для игры через меню Telegram эта функция необязательна.

## Игровые имена в рейтинге

Команда `/top` и вкладки дня, недели и общего рейтинга показывают игровое имя из `displayName`. В нём допустимы 2–24 символа, русские и латинские буквы, цифры, дефис, подчёркивание и обычные пробелы. Нужна хотя бы одна буква или цифра. Начальный `@` и лишние пробелы убираются. Ссылки, подстрока `http`, управляющие и невидимые символы не допускаются. Если подходящего имени нет, сервер подписывает строку «Странник» с шестью знаками отпечатка игрока.

При обновлении действующего проекта примените `supabase/schema.sql` целиком. Схема один раз заменит **все прежние подписи** на «Странник» с кодом, включая имена без `@`. Очки, места, достижения и составы колод сохраняются. Следующий принятый результат обновит имя во всех вкладках, даже если он ниже прежнего рекорда. Повторное применение схемы сохранит уже выбранные игровые имена.

Обновите клиент вместе со схемой. Старые версии могли отправлять прежнюю подпись в поле `displayName`. По одному этому полю сервер не может отличить личное имя от выбранного игрового. В режиме с проверкой Telegram обновите также функцию `verify-telegram-score` командой `supabase functions deploy verify-telegram-score --project-ref $projectRef --no-verify-jwt`. Она проверяет подпись и срок действия запуска и выводит ключ игрока из числового Telegram ID. Для совместимости с прежним RPC передаётся `p_username: null`. Новая схема игнорирует этот параметр даже от старой версии функции.

Для проверки на тестовом проекте после схемы выполните `supabase/tests.sql` в SQL Editor. Проверки включают смену подписи у старого рекорда, фильтрацию имён и повторную отправку результата. Команды установки бота приведены ниже.

## Установка

1. Опубликуйте игру по HTTPS и примените `supabase/schema.sql`. В [@BotFather](https://t.me/BotFather) создайте бота и сохраните токен в менеджере паролей. Используйте отдельного бота, если у существующего уже есть webhook или запущен polling.
2. В Supabase → Edge Functions → Secrets добавьте переменные из таблицы. Функция автоматически использует адрес проекта и публичный ключ Supabase. Доступ `service_role` ей не нужен.
3. В корне проекта после `supabase login` выполните команды ниже. Проверка JWT отключается для webhook, поскольку Telegram предъявляет собственный секретный заголовок.

| Переменная | Значение |
|---|---|
| `PUBLIC_WEBAPP_URL` | Полный HTTPS-адрес опубликованной игры, включая путь проекта GitHub Pages |
| `TELEGRAM_WEBHOOK_SECRET` | Новый случайный секрет, например 64 шестнадцатеричных символа из менеджера паролей. Храните отдельно от токена бота |
| `TELEGRAM_BOT_USERNAME` | Ник бота без `@`. Нужен для групповых ссылок и команд вида `/top@имя_бота` |

```powershell
$projectRef = Read-Host 'Project ref из настроек Supabase'
supabase functions deploy tavern-bot --project-ref $projectRef --no-verify-jwt
```

## Регистрация webhook

В том же интерактивном PowerShell с Python 3 выполните блок целиком. Введите токен BotFather и `TELEGRAM_WEBHOOK_SECRET` по запросу. Код проверит текущий адрес и остановится, если бот уже обслуживается другим webhook. Секреты вводятся скрыто, без записи в файлы и историю команд.

```powershell
$register = @'
import getpass, json, re, sys, urllib.request
project = sys.argv[1]
if not re.fullmatch('[a-z0-9-]+', project):
    sys.exit('Проверьте Project ref.')
url = 'https://' + project + '.supabase.co/functions/v1/tavern-bot'
token = getpass.getpass('Токен BotFather: ').strip()
secret = getpass.getpass('TELEGRAM_WEBHOOK_SECRET: ').strip()
if not re.fullmatch('[0-9]+:[A-Za-z0-9_-]+', token) or not re.fullmatch('[A-Za-z0-9_-]{32,256}', secret):
    sys.exit('Проверьте формат токена и секрета.')
def api(method, **params):
    try:
        req = urllib.request.Request('https://api.telegram.org/bot' + token + '/' + method,
            data=json.dumps(params).encode(), headers={'Content-Type': 'application/json'})
        with urllib.request.urlopen(req, timeout=15) as result:
            reply = json.load(result)
        if reply.get('ok'):
            return reply['result']
    except Exception:
        pass
    sys.exit('Нет подтверждения Telegram. Проверьте соединение и настройки бота.')
if api('getWebhookInfo')['url'] not in ('', url):
    sys.exit('Уже назначен другой webhook. Регистрация отменена.')
api('setWebhook', url=url, secret_token=secret, allowed_updates=['message'], drop_pending_updates=False)
if api('getWebhookInfo')['url'] != url:
    sys.exit('Telegram не подтвердил адрес.')
print('Webhook подключён. Проверьте /start и /top в Telegram.')
'@
python -c $register $projectRef
```

Проверьте обе команды в личном чате. В [меню бота](https://core.telegram.org/bots/webapps#launching-mini-apps-from-the-menu-button) можно отдельно указать тот же адрес игры. Для смены секрета обновите его в Supabase, затем повторите регистрацию. Не публикуйте секреты в GitHub, коде страницы или чате.

Обработчик возвращает [вызов sendMessage в ответе на webhook](https://core.telegram.org/bots/api#making-requests-when-getting-updates). Telegram не сообщает результат отправки такого сообщения. Токен бота нужен для регистрации и отдельно для проверки рекордов в `verify-telegram-score`. Обработчик не запрашивает приватные ключи игроков. Настройки и ограничения описаны в документации [Telegram](https://core.telegram.org/bots/api#setwebhook) и [Supabase](https://supabase.com/docs/guides/functions/secrets).

Автопроверка без сети на Node.js 22.6 или новее выполняется из корня проекта.

```powershell
node --experimental-strip-types --test supabase/tavern-bot.test.mjs
```
