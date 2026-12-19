import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { FRUITS } from '../data/fruits'
import { mulberry32 } from './noise'

const UP = new THREE.Vector3(0, 1, 0)

// Look of each tree style. Colours are flat and bright to match the poster UI.
export const LOOKS = {
  classic: { bark: '#7a4b2c', leaves: ['#4caf50', '#66bb6a', '#2e9b5a', '#8bc34a'], ground: '#8fd16a', side: '#9a6a3f', flowers: ['#ffd34d', '#ff8fb1', '#ffffff'] },
  sakura: { bark: '#5b3a33', leaves: ['#ffb7c9', '#ff9ab5', '#ffd3df', '#f47fa4'], ground: '#a8dc8a', side: '#8a5a35', flowers: ['#ffffff', '#ffb7c9'], particles: { type: 'petal', color: '#ff9ab5', count: 90, size: 0.2 } },
  archa: { cone: true, bark: '#5a3a26', leaves: ['#1e7a52', '#239060', '#176946'], ground: '#f4f8ff', side: '#c9d6e8', flowers: [], particles: { type: 'snow', color: '#ffffff', count: 170, size: 0.14 } },
  kuz: { bark: '#6b4129', leaves: ['#ff8a2a', '#ffb347', '#e85a2a', '#c8452a', '#ffd166'], ground: '#d8b76a', side: '#8a5a35', flowers: ['#ff8a2a'], particles: { type: 'leaf', color: '#ff7a22', count: 60, size: 0.22 } },
  oltin: { bark: '#8a5a2b', leaves: ['#ffd54a', '#ffe27a', '#f2b200', '#fff1a8'], metal: true, ground: '#b6e08f', side: '#8a5a35', flowers: ['#fff1a8'], particles: { type: 'spark', color: '#fff3b0', count: 80, size: 0.14 } },
  tun: { bark: '#4a3a5c', leaves: ['#1f8f8a', '#2bb3a8', '#177a76', '#3fd0c9'], ground: '#2c6b56', side: '#2a2350', night: true, flowers: ['#3fd0c9'], particles: { type: 'firefly', color: '#ffe27a', count: 50, size: 0.2 } },
}

function disc(color = '#ffffff') {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, color)
  g.addColorStop(0.55, color)
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// A tapered cylinder from a to b (used for trunk and branches).
function limb(a, b, r0, r1) {
  const length = a.distanceTo(b)
  const geometry = new THREE.CylinderGeometry(r1, r0, length, 7, 1)
  geometry.translate(0, length / 2, 0)
  const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())
  geometry.applyQuaternion(q)
  geometry.translate(a.x, a.y, a.z)
  return geometry
}

function lathe(points, segments = 18) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments)
}

