# Cloudflare Workers Free + D1

В этом окружении облачный запуск не выполнен. Нужен аккаунт Cloudflare; платные услуги не включай.
Сначала проверь регистрацию и доступность Workers/D1 в своём аккаунте.

1. Из папки проекта запусти npx wrangler@4 login (вход выполняешь сам).
2. Создай БД: npx wrangler@4 d1 create analyst-mentor-bot.
3. Перенеси возвращённый database_id в wrangler.toml.
4. Примени схему: npx wrangler@4 d1 execute analyst-mentor-bot --remote --file=schema.sql.
5. Сохрани токен: npx wrangler@4 secret put BOT_TOKEN. Вводи его только в появившийся запрос.
6. Сгенерируй случайный секрет: node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))".
7. Сохрани его через npx wrangler@4 secret put WEBHOOK_SECRET и добавь ту же строку в локальный .env как WEBHOOK_SECRET=... .
8. Разверни Worker: npx wrangler@4 deploy.
9. Останови локальный npm start. Установи webhook:

~~~powershell
node --env-file=.env scripts/webhook.js https://ТВОЙ-WORKER.workers.dev/telegram
~~~

10. Проверь /health и полный сценарий в Telegram. Обработчик принимает POST /telegram только с секретом Telegram.

Не публикуй .env, .dev.vars и каталог data. Используй Workers Free.
Бесплатные лимиты означают ограниченную ёмкость, а не неограниченный бесплатный хостинг.
Документация: https://developers.cloudflare.com/workers/platform/pricing/
https://developers.cloudflare.com/d1/platform/pricing/
https://core.telegram.org/bots/api#setwebhook
