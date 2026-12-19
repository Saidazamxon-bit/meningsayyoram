// Real Solar System planets, scaled for the screen (sizes and distances are
// compressed, but order, colours, tilt and relative speed follow reality).
export const SOLAR_PLANETS = [
  { id: 'mercury', name: 'Merkuriy', radius: 0.55, orbit: 5.2, period: 0.24, day: 58.6, tilt: 0.03, fact: 'Quyoshga eng yaqin sayyora — bir yili atigi 88 kun.' },
  { id: 'venus', name: 'Venera', radius: 0.86, orbit: 7.2, period: 0.62, day: -243, tilt: 177, fact: 'Eng issiq sayyora — qalin bulutlari issiqlikni ushlab turadi.' },
  { id: 'earth', name: 'Yer', radius: 0.9, orbit: 9.5, period: 1, day: 1, tilt: 23.4, fact: 'Hayot mavjud bo‘lgan yagona ma’lum sayyora — bizning uyimiz.' },
  { id: 'mars', name: 'Mars', radius: 0.66, orbit: 11.7, period: 1.88, day: 1.03, tilt: 25.2, fact: 'Qizil sayyora — unda Quyosh tizimidagi eng baland tog‘ bor.' },
  { id: 'jupiter', name: 'Yupiter', radius: 2.0, orbit: 15.4, period: 11.86, day: 0.41, tilt: 3.1, fact: 'Eng katta sayyora — Buyuk Qizil Dog‘ asrlar davomida aylanmoqda.' },
  { id: 'saturn', name: 'Saturn', radius: 1.65, orbit: 19.6, period: 29.4, day: 0.44, tilt: 26.7, rings: true, fact: 'Muz va toshlardan iborat ajoyib halqalari bilan mashhur.' },
  { id: 'uranus', name: 'Uran', radius: 1.2, orbit: 23.1, period: 84, day: -0.72, tilt: 97.8, fact: 'Yonboshlab aylanadi — o‘qi deyarli 98° ga og‘gan.' },
  { id: 'neptune', name: 'Neptun', radius: 1.15, orbit: 26.2, period: 164.8, day: 0.67, tilt: 28.3, fact: 'Eng shamolli sayyora — shamol tezligi 2000 km/soatga yetadi.' },
]

export const EXTRA_WONDERS = [
  { id: 'belt', name: 'Asteroidlar kamari', fact: 'Mars va Yupiter orasidagi millionlab tosh parchalari.' },
  { id: 'moon', name: 'Oy', fact: 'Yerning sodiq hamrohi — har doim bir tomoni bilan qaraydi.' },
]
