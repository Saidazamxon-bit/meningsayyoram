export async function createResultPoster({ name, system, summary }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Poster tayyorlanmadi.')

  const gradient = context.createLinearGradient(0, 0, 1080, 1350)
  gradient.addColorStop(0, '#101a3c')
  gradient.addColorStop(0.58, '#171b45')
  gradient.addColorStop(1, '#071325')
  context.fillStyle = gradient
  context.fillRect(0, 0, 1080, 1350)

  const accent = system?.accent || '#7bd9d0'
  const glow = context.createRadialGradient(540, 535, 16, 540, 535, 420)
  glow.addColorStop(0, `${accent}88`)
  glow.addColorStop(1, `${accent}00`)
  context.fillStyle = glow
  context.fillRect(60, 80, 960, 920)

  context.textAlign = 'center'
  context.fillStyle = '#b7c8e8'
  context.font = '700 24px system-ui, sans-serif'
  context.fillText('MENING SAYYORAM  ·  SHAXSIY OLAM', 540, 126)
  context.beginPath()
  context.ellipse(540, 530, 320, 112, -0.22, 0, Math.PI * 2)
  context.strokeStyle = `${accent}99`
  context.lineWidth = 3
  context.stroke()
  context.beginPath()
  context.arc(540, 520, 208, 0, Math.PI * 2)
  context.fillStyle = accent
  context.shadowColor = accent
  context.shadowBlur = 70
  context.fill()
  context.shadowBlur = 0
  context.beginPath()
  context.arc(470, 450, 62, 0, Math.PI * 2)
  context.fillStyle = 'rgba(255,255,255,.25)'
  context.fill()

  context.fillStyle = '#fff'
  context.font = '800 56px system-ui, sans-serif'
  context.fillText(`${name}ning`, 540, 865)
  context.fillStyle = accent
  context.font = '800 66px system-ui, sans-serif'
  context.fillText(system?.name || 'Solar System', 540, 950)
  context.fillStyle = '#d2dbed'
  context.font = '400 28px system-ui, sans-serif'
  const words = String(summary || '').split(/\s+/)
  let line = ''
  let y = 1040
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (context.measureText(test).width > 800 && line) {
      context.fillText(line, 540, y)
      line = word
      y += 42
    } else line = test
  }
  if (line && y < 1220) context.fillText(line, 540, y)
  context.fillStyle = '#91a4c5'
  context.font = '600 23px system-ui, sans-serif'
  context.fillText('Yangi yil bilan ✨', 540, 1270)

  const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Rasmni yaratib bo‘lmadi.')), 'image/png'))
  return new File([blob], 'mening-sayyoram-poster.png', { type: 'image/png' })
}
