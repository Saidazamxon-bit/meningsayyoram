// Share images drawn on canvas: a bold "sticker poster" with the user's name,
// their planets (real 3D renders) and the answers written next to each one.
const INK = '#1d1b3a'
const PAPER = '#fffaf0'
const COBALT = '#2e4bff'
const SUN = '#ffc93c'
const TOMATO = '#ff5a36'
const DISPLAY = '"Unbounded Variable", system-ui, sans-serif'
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

// Flat sticker: hard ink shadow, ink outline, solid fill.
function sticker(ctx, x, y, w, h, r, fill, shadow = 8, line = 5) {
  ctx.fillStyle = INK
  roundRect(ctx, x + shadow, y + shadow, w, h, r)
  ctx.fill()
  ctx.fillStyle = fill
  roundRect(ctx, x, y, w, h, r)
  ctx.fill()
  ctx.lineWidth = line
  ctx.strokeStyle = INK
  ctx.stroke()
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

function drawSun(ctx, x, y, r) {
  ctx.fillStyle = INK
  ctx.beginPath(); ctx.arc(x + 8, y + 8, r, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = SUN
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
  ctx.save()
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip()
  ctx.fillStyle = '#ffab1f'
  ctx.beginPath(); ctx.arc(x + r * 0.35, y + r * 0.35, r * 0.95, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
  ctx.lineWidth = 6
  ctx.strokeStyle = INK
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke()
  // rays
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(a) * (r + 18), y + Math.sin(a) * (r + 18))
    ctx.lineTo(x + Math.cos(a) * (r + 40), y + Math.sin(a) * (r + 40))
    ctx.strokeStyle = SUN
    ctx.stroke()
  }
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
    center: [540, 985], ring: [335, 350], sun: 112, planet: 165,
    slots: [
      { id: 'saturn', angle: -90, scale: 1.25 },
      { id: 'earth', angle: -32 },
      { id: 'mars', angle: 32 },
      { id: 'jupiter', angle: 90, scale: 1.15 },
      { id: 'neptune', angle: 148 },
      { id: 'venus', angle: 212 },
    ],
    ctaY: 1600, linkY: 1770,
  },
  post: {
    height: 1350, pillY: 70, nameY: 250, nameMax: 120, subY: 335,
    center: [540, 725], ring: [330, 250], sun: 96, planet: 140,
    slots: [
      { id: 'earth', angle: -150 },
      { id: 'mars', angle: -30 },
      { id: 'jupiter', angle: 30, scale: 1.1 },
      { id: 'saturn', angle: 150, scale: 1.15 },
    ],
    ctaY: 1100, linkY: 1262,
  },
}

/**
 * format: 'story' (1080×1920) or 'post' (1080×1350)
 * items: [{ id, name, answer }] — planets with the user's answers
 * snapshot: data URL of the live 3D view, used for non-solar worlds
 */
