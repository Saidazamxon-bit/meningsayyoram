import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { FRUITS } from '../data/fruits'
import { mulberry32 } from './noise'

const UP = new THREE.Vector3(0, 1, 0)

// Look of each tree style.
export const LOOKS = {
  classic: { crown: 'round', bark: '#6e4f38', foliage: 'leaf', leaves: ['#4f8f32', '#5fa23a', '#3f7a2a', '#6fae45', '#87bb4e'], grass: ['#5f9a3a', '#78b04a', '#4c8530'], ground: '#6c9e43', soil: '#7a5a3c', flowers: ['#ffd84d', '#ffffff', '#ff9fb8', '#b48cff'], butterflies: true },
  sakura: { crown: 'umbrella', bark: '#3e2c28', foliage: 'blossom', cardSize: 0.95, leaves: ['#ffd1dc', '#ffc0d0', '#ffe4ea', '#f9a8bf', '#fff0f3'], grass: ['#7fb357', '#93c266', '#6aa046'], ground: '#86b85a', soil: '#7a5a3c', fallen: 'petal', flowers: ['#ffffff', '#ffc0d0'], particles: { type: 'petal', color: '#ffb3c6', count: 130, size: 0.15 } },
  archa: { conifer: true, bark: '#4f3828', leaves: ['#2f7a4a', '#286b42', '#358752', '#23603c'], snowy: true, ground: '#f3f6fb', soil: '#8a93a6', particles: { type: 'snow', color: '#ffffff', count: 240, size: 0.11 } },
  kuz: { crown: 'oval', bark: '#4e3828', foliage: 'maple', density: 0.8, leaves: ['#e8892c', '#f0a531', '#d4552a', '#c43d25', '#f5c542', '#b8772e'], grass: ['#9a9a4a', '#b0a557', '#868a3e'], ground: '#a39a52', soil: '#7a5a3c', fallen: 'leaf', flowers: [], particles: { type: 'leaf', color: '#e9782a', count: 70, size: 0.2 } },
  oltin: { crown: 'fan', bark: '#5e4426', foliage: 'fan', cardSize: 0.9, leaves: ['#ffd54a', '#f5c030', '#ffe27a', '#e8b425'], leafGlow: '#3a2a00', metal: true, halo: true, grass: ['#7aa847', '#8fbb55', '#6a9a3c'], ground: '#7fae4c', soil: '#7a5a3c', fallen: 'fan', flowers: ['#fff1a8', '#ffd54a'], particles: { type: 'spark', color: '#fff3b0', count: 110, size: 0.12 } },
  tun: { crown: 'round', bark: '#3a3040', foliage: 'leaf', leaves: ['#2f7a68', '#3a8d78', '#256656', '#4aa08a'], leafGlow: '#0b3a30', lanterns: true, grass: ['#2f5e48', '#3a6e55', '#264f3c'], ground: '#2e5a45', soil: '#3a3148', night: true, flowers: ['#9ff0e0', '#c9a8ff'], particles: { type: 'firefly', color: '#ffe27a', count: 70, size: 0.2 } },
}

// ---------- canvas textures ----------
const textureCache = new Map()
function canvasTexture(key, width, height, draw, { srgb = true, repeat } = {}) {
  if (textureCache.has(key)) return textureCache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const texture = new THREE.CanvasTexture(canvas)
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  }
  texture.anisotropy = 4
  textureCache.set(key, texture)
  return texture
}

function drawLeaf(ctx, x, y, angle, length, width, shade) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  const g = ctx.createLinearGradient(-width, 0, width, 0)
  g.addColorStop(0, `rgb(${shade - 40},${shade - 40},${shade - 40})`)
  g.addColorStop(0.5, `rgb(${shade},${shade},${shade})`)
  g.addColorStop(1, `rgb(${shade - 25},${shade - 25},${shade - 25})`)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(width, -length * 0.25, width * 0.8, -length * 0.8, 0, -length)
  ctx.bezierCurveTo(-width * 0.8, -length * 0.8, -width, -length * 0.25, 0, 0)
  ctx.fill()
  ctx.strokeStyle = `rgba(90,90,90,0.55)`
  ctx.lineWidth = 1.4
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -length * 0.92); ctx.stroke()
  ctx.lineWidth = 0.8
  for (let i = 1; i < 6; i += 1) {
    const t = -length * (i / 7)
    ctx.beginPath(); ctx.moveTo(0, t); ctx.lineTo(width * 0.6, t - length * 0.08); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, t); ctx.lineTo(-width * 0.6, t - length * 0.08); ctx.stroke()
  }
  ctx.restore()
}

// A twig with a cluster of leaves, drawn in greys so instance colours tint it.
function leafClusterTexture() {
  return canvasTexture('leaf', 256, 256, (ctx) => {
    const random = mulberry32(11)
    ctx.strokeStyle = '#7a6a5a'
    ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(128, 250); ctx.quadraticCurveTo(122, 160, 132, 70); ctx.stroke()
    const leaves = 11
    for (let i = 0; i < leaves; i += 1) {
      const t = i / (leaves - 1)
      const y = 230 - t * 165
      const side = i % 2 ? 1 : -1
      const angle = side * (0.55 + random() * 0.5) * (1 - t * 0.5)
      drawLeaf(ctx, 128 + side * 3, y, angle, 70 + random() * 25, 22 + random() * 6, 200 + Math.floor(random() * 50))
    }
    drawLeaf(ctx, 132, 72, (random() - 0.5) * 0.3, 66, 21, 235)
  })
}

// Pink blossoms with a few young leaves (coloured directly).
function blossomTexture() {
  return canvasTexture('blossom', 256, 256, (ctx) => {
    const random = mulberry32(5)
    ctx.strokeStyle = '#5a4038'
    ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(128, 250); ctx.quadraticCurveTo(120, 150, 130, 60); ctx.stroke()
    for (let i = 0; i < 13; i += 1) {
      const x = 128 + (random() - 0.5) * 170
      const y = 70 + random() * 160
      const r = 18 + random() * 12
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2 + random()
        const g = ctx.createRadialGradient(x, y, 0, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.7)
        g.addColorStop(0, '#ff9fba')
        g.addColorStop(0.5, '#ffd3df')
        g.addColorStop(1, '#fff4f7')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.4, a, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = '#d24a78'
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffe07a'
      for (let s = 0; s < 6; s += 1) { const a = s; ctx.fillRect(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 2, 2) }
    }
  })
}

// A fir sprig: a stem with dense needles on both sides.
function needleTexture() {
  return canvasTexture('needle', 256, 128, (ctx) => {
    const random = mulberry32(3)
    ctx.lineCap = 'round'
    for (let layer = 0; layer < 2; layer += 1) {
      for (let i = 0; i < 70; i += 1) {
        const x = 12 + (i / 70) * 232
        const len = 30 + random() * 22 - (x / 256) * 14
        for (const side of [-1, 1]) {
          const shade = 150 + Math.floor(random() * 90) - layer * 40
          ctx.strokeStyle = `rgb(${shade},${shade},${shade})`
          ctx.lineWidth = 2.6
          ctx.beginPath()
          ctx.moveTo(x, 64)
          ctx.lineTo(x + 14 + random() * 8, 64 + side * len)
          ctx.stroke()
        }
      }
    }
    ctx.strokeStyle = '#8a7a6a'
    ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(4, 64); ctx.lineTo(250, 64); ctx.stroke()
  })
}

