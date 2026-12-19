export const systems = [
  {
    id: 'solar', name: 'Solar System', ru: { tagline: 'Личная система планет вашего близкого человека.', description: 'Солнце, восемь планет и цвета, вдохновлённые вашими ответами, — личная вселенная.' }, tier: 'free', price: 0,
    tagline: 'Yaqin insoningizning o‘ziga xos sayyoralar tizimi.',
    description: 'Quyosh, sakkizta planeta va javoblaringizdan ilhomlangan ranglar bilan shaxsiy koinot.',
    accent: '#7bd9d0', colors: ['#f7b85b', '#68c8df', '#7bd9d0'],
  },
  {
    id: 'galaxy', name: 'Galaxy World', ru: { tagline: 'Таинственная, глубокая и бесконечная галактика.', description: 'Яркое ядро, цветные звёзды и спиральная галактика, созданная по вашим ответам.' }, tier: 'premium', priceKey: 'galaxy',
    tagline: 'Sirli, chuqur va cheksiz galaktika.',
    description: 'Yorqin yadro, rangli yulduzlar va javoblaringiz asosida yaratilgan spiral galaktika.',
    accent: '#b9a2ff', colors: ['#8d70ff', '#ed88dc', '#6ee6ff'],
  },
  {
    id: 'ocean', name: 'Ocean World', ru: { tagline: 'Подводный мир в объятиях синей тишины.', description: 'Глубокий океан, полный лучей света, медуз и кораллов.' }, tier: 'premium', priceKey: 'ocean',
    tagline: 'Moviy sokinlik bag‘ridagi suv osti olami.',
    description: 'Yorug‘lik nurlari, meduzalar va marjonlar bilan to‘la chuqur okean.',
    accent: '#62d8ef', colors: ['#48cbe8', '#7889ff', '#68f0cb'],
  },
  {
    id: 'fantasy', name: 'Fantasy World', ru: { tagline: 'Волшебные острова и замки в небе.', description: 'Королевство из кристаллов, парящих островов и волшебной пыли.' }, tier: 'premium', priceKey: 'fantasy',
    tagline: 'Sehrli orollar va osmondagi qal’alar.',
    description: 'Kristallar, suzuvchi orollar va sehrli changlardan yaralgan qirollik.',
    accent: '#e5a7ff', colors: ['#d798ff', '#ffc87c', '#9d9cff'],
  },
  {
    id: 'cyberpunk', name: 'Cyberpunk World', ru: { tagline: 'Город будущего, пробуждённый неоном.', description: 'Футуристическое пространство, освещённое голограммами и электрическими линиями.' }, tier: 'premium', priceKey: 'cyberpunk',
    tagline: 'Neonlar bilan uyg‘ongan kelajak shahri.',
    description: 'Hologrammalar va elektr chiziqlari bilan yoritilgan futuristik makon.',
    accent: '#4fffe1', colors: ['#47ffe0', '#ff4ecb', '#7b6cff'],
  },
  {
    id: 'dream', name: 'Dream World', ru: { tagline: 'Нежный мир, где парят мечты.', description: 'Тихий сон среди пастельных облаков, луны и парящих островов.' }, tier: 'premium', priceKey: 'dream',
    tagline: 'Orzular suzib yuradigan mayin olam.',
    description: 'Pastel bulutlar, oy va suzuvchi orollar orasidagi sokin tush.',
    accent: '#ffc8e6', colors: ['#ffc8e6', '#b9b8ff', '#a8e7ff'],
  },
  {
    id: 'nature', name: 'Nature World', ru: { tagline: 'Зелёная жизнь и спокойная сила природы.', description: 'Природный мир, расцветший горами, лесами и водопадами.' }, tier: 'premium', priceKey: 'nature',
    tagline: 'Yashil hayot va tabiatning sokin kuchi.',
    description: 'Tog‘lar, o‘rmonlar va sharsharalar bilan yashnagan tabiiy dunyo.',
    accent: '#9be28e', colors: ['#91d98c', '#58cbb2', '#f4d184'],
  },
]

export const pricing = {
  currency: 'XTR',
  prices: {
    galaxy: 75,
    ocean: 75,
    fantasy: 75,
    cyberpunk: 95,
    dream: 75,
    nature: 75,
  },
}

export const priceForSystem = (system) => system?.priceKey ? pricing.prices[system.priceKey] : 0

export const systemText = (system, lang) => (lang === 'ru' && system?.ru ? system.ru : { tagline: system?.tagline, description: system?.description })
