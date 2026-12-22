import { categoriesRu, questionSetsRu, choicesRu } from './data.ru'

export const categories = [
  { id: 'friends', title: 'Do‘stlar', description: 'Do‘stlaringiz sizni qanchalik biladi?', icon: 'handshake', color: '#3AA27A', tint: '#DDF3EA' },
  { id: 'lover', title: 'Sevgilim', description: 'Sevgan insoningiz sizni qanchalik biladi?', icon: 'heart', color: '#E8735F', tint: '#FFE3D9' },
  { id: 'family', title: 'Oila', description: 'Oilangiz sizni qanchalik biladi?', icon: 'home', color: '#E0A93A', tint: '#FFF0C7' },
  { id: 'colleague', title: 'Hamkasblar', description: 'Hamkasblaringiz sizni qanchalik biladi?', icon: 'briefcase', color: '#5B8DD6', tint: '#DEE3FF' },
  { id: 'classmate', title: 'Sinfdoshlar', description: 'Sinfdoshlaringiz sizni eslaydimi?', icon: 'graduation', color: '#D9779F', tint: '#FBDDEC' },
  { id: 'sport', title: 'Sport', description: 'Sport odatlaringizni kim biladi?', icon: 'trophy', color: '#3FA6BF', tint: '#D8F0F8' },
]

// Every question is about the person who makes the test, short and easy to
// guess, because friends answer the same questions about them.
// Raise QUESTIONS_VERSION when questions change: half-filled or finished
// answers saved on a device belong to the old questions.
export const QUESTIONS_VERSION = 2

const questionSets = {
  friends: [
    'Sevimli rangim qaysi?',
    'Qaysi ichimlikni ko‘proq ichaman?',
    'Eng yaxshi ko‘rgan ovqatim?',
    'Qaysi faslni yaxshi ko‘raman?',
    'Bo‘sh vaqtimda nima qilaman?',
    'Odatda qachon uxlayman?',
    'Qayerga borishni orzu qilaman?',
    'Nimadan qo‘rqaman?',
    'Jahlim chiqsa nima qilaman?',
    'Ko‘p pul topsam, birinchi nima olaman?',
  ],
  lover: [
    'Qaysi sovg‘a menga ko‘proq yoqadi?',
    'Birga qayerga borishni yaxshi ko‘raman?',
    'Eng yaxshi ko‘rgan shirinligim?',
    'Nimadan tez xafa bo‘laman?',
    'Xafa bo‘lsam, meni nima xursand qiladi?',
    'Rashkchimanmi?',
    'Sevimli gulim qaysi?',
    'Qanday kino ko‘rishni yaxshi ko‘raman?',
    'Qanday gaplashishni yoqtiraman?',
    'Kelajakda qayerda yashashni xohlayman?',
  ],
  family: [
    'Uyda pishgan qaysi ovqatni yaxshi ko‘raman?',
    'Qaysi uy ishini yoqtirmayman?',
    'Bolaligimdagi sevimli o‘yinim?',
    'Dam olish kuni qachon uyg‘onaman?',
    'Oilada kimga ko‘proq o‘xshayman?',
    'Choyni qanday ichaman?',
    'Sevimli bayramim qaysi?',
    'Kasal bo‘lsam nima qilaman?',
    'Uyda ko‘proq qayerda o‘tiraman?',
    'Dam olish kunini qanday o‘tkazaman?',
  ],
  colleague: [
    'Ishga qachon kelaman?',
    'Ishda ko‘proq nima ichaman?',
    'Tushlikda ko‘proq nima yeyman?',
    'Ishda meni nima charchatadi?',
    'Qachon yaxshi ishlayman?',
    'Tanaffusda nima qilaman?',
    'Ishda men uchun eng muhimi?',
    'Ish ko‘payib ketsa nima qilaman?',
    'Ishdan keyin qayerga boraman?',
    'Ta’tilda qayerda dam olaman?',
  ],
  classmate: [
    'Maktabda sevimli fanim?',
    'Qaysi fan menga qiyin edi?',
    'Tanaffusda ko‘proq nima yerdim?',
    'Sinfda qayerda o‘tirardim?',
    'Darsga qanday kelardim?',
    'Uy vazifasini qanday qilardim?',
    'Bolaligimda kim bo‘lishni orzu qilganman?',
    'Dars paytida ko‘proq nima qilardim?',
    'Baholarim qanday edi?',
    'Doskaga chaqirishsa nima qilardim?',
  ],
  sport: [
    'Sevimli sport turim?',
    'Haftada necha marta sport qilaman?',
    'Mashqdan keyin nima ichaman?',
    'Qachon mashq qilaman?',
    'Qaysi mashqni yoqtirmayman?',
    'Kim bilan mashq qilishni yoqtiraman?',
    'Sport bilan nima uchun shug‘ullanaman?',
    'Yutqazsam nima qilaman?',
    'Mashq paytida nima tinglayman?',
    'Qaysi futbol klubini yoqtiraman?',
  ],
}