// Maple-like five-lobed leaves for autumn.
function mapleTexture() {
  return canvasTexture('maple', 256, 256, (ctx) => {
    const random = mulberry32(13)
    ctx.strokeStyle = '#6a5040'
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(128, 250); ctx.quadraticCurveTo(124, 170, 130, 90); ctx.stroke()
    for (let i = 0; i < 8; i += 1) {
      const x = 70 + random() * 120
      const y = 60 + random() * 150
      const size = 34 + random() * 16
      const shade = 190 + Math.floor(random() * 60)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate((random() - 0.5) * 1.4)
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`
      ctx.beginPath()
      for (let k = 0; k <= 10; k += 1) {
        const a = -Math.PI / 2 + (k / 10) * Math.PI * 2
        const lobe = k % 2 === 0 ? (k === 4 || k === 6 ? 0.75 : 1) * size : size * 0.42
        ctx.lineTo(Math.cos(a) * lobe, Math.sin(a) * lobe)
      }
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(80,60,40,0.45)'
      ctx.lineWidth = 1.2
      for (let k = 0; k < 5; k += 1) {
        const a = -Math.PI / 2 + (k / 5) * Math.PI * 2
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * size * 0.8, Math.sin(a) * size * 0.8); ctx.stroke()
      }
      ctx.restore()
    }
  })
}

// Fan-shaped ginkgo leaves for the golden tree.
function ginkgoTexture() {
  return canvasTexture('ginkgo', 256, 256, (ctx) => {
    const random = mulberry32(31)
    ctx.strokeStyle = '#6a5030'
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(128, 250); ctx.quadraticCurveTo(132, 170, 126, 90); ctx.stroke()
    for (let i = 0; i < 12; i += 1) {
      const x = 60 + random() * 136
      const y = 50 + random() * 165
      const size = 26 + random() * 14
      const shade = 200 + Math.floor(random() * 55)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.PI + (random() - 0.5) * 1.6)
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 1.6)
      g.addColorStop(0, `rgb(${shade - 50},${shade - 50},${shade - 50})`)
      g.addColorStop(1, `rgb(${shade},${shade},${shade})`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, size * 1.5, -0.6 - Math.PI / 2 + Math.PI, 0.6 - Math.PI / 2 + Math.PI)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = 'rgba(90,70,30,0.3)'
      ctx.lineWidth = 0.8
      for (let k = -4; k <= 4; k += 1) {
        const a = Math.PI / 2 + k * 0.13
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * size * 1.45, Math.sin(a) * size * 1.45); ctx.stroke()
      }
      ctx.restore()
    }
  })
}

// A single sakura petal for the ground.
function petalTexture() {
  return canvasTexture('petal', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 40, 2, 32, 32, 30)
    g.addColorStop(0, '#ff9fba')
    g.addColorStop(1, '#fff0f4')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(32, 60)
    ctx.bezierCurveTo(4, 40, 10, 6, 26, 6)
    ctx.lineTo(32, 14)
    ctx.lineTo(38, 6)
    ctx.bezierCurveTo(54, 6, 60, 40, 32, 60)
    ctx.fill()
  })
}

function barkTexture() {
  return canvasTexture('bark', 256, 512, (ctx, w, h) => {
    const random = mulberry32(17)
    ctx.fillStyle = '#b8b0a8'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i += 1) {
      const x = random() * w
      const shade = 110 + Math.floor(random() * 120)
      ctx.strokeStyle = `rgba(${shade},${shade - 6},${shade - 12},0.75)`
      ctx.lineWidth = 2 + random() * 7
      ctx.beginPath()
      let y = random() * h - 60
      ctx.moveTo(x, y)
      for (let k = 0; k < 5; k += 1) { y += 20 + random() * 40; ctx.lineTo(x + (random() - 0.5) * 10, y) }
      ctx.stroke()
    }
    for (let i = 0; i < 90; i += 1) {
      ctx.fillStyle = `rgba(60,50,40,${0.15 + random() * 0.25})`
      ctx.fillRect(random() * w, random() * h, 2 + random() * 4, 10 + random() * 30)
    }
  }, { repeat: true })
}

function groundTexture(base, snowy) {
  return canvasTexture(`ground:${base}`, 512, 512, (ctx, w, h) => {
    const random = mulberry32(23)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i += 1) {
      const v = snowy ? 235 + random() * 20 : random() * 70
      ctx.fillStyle = snowy ? `rgba(${v},${v},${v + 8},0.5)` : `rgba(${random() > 0.5 ? 255 : 0},${random() > 0.5 ? 255 : 30},0,${0.04 + v / 1400})`
      ctx.fillRect(random() * w, random() * h, 2 + random() * 3, 2 + random() * 3)
    }
  }, { repeat: true })
}

function soilTexture(base) {
  return canvasTexture(`soil:${base}`, 256, 128, (ctx, w, h) => {
    const random = mulberry32(29)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 400; i += 1) {
      const v = Math.floor(random() * 255)
      ctx.fillStyle = `rgba(${v},${v * 0.85},${v * 0.7},0.18)`
      ctx.beginPath(); ctx.arc(random() * w, random() * h, 1 + random() * 4, 0, Math.PI * 2); ctx.fill()
    }
    for (let i = 0; i < 6; i += 1) {
      ctx.strokeStyle = 'rgba(40,28,18,0.35)'
      ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(0, (i + 0.5) * (h / 6) + random() * 6); ctx.bezierCurveTo(w * 0.3, random() * h, w * 0.6, random() * h, w, (i + 0.5) * (h / 6)); ctx.stroke()
    }
  }, { repeat: true })
}

// White in the middle, black at the rim: used as an alphaMap so the meadow
// melts into the sky instead of ending at a hard edge.
function horizonFade() {
  return canvasTexture('horizon-fade', 256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.3, '#fff')
    g.addColorStop(0.62, '#888')
    g.addColorStop(1, '#000')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }, { srgb: false })
}

function disc(color = '#ffffff') {
  return canvasTexture(`disc:${color}`, 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, color)
    g.addColorStop(0.5, color)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
}

// ---------- geometry helpers ----------
// A tube along smooth points whose radius narrows from r0 to r1.
function taperedTube(points, r0, r1, radial = 8, vScale = 1) {
  const curve = new THREE.CatmullRomCurve3(points)
  const segments = Math.max(3, points.length * 3)
  const frames = curve.computeFrenetFrames(segments, false)
  const length = curve.getLength()
  const position = []
  const normal = []
  const uv = []
  const index = []
  const p = new THREE.Vector3()
  const n = new THREE.Vector3()
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments
    curve.getPointAt(t, p)
    const r = r0 + (r1 - r0) * Math.pow(t, 0.8)
    for (let j = 0; j <= radial; j += 1) {
      const a = (j / radial) * Math.PI * 2
      n.copy(frames.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a)).normalize()
      position.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r)
      normal.push(n.x, n.y, n.z)
      uv.push(j / radial, (t * length * vScale) / Math.max(0.4, r0 * 6))
    }
  }
  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * (radial + 1) + j
      const b = a + radial + 1
      index.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  return geometry
}

function lathe(points, segments = 28) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments)
}

// Paint a vertical colour gradient into vertex colours.
function gradient(geometry, top, bottom, power = 1) {
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  const a = new THREE.Color(top)
  const b = new THREE.Color(bottom)
  const c = new THREE.Color()
  const pos = geometry.attributes.position
  const colors = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i += 1) {
    const t = Math.pow((pos.getY(i) - min.y) / Math.max(1e-5, max.y - min.y), power)
    c.copy(b).lerp(a, t)
    colors.set([c.r, c.g, c.b], i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geometry
}

// Gentle wind: shift each instanced card a little over time.
function addWind(material, uniforms, strength = 0.03, bend = false) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 ip = instanceMatrix[3].xyz;
  float w = ${bend ? 'clamp(position.y * 3.0, 0.0, 1.0)' : '1.0'};
  transformed.x += sin(uTime * 1.6 + ip.x * 1.7 + ip.y * 0.9) * ${strength.toFixed(3)} * w;
  transformed.z += cos(uTime * 1.3 + ip.z * 1.5 + ip.y * 0.7) * ${strength.toFixed(3)} * w;
#endif`)
  }
}

// ---------- 3D fruits ----------
function fruitMesh(fruit, metal = false) {
  const group = new THREE.Group()
  const glossy = (extra = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: metal ? 0.25 : 0.38, metalness: metal ? 0.45 : 0, clearcoat: 0.5, clearcoatRoughness: 0.35, ...extra })
  const stemMat = new THREE.MeshStandardMaterial({ color: '#5a3d24', roughness: 0.9 })
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4a8f35', roughness: 0.6, side: THREE.DoubleSide })
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    group.add(mesh)
    return mesh
  }
  const stem = (y, length = 0.2, tilt = 0.25) => {
    const mesh = add(new THREE.CylinderGeometry(0.014, 0.022, length, 6), stemMat, 0, y + length / 2)
    mesh.rotation.z = tilt
    return mesh
  }
  const leaf = (y, size = 1) => {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.bezierCurveTo(0.06, 0.04, 0.09, 0.14, 0, 0.24)
    shape.bezierCurveTo(-0.09, 0.14, -0.06, 0.04, 0, 0)
    const mesh = add(new THREE.ShapeGeometry(shape, 8), leafMat, 0.02, y + 0.02, 0)
    mesh.scale.setScalar(size)
    mesh.rotation.set(-0.9, 0.4, -1.1)
  }
  const tint = (hex, amount) => new THREE.Color(hex).lerp(new THREE.Color(amount > 0 ? '#ffffff' : '#000000'), Math.abs(amount)).getStyle()

  switch (fruit.shape) {
    case 'apple': {
      add(gradient(lathe([[0, -0.25], [0.1, -0.29], [0.22, -0.25], [0.3, -0.12], [0.32, 0.02], [0.3, 0.15], [0.22, 0.25], [0.1, 0.26], [0.03, 0.21], [0, 0.2]]), fruit.color, '#f2c14e', 0.6), glossy())
      stem(0.2); leaf(0.3)
      break
    }
    case 'pomegranate': {
      add(gradient(new THREE.SphereGeometry(0.33, 32, 24), tint(fruit.color, -0.15), '#d9634a', 0.7), glossy({ roughness: 0.5, clearcoat: 0.2 })).scale.set(1, 0.92, 1)
      const crownMat = new THREE.MeshStandardMaterial({ color: '#7d1522', roughness: 0.7 })
      add(new THREE.CylinderGeometry(0.08, 0.06, 0.1, 10), crownMat, 0, 0.33)
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2
        const tip = add(new THREE.ConeGeometry(0.03, 0.11, 5), crownMat, Math.cos(a) * 0.065, 0.41, Math.sin(a) * 0.065)
        tip.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6)
      }
      stem(0.4, 0.1, 0)
      break
    }
    case 'apricot': {
      add(gradient(new THREE.SphereGeometry(0.26, 32, 24), '#f7a531', '#ffcf5a', 0.8), glossy({ roughness: 0.6, clearcoat: 0.1 })).scale.set(1, 1.03, 0.94)
      stem(0.22); leaf(0.28)
      break
    }
    case 'cherry': {
      const mat = glossy({ roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 })
      for (const side of [-1, 1]) {
        add(gradient(new THREE.SphereGeometry(0.16, 28, 20), '#7d0d24', fruit.color, 0.8), mat, side * 0.12, -0.08, side * 0.02)
        const s = add(new THREE.CylinderGeometry(0.01, 0.01, 0.44, 5), stemMat, side * 0.065, 0.2, 0)
        s.rotation.z = side * 0.3
      }
      leaf(0.4, 1.2)
      break
    }
    case 'peach': {
      add(gradient(new THREE.SphereGeometry(0.3, 32, 24), '#f0644a', '#ffc27a', 0.9), glossy({ roughness: 0.75, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color('#ffd6c0'), sheenRoughness: 0.5 }))
      stem(0.26); leaf(0.32)
      break
    }
    case 'pear': {
      add(gradient(lathe([[0, -0.3], [0.17, -0.28], [0.25, -0.16], [0.245, -0.02], [0.16, 0.1], [0.11, 0.21], [0.07, 0.3], [0, 0.32]]), '#a8b83a', '#e6d25a', 1.2), glossy({ roughness: 0.55, clearcoat: 0.2 }))
      stem(0.3, 0.16); leaf(0.36)
      break
    }
    case 'quince': {
      add(gradient(lathe([[0, -0.29], [0.19, -0.27], [0.29, -0.12], [0.28, 0.04], [0.21, 0.17], [0.12, 0.26], [0, 0.28]]), '#e0b830', '#f6d64a', 0.8), glossy({ roughness: 0.7, clearcoat: 0, sheen: 0.6, sheenColor: new THREE.Color('#fff3c0') }))
      stem(0.26); leaf(0.32)
      break
    }
    case 'fig': {
      add(gradient(lathe([[0, -0.26], [0.18, -0.23], [0.25, -0.1], [0.21, 0.06], [0.12, 0.17], [0.05, 0.27], [0, 0.29]]), '#6e7a3a', fruit.color, 1.6), glossy({ roughness: 0.6, clearcoat: 0.1 }))
      stem(0.27, 0.12, 0)
      break
    }
    case 'grapes': {
      const mat = glossy({ roughness: 0.35, clearcoat: 0.6 })
      const rows = [4, 4, 3, 3, 2, 1]
      rows.forEach((count, row) => {
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * Math.PI * 2 + row * 0.7
          const r = count === 1 ? 0 : 0.07 + count * 0.018
          add(gradient(new THREE.SphereGeometry(0.085, 16, 12), '#8c6ad8', '#4a2f8f', 1), mat, Math.cos(a) * r, 0.2 - row * 0.1, Math.sin(a) * r)
        }
      })
      stem(0.27, 0.14, 0); leaf(0.33, 1.3)
      break
    }
    case 'persimmon': {
      add(gradient(new THREE.SphereGeometry(0.3, 32, 24), '#ff7a22', '#f2a03a', 1), glossy({ roughness: 0.25, clearcoat: 0.8 })).scale.set(1, 0.78, 1)
      const calyxMat = new THREE.MeshStandardMaterial({ color: '#5e7a2f', roughness: 0.6, side: THREE.DoubleSide })
      for (let i = 0; i < 4; i += 1) {
        const calyx = add(new THREE.CircleGeometry(0.1, 10), calyxMat, Math.cos((i / 4) * Math.PI * 2) * 0.07, 0.235, Math.sin((i / 4) * Math.PI * 2) * 0.07)
        calyx.scale.set(1, 0.55, 1)
        calyx.rotation.set(-Math.PI / 2 + 0.2, 0, -(i / 4) * Math.PI * 2)
      }
      stem(0.24, 0.1, 0)
      break
    }
    default:
      add(gradient(new THREE.SphereGeometry(0.3, 28, 20), fruit.color, fruit.color), glossy())
  }
  return group
}