export async function createShareImage({ format = 'story', name, subtitle, badge, items = [], snapshot, solar = true, texts = {}, art }) {
  const L = LAYOUTS[format]
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = L.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Rasm tayyorlanmadi.')
  await document.fonts?.ready

  // background: cobalt with a light dot grid and a few sparkles
  ctx.fillStyle = COBALT
  ctx.fillRect(0, 0, 1080, L.height)
  ctx.fillStyle = 'rgba(255,255,255,0.13)'
  for (let y = 18; y < L.height; y += 40) for (let x = 18; x < 1080; x += 40) ctx.fillRect(x, y, 4, 4)
  ;[[90, L.subY + 120, 22, SUN], [990, L.subY + 70, 16, '#fff'], [70, L.ctaY - 90, 14, '#fff'], [1010, L.ctaY - 140, 24, SUN]]
    .forEach(([x, y, s, c]) => drawSparkle(ctx, x, y, s, c))

  // badge pill
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 30px ${BODY}`
  const badgeText = badge || 'MENING SAYYORAM'
  const bw = ctx.measureText(badgeText).width + 70
  sticker(ctx, 540 - bw / 2, L.pillY, bw, 64, 32, SUN, 6, 4)
  ctx.fillStyle = INK
  ctx.fillText(badgeText, 540, L.pillY + 33)

  // name with a hard ink shadow
  const nameText = String(name || '').toUpperCase()
  const size = fontSizeFor(ctx, nameText, `700 {s}px ${DISPLAY}`, 980, L.nameMax, 56)
  ctx.font = `700 ${size}px ${DISPLAY}`
  ctx.fillStyle = INK
  ctx.fillText(nameText, 548, L.nameY + 8)
  ctx.fillStyle = '#fff'
  ctx.fillText(nameText, 540, L.nameY)
  ctx.font = `700 56px ${DISPLAY}`
  ctx.fillStyle = SUN
  ctx.fillText(subtitle || '', 540, L.subY)

  const [cx, cy] = L.center
  const [rx, ry] = L.ring

  if (solar) {
    // orbit rings
    ctx.setLineDash([14, 14])
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.6, ry * 0.6, 0, 0, Math.PI * 2); ctx.stroke()
    ctx.setLineDash([])
    drawSun(ctx, cx, cy, L.sun)

    const byId = Object.fromEntries(items.map((item) => [item.id, item]))
    const images = await Promise.all(L.slots.map((slot) => (art ? art(slot.id).then((url) => (url ? loadImage(url) : null)).catch(() => null) : null)))
    L.slots.forEach((slot, i) => {
      const item = byId[slot.id]
      if (!item) return
      const a = (slot.angle * Math.PI) / 180
      const px = cx + Math.cos(a) * rx
      const py = cy + Math.sin(a) * ry
      const s = L.planet * (slot.scale || 1)
      const image = images[i]
      if (image) {
        const w = slot.id === 'saturn' ? s * 1.45 : s
        const h = (image.height / image.width) * w
        ctx.drawImage(image, px - w / 2, py - h / 2, w, h)
      } else {
        ctx.fillStyle = item.color || '#ccc'
        ctx.beginPath(); ctx.arc(px, py, s / 2, 0, Math.PI * 2); ctx.fill()
        ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke()
      }
      // answer sticker under the planet (up to two lines)
      ctx.font = `800 28px ${BODY}`
      const lines = wrapLines(ctx, item.answer, 330, 2)
      const label = String(item.name || '').toUpperCase()
      const w = Math.max(...lines.map((line) => ctx.measureText(line).width), 120) + 44
      const h = 50 + lines.length * 32
      const lx = Math.max(24, Math.min(1080 - 24 - w - 8, px - w / 2))
      const ly = py + s / 2 - 6
      sticker(ctx, lx, ly, w, h, 18, PAPER, 6, 4)
      ctx.fillStyle = TOMATO
      ctx.font = `800 20px ${BODY}`
      ctx.fillText(label, lx + w / 2, ly + 22)
      ctx.fillStyle = INK
      ctx.font = `800 28px ${BODY}`
      lines.forEach((line, n) => ctx.fillText(line, lx + w / 2, ly + 52 + n * 32))
    })
  } else if (snapshot) {
    try {
      const image = await loadImage(snapshot)
      const r = Math.min(rx, ry + 120)
      ctx.fillStyle = INK
      ctx.beginPath(); ctx.arc(cx + 10, cy + 10, r, 0, Math.PI * 2); ctx.fill()
      ctx.save()
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip()
      const scale = Math.max((r * 2) / image.width, (r * 2) / image.height)
      ctx.drawImage(image, cx - (image.width * scale) / 2, cy - (image.height * scale) / 2, image.width * scale, image.height * scale)
      ctx.restore()
      ctx.lineWidth = 7; ctx.strokeStyle = INK
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
    } catch { /* image still works without the render */ }
  }

  // call to action
  ctx.font = `800 44px ${BODY}`
  const cta = `${texts.cta || 'Sen ham o‘z olamingni yarat'}  →`
  const cw = Math.min(1000, ctx.measureText(cta).width + 90)
  sticker(ctx, 540 - cw / 2, L.ctaY, cw, 108, 26, TOMATO, 9, 5)
  ctx.fillStyle = '#fff'
  ctx.fillText(cta, 540, L.ctaY + 56)
  ctx.font = `800 34px ${BODY}`
  ctx.fillStyle = '#fff'
  ctx.fillText(texts.link || window.location.host, 540, L.linkY)

  const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Rasmni yaratib bo‘lmadi.'))), 'image/png'))
  return new File([blob], `mening-sayyoram-${format}.png`, { type: 'image/png' })
}
