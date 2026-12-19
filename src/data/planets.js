export const SUN = { id: 'sun', name: 'Quyosh', color: '#ffb347', fact: 'Tizim markazidagi yulduz — barcha sayyoralar uning atrofida aylanadi.' }

// Real Solar System planets, scaled for the screen (sizes and distances are
// compressed, but order, colours, tilt and relative speed follow reality).
export const SOLAR_PLANETS = [
  { id: 'mercury', name: 'Merkuriy', color: '#b9b2a6', radius: 0.8, orbit: 6.0, period: 0.24, day: 58.6, tilt: 0.03, fact: 'Quyoshga eng yaqin sayyora — bir yili atigi 88 kun.' },
  { id: 'venus', name: 'Venera', color: '#e6b96a', radius: 1.2, orbit: 8.9, period: 0.62, day: -243, tilt: 177, fact: 'Eng issiq sayyora — qalin bulutlari issiqlikni ushlab turadi.' },
  { id: 'earth', name: 'Yer', color: '#3f8ede', radius: 1.25, orbit: 12.0, period: 1, day: 1, tilt: 23.4, fact: 'Hayot mavjud bo‘lgan yagona ma’lum sayyora — bizning uyimiz.' },
  { id: 'mars', name: 'Mars', color: '#d26a40', radius: 0.95, orbit: 14.9, period: 1.88, day: 1.03, tilt: 25.2, fact: 'Qizil sayyora — unda Quyosh tizimidagi eng baland tog‘ bor.' },
  { id: 'jupiter', name: 'Yupiter', color: '#d4a77a', radius: 2.7, orbit: 20.0, period: 11.86, day: 0.41, tilt: 3.1, fact: 'Eng katta sayyora — Buyuk Qizil Dog‘ asrlar davomida aylanmoqda.' },
  { id: 'saturn', name: 'Saturn', color: '#e0c98e', radius: 2.25, orbit: 26.2, period: 29.4, day: 0.44, tilt: 26.7, rings: true, fact: 'Muz va toshlardan iborat ajoyib halqalari bilan mashhur.' },
  { id: 'uranus', name: 'Uran', color: '#7fd3dc', radius: 1.6, orbit: 31.4, period: 84, day: -0.72, tilt: 97.8, fact: 'Yonboshlab aylanadi — o‘qi deyarli 98° ga og‘gan.' },
  { id: 'neptune', name: 'Neptun', color: '#4a70d6', radius: 1.55, orbit: 35.6, period: 164.8, day: 0.67, tilt: 28.3, fact: 'Eng shamolli sayyora — shamol tezligi 2000 km/soatga yetadi.' },
]

export const EXTRA_WONDERS = [
  { id: 'belt', name: 'Asteroidlar kamari', color: '#a89c8e', fact: 'Mars va Yupiter orasidagi millionlab tosh parchalari.' },
  { id: 'moon', name: 'Oy', color: '#c9c6bf', fact: 'Yerning sodiq hamrohi — har doim bir tomoni bilan qaraydi.' },
]
