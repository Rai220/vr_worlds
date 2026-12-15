// One entry per playable world. Local worlds live at worlds/<id>/.
// Use an explicit HTTPS "url" only when the world already lives on another site.
const worlds = [
  {
    id: "moscow_home",
    title: "Варшавская",
    description: "Прогулка по заснеженному бульвару в Москве",
    cover: "catalog/moscow_home.jpg",
    alt: "Новогодняя ёлка между освещёнными витринами на зимнем бульваре",
    tag: "Москва",
    icon: "pin",
    atmosphere: "snow",
    cpu: true,
  },
  {
    id: "moscow_flat",
    title: "Лето в Москве",
    description: "Прогулка с собакой и вид на Москву с 19-го этажа",
    cover: "catalog/moscow_flat.jpg",
    alt: "Светлая собака в кухне-гостиной с угловыми окнами и летней панорамой Москвы",
    tag: "Квартира",
    icon: "home",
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
