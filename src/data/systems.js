export const systems = [
  {
    id: 'solar', name: 'Solar System', tier: 'free', price: 0,
    tagline: 'Yaqin insoningizning o‘ziga xos sayyoralar tizimi.',
    description: 'Quyosh, sakkizta planeta va javoblaringizdan ilhomlangan ranglar bilan shaxsiy koinot.',
    accent: '#7bd9d0', colors: ['#f7b85b', '#68c8df', '#7bd9d0'],
  },
  {
    id: 'galaxy', name: 'Galaxy World', tier: 'premium', priceKey: 'galaxy',
    tagline: 'Sirli, chuqur va cheksiz galaktika.',
    description: 'Yorqin yadro, rangli yulduzlar va javoblaringiz asosida yaratilgan spiral galaktika.',
    accent: '#b9a2ff', colors: ['#8d70ff', '#ed88dc', '#6ee6ff'],
  },
  {
    id: 'ocean', name: 'Ocean World', tier: 'premium', priceKey: 'ocean',
    tagline: 'Moviy sokinlik bag‘ridagi suv osti olami.',
    description: 'Yorug‘lik nurlari, meduzalar va marjonlar bilan to‘la chuqur okean.',
    accent: '#62d8ef', colors: ['#48cbe8', '#7889ff', '#68f0cb'],
  },
  {
    id: 'fantasy', name: 'Fantasy World', tier: 'premium', priceKey: 'fantasy',
    tagline: 'Sehrli orollar va osmondagi qal’alar.',
    description: 'Kristallar, suzuvchi orollar va sehrli changlardan yaralgan qirollik.',
    accent: '#e5a7ff', colors: ['#d798ff', '#ffc87c', '#9d9cff'],
  },
  {
    id: 'cyberpunk', name: 'Cyberpunk World', tier: 'premium', priceKey: 'cyberpunk',
    tagline: 'Neonlar bilan uyg‘ongan kelajak shahri.',
    description: 'Hologrammalar va elektr chiziqlari bilan yoritilgan futuristik makon.',
    accent: '#4fffe1', colors: ['#47ffe0', '#ff4ecb', '#7b6cff'],
  },
  {
    id: 'dream', name: 'Dream World', tier: 'premium', priceKey: 'dream',
    tagline: 'Orzular suzib yuradigan mayin olam.',
    description: 'Pastel bulutlar, oy va suzuvchi orollar orasidagi sokin tush.',
    accent: '#ffc8e6', colors: ['#ffc8e6', '#b9b8ff', '#a8e7ff'],
  },
  {
    id: 'nature', name: 'Nature World', tier: 'premium', priceKey: 'nature',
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
