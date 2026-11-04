# Рабочий запуск — 4 ноября 2026

Бот: https://t.me/SA_BA_MENTOR_BOT
Исходники: https://github.com/Pashkka77/analyst-mentor-bot
Обработчик: https://analyst-mentor-bot.telegram-analyst-mentor-bot.workers.dev
Проверка доступности: GET /health

Развёрнут Cloudflare Worker с базой D1. Платные планы и услуги при настройке не подключались. Действуют ограничения бесплатного тарифа Cloudflare.

BOT_TOKEN и WEBHOOK_SECRET сохранены в секретах Worker. Секретов и пользовательской базы в Git нет.

Прогресс из локальной SQLite перенесён в D1. Локальная SQLite не изменялась. После перехода актуальный прогресс хранится в D1; локальная копия автоматически не синхронизируется.

Проверено: npm test, npm run check, /health = 200, webhook без секрета = 403, с правильным секретом = 200. Очередь Telegram обработана. Пользователь подтвердил появление меню по /start.

При первоначальной активации workers.dev была временная ошибка TLS. Адрес затем начал отвечать; getWebhookInfo может сохранять прежнее сообщение last_error_message даже после успешной доставки. Оценивайте его вместе с датой ошибки и текущими pending_update_count и ответами бота.

Не запускайте параллельно локальный polling. Для обновления Worker: npx wrangler@4 deploy из папки проекта после входа в Cloudflare. Не меняйте привязку DB без миграции данных. Резервное копирование облачного прогресса: npx wrangler@4 d1 export analyst-mentor-bot --remote --output <путь-вне-репозитория.sql>.
