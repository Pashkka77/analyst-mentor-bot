# Отдельный репозиторий GitHub

1. В своём аккаунте Pashkka77 создай пустой репозиторий analyst-mentor-bot.
Для публичного портфолио выбери Public. Не добавляй README, .gitignore или лицензию на сайте: файлы уже в проекте.
2. В терминале VS Code из папки проекта:

~~~powershell
git init -b main
git config user.name "Pashkka77"
git config user.email "105487368+Pashkka77@users.noreply.github.com"
git add .
git status --short
~~~

Убедись, что .env и data не попали в список. Затем:

~~~powershell
git commit -m "Build analyst interview trainer MVP"
git remote add origin https://github.com/Pashkka77/analyst-mentor-bot.git
git push -u origin main
~~~

Если Git попросит вход, выполни его самостоятельно. Не записывай токены доступа в команды или remote URL.
Дальше развивай проект содержательными коммитами и релизами. Не нужно искусственно размножать коммиты.
