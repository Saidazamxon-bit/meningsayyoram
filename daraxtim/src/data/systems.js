// Tree looks. "classic" is free; the others unlock when enough friends
// open the app through your invite link.
export const systems = [
  {
    id: 'classic', tier: 'free', price: 0,
    name: 'Bahor bog‘i', tagline: 'Yam-yashil, quyoshli bahor daraxti.', description: 'Yashil barglar, gullar va javoblaringizdan pishgan mevalar.',
    ru: { name: 'Весенний сад', tagline: 'Зелёное солнечное весеннее дерево.', description: 'Зелёная листва, цветы и плоды, созревшие из ваших ответов.' },
    accent: '#2f9e5a', colors: ['#6cc46a', '#2f9e5a', '#ffd34d'],
  },
  {
    id: 'sakura', tier: 'premium', invites: 1,
    name: 'Sakura', tagline: 'Pushti gullar yomg‘iri ostidagi daraxt.', description: 'Butun shoxlari pushti gul bilan qoplangan, gulbarglar shamolda uchadi.',
    ru: { name: 'Сакура', tagline: 'Дерево под дождём розовых лепестков.', description: 'Ветви в розовых цветах, лепестки кружатся на ветру.' },
    accent: '#ff8fb1', colors: ['#ffc2d4', '#ff8fb1', '#fff0f4'],
  },
  {
    id: 'archa', tier: 'premium', invites: 5,
    name: 'Qishki archa', tagline: 'Qor, chiroqlar va yulduz — Yangi yil archasi.', description: 'Qor yog‘ayotgan kecha, rang-barang chiroqlar va tepasida oltin yulduz.',
    ru: { name: 'Зимняя ёлка', tagline: 'Снег, огоньки и звезда — новогодняя ёлка.', description: 'Снежный вечер, разноцветные огоньки и золотая звезда на макушке.' },
    accent: '#1e7a52', colors: ['#e9f3ff', '#1e7a52', '#ff5a36'],
  },
  {
    id: 'kuz', tier: 'premium', invites: 3,
    name: 'Oltin kuz', tagline: 'Qizg‘ish-sariq barglar to‘kilayotgan kuz.', description: 'Olovrang barglar, iliq quyosh va shamolda raqs tushayotgan yaproqlar.',
    ru: { name: 'Золотая осень', tagline: 'Осень с опадающей рыжей листвой.', description: 'Огненная листва, тёплое солнце и танцующие на ветру листья.' },
    accent: '#ff8a2a', colors: ['#ffb347', '#ff6b2c', '#c8452a'],
  },
  {
    id: 'oltin', tier: 'premium', invites: 10,
    name: 'Sehrli oltin', tagline: 'Oltin barglar va uchqunlar — ertak daraxti.', description: 'Yaltiroq oltin yaproqlar va atrofida uchib yurgan sehrli uchqunlar.',
    ru: { name: 'Волшебное золото', tagline: 'Золотые листья и искры — дерево из сказки.', description: 'Сияющие золотые листья и порхающие вокруг волшебные искры.' },
    accent: '#e8a900', colors: ['#ffe27a', '#f2b200', '#fff6c9'],
  },
  {
    id: 'tun', tier: 'premium', invites: 7,
    name: 'Tungi bog‘', tagline: 'Oy nuri va yaltiroq qurtlar bog‘i.', description: 'Sokin tun, to‘lin oy va barglar orasida uchib yurgan yaltiroq qurtlar.',
    ru: { name: 'Ночной сад', tagline: 'Сад лунного света и светлячков.', description: 'Тихая ночь, полная луна и светлячки среди листвы.' },
    accent: '#3fd0c9', colors: ['#1d1b3a', '#3fd0c9', '#ffe27a'],
  },
]

export const invitesForSystem = (system) => system?.invites || 0

export const isUnlocked = (system, inviteCount) => system?.tier === 'free' || inviteCount >= invitesForSystem(system)

export const systemText = (system, lang) => {
  const base = { name: system?.name, tagline: system?.tagline, description: system?.description }
  return lang === 'ru' && system?.ru ? { ...base, ...system.ru } : base
}

export const DARK_STYLES = ['tun']
