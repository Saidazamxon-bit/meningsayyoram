// Mening Daraxtim server: serves the built web app, counts invites and runs
// the Telegram bot (with a /panel admin panel). No npm dependencies — runs on
// any Node 18+ host, including cPanel "Setup Node.js App" (Passenger).
'use strict'

const http = require('http')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

// ---------- config (.env next to this file, or the host's environment) ----------
function loadEnv(file) {
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/)
      if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^["']|["']$/g, '')
    }
  } catch { /* no .env file */ }
}
loadEnv(path.join(__dirname, '.env'))

const BOT_TOKEN = process.env.BOT_TOKEN || ''
const ADMIN_IDS = (process.env.ADMIN_IDS || '').split(/[,\s]+/).filter(Boolean)
let PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/+$/, '')
const BASE_PATH = (process.env.BASE_PATH || process.env.PASSENGER_BASE_URI || (PUBLIC_URL ? new URL(PUBLIC_URL).pathname : '')).replace(/\/+$/, '')
const PORT = Number(process.env.PORT) || 3000
const PUBLIC_DIR = path.join(__dirname, 'public')
const DATA_FILE = path.join(__dirname, 'data', 'db.json')
const WEBHOOK_PATH = `/bot/${crypto.createHash('sha256').update(`hook:${BOT_TOKEN}`).digest('hex').slice(0, 32)}`

