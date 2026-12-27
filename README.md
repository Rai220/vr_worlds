# Сфера

[Великий прилив](https://krestnikov.org/vr_worlds/worlds/eyra/?demo=1) · [Орбитальная станция](https://krestnikov.org/vr_worlds/worlds/eyra/?orbit=1) · [Открыть мир](https://krestnikov.org/vr_worlds/worlds/eyra/) · [Полёт со скатом](https://krestnikov.org/vr_worlds/worlds/eyra/?flight=1) · [Управление и физика](eyra/README.md)

![Ночь прилива](eyra/docs/surge.jpg)

Ветка `sources/eyra` содержит редактируемые исходники планеты Сфера. Сайт собирается из ветки `main`, где мир занимает `worlds/eyra/`. Исходный идентификатор сохраняет старые закладки.

## Собрать автономный HTML и сайт

Нужны Node.js 22.12+ и npm. Выполните из корня этой ветки.

```sh
cd eyra
npm ci
npm test
npm run build
```

Для запуска с диска откройте `eyra/eyra.html`. Файл работает без сети. Для запуска по HTTP выполните `npm run preview` из папки `eyra`. В соседней консоли из этой же папки запустите `npm run browser` для проверки в установленном Chrome.

## Обновить сайт

Чтобы проверить перенос в отдельной рабочей копии сайта, из корня этой ветки выполните следующие команды.

```sh
git worktree add --detach pages origin/main
cd eyra
npm run web
git -C ../pages status --short
```

Экспорт обновляет только каталог `pages/worlds/eyra/`. Публикация выполняется отдельным коммитом в `main` после проверки изменений. Для необязательных тестов WebXR подготовьте Python с Playwright, Pillow и NumPy, задайте `IWER` с путём к сборке `iwer.module.min.js`. Адаптер Sense включён в `eyra/tests`. В командах из [подробной инструкции](eyra/README.md) используйте Python из своего окружения.