const choicesByCategory = {
  friends: [
    ['Qora', 'Ko‘k', 'Oq', 'Qizil'],
    ['Choy', 'Kofe', 'Kola', 'Sharbat'],
    ['Osh', 'Lag‘mon', 'Somsa', 'Lavash'],
    ['Bahor', 'Yoz', 'Kuz', 'Qish'],
    ['Telefon ko‘raman', 'Uxlayman', 'Do‘stlarim bilan yuraman', 'Kino ko‘raman'],
    ['Soat 10 gacha', 'Soat 10–12 da', 'Yarim tundan keyin', 'Tongga yaqin'],
    ['Dubay', 'Turkiya', 'Yevropa', 'Amerika'],
    ['Ilondan', 'Balandlikdan', 'Qorong‘ilikdan', 'Hech nimadan'],
    ['Jim bo‘lib olaman', 'Baqiraman', 'Yig‘layman', 'Tez unutaman'],
    ['Telefon', 'Kiyim', 'Mashina', 'Uy'],
  ],
  lover: [
    ['Gul', 'Atir', 'Kiyim', 'Qo‘lda yasalgan sovg‘a'],
    ['Kinoga', 'Kafega', 'Parkka', 'Toqqa'],
    ['Shokolad', 'Tort', 'Muzqaymoq', 'Shirinlik yemayman'],
    ['Javob yozilmasa', 'Kech qolinsa', 'Yolg‘on gapirilsa', 'Baqirib gapirilsa'],
    ['Quchoqlash', 'Shirinlik', 'Sayr qilish', 'Yaxshi gap'],
    ['Ha, juda', 'Ozgina', 'Yo‘q', 'Ha, lekin aytmayman'],
    ['Atirgul', 'Lola', 'Romashka', 'Pion'],
    ['Komediya', 'Sevgi haqida', 'Qo‘rqinchli', 'Jangari'],
    ['Yozishib', 'Telefonda', 'Video qo‘ng‘iroqda', 'Uchrashib'],
    ['Shaharda', 'Qishloqda', 'Dengiz bo‘yida', 'Chet elda'],
  ],
  family: [
    ['Osh', 'Manti', 'Sho‘rva', 'Qovurma'],
    ['Idish yuvish', 'Uy supurish', 'Kir yuvish', 'Ovqat pishirish'],
    ['Bekinmachoq', 'Futbol', 'Qo‘g‘irchoq', 'Kompyuter o‘yini'],
    ['Soat 7 gacha', 'Soat 7–9 da', 'Soat 9–11 da', 'Tushga yaqin'],
    ['Otamga', 'Onamga', 'Bobom yoki buvimga', 'Hech kimga'],
    ['Shakar bilan', 'Shakarsiz', 'Limon bilan', 'Choy ichmayman'],
    ['Yangi yil', 'Navro‘z', 'Hayit', 'Tug‘ilgan kunim'],
    ['Uxlayman', 'Issiq choy ichaman', 'Dori ichaman', 'Hech kimga aytmayman'],
    ['Xonamda', 'Oshxonada', 'Televizor oldida', 'Hovlida'],
    ['Uxlab', 'Mehmonga borib', 'Sayr qilib', 'Uyda o‘tirib'],
  ],
  colleague: [
    ['Hammadan oldin', 'Vaqtida', 'Ozgina kechikib', 'Har kuni har xil'],
    ['Choy', 'Kofe', 'Suv', 'Energetik'],
    ['Osh', 'Somsa', 'Lavash', 'Uydan olib kelgan ovqat'],
    ['Majlislar', 'Qo‘ng‘iroqlar', 'Hujjatlar', 'Shovqin'],
    ['Ertalab', 'Tushdan keyin', 'Kechqurun', 'Tunda'],
    ['Telefon ko‘raman', 'Suhbatlashaman', 'Tashqariga chiqaman', 'Ishlayveraman'],
    ['Yaxshi maosh', 'Yaxshi jamoa', 'Bo‘sh vaqt', 'Yangi bilim'],
    ['Jim ishlayman', 'Yordam so‘rayman', 'Asabiylashaman', 'Hazil qilaman'],
    ['Uyga', 'Sport zalga', 'Do‘stlarim oldiga', 'Do‘konga'],
    ['Tog‘da', 'Dengizda', 'Qishloqda', 'Uyda'],
  ],
  classmate: [
    ['Matematika', 'Ona tili', 'Ingliz tili', 'Jismoniy tarbiya'],
    ['Matematika', 'Kimyo', 'Fizika', 'Tarix'],
    ['Somsa', 'Pirojki', 'Shokolad', 'Chips'],
    ['Oldinda', 'O‘rtada', 'Orqada', 'Har xil joyda'],
    ['Hammadan oldin', 'Vaqtida', 'Kechikib', 'Ba’zan kelmasdim'],
    ['O‘zim qilardim', 'Ko‘chirib olardim', 'Tanaffusda qilardim', 'Qilmasdim'],
    ['Shifokor', 'O‘qituvchi', 'Sportchi', 'Tadbirkor'],
    ['Diqqat bilan tinglardim', 'Gaplashib o‘tirardim', 'Uxlardim', 'Rasm chizardim'],
    ['Faqat 5', '4 va 5', '3 va 4', 'Har xil'],
    ['Xursand bo‘lardim', 'Qo‘rqardim', 'Uyalardim', 'Bahona topardim'],
  ],
  sport: [
    ['Futbol', 'Kurash', 'Boks', 'Voleybol'],
    ['1–2 marta', '3–4 marta', 'Har kuni', 'Juda kam'],
    ['Suv', 'Choy', 'Sharbat', 'Protein'],
    ['Ertalab', 'Kunduzi', 'Kechqurun', 'Vaqt topganda'],
    ['Yugurish', 'Press', 'O‘tirib-turish', 'Turnik'],
    ['Yolg‘iz', 'Do‘stim bilan', 'Jamoa bilan', 'Murabbiy bilan'],
    ['Sog‘liq uchun', 'Chiroyli qomat uchun', 'G‘alaba uchun', 'Zavq uchun'],
    ['Jahlim chiqadi', 'Kulib qo‘yaman', 'Yana urinaman', 'Xafa bo‘laman'],
    ['Tez musiqa', 'Sokin musiqa', 'Podkast', 'Hech nima'],
    ['Real Madrid', 'Barselona', 'Boshqa klub', 'Futbol ko‘rmayman'],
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
