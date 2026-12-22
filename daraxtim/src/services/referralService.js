// Premium tree styles open by inviting friends: every new person who opens
// the app through your link counts once. The backend keeps the counts.
// Relative by default so the app also works from a sub-folder (example.uz/meningdaraxtim/).
const API_BASE = import.meta.env.VITE_API_BASE_URL || new URL('api', new URL('.', window.location.href)).href.replace(/\/$/, '')
const ID_KEY = 'mening-daraxtim-uid'
const SENT_KEY = 'mening-daraxtim-ref-sent'

function telegram() {
  return window.Telegram?.WebApp
}

function authorization() {
  const initData = telegram()?.initData
  return initData ? { Authorization: `tma ${initData}` } : {}
}

export async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...authorization(), ...options.headers },
    credentials: 'include',
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.message || 'request failed')
  return payload
}

// Telegram user id inside the Mini App, otherwise a random id kept on this device.
export function myId() {
  const tgId = telegram()?.initDataUnsafe?.user?.id
  if (tgId) return `tg${tgId}`
  try {
    let id = localStorage.getItem(ID_KEY)
    if (!id) {
      id = `w${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
      localStorage.setItem(ID_KEY, id)
    }
    return id
  } catch {
    return ''
  }
}

const cleanId = (value) => (/^[a-z0-9]{3,40}$/i.test(value || '') ? value : '')

function incomingReferrer() {
  const start = telegram()?.initDataUnsafe?.start_param || ''
  if (start.startsWith('ref_')) return cleanId(start.slice(4))
  return cleanId(new URLSearchParams(window.location.search).get('ref'))
}

// The bot's username comes from the server, so invites can open the bot.
let botUsername = ''
export async function loadConfig() {
  try {
    const config = await request('/config')
    botUsername = /^[a-z0-9_]{3,40}$/i.test(config.botUsername || '') ? config.botUsername : ''
  } catch { /* plain web links still work */ }
}

const pageUrl = () => `${window.location.origin}${window.location.pathname}`

export function inviteLink() {
  const id = myId()
  if (botUsername) return id ? `https://t.me/${botUsername}?start=ref_${id}` : `https://t.me/${botUsername}`
  return id ? `${pageUrl()}?ref=${id}` : pageUrl()
}

export const referralService = {
  // Tell the server this visitor came from someone's link (only once per device).
  async registerVisit() {
    await loadConfig()
    const referrer = incomingReferrer()
    const visitor = myId()
    if (!referrer || !visitor || referrer === visitor) return
    try { if (localStorage.getItem(SENT_KEY)) return } catch { /* private mode */ }
    await request('/referrals', { method: 'POST', body: JSON.stringify({ referrer, visitor }) })
    try { localStorage.setItem(SENT_KEY, referrer) } catch { /* private mode */ }
  },
  async getInviteCount() {
    const id = myId()
    if (!id) return 0
    const result = await request(`/referrals/${encodeURIComponent(id)}`)
    return Number(result.count) || 0
  },
}
