import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Local stand-in for the invite backend so `npm run dev` works without a server.
// Counts live in memory and reset when the dev server restarts.
function devReferralApi() {
  const visitors = new Map() // referrer -> Set of visitor ids
  const counted = new Set() // a visitor counts for only one referrer
  const send = (res, status, body) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(body))
  }
  return {
    name: 'dev-referral-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/config', (req, res) => send(res, 200, { botUsername: '' }))
      server.middlewares.use('/api/referrals', (req, res) => {
        if (req.method === 'POST') {
          let raw = ''
          req.on('data', (chunk) => { raw += chunk })
          req.on('end', () => {
            try {
              const { referrer, visitor } = JSON.parse(raw || '{}')
              const valid = (id) => /^[a-z0-9]{3,40}$/i.test(id || '')
              if (!valid(referrer) || !valid(visitor) || referrer === visitor) return send(res, 400, { message: 'bad ids' })
              if (!counted.has(visitor)) {
                counted.add(visitor)
                if (!visitors.has(referrer)) visitors.set(referrer, new Set())
                visitors.get(referrer).add(visitor)
              }
              send(res, 200, { count: visitors.get(referrer)?.size || 0 })
            } catch {
              send(res, 400, { message: 'bad json' })
            }
          })
          return
        }
        const id = decodeURIComponent((req.url || '/').slice(1).split('?')[0])
        send(res, 200, { count: visitors.get(id)?.size || 0 })
      })
    },
  }
}

export default defineConfig({
  // relative asset paths: the build works from any folder on the host
  base: './',
  plugins: [react(), devReferralApi()],
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        advancedChunks: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] },
      },
    },
  },
})