// ---------- 3D fruits ----------
function fruitMesh(fruit, metal = false) {
  const group = new THREE.Group()
  const skin = new THREE.MeshStandardMaterial({ color: fruit.color, roughness: metal ? 0.3 : 0.45, metalness: metal ? 0.35 : 0.02 })
  const stemMat = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.9 })
  const leafMat = new THREE.MeshStandardMaterial({ color: '#3f9a3a', roughness: 0.7, flatShading: true })
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    group.add(mesh)
    return mesh
  }
  const stem = (y, length = 0.22) => add(new THREE.CylinderGeometry(0.018, 0.024, length, 5), stemMat, 0, y + length / 2)
  const leaf = (y) => {
    const mesh = add(new THREE.SphereGeometry(1, 8, 6), leafMat, 0.09, y + 0.05, 0)
    mesh.scale.set(0.13, 0.025, 0.065)
    mesh.rotation.z = 0.5
  }

  switch (fruit.shape) {
    case 'apple': {
      add(new THREE.SphereGeometry(0.32, 22, 16), skin).scale.set(1, 0.9, 1)
      stem(0.24); leaf(0.3)
      break
    }
    case 'pomegranate': {
      add(new THREE.SphereGeometry(0.34, 22, 16), skin).scale.set(1, 0.94, 1)
      const crownMat = new THREE.MeshStandardMaterial({ color: '#8f1424', roughness: 0.6, flatShading: true })
      add(new THREE.CylinderGeometry(0.09, 0.07, 0.1, 8), crownMat, 0, 0.34)
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2
        const tip = add(new THREE.ConeGeometry(0.035, 0.1, 4), crownMat, Math.cos(a) * 0.07, 0.42, Math.sin(a) * 0.07)
        tip.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)
      }
      stem(0.42, 0.12)
      break
    }
    case 'apricot': {
      add(new THREE.SphereGeometry(0.27, 20, 14), skin).scale.set(1, 1, 0.93)
      stem(0.22); leaf(0.28)
      break
    }
    case 'cherry': {
      for (const side of [-1, 1]) {
        add(new THREE.SphereGeometry(0.17, 18, 12), skin, side * 0.13, -0.05, 0)
        const s = add(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 4), stemMat, side * 0.07, 0.25, 0)
        s.rotation.z = side * 0.32
      }
      leaf(0.42)
      break
    }
    case 'peach': {
      add(new THREE.SphereGeometry(0.31, 22, 16), skin)
      stem(0.26); leaf(0.32)
      break
    }
    case 'pear': {
      add(lathe([[0, -0.3], [0.18, -0.27], [0.25, -0.15], [0.24, -0.02], [0.15, 0.1], [0.11, 0.22], [0.07, 0.3], [0, 0.32]]), skin)
      stem(0.3); leaf(0.36)
      break
    }
    case 'quince': {
      add(lathe([[0, -0.3], [0.2, -0.27], [0.29, -0.12], [0.28, 0.04], [0.2, 0.18], [0.12, 0.26], [0, 0.29]]), skin)
      stem(0.27); leaf(0.33)
      break
    }
    case 'fig': {
      add(lathe([[0, -0.27], [0.18, -0.24], [0.25, -0.1], [0.21, 0.06], [0.12, 0.17], [0.05, 0.27], [0, 0.29]]), skin)
      stem(0.27, 0.14)
      break
    }
    case 'grapes': {
      const rows = [4, 3, 3, 2, 1]
      rows.forEach((count, row) => {
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * Math.PI * 2 + row
          const r = count === 1 ? 0 : 0.1 + count * 0.012
          add(new THREE.SphereGeometry(0.095, 12, 10), skin, Math.cos(a) * r, 0.18 - row * 0.13, Math.sin(a) * r)
        }
      })
      stem(0.26, 0.16); leaf(0.34)
      break
    }
    case 'persimmon': {
      add(new THREE.SphereGeometry(0.31, 22, 16), skin).scale.set(1, 0.78, 1)
      for (let i = 0; i < 4; i += 1) {
        const calyx = add(new THREE.SphereGeometry(1, 8, 6), leafMat, Math.cos((i / 4) * Math.PI * 2) * 0.09, 0.24, Math.sin((i / 4) * Math.PI * 2) * 0.09)
        calyx.scale.set(0.11, 0.025, 0.06)
        calyx.rotation.y = -(i / 4) * Math.PI * 2
      }
      stem(0.25, 0.12)
      break
    }
    default:
      add(new THREE.SphereGeometry(0.3, 20, 14), skin)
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
      labels: false,
      names: null,
      fruitId: 'olma',
      onPick: null,
      onReady: null,
      onComplete: null,
      ...options,
    }
    this.host = host
    this.look = LOOKS[this.options.systemId] || LOOKS.classic
    this.clock = new THREE.Clock()
    this.elapsed = 0
    this.visible = true
    this.disposed = false
    this.selected = null
    this.fruits = []
    this.speed = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1

    const high = this.options.quality !== 'low'
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.5))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.shadowMap.enabled = high && this.options.mode === 'tree'
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.domElement.className = 'space-canvas'
    host.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200)
    this.target = new THREE.Vector3(0, 3, 0)

    if (this.options.labels) {
      this.labelLayer = document.createElement('div')
      this.labelLayer.className = 'space-labels'
      host.appendChild(this.labelLayer)
    }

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
    // Everything is procedural, so the scene is ready on the next frame.
    requestAnimationFrame(() => {
      if (this.disposed) return
      this.options.onReady?.()
      this.options.onComplete?.()
    })
  }

  addLights() {
    const night = this.look.night
    this.scene.add(new THREE.HemisphereLight(night ? 0x9fb4ff : 0xffffff, night ? 0x2a2350 : 0xffe6c4, night ? 0.9 : 1.6))
    const sun = new THREE.DirectionalLight(night ? 0xc8d4ff : 0xfff3df, night ? 1.3 : 2.3)
    sun.position.set(5, 10, 7)
    sun.castShadow = this.renderer.shadowMap.enabled
    sun.shadow.mapSize.set(1024, 1024)
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 9, bottom: -3, near: 1, far: 30 })
    sun.shadow.bias = -0.0008
    this.scene.add(sun)
    const fill = new THREE.DirectionalLight(0xffffff, 0.5)
    fill.position.set(-6, 4, -4)
    this.scene.add(fill)
  }

  // ---------- garden: island + tree + fruits ----------
  buildGarden() {
    const random = mulberry32(this.options.seed)
    this.garden = new THREE.Group()
    this.scene.add(this.garden)
    this.buildIsland(random)

    this.tree = new THREE.Group()
    this.garden.add(this.tree)
    this.tree.scale.setScalar(0.001)
    if (this.look.cone) this.buildConifer(random)
    else this.buildRoundTree(random)

    FRUITS.forEach((fruit, index) => {
      const holder = new THREE.Group()
      const mesh = fruitMesh(fruit, this.look.metal)
      mesh.scale.setScalar(1.55)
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

  buildIsland(random) {
    const look = this.look
    const top = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.2, 0.5, 48), new THREE.MeshStandardMaterial({ color: look.ground, roughness: 0.95 }))
    top.position.y = -0.25
    top.receiveShadow = true
    this.garden.add(top)
    const rock = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 12, 3), new THREE.MeshStandardMaterial({ color: look.side, roughness: 1, flatShading: true }))
    rock.rotation.x = Math.PI
    rock.position.y = -1.7
    const positions = rock.geometry.attributes.position
    for (let i = 0; i < positions.count; i += 1) {
      if (positions.getY(i) < 1.19) {
        positions.setX(i, positions.getX(i) * (0.9 + random() * 0.2))
        positions.setZ(i, positions.getZ(i) * (0.9 + random() * 0.2))
      }
    }
    rock.geometry.computeVertexNormals()
    this.garden.add(rock)

    // flowers, tufts and pebbles
    const tuftMat = new THREE.MeshStandardMaterial({ color: look.cone ? '#ffffff' : '#5bb84e', roughness: 0.9, flatShading: true })
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#b9b1a5', roughness: 1, flatShading: true })
    for (let i = 0; i < 26; i += 1) {
      const a = random() * Math.PI * 2
      const r = 1.3 + random() * 2.7
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      const kind = random()
      if (kind < 0.45 && look.flowers.length) {
        const color = look.flowers[Math.floor(random() * look.flowers.length)]
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }))
        head.position.set(x, 0.22, z)
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 4), tuftMat)
        stalk.position.set(x, 0.11, z)
        this.garden.add(head, stalk)
      } else if (kind < 0.8) {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 4), tuftMat)
        tuft.position.set(x, 0.14, z)
        tuft.rotation.z = (random() - 0.5) * 0.5
        this.garden.add(tuft)
      } else {
        const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + random() * 0.12, 0), stoneMat)
        stone.position.set(x, 0.05, z)
        stone.castShadow = true
        this.garden.add(stone)
      }
    }
  }

  buildRoundTree(random) {
    const parts = []
    const tips = []
    const grow = (start, dir, length, radius, depth) => {
      const bend = dir.clone().add(new THREE.Vector3((random() - 0.5) * 0.25, 0, (random() - 0.5) * 0.25)).normalize()
      const end = start.clone().addScaledVector(bend, length)
      parts.push(limb(start, end, radius, radius * 0.7))
      if (depth === 0) { tips.push(end); return }
      const count = depth === 3 ? 3 : 2 + (random() > 0.45 ? 1 : 0)
      const offset = random() * Math.PI * 2
      for (let i = 0; i < count; i += 1) {
        const angle = offset + (i / count) * Math.PI * 2 + (random() - 0.5) * 0.6
        const tilt = (depth === 3 ? 0.55 : 0.5) + random() * 0.3
        const next = new THREE.Vector3(Math.cos(angle) * Math.sin(tilt), Math.cos(tilt), Math.sin(angle) * Math.sin(tilt)).lerp(bend, 0.2).normalize()
        grow(end, next, length * (0.64 + random() * 0.1), radius * 0.66, depth - 1)
      }
    }
    grow(new THREE.Vector3(0, -0.1, 0), UP.clone(), 2.2, 0.36, 3)
    const bark = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ color: this.look.bark, roughness: 0.95, flatShading: true }))
    bark.castShadow = true
    this.tree.add(bark)

    // foliage: a round crown of chunky low-poly blobs around the branch tips
    const c = tips.reduce((sum, tip) => sum.add(tip), new THREE.Vector3()).divideScalar(tips.length).add(new THREE.Vector3(0, 0.35, 0))
    const R = new THREE.Vector3(2.15, 1.65, 2.15)
    const blobs = [{ p: c.clone(), r: 1.55 }]
    tips.forEach((tip) => blobs.push({ p: tip.clone().lerp(c, 0.35).add(new THREE.Vector3(0, 0.2, 0)), r: 0.85 + random() * 0.3 }))
    const shell = 18
    for (let i = 0; i < shell; i += 1) {
      const y = 1 - ((i + 0.5) / shell) * 1.7
      const ring = Math.sqrt(Math.max(0, 1 - y * y))
      const phi = i * 2.399963 + random() * 0.4
      blobs.push({ p: new THREE.Vector3(c.x + Math.cos(phi) * ring * R.x * 0.62, c.y + y * R.y * 0.6, c.z + Math.sin(phi) * ring * R.z * 0.62), r: 0.78 + random() * 0.3 })
    }
    const material = new THREE.MeshStandardMaterial({ roughness: this.look.metal ? 0.35 : 0.85, metalness: this.look.metal ? 0.4 : 0, flatShading: true })
    const foliage = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), material, blobs.length)
    const m = new THREE.Matrix4()
    const color = new THREE.Color()
    blobs.forEach(({ p, r }, i) => {
      m.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 3, random() * 3, 0)), new THREE.Vector3(r, r * 0.9, r))
      foliage.setMatrixAt(i, m)
      foliage.setColorAt(i, color.set(this.look.leaves[Math.floor(random() * this.look.leaves.length)]))
    })
    foliage.castShadow = true
    foliage.receiveShadow = true
    this.tree.add(foliage)

    // fruit anchors on the outside of the crown, spread like a golden spiral
    this.anchors = FRUITS.map((_, i) => {
      const y = 0.62 - (i / (FRUITS.length - 1)) * 1.25
      const ring = Math.sqrt(1 - y * y)
      const phi = i * 2.399963 + 0.6
      return new THREE.Vector3(c.x + Math.cos(phi) * ring * R.x * 0.97, c.y + y * R.y * 0.92, c.z + Math.sin(phi) * ring * R.z * 0.97)
    })
    this.treeTop = c.y + R.y + 0.2
  }

  buildConifer(random) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.4, 8), new THREE.MeshStandardMaterial({ color: this.look.bark, roughness: 0.95 }))
    trunk.position.y = 0.6
    trunk.castShadow = true
    this.tree.add(trunk)
    const layers = 6
    const base = 1.1
    const radiusAt = (h) => Math.max(0.15, 2.7 * (1 - (h - base) / 5.6))
    for (let i = 0; i < layers; i += 1) {
      const y = base + i * 0.78
      const r = 2.7 - i * 0.4
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 1.8, 10, 1), new THREE.MeshStandardMaterial({ color: this.look.leaves[i % this.look.leaves.length], roughness: 0.85, flatShading: true }))
      cone.position.y = y + 0.9
      cone.rotation.y = random() * Math.PI
      cone.castShadow = true
      cone.receiveShadow = true
      this.tree.add(cone)
      // snow on each tier
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, 0.55, 10, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true }))
      cap.position.y = y + 1.55
      this.tree.add(cap)
    }
    // star
    const shape = new THREE.Shape()
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      const r = i % 2 ? 0.17 : 0.4
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#ffd34d', emissive: '#ffb300', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.4 }))
    star.position.set(0, base + layers * 0.78 + 1.0, -0.06)
    this.tree.add(star)
    this.star = star

    // twinkling lights spiralling around the tree
    const lightColors = ['#ff5a36', '#ffd34d', '#4fc3ff', '#7dff8a', '#ff8fd0']
    this.lights = []
    for (let i = 0; i < 46; i += 1) {
      const t = i / 46
      const h = base + 0.35 + t * 4.6
      const a = t * Math.PI * 2 * 4.2
      const r = radiusAt(h) * 0.86
      const color = lightColors[i % lightColors.length]
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 }))
      bulb.position.set(Math.cos(a) * r, h, Math.sin(a) * r)
      this.tree.add(bulb)
      this.lights.push({ bulb, phase: random() * 6 })
    }
    this.anchors = FRUITS.map((_, i) => {
      const t = i / (FRUITS.length - 1)
      const h = base + 0.55 + (1 - t) * 3.7
      const a = i * 2.399963 + 0.4
      const r = radiusAt(h) * 0.92 + 0.12
      return new THREE.Vector3(Math.cos(a) * r, h - 0.2, Math.sin(a) * r)
    })
    this.treeTop = base + layers * 0.78 + 1.4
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
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3c4' }))
    moon.position.set(-4.2, 8.2, -6)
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
    mesh.rotation.set(0.15, -0.5, 0)
    this.scene.add(mesh)
    this.portrait = mesh
    this.target.set(0, 0.02, 0)
  }

  // ---------- state ----------
  setRevealed(count) {
    if (!this.fruits.length) return
    this.revealed = Math.max(0, Math.min(FRUITS.length, Number(count) || 0))
    this.fruits.forEach((item) => {
      item.target = item.index < this.revealed ? 1 : 0
      if (item.target) item.holder.visible = true
    })
    // the tree itself grows with the answers
    this.treeTarget = 0.62 + 0.38 * (this.revealed / FRUITS.length)
  }

  select(index) {
    this.selected = typeof index === 'number' ? index : null
  }

  setNames(names) {
    this.options.names = names
    this.labels?.forEach((entry) => {
      entry.label.querySelector('span').textContent = names?.[entry.fruit.id] ?? entry.fruit.name
      entry.w = 0
    })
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
    controls.maxPolarAngle = 1.62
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
      this.camera.position.set(0, 0.25, distance)
      this.camera.lookAt(this.target)
      return
    }
    const top = (this.treeTop || 6.5) + 0.5
    const bottom = -1.6
    const width = 8.8
    const height = top - bottom
    this.target.set(0, (top + bottom) / 2 + 0.1, 0)
    const distance = Math.max(height / 2 / tan, width / 2 / (tan * this.camera.aspect)) * 1.1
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

    if (this.portrait) {
      this.portrait.rotation.y += dt * 0.4
    }

    if (this.tree) {
      const s = this.tree.scale.x
      this.tree.scale.setScalar(s + (this.treeTarget - s) * Math.min(1, dt * 2.2))
      this.tree.rotation.z = Math.sin(t * 0.9) * 0.012
      if (!this.controls && this.options.autoRotate) this.garden.rotation.y += dt * 0.12
      this.fruits.forEach((item) => {
        const goal = item.target * (item.index === this.selected ? 1.4 : 1)
        // springy pop
        item.velocity = ((item.velocity || 0) + (goal - item.scale) * dt * 60) * Math.max(0, 1 - dt * 9)
        item.scale = Math.max(0, item.scale + item.velocity * dt)
        item.holder.scale.setScalar(Math.max(0.001, item.scale))
        item.holder.visible = item.scale > 0.01
        item.holder.rotation.z = Math.sin(t * 1.6 + item.phase) * 0.12
      })
      this.lights?.forEach(({ bulb, phase }) => { bulb.material.emissiveIntensity = 0.5 + Math.max(0, Math.sin(t * 3 + phase)) * 1.4 })
      if (this.star) this.star.rotation.y = Math.sin(t * 0.8) * 0.5
    }

    if (this.particles) this.updateParticles(dt, t)
    this.controls?.update()
    if (this.labelLayer) this.updateLabels()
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

  // ---------- fruit name tags ----------
  updateLabels() {
    if (!this.labels) {
      this.labels = this.fruits.map((item) => {
        const label = document.createElement('button')
        label.type = 'button'
        label.className = 'space-label'
        label.style.setProperty('--dot', item.fruit.color)
        label.innerHTML = '<i></i><span></span>'
        label.querySelector('span').textContent = this.options.names?.[item.fruit.id] ?? item.fruit.name
        label.addEventListener('click', () => this.options.onPick?.(item.index))
        this.labelLayer.appendChild(label)
        return { label, item, fruit: item.fruit }
      })
    }
    const width = this.host.clientWidth
    const height = this.host.clientHeight
    const v = this._v || (this._v = new THREE.Vector3())
    const placed = []
    const order = [...this.labels].sort((a, b) => (b.item.index === this.selected) - (a.item.index === this.selected))
    for (const entry of order) {
      const visible = entry.item.target && entry.item.scale > 0.6
      entry.item.holder.getWorldPosition(v)
      const depth = v.distanceTo(this.camera.position)
      v.project(this.camera)
      const hide = () => {
        if (entry.visible !== false) { entry.label.style.opacity = '0'; entry.label.style.pointerEvents = 'none'; entry.visible = false }
      }
      if (!visible || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) { hide(); continue }
      const x = ((v.x + 1) / 2) * width
      const y = ((1 - v.y) / 2) * height + 14
      if (!entry.w) entry.w = entry.label.offsetWidth || 64
      const box = { l: x - entry.w / 2 - 2, r: x + entry.w / 2 + 2, t: y - 1, b: y + 22 }
      if (placed.some((o) => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t)) { hide(); continue }
      placed.push(box)
      entry.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`
      entry.label.style.zIndex = String(1000 - Math.round(depth * 10))
      if (entry.visible !== true) { entry.label.style.opacity = '1'; entry.label.style.pointerEvents = 'auto'; entry.visible = true }
      entry.label.classList.toggle('is-active', entry.item.index === this.selected)
    }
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
    this.scene.traverse((object) => {
      object.geometry?.dispose?.()
      const materials = Array.isArray(object.material) ? object.material : object.material ? [object.material] : []
      materials.forEach((material) => { material.map?.dispose(); material.dispose() })
    })
    this.renderer.dispose()
    element.remove()
    this.labelLayer?.remove()
  }
}