// ---------- tiny JSON database ----------
let db = { users: {}, referrals: {}, counted: {} }
try { db = { ...db, ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) } } catch { /* first run */ }
let saveTimer = null
function save() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })
    const tmp = `${DATA_FILE}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(db))
    fs.renameSync(tmp, DATA_FILE)
  }, 300)
}

const validId = (id) => /^[a-z0-9]{3,40}$/i.test(id || '')
const inviteCount = (id) => (db.referrals[id] || []).length

// Each visitor counts once, for the first person who invited them.
function countReferral(referrer, visitor) {
  if (!validId(referrer) || !validId(visitor) || referrer === visitor) return false
  if (db.counted[visitor]) return false
  db.counted[visitor] = referrer
  ;(db.referrals[referrer] ||= []).push(visitor)
  save()
  return true
}

// Telegram Mini App initData check (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
function verifyInitData(initData) {
  if (!BOT_TOKEN || !initData) return null
  const params = new URLSearchParams(initData)
  const hash = params.get('hash')
  if (!hash) return null
  params.delete('hash')
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n')
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest()
  const expected = crypto.createHmac('sha256', secret).update(check).digest('hex')
  if (expected.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(hash))) return null
  try { return JSON.parse(params.get('user') || 'null') } catch { return null }
}

// ---------- Telegram bot ----------
let botUsername = ''
async function tg(method, body = {}) {
  if (!BOT_TOKEN) return null
  const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const result = await response.json().catch(() => ({}))
  if (!result.ok) console.warn(`telegram ${method}:`, result.description || response.status)
  return result.result
}

const isAdmin = (userId) => ADMIN_IDS.includes(String(userId))
const appUrl = (ref) => (PUBLIC_URL ? `${PUBLIC_URL}/${ref ? `?ref=${ref}` : ''}` : '')
const adminState = new Map() // admin id -> 'broadcast'

function rememberUser(from) {
  const id = String(from.id)
  const known = db.users[id]
  db.users[id] = { ...known, name: [from.first_name, from.last_name].filter(Boolean).join(' '), username: from.username || '', joined: known?.joined || Date.now(), seen: Date.now() }
  save()
  return !known
}

function panelKeyboard() {
  return { inline_keyboard: [
    [{ text: '📊 Statistika', callback_data: 'panel:stats' }, { text: '🏆 Top taklifchilar', callback_data: 'panel:top' }],
    [{ text: '📣 Hammaga xabar', callback_data: 'panel:broadcast' }, { text: '🔄 Yangilash', callback_data: 'panel:stats' }],
  ] }
}

function statsText() {
  const users = Object.values(db.users)
  const day = Date.now() - 24 * 3600 * 1000
  const totalInvites = Object.values(db.referrals).reduce((sum, list) => sum + list.length, 0)
  const inviters = Object.keys(db.referrals).length
  const levels = [[1, 'Sakura'], [3, 'Oltin kuz'], [5, 'Qishki archa'], [7, 'Tungi bog‘'], [10, 'Sehrli oltin']]
  const unlocked = levels.map(([need, name]) => `• ${name} (${need}): ${Object.values(db.referrals).filter((list) => list.length >= need).length} kishi`)
  return [
    '🛠 <b>Admin panel — Mening Daraxtim</b>',
    '',
    `👥 Bot foydalanuvchilari: <b>${users.length}</b>`,
    `🆕 Oxirgi 24 soatda: <b>${users.filter((u) => u.joined > day).length}</b>`,
    `🟢 24 soatda faol: <b>${users.filter((u) => u.seen > day).length}</b>`,
    `🤝 Jami takliflar: <b>${totalInvites}</b> (${inviters} kishi taklif qilgan)`,
    '',
    '🔓 Ochilgan uslublar:',
    ...unlocked,
  ].join('\n')
}

function topText() {
  const top = Object.entries(db.referrals).sort((a, b) => b[1].length - a[1].length).slice(0, 15)
  if (!top.length) return '🏆 Hali hech kim taklif qilmagan.'
  const label = (id) => {
    const user = id.startsWith('tg') ? db.users[id.slice(2)] : null
    if (!user) return id
    return escapeHtml(user.username ? `@${user.username}` : user.name || id)
  }
  return ['🏆 <b>Top taklifchilar</b>', '', ...top.map(([id, list], i) => `${i + 1}. ${label(id)} — <b>${list.length}</b>`)].join('\n')
}

const escapeHtml = (text) => String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))

async function broadcast(fromChat, messageId, adminId) {
  const ids = Object.keys(db.users)
  let sent = 0
  for (const id of ids) {
    const result = await tg('copyMessage', { chat_id: id, from_chat_id: fromChat, message_id: messageId })
    if (result) sent += 1
    await new Promise((resolve) => setTimeout(resolve, 45)) // stay under Telegram limits
  }
  await tg('sendMessage', { chat_id: adminId, text: `✅ Xabar yuborildi: ${sent} / ${ids.length}` })
}

async function handleUpdate(update) {
  if (update.callback_query) {
    const query = update.callback_query
    const action = query.data || ''
    if (!isAdmin(query.from.id)) return tg('answerCallbackQuery', { callback_query_id: query.id, text: 'Ruxsat yo‘q' })
    await tg('answerCallbackQuery', { callback_query_id: query.id })
    const edit = (text) => tg('editMessageText', { chat_id: query.message.chat.id, message_id: query.message.message_id, text, parse_mode: 'HTML', reply_markup: panelKeyboard() })
    if (action === 'panel:stats') return edit(statsText())
    if (action === 'panel:top') return edit(topText())
    if (action === 'panel:broadcast') {
      adminState.set(String(query.from.id), 'broadcast')
      return tg('sendMessage', { chat_id: query.message.chat.id, text: '📣 Hammaga yuboriladigan xabarni yuboring (matn, rasm yoki video).\nBekor qilish: /cancel' })
    }
    return null
  }

  const message = update.message
  if (!message?.from) return null
  const chatId = message.chat.id
  const text = message.text || ''
  const fromId = String(message.from.id)
  const isNew = rememberUser(message.from)

  if (isAdmin(fromId) && adminState.get(fromId) === 'broadcast') {
    adminState.delete(fromId)
    if (text === '/cancel') return tg('sendMessage', { chat_id: chatId, text: 'Bekor qilindi.' })
    await tg('sendMessage', { chat_id: chatId, text: '⏳ Yuborilmoqda…' })
    broadcast(chatId, message.message_id, chatId).catch((error) => console.error('broadcast', error))
    return null
  }

  if (text.startsWith('/panel')) {
    if (!isAdmin(fromId)) return tg('sendMessage', { chat_id: chatId, text: 'Bu buyruq faqat admin uchun.' })
    return tg('sendMessage', { chat_id: chatId, text: statsText(), parse_mode: 'HTML', reply_markup: panelKeyboard() })
  }

  if (text.startsWith('/start')) {
    const payload = text.split(/\s+/)[1] || ''
    if (payload.startsWith('ref_') && isNew) countReferral(payload.slice(4), `tg${fromId}`)
    const url = appUrl()
    return tg('sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: [
        `🌳 Salom, <b>${escapeHtml(message.from.first_name || 'do‘stim')}</b>!`,
        '',
        '<b>Mening Daraxtim</b> — yaqiningiz uchun 3D meva daraxti o‘stiring: 10 ta savolga javob bering, har bir javob shoxlarda mevaga aylanadi.',
        '',
        '🤝 Do‘stlaringizni taklif qiling — yangi daraxt uslublari ochiladi.',
      ].join('\n'),
      reply_markup: url ? { inline_keyboard: [[{ text: '🌱 Daraxtimni o‘stirish', web_app: { url } }]] } : undefined,
    })
  }
  return null
}

async function setupBot() {
  if (!BOT_TOKEN) { console.warn('BOT_TOKEN yo‘q — bot o‘chiq.'); return }
  const me = await tg('getMe')
  botUsername = me?.username || ''
  await tg('setMyCommands', { commands: [{ command: 'start', description: 'Daraxtni o‘stirish' }] })
  for (const id of ADMIN_IDS) {
    await tg('setMyCommands', { commands: [{ command: 'start', description: 'Daraxtni o‘stirish' }, { command: 'panel', description: 'Admin panel' }], scope: { type: 'chat', chat_id: Number(id) } })
  }
  if (PUBLIC_URL) await connectWebhook()
  else if (!process.env.PASSENGER_APP_ENV && !process.env.PASSENGER_BASE_URI) await startPolling()
  // on a host without PUBLIC_URL the webhook is set on the first web request
}

async function connectWebhook() {
  await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Daraxtim', web_app: { url: appUrl() } } })
  await tg('setWebhook', { url: `${PUBLIC_URL}${WEBHOOK_PATH}`, allowed_updates: ['message', 'callback_query'] })
  console.log(`bot @${botUsername}: webhook ${PUBLIC_URL}${WEBHOOK_PATH.slice(0, 12)}…`)
}

// Local runs without a public address: long polling instead of a webhook.
async function startPolling() {
  await tg('deleteWebhook')
  console.log(`bot @${botUsername}: polling`)
  let offset = 0
  for (;;) {
    try {
      const updates = (await tg('getUpdates', { offset, timeout: 50 })) || []
      for (const update of updates) {
        offset = update.update_id + 1
        await handleUpdate(update).catch((error) => console.error('update', error))
      }
    } catch (error) {
      console.error('polling', error.message)
      await new Promise((resolve) => setTimeout(resolve, 3000))
    }
  }
}

// ---------- HTTP ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.ico': 'image/x-icon' }

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' })
  res.end(type === 'application/json' ? JSON.stringify(body) : body)
}

function readBody(req, limit = 1e6) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => { raw += chunk; if (raw.length > limit) { reject(new Error('too large')); req.destroy() } })
    req.on('end', () => resolve(raw))
    req.on('error', reject)
  })
}

function serveStatic(res, urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '')
  let file = path.join(PUBLIC_DIR, clean)
  if (!file.startsWith(PUBLIC_DIR)) return send(res, 403, { message: 'forbidden' })
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUBLIC_DIR, 'index.html')
  const ext = path.extname(file)
  res.writeHead(200, {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  fs.createReadStream(file).pipe(res)
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://local')
    if (!PUBLIC_URL && BOT_TOKEN && req.headers.host && !/^(localhost|127\.)/.test(req.headers.host)) {
      const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0]
      PUBLIC_URL = `${proto}://${req.headers.host}${BASE_PATH}`
      connectWebhook().catch((error) => console.error('webhook', error))
    }
    let p = url.pathname
    if (BASE_PATH && p.startsWith(BASE_PATH)) p = p.slice(BASE_PATH.length) || '/'

    if (p === WEBHOOK_PATH && req.method === 'POST') {
      const update = JSON.parse(await readBody(req) || '{}')
      send(res, 200, { ok: true })
      handleUpdate(update).catch((error) => console.error('update', error))
      return
    }
    if (p === '/api/config') return send(res, 200, { botUsername })
    if (p === '/api/referrals' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req, 4096) || '{}')
      const tgUser = verifyInitData((req.headers.authorization || '').replace(/^tma\s+/, ''))
      const visitor = tgUser ? `tg${tgUser.id}` : body.visitor
      countReferral(body.referrer, visitor)
      return send(res, 200, { count: inviteCount(body.referrer) })
    }
    if (p.startsWith('/api/referrals/') && req.method === 'GET') {
      const id = decodeURIComponent(p.slice('/api/referrals/'.length))
      return send(res, 200, { count: validId(id) ? inviteCount(id) : 0 })
    }
    if (p.startsWith('/api/')) return send(res, 404, { message: 'not found' })
    return serveStatic(res, p)
  } catch (error) {
    console.error(error)
    send(res, 400, { message: 'bad request' })
  }
})

server.listen(PORT, () => {
  console.log(`Mening Daraxtim: port ${PORT}${BASE_PATH ? `, base ${BASE_PATH}` : ''}`)
  setupBot().catch((error) => console.error('bot', error))
})
