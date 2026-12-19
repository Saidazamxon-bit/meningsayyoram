// Share images drawn on canvas: a bold "sticker poster" with the user's name,
// their 3D tree and the fruits that grew from their answers.
const INK = '#1f3a2b'
const PAPER = '#fffdf8'
const GREEN = '#2f7d52'
const SUN = '#f5c75a'
const TOMATO = '#e8734f'
const DISPLAY = '"Fraunces Variable", Georgia, serif'
const BODY = '"Manrope Variable", system-ui, sans-serif'

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = reject
  image.src = src
})

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// Soft card: rounded, gentle drop shadow, no outline.
function sticker(ctx, x, y, w, h, r, fill, shadow = 8) {
  ctx.save()
  ctx.shadowColor = 'rgba(10, 40, 25, 0.28)'
  ctx.shadowBlur = shadow * 3
  ctx.shadowOffsetY = shadow
  ctx.fillStyle = fill
  roundRect(ctx, x, y, w, h, r)
  ctx.fill()
  ctx.restore()
}

function fit(ctx, text, maxWidth) {
  let value = String(text || '').trim()
  if (ctx.measureText(value).width <= maxWidth) return value
  while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1)
  return `${value.trimEnd()}…`
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').trim().split(/\s+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else line = test
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = fit(ctx, `${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`, maxWidth)
    return kept
  }
  return lines.map((item) => fit(ctx, item, maxWidth))
}

function fontSizeFor(ctx, text, weightFamily, maxWidth, start, min) {
  let size = start
  while (size > min) {
    ctx.font = `${weightFamily.replace('{s}', size)}`
    if (ctx.measureText(text).width <= maxWidth) break
    size -= 4
  }
  return size
}

function drawSparkle(ctx, x, y, s, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y - s)
  ctx.quadraticCurveTo(x, y, x + s, y)
  ctx.quadraticCurveTo(x, y, x, y + s)
  ctx.quadraticCurveTo(x, y, x - s, y)
  ctx.quadraticCurveTo(x, y, x, y - s)
  ctx.fill()
}

const LAYOUTS = {
  story: {
    height: 1920, pillY: 110, nameY: 340, nameMax: 140, subY: 440,
    tree: [540, 790, 320], treeSize: 740,
    grid: { top: 1185, rows: 3, h: 116, gap: 12 },
    ctaY: 1610, linkY: 1780,
  },
  post: {
    height: 1350, pillY: 64, nameY: 230, nameMax: 112, subY: 312,
    tree: [540, 590, 230], treeSize: 540,
    grid: { top: 862, rows: 2, h: 112, gap: 12 },
    ctaY: 1130, linkY: 1290,
  },
}

/**
 * format: 'story' (1080×1920) or 'post' (1080×1350)
 * items: [{ id, name, answer, color }] — fruits with the user's answers
 * tree: data URL of a transparent tree render
 * art: (fruitId) => Promise<dataURL> for each fruit picture
 */
