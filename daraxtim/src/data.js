import { categoriesRu, questionSetsRu, choicesRu } from './data.ru'

export const categories = [
  { id: 'friends', title: 'Do‘stlar', description: 'Do‘stlaringiz haqida qanchalik bilasiz?', icon: 'handshake', color: '#3AA27A', tint: '#DDF3EA' },
  { id: 'lover', title: 'Sevgilim', description: 'Sevgan insoningizni qay darajada bilasiz?', icon: 'heart', color: '#E8735F', tint: '#FFE3D9' },
  { id: 'family', title: 'Oila', description: 'Oilangiz haqidagi qiziqarli savollar', icon: 'home', color: '#E0A93A', tint: '#FFF0C7' },
  { id: 'colleague', title: 'Hamkasblar', description: 'Ishdagi yaqinlaringizni sinab ko‘ring', icon: 'briefcase', color: '#5B8DD6', tint: '#DEE3FF' },
  { id: 'classmate', title: 'Sinfdoshlar', description: 'Maktab xotiralari va do‘stlik', icon: 'graduation', color: '#D9779F', tint: '#FBDDEC' },
  { id: 'sport', title: 'Sport', description: 'Sportdagi sheriklaringiz haqida', icon: 'trophy', color: '#3FA6BF', tint: '#D8F0F8' },
]

const questionSets = {
  friends: [
    'Eng sevimli birgalikdagi xotiramiz?',
    'Men ko‘pincha qanday kayfiyatda bo‘laman?',
    'Mening eng kuchli fazilatlarimdan biri?',
    'Do‘stlar orasida meni nimam bilan tanigan?',
    'Menga eng yoqadigan go‘zal hazil?',
    'Qaysi taomni men bilan birga tanlaymiz?',
    'Meni birinchi bo‘lib ko‘rganingizda nima deb o‘ylagansiz?',
    'Birgalikda bajarmoqchi bo‘lgan orzuyimiz?',
    'Men qayg‘uli bo‘lsam, meni qanday quvontirasiz?',
    'Biz uchun eng unutilmas kun?',
  ],
  lover: [
    'Men har doim nimalarni qadrlayman?',
    'Bizning birinchi xotiramiz nimadan boshlangan?',
    'Menga eng yoqadigan muomala uslubingiz?',
    'Qaysi kichik detallaringizni men yoqtiraman?',
    'Men qayg‘uli bo‘lsam, meni nima tinchlantiradi?',
    'Birgalikdagi eng orzu qiladigan joyimiz?',
    'Mening eng ko‘zga tashlanadigan xususiyatim?',
    'Biz birga nima qilishni ko‘proq yoqtiramiz?',
    'Sizga men bilan eng yoqimli lahza?',
    'Kelajakka birgalikda nima qo‘shmoqchimiz?',
  ],
  family: [
    'Oilada meni qanday deb eslaysiz?',
    'Mening eng yoqadigan oilaviy an’anam?',
    'Men bolaligimda eng ko‘p nimani qilganman?',
    'Oilaviy birgalikda xotirada qolgan lahza?',
    'Mening oilaga olib kelgan eng yaxshi fazilatim?',
    'Qaysi taomni men bilan bog‘laysiz?',
    'Men stressli bo‘lsam nima qilaman?',
    'Oilamizga eng yoqadigan mashg‘ulot?',
    'Kelajakda oilaga qanday xotira taqdim etmoqchiman?',
    'Oilada bir-birimizga eng ko‘p nima deyamiz?',
  ],
  colleague: [
    'Ishda meni eng kuchli tomoni?',
    'Birgalikda eng qiziqarli loyiha?',
    'Men ish joyida qanday kayfiyat yarataman?',
    'Mening eng ko‘p yordam beradigan fazilatlarim?',
    'Stresli kunlarda meni qanday xatti-harakatim?',
    'Menga eng yoqadigan ish tamoyilim?',
    'Jamoa uchun eng foydali g‘oyam?',
    'Ishdagi eng yaxshi xotiramiz?',
    'Kelajakdagi birgalikdagi maqsadimiz?',
    'Jamoada meni nima bilan ko‘proq eslaysiz?',
  ],
  classmate: [
    'Maktabda meni eng birinchi nimam bilan eslaysiz?',
    'Birgalikda eng kulgili hodisa?',
    'Dars vaqtida mening eng yaxshi fazilatim?',
    'Bizga yoqadigan qaysi o‘qituvchi yoki sinf xotirasi?',
    'Meni birga o‘zimizni qanday deb ko‘ramiz?',
    'Sinfdoshlar orasida eng ko‘p nimani muhokama qilganmiz?',
    'Oramizdagi eng unutilmas sayohat yoki ekskursiya?',
    'Menning qaysi orzumni eslaysiz?',
    'Do‘stlikni saqlab qolgan eng muhim tushunchamiz?',
    'Kelajakda birgalikda nimalarni bajarmoqchimiz?',
  ],
  sport: [
    'Sportda mening eng kuchli tomonim?',
    'Birgalikdagi eng yaxshi musobaqa xotirasi?',
    'Mashg‘ulotdan oldin menga qanday ruh berasiz?',
    'Jamoamizdagi mening o‘rnim?',
    'Eng ko‘p yoqtiradigan sportchi fazilatim?',
    'Birgalikdagi eng kulgili sport lahzasi?',
    'Men nimalarga ishonch bilan qodirman?',
    'Birgalikda yutmoqchi bo‘lgan maqsad?',
    'Men mag‘lubiyatdan keyin qanday kayfiyatga kiraman?',
    'Eng unutilmas g‘alabamiz nimaga bog‘liq?',
  ],
}

