import { createNoise3D, fbm, ridged, mulberry32 } from './noise'

// Procedural, equirectangular planet surfaces. Every texture is computed on the
// unit sphere (no seams, no pole pinching) and generated in small row batches so
// the page never freezes while a world is being "born".

const hex = (value) => {
  const n = parseInt(value.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

function ramp(stops) {
  const parsed = stops.map(([at, color]) => [at, hex(color)])
  return (t) => {
    if (t <= parsed[0][0]) return parsed[0][1]
    for (let i = 1; i < parsed.length; i += 1) {
      if (t <= parsed[i][0]) {
        const [a, ca] = parsed[i - 1]
        const [b, cb] = parsed[i]
        return mix(ca, cb, (t - a) / (b - a))
      }
    }
    return parsed[parsed.length - 1][1]
  }
}

const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 0))

async function paint(width, height, shade, { alpha = false } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  const image = context.createImageData(width, height)
  const data = image.data
  const sample = { x: 0, y: 0, z: 0, lat: 0, lon: 0, u: 0, v: 0 }
  let budget = performance.now()
  for (let row = 0; row < height; row += 1) {
    const v = (row + 0.5) / height
    const lat = (0.5 - v) * Math.PI
    const cosLat = Math.cos(lat)
    const sinLat = Math.sin(lat)
    for (let col = 0; col < width; col += 1) {
      const u = (col + 0.5) / width
      const lon = u * Math.PI * 2
      sample.x = cosLat * Math.cos(lon)
      sample.y = sinLat
      sample.z = cosLat * Math.sin(lon)
      sample.lat = lat
      sample.lon = lon
      sample.u = u
      sample.v = v
      const out = shade(sample)
      const index = (row * width + col) * 4
      data[index] = out[0]
      data[index + 1] = out[1]
      data[index + 2] = out[2]
      data[index + 3] = alpha ? out[3] : 255
    }
    if (performance.now() - budget > 12) {
      await nextFrame()
      budget = performance.now()
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}

function craterField(seed, count) {
  const random = mulberry32(seed)
  return Array.from({ length: count }, () => {
    const z = random() * 2 - 1
    const t = random() * Math.PI * 2
    const r = Math.sqrt(1 - z * z)
    const size = 0.015 + random() ** 3 * 0.11
    return { x: r * Math.cos(t), y: z, z: r * Math.sin(t), size }
  })
}

function craterShade(craters, s) {
  let shade = 0
  for (const crater of craters) {
    const dx = s.x - crater.x
    const dy = s.y - crater.y
    const dz = s.z - crater.z
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) / crater.size
    if (d < 1.25) {
      if (d < 0.85) shade -= 0.16 * (1 - d / 0.85)
      else shade += 0.2 * (1 - Math.abs(d - 1.02) / 0.23)
    }
  }
  return shade
}

const recipes = {
  mercury(seed) {
    const noise = createNoise3D(seed)
    const craters = craterField(seed + 3, 140)
    const tone = ramp([[0, '#4a4642'], [0.45, '#8b857c'], [0.7, '#aaa398'], [1, '#d3cdc1']])
    return (s) => {
      const n = fbm(noise, s.x * 2.4, s.y * 2.4, s.z * 2.4, 6)
      const r = ridged(noise, s.x * 5 + 9, s.y * 5, s.z * 5, 4)
      return tone(clamp01(0.5 + n * 0.6 + r * 0.12 + craterShade(craters, s)))
    }
  },
  moon(seed) {
    const noise = createNoise3D(seed)
    const craters = craterField(seed + 5, 120)
    const tone = ramp([[0, '#3d3c3b'], [0.4, '#77746f'], [0.7, '#a7a39c'], [1, '#e0ddd6']])
    return (s) => {
      const maria = smooth(0.05, -0.15, fbm(noise, s.x * 1.4, s.y * 1.4, s.z * 1.4, 4))
      const n = fbm(noise, s.x * 4, s.y * 4, s.z * 4, 5)
      return tone(clamp01(0.62 + n * 0.35 - maria * 0.28 + craterShade(craters, s)))
    }
  },
  venus(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#8c5a2b'], [0.35, '#c98f45'], [0.6, '#e6c07a'], [0.85, '#f3dca6'], [1, '#fbeed0']])
    return (s) => {
      const q = fbm(noise, s.x * 1.6, s.y * 1.6, s.z * 1.6, 4)
      const n = fbm(noise, s.x * 1.4 + q * 2.2, s.y * 5 + q * 1.4, s.z * 1.4 + q * 2.2, 6)
      return tone(clamp01(0.55 + n * 0.75))
    }
  },
  earth(seed, { lushness = 0 } = {}) {
    const noise = createNoise3D(seed)
    const detail = createNoise3D(seed + 11)
    const deep = hex('#06163a')
    const mid = hex('#0b3470')
    const shallow = hex('#16609e')
    const coast = hex('#2a86b8')
    const desert = ramp([[0, '#a8834f'], [1, '#d6b982']])
    const green = lushness
      ? ramp([[0, '#173d16'], [0.5, '#2f6a26'], [1, '#6c9a3c']])
      : ramp([[0, '#203b17'], [0.5, '#3d5e27'], [1, '#6f7d3d']])
    const tundra = hex('#7d7a5e')
    const rock = hex('#6b5d4c')
    const snow = hex('#f1f5f8')
    const sea = lushness ? 0.0 : 0.07
    return (s) => {
      const h = fbm(noise, s.x * 1.1, s.y * 1.1, s.z * 1.1, 7) + 0.07 * fbm(detail, s.x * 6, s.y * 6, s.z * 6, 3)
      const latDeg = Math.abs(s.lat) * 57.3
      const ice = latDeg + fbm(detail, s.x * 3, s.y * 3, s.z * 3, 3) * 9
      if (ice > 77) return snow
      if (h < sea) {
        const depth = clamp01((sea - h) / 0.32)
        if (depth < 0.06) return mix(coast, shallow, depth / 0.06)
        if (depth < 0.35) return mix(shallow, mid, (depth - 0.06) / 0.29)
        return mix(mid, deep, clamp01((depth - 0.35) / 0.65))
      }
      const height = h - sea
      const moisture = fbm(detail, s.x * 1.8 + 4, s.y * 1.8, s.z * 1.8 - 3, 5) + lushness * 0.3
      const dry = latDeg > 14 && latDeg < 36 ? 0.04 : -0.16
      let color = moisture < dry ? desert(clamp01(0.5 + moisture * 2)) : green(clamp01(0.45 + moisture * 1.2 - height))
      if (latDeg > 56) color = mix(color, tundra, smooth(56, 68, latDeg))
      color = mix(color, rock, smooth(0.2, 0.3, height) * 0.8)
      color = mix(color, snow, Math.max(smooth(0.33, 0.4, height), smooth(70, 77, ice)))
      return color
    }
  },
  clouds(seed, { cover = 0 } = {}) {
    const noise = createNoise3D(seed + 101)
    return (s) => {
      const warp = fbm(noise, s.x * 2, s.y * 2, s.z * 2, 3)
      const c = fbm(noise, s.x * 2.6 + warp * 1.6, s.y * 6 + warp, s.z * 2.6 + warp * 1.6, 6)
      const a = smooth(0.02 - cover, 0.42 - cover, c) * 0.95
      return [255, 255, 255, a * 255]
    }
  },
  mars(seed) {
    const noise = createNoise3D(seed)
    const craters = craterField(seed + 7, 60)
    const tone = ramp([[0, '#3b1a12'], [0.3, '#7a3520'], [0.55, '#b0532e'], [0.78, '#cd7d4c'], [1, '#e5b07e']])
    const snow = hex('#f3ece6')
    return (s) => {
      const n = fbm(noise, s.x * 1.8, s.y * 1.8, s.z * 1.8, 7)
      const d = fbm(noise, s.x * 5 + 3, s.y * 5, s.z * 5, 3)
      const color = tone(clamp01(0.55 + n * 0.85 + d * 0.15 + craterShade(craters, s) * 0.6))
      const cap = Math.abs(s.lat) * 57.3 + d * 10
      return cap > 80 ? mix(color, snow, smooth(80, 84, cap)) : color
    }
  },
  jupiter(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#6d4a33'], [0.22, '#a8774f'], [0.42, '#d6b48a'], [0.6, '#efe1c6'], [0.78, '#c9a27a'], [1, '#f6efe2']])
    const spot = hex('#b5523a')
    return (s) => {
      const w = fbm(noise, s.x * 2.5, s.y * 9, s.z * 2.5, 5) * 0.11
      const y = s.y + w
      const band = 0.5 + 0.32 * Math.sin(y * 23) + 0.18 * Math.sin(y * 9.4 + 1.3)
      let color = tone(clamp01(band + fbm(noise, s.x * 8, s.y * 30, s.z * 8, 3) * 0.12))
      const dLat = (s.lat + 0.38) / 0.12
      let dLon = s.lon - 4.1
      if (dLon > Math.PI) dLon -= Math.PI * 2
      if (dLon < -Math.PI) dLon += Math.PI * 2
      dLon /= 0.34
      const r = Math.sqrt(dLat * dLat + dLon * dLon)
      if (r < 1.35) {
        const swirl = fbm(noise, dLat * 1.2 + Math.atan2(dLat, dLon), r * 3, 7, 3)
        color = mix(color, mix(spot, hex('#e5a27a'), clamp01(r * 0.6 + swirl * 0.5)), smooth(1.35, 0.7, r))
      }
      return color
    }
  },
  saturn(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#9c7f52'], [0.35, '#c8a86f'], [0.62, '#e6d29d'], [0.85, '#f1e6bf'], [1, '#faf3dc']])
    return (s) => {
      const w = fbm(noise, s.x * 2, s.y * 8, s.z * 2, 4) * 0.05
      const y = s.y + w
      const band = 0.55 + 0.22 * Math.sin(y * 31) + 0.15 * Math.sin(y * 12 + 0.6)
      return tone(clamp01(band - Math.abs(s.y) * 0.25))
    }
  },
  uranus(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#7fc6cf'], [0.5, '#a6dfe3'], [1, '#cdf1f0']])
    return (s) => tone(clamp01(0.55 + 0.08 * Math.sin(s.y * 18) + fbm(noise, s.x * 2, s.y * 6, s.z * 2, 3) * 0.12 + s.y * 0.2))
  },
  neptune(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#152a72'], [0.4, '#2c50b8'], [0.75, '#4d7ad9'], [1, '#86a9ee']])
    return (s) => {
      const w = fbm(noise, s.x * 2, s.y * 7, s.z * 2, 5) * 0.1
      let color = tone(clamp01(0.5 + 0.22 * Math.sin((s.y + w) * 17) + fbm(noise, s.x * 4, s.y * 10, s.z * 4, 3) * 0.25))
      const streak = smooth(0.32, 0.5, fbm(noise, s.x * 3 + 5, s.y * 24, s.z * 3, 4))
      color = mix(color, hex('#e8f0ff'), streak * 0.45)
      const dLat = (s.lat + 0.36) / 0.09
      const dLon = (s.lon - 2) / 0.2
      const r = Math.sqrt(dLat * dLat + dLon * dLon)
      return r < 1 ? mix(color, hex('#0d1a4a'), smooth(1, 0.4, r)) : color
    }
  },
  ocean(seed) {
    const noise = createNoise3D(seed)
    const water = ramp([[0, '#04203d'], [0.45, '#08507a'], [0.75, '#0f8fae'], [0.92, '#3cd2da'], [1, '#bff6ea']])
    const sand = hex('#e9d6a3')
    const palm = hex('#3f9a62')
    return (s) => {
      const h = fbm(noise, s.x * 1.6, s.y * 1.6, s.z * 1.6, 7)
      if (h > 0.36) return mix(sand, palm, smooth(0.39, 0.46, h))
      return water(clamp01(0.55 + h * 1.2))
    }
  },
  fantasy(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#1d0f3d'], [0.3, '#4b2380'], [0.55, '#8c48c4'], [0.78, '#d792ff'], [1, '#ffe0f4']])
    const gold = hex('#ffd27a')
    return (s) => {
      const q = fbm(noise, s.x * 1.5, s.y * 1.5, s.z * 1.5, 4)
      const n = fbm(noise, s.x * 2 + q * 1.5, s.y * 2 + q, s.z * 2 - q, 6)
      const vein = ridged(noise, s.x * 3 + 7, s.y * 3, s.z * 3, 4)
      return mix(tone(clamp01(0.5 + n * 1.1)), gold, smooth(0.55, 0.78, vein) * 0.85)
    }
  },
  fantasyGlow(seed) {
    const noise = createNoise3D(seed)
    return (s) => {
      const vein = ridged(noise, s.x * 3 + 7, s.y * 3, s.z * 3, 4)
      const g = smooth(0.6, 0.85, vein)
      return [255 * g, 200 * g, 120 * g]
    }
  },
  cyberpunk(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#05060f'], [0.5, '#121630'], [0.8, '#23284f'], [1, '#3a3f6e']])
    return (s) => tone(clamp01(0.5 + fbm(noise, s.x * 2, s.y * 2, s.z * 2, 6) * 0.9))
  },
  cyberpunkGlow(seed) {
    const noise = createNoise3D(seed)
    const cyan = hex('#3dfff0')
    const pink = hex('#ff3fc8')
    return (s) => {
      const city = fbm(noise, s.x * 2, s.y * 2, s.z * 2, 6)
      if (city < 0.02) return [0, 0, 0]
      const gx = Math.abs(((s.lon * 40) % 1) - 0.5)
      const gy = Math.abs(((s.lat * 40 + 100) % 1) - 0.5)
      const line = Math.max(smooth(0.42, 0.5, gx), smooth(0.42, 0.5, gy))
      const sparkle = smooth(0.25, 0.55, fbm(noise, s.x * 30, s.y * 30, s.z * 30, 2))
      const density = smooth(0.02, 0.3, city)
      const tint = mix(cyan, pink, smooth(-0.2, 0.25, fbm(noise, s.x * 1.2 + 9, s.y, s.z, 3)))
      const k = clamp01((line * 0.8 + sparkle) * density)
      return [tint[0] * k, tint[1] * k, tint[2] * k]
    }
  },
  dream(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#a9b8ff'], [0.3, '#cdb8ff'], [0.55, '#ffc8e6'], [0.78, '#ffe3cf'], [1, '#bfeaff']])
    return (s) => {
      const q = fbm(noise, s.x * 1.4, s.y * 1.4, s.z * 1.4, 4)
      const r = fbm(noise, s.x * 1.4 + q * 3, s.y * 3 + q * 2, s.z * 1.4 - q * 3, 5)
      return tone(clamp01(0.5 + r * 1.3))
    }
  },
  sun(seed) {
    const noise = createNoise3D(seed)
    const tone = ramp([[0, '#9a2c03'], [0.35, '#e0600f'], [0.6, '#ffa22e'], [0.82, '#ffd469'], [1, '#fff6cf']])
    return (s) => {
      const cells = 1 - Math.abs(noise(s.x * 22, s.y * 22, s.z * 22))
      const n = fbm(noise, s.x * 5, s.y * 5, s.z * 5, 5)
      const spots = smooth(-0.38, -0.5, fbm(noise, s.x * 2 + 8, s.y * 2, s.z * 2, 4))
      return tone(clamp01(0.55 + n * 0.55 + cells * 0.18 - spots * 0.5))
    }
  },
  nature(seed) {
    return recipes.earth(seed, { lushness: 1 })
  },
  nebula(seed) {
    const noise = createNoise3D(seed)
    const violet = hex('#3a1d6e')
    const teal = hex('#0c4a5c')
    const rose = hex('#5a1d4a')
    const base = hex('#02030a')
    const axis = [0.2, 0.92, 0.33]
    return (s) => {
      const n = fbm(noise, s.x * 1.6, s.y * 1.6, s.z * 1.6, 6)
      const m = fbm(noise, s.x * 3 + 5, s.y * 3, s.z * 3, 5)
      const plane = s.x * axis[0] + s.y * axis[1] + s.z * axis[2]
      const band = Math.exp(-plane * plane * 14) * clamp01(0.45 + m * 1.2)
      let color = base
      color = mix(color, violet, clamp01(n * 1.1 + 0.15) * 0.45)
      color = mix(color, teal, clamp01(m * 1.2) * 0.35)
      color = mix(color, rose, clamp01(-n * 1.5) * 0.25)
      color = mix(color, hex('#8a86b8'), band * 0.32)
      return color
    }
  },
}

const cache = new Map()

export function planetTexture(kind, { seed = 7, width = 512, options } = {}) {
  const key = `${kind}:${seed}:${width}:${JSON.stringify(options || {})}`
  if (!cache.has(key)) {
    const shade = recipes[kind](seed, options)
    cache.set(key, paint(width, width / 2, shade, { alpha: kind === 'clouds' }))
  }
  return cache.get(key)
}

export function ringTexture() {
  const key = 'ring'
  if (!cache.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 4
    const context = canvas.getContext('2d')
    const noise = createNoise3D(42)
    const image = context.createImageData(1024, 4)
    const light = hex('#e9dcb6')
    const dark = hex('#9b8460')
    for (let x = 0; x < 1024; x += 1) {
      const t = x / 1023
      let a = 0.45 + 0.35 * fbm(noise, t * 40, 0.5, 0.5, 4)
      a *= smooth(0, 0.06, t) * smooth(1, 0.94, t)
      if (t > 0.58 && t < 0.64) a *= 0.08 // Cassini division
      if (t > 0.84 && t < 0.86) a *= 0.35
      if (t < 0.22) a *= 0.35 // faint C ring
      const c = mix(dark, light, clamp01(0.3 + t * 0.7 + fbm(noise, t * 80, 2, 2, 2) * 0.4))
      for (let y = 0; y < 4; y += 1) {
        const i = (y * 1024 + x) * 4
        image.data[i] = c[0]; image.data[i + 1] = c[1]; image.data[i + 2] = c[2]; image.data[i + 3] = clamp01(a) * 255
      }
    }
    context.putImageData(image, 0, 0)
    cache.set(key, Promise.resolve(canvas))
  }
  return cache.get(key)
}

export function glowTexture(inner = 'rgba(255,240,200,1)', outer = 'rgba(255,150,60,0)', size = 256) {
  const key = `glow:${inner}:${outer}`
  if (!cache.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d')
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, inner)
    gradient.addColorStop(0.18, inner.replace(/[\d.]+\)$/, '0.55)'))
    gradient.addColorStop(0.45, outer.replace(/[\d.]+\)$/, '0.18)'))
    gradient.addColorStop(1, outer)
    context.fillStyle = gradient
    context.fillRect(0, 0, size, size)
    cache.set(key, canvas)
  }
  return cache.get(key)
}
