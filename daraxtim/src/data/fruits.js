// Every answer grows one fruit on the tree — fruits of Uzbek gardens.
// shape: how TreeEngine builds the 3D fruit.
export const FRUITS = [
  { id: 'olma', name: 'Olma', color: '#e8402f', shape: 'apple', fact: 'Bog‘ning eng sevimli mevasi — kuniga bittasi shifo.', ru: { name: 'Яблоко', fact: 'Самый любимый плод сада — одно в день к здоровью.' } },
  { id: 'anor', name: 'Anor', color: '#b3192c', shape: 'pomegranate', fact: 'Bir donasida yuzlab yoqut donalar — baraka ramzi.', ru: { name: 'Гранат', fact: 'Сотни рубиновых зёрен в одном плоде — символ изобилия.' } },
  { id: 'orik', name: 'O‘rik', color: '#ffa630', shape: 'apricot', fact: 'Bahorni birinchi bo‘lib gullab kutib oladi.', ru: { name: 'Абрикос', fact: 'Первым встречает весну цветением.' } },
  { id: 'gilos', name: 'Gilos', color: '#c41848', shape: 'cherry', fact: 'Yozning eng shirin boshlanishi — juft bo‘lib o‘sadi.', ru: { name: 'Черешня', fact: 'Самое сладкое начало лета — растёт парами.' } },
  { id: 'shaftoli', name: 'Shaftoli', color: '#ff9d7a', shape: 'peach', fact: 'Mayin va xushbo‘y — iliqlik ramzi.', ru: { name: 'Персик', fact: 'Нежный и ароматный — символ тепла.' } },
  { id: 'nok', name: 'Nok', color: '#b9c93a', shape: 'pear', fact: 'Sokin va shirin — sabrning mevasi.', ru: { name: 'Груша', fact: 'Спокойная и сладкая — плод терпения.' } },
  { id: 'behi', name: 'Behi', color: '#f2c531', shape: 'quince', fact: 'Kuzning oltin mevasi — butun uyni xushbo‘y qiladi.', ru: { name: 'Айва', fact: 'Золотой плод осени — наполняет дом ароматом.' } },
  { id: 'anjir', name: 'Anjir', color: '#7a3b8f', shape: 'fig', fact: 'Qadimiy meva — donolik va uzoq umr ramzi.', ru: { name: 'Инжир', fact: 'Древний плод — символ мудрости и долголетия.' } },
  { id: 'uzum', name: 'Uzum', color: '#6e4bc4', shape: 'grapes', fact: 'Shingil-shingil pishadi — do‘stlik va birlik ramzi.', ru: { name: 'Виноград', fact: 'Зреет гроздьями — символ дружбы и единства.' } },
  { id: 'xurmo', name: 'Xurmo', color: '#ff6b2c', shape: 'persimmon', fact: 'Qishda ham quyoshdek porlaydi — sabr bilan pishadi.', ru: { name: 'Хурма', fact: 'Сияет как солнце даже зимой — зреет с терпением.' } },
]

export const TREE = { id: 'tree', name: 'Daraxt', color: '#2f9e5a', fact: 'Daraxt — bu siz. Har bir meva sizning bir javobingiz.', ru: { name: 'Дерево', fact: 'Дерево — это вы. Каждый плод — один ваш ответ.' } }

export const fruitText = (fruit, lang) => (lang === 'ru' && fruit?.ru ? { ...fruit, ...fruit.ru } : fruit)
export const fruitNames = (lang) => Object.fromEntries(FRUITS.map((fruit) => [fruit.id, fruitText(fruit, lang).name]))
