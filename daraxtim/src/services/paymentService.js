const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

function telegramAuthorization() {
  const initData = window.Telegram?.WebApp?.initData
  return initData ? `tma ${initData}` : ''
}

async function request(path, options = {}) {
  const authorization = telegramAuthorization()
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(authorization ? { Authorization: authorization } : {}), ...options.headers },
    credentials: 'include',
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.message || 'So‘rovni bajarib bo‘lmadi.')
  return payload
}

// Entitlements are issued only by the backend after Telegram validates payment.
export const paymentService = {
  async getEntitlements() {
    if (!telegramAuthorization()) return []
    const result = await request('/entitlements')
    return Array.isArray(result.systems) ? result.systems : []
  },
  async createStarsInvoice(systemId) {
    if (!telegramAuthorization()) throw new Error('Xarid faqat Telegram Mini App ichida mavjud. Hozircha uslub qulflangan.')
    return request('/payments/telegram-stars/invoice', {
      method: 'POST',
      body: JSON.stringify({ systemId }),
    })
  },
}