export async function createShareImage({ format = 'story', name, subtitle, badge, items = [], tree, backdrop = SUN, texts = {}, art }) {
  const L = LAYOUTS[format]
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = L.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Rasm tayyorlanmadi.')
  await document.fonts?.ready

  // background: deep garden green with soft light and a few sparkles
  ctx.fillStyle = GREEN
  ctx.fillRect(0, 0, 1080, L.height)
  const light = ctx.createRadialGradient(540, L.height * 0.3, 50, 540, L.height * 0.3, L.height * 0.7)
  light.addColorStop(0, 'rgba(160, 220, 150, 0.45)')
  light.addColorStop(1, 'rgba(160, 220, 150, 0)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, 1080, L.height)
  ;[[90, L.subY + 120, 22, SUN], [990, L.subY + 90, 16, '#fff'], [70, L.ctaY - 90, 14, '#fff'], [1010, L.ctaY - 120, 22, SUN]]
    .forEach(([x, y, s, c]) => drawSparkle(ctx, x, y, s, c))

  // badge pill
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 30px ${BODY}`
  const badgeText = badge || 'MENING DARAXTIM'
  const bw = ctx.measureText(badgeText).width + 70
  sticker(ctx, 540 - bw / 2, L.pillY, bw, 64, 32, SUN, 6, 4)
  ctx.fillStyle = INK
  ctx.fillText(badgeText, 540, L.pillY + 33)

  // name with a hard ink shadow
  const nameText = String(name || '').toUpperCase()
  const size = fontSizeFor(ctx, nameText, `700 {s}px ${DISPLAY}`, 980, L.nameMax, 56)
  ctx.font = `700 ${size}px ${DISPLAY}`
  ctx.save()
  ctx.shadowColor = 'rgba(10, 40, 25, 0.35)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 6
  ctx.fillStyle = '#fff'
  ctx.fillText(nameText, 540, L.nameY)
  ctx.restore()
  ctx.font = `700 52px ${DISPLAY}`
  ctx.fillStyle = SUN
  ctx.fillText(subtitle || '', 540, L.subY)

  // the tree on a big round "sun" sticker
  const [cx, cy, r] = L.tree
  const glow = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r * 1.05)
  glow.addColorStop(0, backdrop)
  glow.addColorStop(0.7, backdrop)
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.05, 0, Math.PI * 2); ctx.fill()
  if (tree) {
    try {
      const image = await loadImage(tree)
      const w = L.treeSize
      const h = (image.height / image.width) * w
      ctx.drawImage(image, cx - w / 2, cy - h / 2 + r * 0.05, w, h)
    } catch { /* poster still works without the render */ }
  }

  // answer cards: fruit picture + fruit name + answer, two columns
  const shown = items.slice(0, L.grid.rows * 2)
  const images = await Promise.all(shown.map((item) => (art ? art(item.id).then((url) => (url ? loadImage(url) : null)).catch(() => null) : null)))
  const colW = 480
  shown.forEach((item, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = col ? 1080 - 48 - colW : 48
    const y = L.grid.top + row * (L.grid.h + L.grid.gap)
    sticker(ctx, x, y, colW - 8, L.grid.h, 22, PAPER, 6, 4)
    const pic = L.grid.h - 18
    const image = images[i]
    if (image) ctx.drawImage(image, x + 8, y + 9, pic, pic)
    else {
      ctx.fillStyle = item.color || '#ccc'
      ctx.beginPath(); ctx.arc(x + 8 + pic / 2, y + L.grid.h / 2, pic / 3, 0, Math.PI * 2); ctx.fill()
    }
    const tx = x + pic + 18
    const tw = colW - pic - 44
    ctx.textAlign = 'left'
    ctx.fillStyle = TOMATO
    ctx.font = `800 20px ${BODY}`
    ctx.fillText(String(item.name || '').toUpperCase(), tx, y + 28)
    ctx.fillStyle = INK
    ctx.font = `800 26px ${BODY}`
    const lines = wrapLines(ctx, item.answer, tw, 2)
    const base = lines.length > 1 ? y + 62 : y + 72
    lines.forEach((line, n) => ctx.fillText(line, tx, base + n * 31))
    ctx.textAlign = 'center'
  })

  // call to action
  ctx.font = `800 44px ${BODY}`
  const cta = `${texts.cta || 'Sen ham o‘z daraxtingni o‘stir'}  →`
  const cw = Math.min(1000, ctx.measureText(cta).width + 90)
  sticker(ctx, 540 - cw / 2, L.ctaY, cw, 108, 26, TOMATO, 9, 5)
  ctx.fillStyle = '#fff'
  ctx.fillText(cta, 540, L.ctaY + 56)
  ctx.font = `800 34px ${BODY}`
  ctx.fillStyle = '#fff'
  ctx.fillText(texts.link || window.location.host, 540, L.linkY)

  const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Rasmni yaratib bo‘lmadi.'))), 'image/png'))
  return new File([blob], `mening-daraxtim-${format}.png`, { type: 'image/png' })
}
