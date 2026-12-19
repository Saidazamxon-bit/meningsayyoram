const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = reject
  image.src = src
})

function wrap(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text || '').split(/\s+/)
  let line = ''
  let lines = 0
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (context.measureText(test).width > maxWidth && line) {
      lines += 1
      if (lines >= maxLines) { context.fillText(`${line}…`, x, y); return }
      context.fillText(line, x, y)
      line = word
      y += lineHeight
    } else line = test
  }
  if (line) context.fillText(line, x, y)
}

// 1080×1350 (Instagram portrait) poster built from a live 3D snapshot.
export async function createResultPoster({ name, system, summary, category, image, texts = {} }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Poster tayyorlanmadi.')
  await document.fonts?.ready

  context.fillStyle = '#f3ead8'
  context.fillRect(0, 0, 1080, 1350)

  const accent = '#ffc93c'
  const glow = context.createRadialGradient(540, 560, 10, 540, 560, 560)
  glow.addColorStop(0, `${accent}40`)
  glow.addColorStop(1, `${accent}00`)
  context.fillStyle = glow
  context.fillRect(0, 0, 1080, 1350)

  // star dust
  for (let i = 0; i < 220; i += 1) {
    const x = (i * 9301 + 49297) % 1080
    const y = (i * 233280 + 1237) % 1350
    context.fillStyle = `rgba(29,27,58,${0.08 + ((i * 7) % 10) / 40})`
    context.fillRect(x, y, i % 9 === 0 ? 2.4 : 1.2, i % 9 === 0 ? 2.4 : 1.2)
  }

  if (image) {
    try {
      const picture = await loadImage(image)
      const ratio = picture.width / picture.height
      const width = 1080
      const height = width / ratio
      context.drawImage(picture, 0, 160 + Math.max(0, (820 - height) / 2), width, Math.min(height, 900))
    } catch { /* poster still works without the render */ }
  }

  const fade = context.createLinearGradient(0, 860, 0, 1350)
  fade.addColorStop(0, 'rgba(243,234,216,0)')
  fade.addColorStop(0.35, 'rgba(243,234,216,0.95)')
  fade.addColorStop(1, 'rgba(243,234,216,1)')
  context.fillStyle = fade
  context.fillRect(0, 860, 1080, 490)

  context.strokeStyle = '#1d1b3a'
  context.lineWidth = 8
  context.strokeRect(28, 28, 1024, 1294)

  context.textAlign = 'center'
  context.fillStyle = '#ff5a36'
  context.font = '700 26px "Manrope Variable", system-ui, sans-serif'
  context.fillText(`${texts.top || 'MENING SAYYORAM'}  ✦  ${String(category || '').toUpperCase()}`, 540, 96)

  context.fillStyle = '#1d1b3a'
  context.font = '700 70px "Unbounded Variable", system-ui, sans-serif'
  context.fillText(texts.name || `${name}ning`, 540, 1040)
  context.fillStyle = '#ffc93c'
  context.fillRect(150, 1084, 780, 34)
  context.fillStyle = '#ff5a36'
  context.font = '700 58px "Unbounded Variable", system-ui, sans-serif'
  context.fillText(system?.id === 'solar' ? (texts.solar || 'sayyoralar tizimi') : system?.name || '', 540, 1118)

  context.fillStyle = '#3d3852'
  context.font = '500 29px "Manrope Variable", system-ui, sans-serif'
  wrap(context, summary, 540, 1184, 880, 42, 2)

  context.fillStyle = '#6a6380'
  context.font = '600 24px "Manrope Variable", system-ui, sans-serif'
  context.fillText(texts.bottom || 'Yangi yil bilan ✨', 540, 1300)

  const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Rasmni yaratib bo‘lmadi.'))), 'image/png'))
  return new File([blob], 'mening-sayyoram-poster.png', { type: 'image/png' })
}

// 1080×1920 story frame (Instagram / Telegram stories) around the square-ish poster.
export async function createStoryImage({ posterFile, texts = {} }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Story tayyorlanmadi.')
  await document.fonts?.ready

  context.fillStyle = '#ffc93c'
  context.fillRect(0, 0, 1080, 1920)
  context.fillStyle = 'rgba(29,27,58,0.12)'
  for (let y = 12; y < 1920; y += 36) for (let x = 12; x < 1080; x += 36) context.fillRect(x, y, 3, 3)

  const url = URL.createObjectURL(posterFile)
  try {
    const poster = await loadImage(url)
    const width = 960
    const height = (poster.height / poster.width) * width
    const x = 54
    const y = 236
    context.fillStyle = '#1d1b3a'
    context.fillRect(x + 16, y + 16, width, height)
    context.drawImage(poster, x, y, width, height)
    context.lineWidth = 6
    context.strokeStyle = '#1d1b3a'
    context.strokeRect(x, y, width, height)
  } finally {
    URL.revokeObjectURL(url)
  }

  context.textAlign = 'center'
  context.fillStyle = '#1d1b3a'
  context.font = '700 54px "Unbounded Variable", system-ui, sans-serif'
  context.fillText(texts.top || 'Mening Sayyoram', 540, 160)

  // call-to-action pill
  const cta = texts.cta || 'Sen ham yarat'
  context.font = '800 44px "Manrope Variable", system-ui, sans-serif'
  const pillWidth = Math.min(980, context.measureText(cta).width + 120)
  const px = 540 - pillWidth / 2
  context.fillStyle = '#1d1b3a'
  context.fillRect(px + 10, 1546, pillWidth, 110)
  context.fillStyle = '#ff5a36'
  context.fillRect(px, 1536, pillWidth, 110)
  context.lineWidth = 5
  context.strokeRect(px, 1536, pillWidth, 110)
  context.fillStyle = '#ffffff'
  context.fillText(cta, 540, 1608)
  context.fillStyle = '#1d1b3a'
  context.font = '700 34px "Manrope Variable", system-ui, sans-serif'
  context.fillText(texts.link || window.location.host, 540, 1720)

  const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Rasmni yaratib bo‘lmadi.'))), 'image/png'))
  return new File([blob], 'mening-sayyoram-story.png', { type: 'image/png' })
}