export class TreeEngine {
  constructor(host, options = {}) {
    this.options = {
      mode: 'tree', // 'tree' | 'fruit'
      systemId: 'classic',
      seed: 7,
      revealed: 10,
      interactive: false,
      zoom: false,
      autoRotate: true,
      quality: 'high',
      fruitId: 'olma',
      onPick: null,
      onReady: null,
      onComplete: null,
      ...options,
    }
    this.host = host
    this.look = LOOKS[this.options.systemId] || LOOKS.classic
    this.high = this.options.quality !== 'low'
    this.clock = new THREE.Clock()
    this.elapsed = 0
    this.visible = true
    this.disposed = false
    this.selected = null
    this.fruits = []
    this.wind = { uTime: { value: 0 } }
    this.speed = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.high ? 2 : 1.5))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = this.look.night ? 1.0 : 1.08
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.shadowMap.enabled = this.options.mode === 'tree'
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.domElement.className = 'space-canvas'
    host.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
    this.scene.environment = this.envTexture
    this.scene.environmentIntensity = this.look.night ? 0.15 : 0.35
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200)
    this.target = new THREE.Vector3(0, 3, 0)

    this.addLights()
    if (this.options.mode === 'fruit') this.buildFruitPortrait()
    else this.buildGarden()

    if (this.options.interactive) this.setupControls()
    this.setupPicking()
    this.resize()
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(host)
    this.intersection = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting }, { threshold: 0.01 })
    this.intersection.observe(host)
    this.renderer.setAnimationLoop(() => this.tick())
    requestAnimationFrame(() => {
      if (this.disposed) return
      this.options.onReady?.()
      this.options.onComplete?.()
    })
  }

  addLights() {
    const night = this.look.night
    this.scene.add(new THREE.HemisphereLight(night ? 0x8fa6ff : 0xd8ecff, night ? 0x24304a : 0x6d7f45, night ? 0.95 : 1.15))
    const sun = new THREE.DirectionalLight(night ? 0xc4d4ff : 0xfff1d6, night ? 1.7 : 2.7)
    sun.position.set(6, 12, 6)
    sun.castShadow = this.renderer.shadowMap.enabled
    sun.shadow.mapSize.set(this.high ? 2048 : 1024, this.high ? 2048 : 1024)
    Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 10, bottom: -4, near: 1, far: 34 })
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.03
    sun.shadow.radius = 4
    this.scene.add(sun)
    const rim = new THREE.DirectionalLight(night ? 0x6a7cff : 0xffe2b8, night ? 0.5 : 0.6)
    rim.position.set(-7, 5, -6)
    this.scene.add(rim)
  }

  // ---------- garden ----------
  buildGarden() {
    const random = mulberry32(this.options.seed)
    this.garden = new THREE.Group()
    this.scene.add(this.garden)
    this.buildIsland(random)

    this.tree = new THREE.Group()
    this.garden.add(this.tree)
    this.tree.scale.setScalar(0.001)
    if (this.look.conifer) this.buildConifer(random)
    else this.buildBroadleaf(random)

    FRUITS.forEach((fruit, index) => {
      const holder = new THREE.Group()
      const mesh = fruitMesh(fruit, this.look.metal)
      mesh.scale.setScalar(this.look.conifer ? 1.0 : 1.05)
      mesh.traverse((child) => { if (child.isMesh) child.userData.fruitIndex = index })
      holder.add(mesh)
      holder.position.copy(this.anchors[index])
      holder.scale.setScalar(0.001)
      holder.visible = false
      this.tree.add(holder)
      this.fruits.push({ fruit, index, holder, mesh, scale: 0, phase: random() * Math.PI * 2 })
    })
    this.setRevealed(this.options.revealed)

    if (this.look.particles) this.addParticles(this.look.particles, random)
    if (this.look.night) this.addMoon()
  }

  // Open meadow that fades into the sky instead of a round floating island.
  buildIsland(random) {
    const look = this.look
    const radius = 26
    const field = this.high ? 10 : 8
    const groundMap = groundTexture(look.ground, look.snowy)
    groundMap.repeat.set(16, 16)
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 96).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: groundMap, alphaMap: horizonFade(), transparent: true, roughness: 1, depthWrite: true }),
    )
    ground.position.y = -0.01
    ground.receiveShadow = true
    this.garden.add(ground)
    // soft darker patch of soil around the trunk
    const patch = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: soilTexture(look.soil), alphaMap: horizonFade(), transparent: true, roughness: 1, depthWrite: false }))
    patch.position.y = 0.005
    patch.receiveShadow = true
    this.garden.add(patch)

    this.growers = []
    const grow = (object, delay, base = 1) => {
      object.scale.setScalar(0.001)
      this.growers.push({ object, delay, base, sway: random() * Math.PI * 2 })
      this.garden.add(object)
    }
    const spot = (min, max) => {
      const a = random() * Math.PI * 2
      const r = min + Math.pow(random(), 1.35) * (max - min)
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, r }
    }

    // grass blades, dense near the tree and thinning towards the horizon
    if (look.grass) {
      const count = this.high ? 11000 : 4200
      const blade = new THREE.BufferGeometry()
      blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.02, 0, 0, 0.02, 0, 0, -0.012, 0.09, 0.01, 0.012, 0.09, 0.01, 0, 0.19, 0.03], 3))
      blade.setAttribute('color', new THREE.Float32BufferAttribute([0.45, 0.5, 0.4, 0.45, 0.5, 0.4, 0.8, 0.85, 0.75, 0.8, 0.85, 0.75, 1.15, 1.15, 1.05], 3))
      blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4])
      blade.computeVertexNormals()
      const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })
      addWind(material, this.wind, 0.05, true)
      const grass = new THREE.InstancedMesh(blade, material, count)
      const m = new THREE.Matrix4()
      const q = new THREE.Quaternion()
      const color = new THREE.Color()
      for (let i = 0; i < count; i += 1) {
        const { x, z, r } = spot(0.15, field)
        const s = (0.6 + random() * 1.0) * (r < 0.7 ? 0.45 : 1)
        q.setFromEuler(new THREE.Euler((random() - 0.5) * 0.5, random() * Math.PI, (random() - 0.5) * 0.5))
        m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s))
        grass.setMatrixAt(i, m)
        grass.setColorAt(i, color.set(look.grass[Math.floor(random() * look.grass.length)]))
      }
      grass.receiveShadow = true
      this.garden.add(grass)
    }

    // fallen leaves / petals on the ground
    if (look.fallen) {
      const petals = look.fallen === 'petal'
      const count = (this.high ? 1 : 0.5) * (petals ? 520 : 320)
      const map = petals ? petalTexture() : look.fallen === 'fan' ? ginkgoTexture() : mapleTexture()
      const material = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 })
      const size = petals ? 0.1 : 0.42
      const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size), material, Math.round(count))
      const m = new THREE.Matrix4()
      const color = new THREE.Color()
      for (let i = 0; i < leaves.count; i += 1) {
        const { x, z } = spot(0.4, 6)
        m.compose(new THREE.Vector3(x, 0.04 + random() * 0.05, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (random() - 0.5) * 0.4, 0, random() * 6.3)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.7 + random() * 0.6))
        leaves.setMatrixAt(i, m)
        leaves.setColorAt(i, petals ? color.set('#ffffff') : color.set(look.leaves[Math.floor(random() * look.leaves.length)]))
      }
      leaves.receiveShadow = true
      this.garden.add(leaves)
    }

    // snow drifts
    if (look.snowy) {
      const snowMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, emissive: '#e6eeff', emissiveIntensity: 0.12 })
      for (let i = 0; i < 26; i += 1) {
        const { x, z } = spot(1.2, 9)
        const drift = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), snowMat)
        const w = 0.35 + random() * 0.7
        drift.scale.set(w, 0.12 + random() * 0.14, w * (0.6 + random() * 0.4))
        drift.position.set(x, 0, z)
        drift.rotation.y = random() * Math.PI
        drift.receiveShadow = true
        this.garden.add(drift)
      }
    }

    // butterflies over the spring garden
    if (look.butterflies) {
      this.butterflies = []
      const colors = ['#ffcf3d', '#ffffff', '#ff9fb8']
      for (let i = 0; i < 5; i += 1) {
        const group = new THREE.Group()
        const mat = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide, roughness: 0.6 })
        const wingGeo = new THREE.CircleGeometry(0.09, 12)
        const left = new THREE.Mesh(wingGeo, mat)
        const right = new THREE.Mesh(wingGeo, mat)
        left.position.x = -0.08
        right.position.x = 0.08
        const lp = new THREE.Group(); lp.add(left)
        const rp = new THREE.Group(); rp.add(right)
        group.add(lp, rp)
        this.garden.add(group)
        this.butterflies.push({ group, lp, rp, phase: random() * 6, radius: 2 + random() * 2.4, height: 0.8 + random() * 1.8, speed: 0.25 + random() * 0.2 })
      }
    }

    // stones
    const stoneMat = new THREE.MeshStandardMaterial({ color: look.snowy ? '#c9ced8' : '#a9a29a', roughness: 0.95 })
    for (let i = 0; i < 14; i += 1) {
      const { x, z } = spot(1.6, 9)
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + random() * 0.18, 1), stoneMat)
      stone.scale.set(1, 0.55, 0.85)
      stone.position.set(x, 0.03, z)
      stone.castShadow = true
      this.garden.add(stone)
    }

    // round shrubs that grow up out of the meadow
    if (!look.snowy) {
      const shrubMat = new THREE.MeshStandardMaterial({ map: leafClusterTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 })
      const shrubColors = look.grass || ['#4c8530']
      for (let i = 0; i < 9; i += 1) {
        const { x, z } = spot(3.2, 9)
        const shrub = new THREE.Group()
        const s = 0.35 + random() * 0.35
        const parts = []
        for (let k = 0; k < 34; k += 1) {
          const dir = new THREE.Vector3(random() * 2 - 1, random() * 0.9 + 0.1, random() * 2 - 1).normalize()
          const plane = new THREE.PlaneGeometry(0.55, 0.55)
          plane.lookAt(dir)
          plane.translate(dir.x * 0.55, 0.3 + dir.y * 0.45, dir.z * 0.55)
          parts.push(plane)
        }
        const mesh = new THREE.Mesh(mergeGeometries(parts), shrubMat.clone())
        mesh.material.color.set(shrubColors[i % shrubColors.length]).multiplyScalar(1.1)
        mesh.castShadow = true
        mesh.receiveShadow = true
        shrub.add(mesh)
        shrub.position.set(x, 0, z)
        shrub.rotation.y = random() * Math.PI
        grow(shrub, 0.6 + random() * 1.4, s)
      }
    }

    // flowers on stalks, each one growing up from the ground and swaying
    const flowers = look.flowers || []
    if (flowers.length) {
      const stalkMat = new THREE.MeshStandardMaterial({ color: '#4c8530', roughness: 0.9 })
      const leafMat = new THREE.MeshStandardMaterial({ color: '#5b9a3a', roughness: 0.8, side: THREE.DoubleSide })
      const eyeMat = new THREE.MeshStandardMaterial({ color: '#f2b51e', roughness: 0.6 })
      const petalMats = new Map()
      const count = this.high ? 180 : 80
      for (let i = 0; i < count; i += 1) {
        const { x, z, r } = spot(0.8, field - 0.5)
        const h = 0.2 + random() * 0.22
        const color = flowers[Math.floor(random() * flowers.length)]
        if (!petalMats.has(color)) petalMats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: look.night ? color : '#000000', emissiveIntensity: look.night ? 0.6 : 0 }))
        const plant = new THREE.Group()
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, h, 5), stalkMat)
        stalk.position.y = h / 2
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 4), leafMat)
        leaf.scale.set(1, 0.15, 0.4)
        leaf.position.set(0.04, h * 0.35, 0)
        leaf.rotation.z = 0.5
        const head = new THREE.Group()
        const petals = 5 + Math.floor(random() * 3)
        for (let p = 0; p < petals; p += 1) {
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), petalMats.get(color))
          petal.scale.set(1, 0.3, 0.55)
          petal.position.set(Math.cos((p / petals) * Math.PI * 2) * 0.04, 0, Math.sin((p / petals) * Math.PI * 2) * 0.04)
          petal.rotation.y = -(p / petals) * Math.PI * 2
          head.add(petal)
        }
        head.add(new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), eyeMat))
        head.position.y = h
        head.rotation.set((random() - 0.5) * 0.6, 0, (random() - 0.5) * 0.6)
        plant.add(stalk, leaf, head)
        plant.position.set(x, 0, z)
        plant.rotation.y = random() * Math.PI * 2
        grow(plant, 0.3 + (r / field) * 2.2 + random() * 1.2, 1.4 + random() * 0.8)
      }
    }
  }

  // Broadleaf tree. The crown is a cluster of overlapping "lumps" (spheres);
  // main limbs grow from the trunk into each lump, and leaf cards cover the
  // outer surface of the cluster. Each style has its own crown shape.
  crownLumps(random) {
    const kind = this.look.crown || 'round'
    const lumps = []
    const ring = (n, dist, y0, y1, r0, r1, center) => {
      const offset = random() * Math.PI * 2
      for (let i = 0; i < n; i += 1) {
        const a = offset + (i / n) * Math.PI * 2 + (random() - 0.5) * 0.4
        const d = dist * (0.85 + random() * 0.3)
        lumps.push({ c: new THREE.Vector3(center.x + Math.cos(a) * d, center.y + y0 + random() * (y1 - y0), center.z + Math.sin(a) * d), r: r0 + random() * (r1 - r0) })
      }
    }
    if (kind === 'umbrella') {
      // sakura: low, wide cloud-like crown
      const c = new THREE.Vector3(0, 3.7, 0)
      lumps.push({ c, r: 1.35, main: true })
      ring(7, 1.85, -0.35, 0.25, 0.85, 1.1, c)
      ring(4, 0.9, 0.45, 0.8, 0.85, 1.0, c)
      return { lumps, trunk: 1.7, fork: 0.7 }
    }
    if (kind === 'oval') {
      // autumn: taller, a bit open
      const c = new THREE.Vector3(0, 4.35, 0)
      lumps.push({ c, r: 1.35, main: true })
      ring(5, 1.05, -1.0, -0.4, 0.85, 1.05, c)
      ring(5, 1.0, 0.1, 0.7, 0.85, 1.05, c)
      lumps.push({ c: c.clone().add(new THREE.Vector3((random() - 0.5) * 0.3, 1.45, (random() - 0.5) * 0.3)), r: 0.95 })
      return { lumps, trunk: 2.5, fork: 0.85 }
    }
    if (kind === 'fan') {
      // golden: round and tall, airy
      const c = new THREE.Vector3(0, 4.2, 0)
      lumps.push({ c, r: 1.45, main: true })
      ring(6, 1.4, -0.6, 0.3, 0.85, 1.1, c)
      ring(3, 0.8, 0.8, 1.1, 0.8, 0.95, c)
      return { lumps, trunk: 2.3, fork: 0.8 }
    }
    // classic round fruit-tree crown
    const c = new THREE.Vector3(0, 4.05, 0)
    lumps.push({ c, r: 1.45, main: true })
    ring(7, 1.5, -0.6, 0.3, 0.8, 1.15, c)
    ring(4, 0.95, 0.65, 1.05, 0.75, 1.0, c)
    ring(6, 2.15, -0.75, 0.1, 0.5, 0.72, c)
    return { lumps, trunk: 2.2, fork: 0.72 }
  }

  buildBroadleaf(random) {
    const { lumps, trunk, fork } = this.crownLumps(random)
    const main = lumps[0]
    const barkParts = []
    const jitter = (s) => new THREE.Vector3((random() - 0.5) * s, (random() - 0.5) * s, (random() - 0.5) * s)

    // trunk with a gentle S-curve; sakura leans more
    const lean = this.look.crown === 'umbrella' ? 0.35 : 0.12
    const la = random() * Math.PI * 2
    const leanDir = new THREE.Vector3(Math.cos(la), 0, Math.sin(la))
    const trunkPts = [0, 0.3, 0.65, 1].map((t) => new THREE.Vector3(0, -0.05 + t * trunk, 0).addScaledVector(leanDir, Math.sin(t * Math.PI) * lean))
    const top = trunkPts[3]
    barkParts.push(taperedTube(trunkPts, 0.4, 0.21, 16))
    // continue as leader into the main lump
    barkParts.push(taperedTube([top.clone().add(new THREE.Vector3(0, -0.1, 0)), top.clone().lerp(main.c, 0.5).add(jitter(0.2)), main.c.clone().add(new THREE.Vector3(0, main.r * 0.4, 0))], 0.21, 0.05, 10))
    // root flare
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + random() * 0.5
      barkParts.push(taperedTube([new THREE.Vector3(0, 0.45, 0), new THREE.Vector3(Math.cos(a) * 0.32, 0.06, Math.sin(a) * 0.32), new THREE.Vector3(Math.cos(a) * 0.65, -0.05, Math.sin(a) * 0.65)], 0.17, 0.03, 6))
    }
    // main limbs: from the upper trunk into each lump, then twigs inside the lump
    const twig = (from, lump, r0) => {
      const target = lump.c.clone().add(jitter(lump.r * 1.1))
      const mid = from.clone().lerp(target, 0.5).add(jitter(0.25))
      barkParts.push(taperedTube([from, mid, target], r0, r0 * 0.25, 5))
    }
    lumps.forEach((lump, i) => {
      if (i === 0) {
        for (let k = 0; k < 3; k += 1) twig(main.c.clone().add(jitter(0.4)), main, 0.07)
        return
      }
      const start = trunkPts[2].clone().lerp(top, fork + random() * (1 - fork)).add(new THREE.Vector3(0, (random() - 0.2) * 0.3, 0))
      const end = lump.c.clone().add(jitter(0.25))
      const dir = end.clone().sub(start)
      const mid = start.clone().addScaledVector(dir, 0.45).add(new THREE.Vector3(0, dir.length() * 0.12, 0))
      const r = 0.075 + lump.r * 0.07
      barkParts.push(taperedTube([start, mid, end], r, r * 0.4, 8))
      const n = 2 + Math.floor(random() * 2)
      for (let k = 0; k < n; k += 1) twig(end.clone(), lump, r * 0.4)
    })
    const map = barkTexture()
    const bark = new THREE.Mesh(mergeGeometries(barkParts), new THREE.MeshStandardMaterial({ color: this.look.bark, map, bumpMap: map, bumpScale: 3, roughness: 0.95 }))
    bark.castShadow = true
    bark.receiveShadow = true
    this.tree.add(bark)

    // leaf cards on the outer surface of the lump cluster
    const inside = (p, skip, margin) => lumps.some((lump, j) => j !== skip && p.distanceTo(lump.c) < lump.r - margin)
    const density = (this.look.density ?? 1) * (this.high ? 1 : 0.55)
    const cards = []
    lumps.forEach((lump, j) => {
      const n = Math.round(lump.r * lump.r * 125 * density)
      for (let i = 0; i < n; i += 1) {
        const dir = new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1)
        if (dir.lengthSq() > 1 || dir.lengthSq() < 0.01) { i -= 1; continue }
        dir.normalize()
        const depth = 0.72 + Math.sqrt(random()) * 0.3
        const p = lump.c.clone().addScaledVector(dir, lump.r * depth)
        // drop cards buried deep inside neighbouring lumps (they are never seen)
        if (inside(p, j, 0.35) && random() > 0.15) continue
        cards.push({ p, normal: dir, lump })
      }
    })
    const center = lumps.reduce((sum, l) => sum.add(l.c), new THREE.Vector3()).divideScalar(lumps.length)
    let reach = 0
    let bottom = Infinity
    let crownTop = 0
    cards.forEach(({ p }) => { reach = Math.max(reach, p.distanceTo(center)); bottom = Math.min(bottom, p.y); crownTop = Math.max(crownTop, p.y) })

    const textures = { blossom: blossomTexture, fan: ginkgoTexture, maple: mapleTexture, leaf: leafClusterTexture }
    const map2 = (textures[this.look.foliage] || leafClusterTexture)()
    const material = new THREE.MeshStandardMaterial({
      map: map2, alphaTest: 0.5, side: THREE.DoubleSide,
      roughness: this.look.metal ? 0.35 : 0.75, metalness: this.look.metal ? 0.3 : 0,
      emissive: this.look.leafGlow || '#000000',
      emissiveIntensity: this.look.leafGlow ? 1 : 0,
    })
    addWind(material, this.wind, 0.035)
    const size = (this.look.cardSize || 1.0) * 0.72
    const foliage = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size).translate(0, size * 0.3, 0), material, cards.length)
    foliage.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: map2, alphaTest: 0.5 })
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const color = new THREE.Color()
    cards.forEach(({ p, normal }, i) => {
      q.setFromUnitVectors(UP, normal.clone().lerp(UP, 0.3).normalize())
      q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((random() - 0.5) * 1.1, random() * Math.PI * 2, (random() - 0.5) * 0.8)))
      const s = 0.7 + random() * 0.6
      m.compose(p, q, new THREE.Vector3(s, s, s))
      foliage.setMatrixAt(i, m)
      // cheap ambient occlusion: darker towards the inside and the underside
      const out = THREE.MathUtils.clamp(p.distanceTo(center) / reach, 0, 1)
      const up = THREE.MathUtils.clamp((p.y - bottom) / Math.max(0.1, crownTop - bottom), 0, 1)
      color.set(this.look.leaves[Math.floor(random() * this.look.leaves.length)]).multiplyScalar((0.42 + out * 0.4 + up * 0.32) * (0.88 + random() * 0.24))
      foliage.setColorAt(i, color)
    })
    foliage.castShadow = true
    foliage.receiveShadow = true
    this.tree.add(foliage)
    this.lumps = lumps

    // fruits sit on the crown surface, spread evenly around it
    const outside = (p) => !lumps.some((lump) => p.distanceTo(lump.c) < lump.r * 0.98)
    this.anchors = FRUITS.map((_, i) => {
      const y = 0.45 - (i / (FRUITS.length - 1)) * 0.95
      const ringR = Math.sqrt(1 - y * y)
      const phi = i * 2.399963 + 0.5
      const dir = new THREE.Vector3(Math.cos(phi) * ringR, y * 0.8, Math.sin(phi) * ringR).normalize()
      const p = center.clone()
      for (let k = 0; k < 120 && !outside(p); k += 1) p.addScaledVector(dir, 0.05)
      return p.addScaledVector(dir, 0.22).add(new THREE.Vector3(0, -0.06, 0))
    })
    this.treeTop = crownTop + 0.55
    this.crownCenter = center

    if (this.look.lanterns) this.addLanterns(random, lumps)
    if (this.look.halo) this.addHalo(center, reach)
  }

  // Night garden: glowing paper lanterns hanging under the crown.
  addLanterns(random, lumps) {
    this.lanterns = []
    const stringMat = new THREE.MeshBasicMaterial({ color: '#2a2433' })
    const capMat = new THREE.MeshStandardMaterial({ color: '#3a2f22', roughness: 0.6, metalness: 0.4 })
    const inCrown = (p) => lumps.some((lump) => p.distanceTo(lump.c) < lump.r * 1.02)
    const offset = random() * Math.PI * 2
    Array.from({ length: 7 }, (_, i) => i).forEach((i) => {
      const a = offset + (i / 7) * Math.PI * 2
      const d = 1.3 + (i % 2) * 0.5
      const base = new THREE.Vector3(Math.cos(a) * d, 1.2, Math.sin(a) * d)
      let found = false
      for (let k = 0; k < 120 && !found; k += 1) { base.y += 0.05; found = inCrown(base) }
      if (!found) return
      base.y -= 0.05
      const length = 0.45 + random() * 0.45
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, length, 4), stringMat)
      string.position.copy(base).add(new THREE.Vector3(0, -length / 2, 0))
      const color = ['#ffb347', '#ffd27a', '#ff8c5a'][i % 3]
      const body = new THREE.Mesh(lathe([[0, -0.13], [0.09, -0.11], [0.12, 0], [0.09, 0.11], [0, 0.13]], 16), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.2, roughness: 0.6 }))
      body.position.copy(base).add(new THREE.Vector3(0, -length - 0.13, 0))
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.04, 10), capMat)
      cap.position.copy(body.position).add(new THREE.Vector3(0, 0.14, 0))
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc('rgba(255,190,110,0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      glow.scale.setScalar(0.9)
      glow.position.copy(body.position)
      this.tree.add(string, body, cap, glow)
      this.lanterns.push({ body, glow, phase: random() * 6 })
    })
    // glowing mushrooms in the grass
    const stem = new THREE.MeshStandardMaterial({ color: '#d8e8e0', roughness: 0.7 })
    const capGlow = new THREE.MeshStandardMaterial({ color: '#5ff0e0', emissive: '#3fd8c8', emissiveIntensity: 1.6, roughness: 0.5 })
    for (let i = 0; i < 9; i += 1) {
      const a = random() * Math.PI * 2
      const r = 0.9 + random() * 2.6
      const s = 0.6 + random() * 0.7
      const group = new THREE.Group()
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.16, 8), stem)
      st.position.y = 0.08
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), capGlow)
      cap.position.y = 0.15
      group.add(st, cap)
      group.scale.setScalar(s)
      group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r)
      this.garden.add(group)
    }
  }

  // Golden tree: a warm glow behind the crown.
  addHalo(center, reach) {
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc('rgba(255,214,110,0.38)'), transparent: true, depthWrite: false }))
    halo.scale.setScalar(reach * 3.4)
    halo.position.copy(center).add(new THREE.Vector3(0, 0, -1.4))
    halo.renderOrder = -1
    this.tree.add(halo)
    this.halo = halo
  }

  buildConifer(random) {
    const map = barkTexture()
    const height = 7.2
    const barkParts = [taperedTube([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0.02, height * 0.5, 0), new THREE.Vector3(0, height, 0)], 0.28, 0.03, 12)]
    const radiusAt = (h) => 0.2 + 2.75 * Math.pow(Math.max(0, 1 - (h - 0.6) / (height - 0.6)), 0.92)
    const sprigs = []
    const snowCaps = []
    const step = this.high ? 0.27 : 0.36
    for (let h = 0.65; h < height - 0.2; h += step) {
      const n = Math.max(5, Math.round(radiusAt(h) * 4.2))
      const offset = random() * Math.PI * 2
      for (let i = 0; i < n; i += 1) {
        const az = offset + (i / n) * Math.PI * 2 + (random() - 0.5) * 0.35
        const length = radiusAt(h) * (0.88 + random() * 0.2)
        const side = new THREE.Vector3(Math.cos(az), 0, Math.sin(az))
        const start = new THREE.Vector3(0, h, 0)
        const droop = length * (0.18 + random() * 0.08)
        const mid = start.clone().addScaledVector(side, length * 0.55).add(new THREE.Vector3(0, -droop * 0.35, 0))
        const end = start.clone().addScaledVector(side, length).add(new THREE.Vector3(0, -droop, 0))
        const points = [start, mid, end]
        barkParts.push(taperedTube(points, 0.045, 0.01, 4))
        const curve = new THREE.CatmullRomCurve3(points)
        const count = Math.max(3, Math.round(length / (this.high ? 0.14 : 0.22)))
        for (let k = 0; k < count; k += 1) {
          const t = 0.1 + (k / count) * 0.92
          const p = curve.getPointAt(Math.min(1, t))
          const tangent = curve.getTangentAt(Math.min(1, t))
          // a main sprig along the branch and two side sprigs fanning out
          for (const yaw of [0, -0.75, 0.75]) {
            if (yaw && random() < 0.25) continue
            const dir = tangent.clone().applyAxisAngle(UP, yaw).normalize()
            sprigs.push({ p: p.clone(), dir, s: (0.7 + random() * 0.35) * (1.05 - t * 0.3) * (yaw ? 0.75 : 1), roll: (random() - 0.5) * 0.8 })
          }
        }
        if (this.look.snowy && random() < 0.75) {
          const n = 3 + Math.floor(random() * 3)
          for (let k = 0; k < n; k += 1) {
            const t = 0.2 + random() * 0.75
            const p = curve.getPointAt(t).add(new THREE.Vector3((random() - 0.5) * 0.12, 0.05, (random() - 0.5) * 0.12))
            snowCaps.push({ p, yaw: -az + (random() - 0.5) * 0.8, len: 0.09 + random() * 0.09 })
          }
        }
      }
    }
    const bark = new THREE.Mesh(mergeGeometries(barkParts), new THREE.MeshStandardMaterial({ color: this.look.bark, map, bumpMap: map, bumpScale: 2, roughness: 0.95 }))
    bark.castShadow = true
    this.tree.add(bark)

    // each sprig is three crossed needle cards
    const needles = needleTexture()
    const card = new THREE.PlaneGeometry(0.7, 0.42)
    card.translate(0.3, 0, 0)
    const sprigGeo = mergeGeometries([card, card.clone().rotateX(Math.PI / 3), card.clone().rotateX(-Math.PI / 3)])
    const material = new THREE.MeshStandardMaterial({ map: needles, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 })
    addWind(material, this.wind, 0.015)
    const mesh = new THREE.InstancedMesh(sprigGeo, material, sprigs.length)
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: needles, alphaTest: 0.45 })
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const color = new THREE.Color()
    sprigs.forEach(({ p, dir, s, roll }, i) => {
      q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir)
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), roll))
      m.compose(p, q, new THREE.Vector3(s, s, s))
      mesh.setMatrixAt(i, m)
      const out = THREE.MathUtils.clamp(Math.hypot(p.x, p.z) / radiusAt(p.y), 0, 1)
      color.set(this.look.leaves[Math.floor(random() * this.look.leaves.length)]).multiplyScalar(0.6 + out * 0.55)
      mesh.setColorAt(i, color)
    })
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.tree.add(mesh)

    // soft snow lying on the branches
    if (snowCaps.length) {
      const snowMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, emissive: '#dfe8ff', emissiveIntensity: 0.15 })
      const caps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), snowMat, snowCaps.length)
      snowCaps.forEach(({ p, yaw, len }, i) => {
        q.setFromEuler(new THREE.Euler(0, yaw, 0))
        m.compose(p, q, new THREE.Vector3(len * 1.4, len * 0.45, len))
        caps.setMatrixAt(i, m)
      })
      caps.castShadow = true
      this.tree.add(caps)
    }

    // star
    const shape = new THREE.Shape()
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      const r = i % 2 ? 0.15 : 0.36
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }).center(), new THREE.MeshStandardMaterial({ color: '#ffd34d', emissive: '#ffb300', emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.6 }))
    star.position.set(0, height + 0.25, 0)
    this.tree.add(star)
    this.star = star
    const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc('rgba(255,215,90,0.6)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    starGlow.scale.setScalar(1.6)
    starGlow.position.copy(star.position)
    this.tree.add(starGlow)

    // shiny baubles
    const baubleColors = ['#d7263d', '#e8b931', '#2b59c3', '#d9dde6', '#b5179e']
    for (let i = 0; i < 30; i += 1) {
      const h = 0.9 + random() * (height - 1.9)
      const a = random() * Math.PI * 2
      const r = radiusAt(h) * 0.86
      const c = baubleColors[i % baubleColors.length]
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09 + random() * 0.04, 18, 14), new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.75, roughness: 0.18, clearcoat: 1 }))
      ball.position.set(Math.cos(a) * r, h - r * 0.22 - 0.1, Math.sin(a) * r)
      ball.castShadow = true
      this.tree.add(ball)
    }

    // twinkling lights spiralling around the tree
    const lightColors = ['#ff5a36', '#ffd34d', '#4fc3ff', '#7dff8a', '#ff8fd0']
    this.lights = []
    for (let i = 0; i < 90; i += 1) {
      const t = i / 90
      const h = 0.8 + t * (height - 1.3)
      const a = t * Math.PI * 2 * 6
      const r = radiusAt(h) * 0.9
      const c = lightColors[i % lightColors.length]
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.5 }))
      bulb.position.set(Math.cos(a) * r, h - r * 0.2, Math.sin(a) * r)
      this.tree.add(bulb)
      this.lights.push({ bulb, phase: random() * 6 })
    }

    // presents under the tree
    const gifts = [['#d7263d', '#ffd34d'], ['#2b59c3', '#ffffff'], ['#2a9d5c', '#ff5a7a'], ['#e8b931', '#d7263d']]
    gifts.forEach(([body, ribbon], i) => {
      const a = (i / gifts.length) * Math.PI * 2 + 0.6
      const r = 2.75 + random() * 0.5
      const w = 0.42 + random() * 0.25
      const h = 0.32 + random() * 0.22
      const group = new THREE.Group()
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: body, roughness: 0.55 }))
      box.position.y = h / 2
      box.castShadow = true
      const ribbonMat = new THREE.MeshStandardMaterial({ color: ribbon, roughness: 0.4, metalness: 0.2 })
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h + 0.01, 0.07), ribbonMat)
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, h + 0.01, w + 0.01), ribbonMat)
      r1.position.y = r2.position.y = h / 2
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16), ribbonMat)
      bow.position.y = h + 0.05
      bow.rotation.y = 0.6
      group.add(box, r1, r2, bow)
      group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r)
      group.rotation.y = random() * Math.PI
      this.garden.add(group)
    })

    this.anchors = FRUITS.map((_, i) => {
      const h = 1.25 + (1 - i / (FRUITS.length - 1)) * 4.3
      const a = i * 2.399963 + 0.4
      const r = radiusAt(h) * 0.95
      return new THREE.Vector3(Math.cos(a) * r, h - r * 0.22 - 0.12, Math.sin(a) * r)
    })
    this.treeTop = height + 0.9
  }

  addParticles({ type, color, count, size }, random) {
    const positions = new Float32Array(count * 3)
    this.particleSeeds = []
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (random() - 0.5) * 10
      positions[i * 3 + 1] = random() * 9
      positions[i * 3 + 2] = (random() - 0.5) * 8
      this.particleSeeds.push({ speed: 0.3 + random() * 0.6, phase: random() * Math.PI * 2 })
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const glow = type === 'spark' || type === 'firefly'
    const material = new THREE.PointsMaterial({ map: disc(color), size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0.95 })
    this.particles = new THREE.Points(geometry, material)
    this.particles.userData.type = type
    this.scene.add(this.particles)
  }

  addMoon() {
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.7, 32, 24), new THREE.MeshBasicMaterial({ color: '#fff3c4' }))
    moon.position.set(-4.2, 8.4, -6)
    this.scene.add(moon)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc('rgba(255,243,196,0.5)'), transparent: true, depthWrite: false }))
    halo.scale.setScalar(4)
    halo.position.copy(moon.position)
    this.scene.add(halo)
  }

  // ---------- single fruit (pictures for the legend) ----------
  buildFruitPortrait() {
    const fruit = FRUITS.find((item) => item.id === this.options.fruitId) || FRUITS[0]
    const mesh = fruitMesh(fruit, this.look.metal)
    mesh.rotation.set(0.12, -0.5, 0)
    this.scene.add(mesh)
    this.portrait = mesh
    this.target.set(0, 0.03, 0)
  }

  // ---------- state ----------
  setRevealed(count) {
    if (!this.fruits.length) return
    this.revealed = Math.max(0, Math.min(FRUITS.length, Number(count) || 0))
    this.fruits.forEach((item) => {
      item.target = item.index < this.revealed ? 1 : 0
      if (item.target) item.holder.visible = true
    })
    this.treeTarget = 0.62 + 0.38 * (this.revealed / FRUITS.length)
  }

  select(index) {
    this.selected = typeof index === 'number' ? index : null
  }

  // ---------- camera / input ----------
  setupControls() {
    const controls = new OrbitControls(this.camera, this.renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.07
    controls.enablePan = false
    controls.enableZoom = this.options.zoom
    controls.rotateSpeed = 0.6
    controls.minPolarAngle = 0.6
    controls.maxPolarAngle = 1.48
    controls.autoRotate = this.options.autoRotate
    controls.autoRotateSpeed = 0.6
    controls.target.copy(this.target)
    this.controls = controls
  }

  setupPicking() {
    const element = this.renderer.domElement
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let down = null
    this.onPointerDown = (event) => { down = { x: event.clientX, y: event.clientY } }
    this.onPointerUp = (event) => {
      if (!down || !this.options.onPick || this.options.mode !== 'tree') return
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y)
      down = null
      if (moved > 8) return
      const rect = element.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, this.camera)
      const shown = this.fruits.filter((item) => item.target).map((item) => item.holder)
      const [hit] = raycaster.intersectObjects(shown, true)
      if (hit) { this.options.onPick(hit.object.userData.fruitIndex); return }
      let best = null
      const v = new THREE.Vector3()
      for (const item of this.fruits) {
        if (!item.target) continue
        item.holder.getWorldPosition(v).project(this.camera)
        const d = Math.hypot(((v.x + 1) / 2) * rect.width - (event.clientX - rect.left), ((1 - v.y) / 2) * rect.height - (event.clientY - rect.top))
        if (d < 30 && (!best || d < best.d)) best = { d, index: item.index }
      }
      this.options.onPick(best ? best.index : null)
    }
    element.addEventListener('pointerdown', this.onPointerDown)
    element.addEventListener('pointerup', this.onPointerUp)
  }

  resize() {
    const width = Math.max(1, this.host.clientWidth)
    const height = Math.max(1, this.host.clientHeight)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.frameCamera()
    this.camera.updateProjectionMatrix()
  }

  frameCamera() {
    const tan = Math.tan((this.camera.fov * Math.PI) / 360)
    if (this.options.mode === 'fruit') {
      const distance = 0.5 / tan
      this.camera.position.set(0, 0.22, distance)
      this.camera.lookAt(this.target)
      return
    }
    const top = (this.treeTop || 7) + 0.3
    const bottom = -0.5
    const width = 8.9
    const height = top - bottom
    this.target.set(0, (top + bottom) / 2 + 0.1, 0)
    const distance = Math.max(height / 2 / tan, width / 2 / (tan * this.camera.aspect)) * 1.06
    const dir = new THREE.Vector3(0.18, 0.2, 1).normalize()
    this.camera.position.copy(this.target).addScaledVector(dir, distance)
    this.camera.lookAt(this.target)
    if (this.controls) {
      this.controls.target.copy(this.target)
      this.controls.minDistance = distance * 0.45
      this.controls.maxDistance = distance * 1.3
      this.controls.update()
    }
  }

  tick() {
    if (this.disposed) return
    const delta = Math.min(this.clock.getDelta(), 0.05)
    if (!this.visible || document.hidden) return
    this.update(delta)
  }

  settle() {
    if (this.tree) this.tree.scale.setScalar(this.treeTarget)
    this.growers?.forEach((item) => item.object.scale.setScalar(item.base))
    this.fruits.forEach((item) => {
      item.scale = item.target
      item.holder.scale.setScalar(Math.max(0.001, item.scale))
      item.holder.visible = item.scale > 0.01
    })
    this.update(0)
  }

  update(delta) {
    const dt = delta * this.speed
    this.elapsed += dt
    const t = this.elapsed
    this.wind.uTime.value = t

    if (this.portrait) this.portrait.rotation.y += dt * 0.4

    if (this.tree) {
      const s = this.tree.scale.x
      this.tree.scale.setScalar(s + (this.treeTarget - s) * Math.min(1, dt * 2.2))
      this.tree.rotation.z = Math.sin(t * 0.9) * 0.006
      if (!this.controls && this.options.autoRotate) this.garden.rotation.y += dt * 0.1
      this.fruits.forEach((item) => {
        const goal = item.target * (item.index === this.selected ? 1.35 : 1)
        item.velocity = ((item.velocity || 0) + (goal - item.scale) * dt * 60) * Math.max(0, 1 - dt * 9)
        item.scale = Math.max(0, item.scale + item.velocity * dt)
        item.holder.scale.setScalar(Math.max(0.001, item.scale))
        item.holder.visible = item.scale > 0.01
        item.holder.rotation.z = Math.sin(t * 1.4 + item.phase) * 0.08
      })
      this.lights?.forEach(({ bulb, phase }) => { bulb.material.emissiveIntensity = 0.6 + Math.max(0, Math.sin(t * 3 + phase)) * 1.6 })
      if (this.star) this.star.rotation.y = Math.sin(t * 0.8) * 0.5
      this.lanterns?.forEach(({ body, glow, phase }) => {
        const flicker = 0.85 + Math.sin(t * 5 + phase) * 0.08 + Math.sin(t * 11 + phase * 2) * 0.05
        body.material.emissiveIntensity = 2.2 * flicker
        glow.scale.setScalar(0.9 * flicker)
      })
      if (this.halo) this.halo.material.opacity = 0.85 + Math.sin(t * 1.2) * 0.15
    }
    this.growers?.forEach((item) => {
      const k = THREE.MathUtils.clamp((t - item.delay) / 1.4, 0, 1)
      const ease = k === 1 ? 1 : 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * 0.12
      item.object.scale.setScalar(Math.max(0.001, item.base * ease))
      item.object.rotation.z = Math.sin(t * 1.3 + item.sway) * 0.05
      item.object.rotation.x = Math.cos(t * 1.1 + item.sway) * 0.03
    })
    if (this.butterflies) {
      this.butterflies.forEach(({ group, lp, rp, phase, radius, height, speed }) => {
        const a = t * speed + phase
        group.position.set(Math.cos(a) * radius, height + Math.sin(t * 1.7 + phase) * 0.3, Math.sin(a) * radius)
        group.rotation.y = -a
        const flap = Math.sin(t * 14 + phase) * 0.9
        lp.rotation.z = flap
        rp.rotation.z = -flap
      })
    }

    if (this.particles) this.updateParticles(dt, t)
    this.controls?.update()
    this.renderer.render(this.scene, this.camera)
  }

  updateParticles(dt, t) {
    const type = this.particles.userData.type
    const positions = this.particles.geometry.attributes.position
    for (let i = 0; i < positions.count; i += 1) {
      const { speed, phase } = this.particleSeeds[i]
      let x = positions.getX(i)
      let y = positions.getY(i)
      let z = positions.getZ(i)
      if (type === 'spark') {
        y += dt * speed * 0.5
        x += Math.sin(t + phase) * dt * 0.2
      } else if (type === 'firefly') {
        x += Math.sin(t * 0.7 + phase) * dt * 0.5
        y += Math.cos(t * 0.9 + phase) * dt * 0.3
        z += Math.sin(t * 0.5 + phase * 2) * dt * 0.4
      } else {
        y -= dt * speed * (type === 'snow' ? 0.9 : 0.7)
        x += Math.sin(t * 1.3 + phase) * dt * (type === 'snow' ? 0.15 : 0.6)
        z += Math.cos(t + phase) * dt * 0.2
      }
      if (y < -0.2) y = 9
      if (y > 9) y = 0
      positions.setXYZ(i, x, y, z)
    }
    positions.needsUpdate = true
    if (type === 'firefly' || type === 'spark') this.particles.material.opacity = 0.75 + Math.sin(t * 4) * 0.2
  }

  snapshot() {
    this.renderer.render(this.scene, this.camera)
    return this.renderer.domElement.toDataURL('image/png')
  }

  dispose() {
    this.disposed = true
    this.renderer.setAnimationLoop(null)
    this.resizeObserver?.disconnect()
    this.intersection?.disconnect()
    this.controls?.dispose()
    const element = this.renderer.domElement
    element.removeEventListener('pointerdown', this.onPointerDown)
    element.removeEventListener('pointerup', this.onPointerUp)
    // shared canvas textures stay cached; only geometries and materials are freed
    this.scene.traverse((object) => {
      object.geometry?.dispose?.()
      const materials = Array.isArray(object.material) ? object.material : object.material ? [object.material] : []
      materials.forEach((material) => material.dispose())
      object.customDepthMaterial?.dispose()
    })
    this.envTexture?.dispose()
    this.renderer.dispose()
    element.remove()
  }
}
