// Friendship test: the owner's answers become a test; friends who open the
// link guess them. Scoring happens on the server, which never sends the
// correct answers before a guess is submitted.
import { getQuestions } from '../data'
import { request, myId } from './referralService'

const TEST_ID = /^[A-Za-z0-9]{8}$/

// ?test=ID (web) or start_param test_ID (Telegram Mini App)
export function incomingTestId() {
  const start = window.Telegram?.WebApp?.initDataUnsafe?.start_param || ''
  if (start.startsWith('test_') && TEST_ID.test(start.slice(5))) return start.slice(5)
  const id = new URLSearchParams(window.location.search).get('test') || ''
  return TEST_ID.test(id) ? id : ''
}

// ?results=ID — the owner opens their results from the bot notification
export function incomingResultsId() {
  const id = new URLSearchParams(window.location.search).get('results') || ''
  return TEST_ID.test(id) ? id : ''
}

// Stable little shuffle so options don't always show the right answer in the same place.
function shuffle(list, seed) {
  const out = [...list]
  let s = seed || 1
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (s * 1103515245 + 12345) % 2147483648
    const j = s % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// One question per answer: the owner's own words are always among the options.
export function buildItems(categoryId, answers, lang) {
  return getQuestions(categoryId, lang).map((question, index) => {
    const answer = String(answers[index] || '').trim()
    let options = [...question.options]
    if (!options.includes(answer)) options = [...options.slice(0, 3), answer]
    options = shuffle(options, index * 7919 + answer.length * 31 + 17)
    return { q: question.text, options, correct: options.indexOf(answer) }
  })
}

export const testService = {
  create({ name, category, systemId, lang, answers }) {
    return request('/tests', {
      method: 'POST',
      body: JSON.stringify({ owner: myId(), name, category, systemId, lang, items: buildItems(category, answers, lang) }),
    })
  },
  get(id) {
    return request(`/tests/${id}`)
  },
  // Checks one answer; without an index it only returns the answers given earlier.
  async answer(id, index = -1, guess = -1) {
    const { answers } = await request(`/tests/${id}/answer`, { method: 'POST', body: JSON.stringify({ visitor: myId(), index, guess }) })
    return Object.fromEntries(answers.map((item) => [item.index, item]))
  },
  guess(id, { name, guesses }) {
    return request(`/tests/${id}/guess`, { method: 'POST', body: JSON.stringify({ visitor: myId(), name, guesses }) })
  },
}

// Telegram's share dialog with a card (picture and buttons) made by the server.
// Returns false when this Telegram version or the server can't do it.
async function shareCard(path) {
  const webApp = window.Telegram?.WebApp
  if (!webApp?.initData || !webApp.shareMessage) return false
  try {
    const { preparedId } = await request(path, { method: 'POST', body: '{}' })
    if (!preparedId) return false
    await new Promise((resolve) => { webApp.shareMessage(preparedId, () => resolve()) })
    return true
  } catch {
    return false
  }
}

export const shareInviteCard = () => shareCard('/invite/prepare')

// Telegram's own share dialog with a picture card; falls back to the share link.
export async function shareTest(test, text) {
  const webApp = window.Telegram?.WebApp
  if (await shareCard(`/tests/${test.id}/prepare`)) return 'telegram'
  if (webApp?.initData && webApp.openTelegramLink) {
    webApp.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(test.link)}&text=${encodeURIComponent(text)}`)
    return 'telegram'
  }
  if (navigator.share) {
    await navigator.share({ title: 'Mening Daraxtim', text, url: test.link })
    return 'native'
  }
  await navigator.clipboard.writeText(`${text} ${test.link}`)
  return 'copied'
}
