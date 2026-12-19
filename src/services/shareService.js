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
      context.fillText(line, x, y)
      lines += 1
      if (lines >= maxLines) return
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

  const background = context.createLinearGradient(0, 0, 0, 1350)
  background.addColorStop(0, '#fffaf0')
  background.addColorStop(0.55, '#f1ecff')
  background.addColorStop(1, '#e3f0ff')
  context.fillStyle = background
  context.fillRect(0, 0, 1080, 1350)

  const accent = '#ffc46b'
  const glow = context.createRadialGradient(540, 560, 10, 540, 560, 560)
  glow.addColorStop(0, `${accent}40`)
  glow.addColorStop(1, `${accent}00`)
  context.fillStyle = glow
  context.fillRect(0, 0, 1080, 1350)

  // star dust
  for (let i = 0; i < 220; i += 1) {
    const x = (i * 9301 + 49297) % 1080
    const y = (i * 233280 + 1237) % 1350
    context.fillStyle = `rgba(140,120,255,${0.12 + ((i * 7) % 10) / 30})`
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
  fade.addColorStop(0, 'rgba(245,246,252,0)')
  fade.addColorStop(0.35, 'rgba(245,246,252,0.94)')
  fade.addColorStop(1, 'rgba(245,246,252,1)')
  context.fillStyle = fade
  context.fillRect(0, 860, 1080, 490)

  context.textAlign = 'center'
  context.fillStyle = '#6a5cff'
  context.font = '700 26px "Manrope Variable", system-ui, sans-serif'
  context.fillText(`${texts.top || 'MENING SAYYORAM'}  ✦  ${String(category || '').toUpperCase()}`, 540, 96)

  context.fillStyle = '#1c1e3a'
  context.font = '700 70px "Unbounded Variable", system-ui, sans-serif'
  context.fillText(texts.name || `${name}ning`, 540, 1040)
  const title = context.createLinearGradient(240, 0, 840, 0)
  title.addColorStop(0, '#6a5cff')
  title.addColorStop(0.5, '#a35cff')
  title.addColorStop(1, '#ff5fa2')
  context.fillStyle = title
  context.font = '700 58px "Unbounded Variable", system-ui, sans-serif'
  context.fillText(system?.id === 'solar' ? (texts.solar || 'sayyoralar tizimi') : system?.name || '', 540, 1118)

  context.fillStyle = '#4a4f70'
  context.font = '500 29px "Manrope Variable", system-ui, sans-serif'
  wrap(context, summary, 540, 1184, 880, 42, 2)

  context.fillStyle = '#8a8fb0'
  context.font = '600 24px "Manrope Variable", system-ui, sans-serif'
  context.fillText(texts.bottom || 'Yangi yil bilan ✨', 540, 1300)

  const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Rasmni yaratib bo‘lmadi.'))), 'image/png'))
  return new File([blob], 'mening-sayyoram-poster.png', { type: 'image/png' })
}