const choicesByCategory = {
  friends: [
    ['Birga kulganimiz', 'Kutilmagan sayohat', 'Uzoq suhbatimiz', 'Bir-birimizga yordam berganimiz'],
    ['Quvnoq va sho‘x', 'Bosiq va mulohazali', 'Doim qiziquvchan', 'Mehribon va g‘amxo‘r'],
    ['Mehribonligim', 'Hazilkashligim', 'Sadoqatim', 'Samimiyligim'],
    ['Hazillarim bilan', 'Ishonchli ekanim bilan', 'Har qanday payt yonimdaligim bilan', 'G‘oyalarim bilan'],
    ['Yengil hazil', 'Kutilmagan sovg‘a', 'Samimiy maqtov', 'Birga kulib o‘tirish'],
    ['Osh va salat', 'Pitsa va film', 'Shirinlik va choy', 'Ko‘cha taomlari'],
    ['Darrov do‘stlashamiz deb', 'Juda jiddiy deb', 'Qiziqarli inson deb', 'Avvaliga tortinchoq deb'],
    ['Birga sayohat qilish', 'Yangi loyiha boshlash', 'Katta maqsadga erishish', 'Yana ko‘p xotira yig‘ish'],
    ['Yaqin suhbat bilan', 'Sevimli taom bilan', 'Sayrga olib chiqib', 'Hazil qilib kayfiyatimni ko‘tarib'],
    ['Birga nishonlagan kun', 'Uzoq suhbatlashgan kecha', 'Kutilmagan uchrashuv', 'Bir-birimizni qo‘llagan payt'],
  ],
  lover: [
    ['Ishonch va sadoqatni', 'Mayda e’tiborlarni', 'Samimiy suhbatni', 'Birga vaqt o‘tkazishni'],
    ['Tasodifiy uchrashuvdan', 'Do‘stlar tanishtirganidan', 'Bir xabardan', 'Birgalikdagi tadbirdan'],
    ['Mehrli so‘zlarni', 'Amaliy g‘amxo‘rlikni', 'Kutilmagan e’tiborni', 'Birga vaqt ajratishni'],
    ['Tabassumingizni', 'Ovozingizni', 'Mehribonligingizni', 'Qiziqarli odatlaringizni'],
    ['Bag‘rimga bosish', 'Tinch suhbatlashish', 'Birga sayr qilish', 'Sevimli qo‘shig‘imizni tinglash'],
    ['Dengiz bo‘yini', 'Tog‘lar bag‘rini', 'Tarixiy shaharni', 'Yulduzlar ostidagi sokin joyni'],
    ['Samimiyligimni', 'Qat’iyatimni', 'Mehribonligimni', 'Quvnoqligimni'],
    ['Birga ovqat tayyorlashni', 'Sayrga chiqishni', 'Film tomosha qilishni', 'Yangi joylarni kashf etishni'],
    ['Kutilmagan uchrashuv', 'Birga kulgan oqshom', 'Samimiy suhbat', 'Kichik, mehrli e’tibor'],
    ['Birgalikda sayohat qilish', 'Orzudagi uyimizni yaratish', 'Yangi an’analar boshlash', 'Bir-birimizni doim qo‘llash'],
  ],
  family: [
    ['Quvnoq va sho‘x', 'G‘amxo‘r va mehribon', 'Tinchliksevar', 'Hamma ishga ulguradigan'],
    ['Bayram dasturxoni', 'Birga sayr qilish', 'Oilaviy suratlar', 'Dam olish kunidagi nonushta'],
    ['O‘yin o‘ynardim', 'Ko‘p savol berardim', 'Hamma bilan gaplashardim', 'Biror narsa yasardim'],
    ['Birgalikdagi safar', 'Bayramdagi kulgilar', 'Kechki suhbatlar', 'Qiyin paytdagi birdamlik'],
    ['Mehr ulashishim', 'Mas’uliyatim', 'Hazilkashligim', 'Hamma narsaga qiziqishim'],
    ['Uy taomlari', 'Shirin pishiriqlar', 'Bayramona palov', 'Birga tayyorlagan taom'],
    ['Sokinlashib o‘ylayman', 'Yaqinim bilan gaplashaman', 'Sayrga chiqaman', 'Sevimli mashg‘ulotimga berilaman'],
    ['Birga ovqatlanish', 'Sayr va suhbat', 'O‘yin yoki viktorina', 'Eski suratlarni ko‘rish'],
    ['Unutilmas oilaviy sayohat', 'Yangi an’anani boshlash', 'Birgalikda katta bayram', 'Mehrga to‘la oddiy kun'],
    ['Bir-birimizni qo‘llaymiz', 'Hazillashib turamiz', 'Birga ovqatlanamiz', 'Mehrimizni so‘z bilan aytamiz'],
  ],
  colleague: [
    ['Muammoga yechim topishim', 'Jamoani ruhlantirishim', 'Tartibli ishlashim', 'Yangi g‘oyalarim'],
    ['Murakkab vazifani bajarganimiz', 'Yangi loyiha boshlaganimiz', 'Muddatni birga uddalaganimiz', 'Mijozga yaxshi natija berganimiz'],
    ['Ishonchli va sokin', 'Faol va ilhomli', 'Tartibli va aniq', 'Samimiy va ochiq'],
    ['Tinglay olishim', 'Mas’uliyatni olishim', 'Bilim ulashishim', 'Yordamga tayyorligim'],
    ['Vazifalarni tartiblayman', 'Jamoaga dalda beraman', 'Tanaffusni eslataman', 'Yechimni tez izlayman'],
    ['Sifatni qadrlash', 'Ochiq muloqot', 'Jamoaviy hamkorlik', 'Doimiy o‘rganish'],
    ['Jarayonni soddalashtirish', 'Yangi xizmat yaratish', 'Mijoz tajribasini yaxshilash', 'Jamoa bilimini oshirish'],
    ['Birgalikdagi muvaffaqiyat', 'Qiziqarli taqdimot', 'Jamoaviy tadbir', 'Ustozona maslahat'],
    ['Katta loyihani yakunlash', 'Yangi mahorat o‘rganish', 'Kuchli jamoa tuzish', 'Foydali g‘oyani amalga oshirish'],
    ['Ishonchliligim bilan', 'Muammoga yechim topishim bilan', 'Ijobiy kayfiyatim bilan', 'Aniq fikrlarim bilan'],
  ],
  classmate: [
    ['Quvnoq hazillarim', 'Darsdagi faolligim', 'Do‘stlarga yordamim', 'Qiziq savollarim'],
    ['Darsda kulib yuborganimiz', 'Tanaffusdagi voqea', 'Sinf safari', 'Bayramga tayyorgarlik'],
    ['Qiziquvchanligim', 'Tirishqoqligim', 'Ijodkorligim', 'Do‘stona munosabatim'],
    ['Qiziqarli darslar', 'Ustozning hazili', 'Sinf tadbiri', 'Birgalikdagi loyiha'],
    ['Eng quvnoq sinfdosh', 'Ishonchli do‘st', 'Tinib-tinchimas ijodkor', 'Sokin kuzatuvchi'],
    ['Kelajak rejalari', 'Sevimli musiqa', 'Maktabdagi yangiliklar', 'Dam olish kunlari'],
    ['Tabiat qo‘ynidagi safar', 'Muzeyga tashrif', 'Sinf bilan piknik', 'Musobaqa kuni'],
    ['Katta maqsadlarimni', 'Qiziqarli kasb orzumni', 'Sayohat qilish niyatimni', 'Yangi narsalarni o‘rganishimni'],
    ['Bir-birimizga ishonch', 'Birga o‘tkazgan vaqt', 'Samimiy hazillar', 'Qiyin paytda yelkadosh bo‘lish'],
    ['Yana uchrashib turish', 'Birgalikda sayohat qilish', 'Eski xotiralarni yangilash', 'Yangi maqsadlarga erishish'],
  ],
  sport: [
    ['Tezligim va chaqqonligim', 'Chidamliligim', 'Jamoaviy o‘yinim', 'Maqsadga intilishim'],
    ['Hal qiluvchi g‘alaba', 'Qiyin raqib ustidan yutish', 'Birinchi musobaqamiz', 'Jamoa bo‘lib nishonlash'],
    ['“Sen uddalaysan” deb', 'Rejamizni eslatib', 'Yaxshi musiqani qo‘yib', 'O‘zim namuna bo‘lib'],
    ['Jamoa sardori', 'Strateg va reja tuzuvchi', 'Himoyachi va tayanch', 'Jamoani ruhlantiradigan o‘yinchi'],
    ['Intizom', 'Jasorat', 'Tinimsiz mehnat', 'Jamoaga sadoqat'],
    ['Mashg‘ulotdagi kulgili xato', 'Kutilmagan g‘alaba', 'Safardagi sarguzasht', 'Mukofot topshirish onlari'],
    ['Yangi texnikani o‘rganish', 'Jamoani ruhlantirish', 'Qiyin mashqni bajarish', 'Musobaqada o‘zimni ko‘rsatish'],
    ['Chempionlikka erishish', 'Yangi rekord o‘rnatish', 'Kuchli jamoa tuzish', 'Viloyat yoki respublika g‘olibi bo‘lish'],
    ['Tahlil qilib yana urinaman', 'Jamoamni ruhlantiraman', 'Xatolarim ustida ishlayman', 'Murabbiy maslahatini tinglayman'],
    ['Jamoaviy birdamlik', 'Tinimsiz mashg‘ulot', 'To‘g‘ri strategiya', 'Bir-birimizga ishonch'],
  ],
}

export const questionsByCategory = Object.fromEntries(
  Object.entries(questionSets).map(([category, questions]) => [
    category,
    questions.map((text, index) => ({ text, options: choicesByCategory[category][index] })),
  ]),
)

const questionsRu = Object.fromEntries(
  Object.entries(questionSetsRu).map(([category, questions]) => [
    category,
    questions.map((text, index) => ({ text, options: choicesRu[category][index] })),
  ]),
)

export const localizeCategory = (category, lang) => {
  if (!category) return category
  const base = categories.find((item) => item.id === category.id) || category
  return lang === 'ru' ? { ...base, ...categoriesRu[category.id] } : base
}
export const getCategories = (lang) => categories.map((category) => localizeCategory(category, lang))
export const getQuestions = (categoryId, lang) => (lang === 'ru' ? questionsRu : questionsByCategory)[categoryId]

// Keep chosen answers when the language changes: same option position, new words.
export function translateAnswers(categoryId, answers, from, to) {
  const source = getQuestions(categoryId, from)
  const target = getQuestions(categoryId, to)
  if (!source || !target) return answers
  return answers.map((answer, index) => {
    const position = source[index]?.options.indexOf(answer)
    return position >= 0 ? target[index].options[position] : answer
  })
}
