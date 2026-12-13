// One entry per playable world. Local worlds live at worlds/<id>/.
// Use an explicit HTTPS "url" only when the world already lives on another site.
const worlds = [
  {
    id: "moscow_home",
    title: "Варшавская",
    description: "Прогулка по зимней Москве с Риззи и Балу",
    cover: "catalog/moscow_home.jpg",
    alt: "Заснеженный бульвар, новогодняя ёлка и Риззи с Балу у витрин",
    tag: "Москва",
    icon: "pin",
    atmosphere: "snow",
    cpu: true,
  },
  {
    id: "ps_vr2_room",
    title: "VR-гостиная",
    description: "Большой экран, панорамы и американские горки",
    cover: "catalog/ps_vr2_room.jpg",
    alt: "Домашний кинозал с видом на вечерний город и закатом на большом экране",
    tag: "Кино и игры",
    icon: "film",
    url: "https://krestnikov.org/ps_vr2_room/",
    webgl2: true,
  },
];
