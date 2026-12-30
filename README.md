# VR Worlds

[Выбрать мир](https://krestnikov.org/vr_worlds/)

Миры для обычного экрана и Sony PS VR2 на ПК. На главной выберите карточку мышью, касанием или стрелками и клавишей Enter. Пока вы выбираете, браузер загружает только меню и обложки.

| Мир | Что внутри |
| --- | --- |
| [Варшавская](https://krestnikov.org/vr_worlds/worlds/moscow_home/) | Заснеженный бульвар в Москве, площадь с ёлкой и освещённые витрины. [Управление](worlds/moscow_home/README.md) · [Исходники и инструкция, как сделать свой мир](https://github.com/Rai220/varshavskaya) · [Без WebGL](https://krestnikov.org/vr_worlds/worlds/moscow_home/?mode=cpu) |
| [Лето в Москве](https://krestnikov.org/vr_worlds/worlds/moscow_flat/) | Квартира на 19-м этаже, прогулка с собакой и летняя панорама города. [Управление](worlds/moscow_flat/README.md) · [Без WebGL](https://krestnikov.org/vr_worlds/worlds/moscow_flat/?mode=cpu) |
| [VR-гостиная](https://krestnikov.org/ps_vr2_room/) | Домашний кинозал, локальное видео, панорамы и американские горки. [Проект PS VR2 Room](https://github.com/Rai220/ps_vr2_room) · Требуется WebGL 2 |
| [Ламаное](https://krestnikov.org/vr_worlds/worlds/lamanoe/) | Усадьба в Полтавской области 1990-х годов, сад и дорога. [Управление](worlds/lamanoe/README.md) · [У стола](https://krestnikov.org/vr_worlds/worlds/lamanoe/?stop=54) · [Без WebGL](https://krestnikov.org/vr_worlds/worlds/lamanoe/?mode=cpu) |
| [Сфера](worlds/eyra/) | [Великий прилив](https://krestnikov.org/vr_worlds/worlds/eyra/?demo=1) · [Парящие сады](https://krestnikov.org/vr_worlds/worlds/eyra/?island=1) · [Орбитальная станция](https://krestnikov.org/vr_worlds/worlds/eyra/?orbit=1) · [Полёт со скатом](https://krestnikov.org/vr_worlds/worlds/eyra/?flight=1) · [Полярное сияние](https://krestnikov.org/vr_worlds/worlds/eyra/?sky=aurora) · [Исходники](https://github.com/Rai220/vr_worlds/tree/sources/eyra/eyra). Требуется WebGL 2. |

Для PS VR2 [подключите шлем к ПК](https://www.playstation.com/en-us/support/hardware/pc-ps-vr2-set-up/), запустите SteamVR с OpenXR и откройте выбранный мир в Chrome или Edge. На Варшавской нажмите **PS VR2 → Войти в VR**. В гостиной нажмите **Войти в VR**. В Ламаном нажмите **VR**. На Сфере выберите **VR → Войти в VR** и нажмите **R1** для смены фазы или **L3** для подъёма воды. В меню VR есть прямой вход на орбиту. Вернуться к главной можно кнопкой «Миры» в прогулке или через «Назад» в браузере.

## Локальный запуск

В корне репозитория выполните `python3 -m http.server 8000 --bind 127.0.0.1`. Затем откройте [каталог](http://127.0.0.1:8000/). Гостиная размещена отдельно, для неё нужен доступ к сети.

## Как добавить мир

Сохраните веб-сборку в `worlds/<id>/`, обложку в `catalog/` и добавьте запись в [список миров](catalog/worlds.js). Для отдельно размещённого мира достаточно обложки и записи с HTTPS-адресом. [Практика сборки и проверки](AGENTS.md).
