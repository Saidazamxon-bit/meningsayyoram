import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { SOLAR_PLANETS, SUN, EXTRA_WONDERS } from '../data/planets'
import { mulberry32 } from './noise'
import { planetTexture, ringTexture, glowTexture } from './textures'

const DEG = Math.PI / 180
const SIZE_BOOST = 1
const SUN_RADIUS = 3.6

export const WORLD_LOOKS = {
  ocean: { surface: 'ocean', clouds: 0.06, atmosphere: '#5fe1ff', moons: ['#cfe8ff'], light: '#e8fbff' },
  nature: { surface: 'nature', clouds: 0.02, atmosphere: '#86c9ff', moons: ['#d8d3c6'], light: '#fff7e6' },
  fantasy: { surface: 'fantasy', glow: 'fantasyGlow', atmosphere: '#d49bff', moons: ['#ffd27a'], crystals: true, light: '#ffe9ff' },
  cyberpunk: { surface: 'cyberpunk', glow: 'cyberpunkGlow', atmosphere: '#ff4fd8', moons: ['#4fffe1'], neon: true, light: '#b5c2ff' },
  dream: { surface: 'dream', clouds: -0.08, cloudTint: '#ffe6f6', atmosphere: '#ffb8e2', moons: ['#c9c3ff', '#bfeaff'], sparkles: true, light: '#fff3fb' },
  galaxy: { galaxy: true },
}

// ---------- shaders ----------
const atmosphereVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosW = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
const atmosphereFragment = /* glsl */ `
  uniform vec3 glowColor;
  uniform vec3 sunPos;
  uniform float strength;
  uniform float inner;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 viewDir = normalize(cameraPosition - vPosW);
    vec3 lightDir = normalize(sunPos - vPosW);
    float lit = clamp(dot(n, lightDir) * 0.9 + 0.35, 0.06, 1.0);
    float facing = dot(n, viewDir);
    float intensity;
    if (inner > 0.5) {
      intensity = pow(1.0 - clamp(facing, 0.0, 1.0), 3.2);
    } else {
      intensity = pow(clamp(0.78 + facing, 0.0, 1.0), 5.0);
    }
    gl_FragColor = vec4(glowColor, clamp(intensity * lit * strength, 0.0, 1.0));
  }
`
const sunVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalV;
  void main() {
    vUv = uv;
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const sunFragment = /* glsl */ `
  uniform sampler2D map;
  uniform float time;
  varying vec2 vUv;
  varying vec3 vNormalV;
  void main() {
    vec3 a = texture2D(map, vUv + vec2(time * 0.004, 0.0)).rgb;
    vec3 b = texture2D(map, vUv * vec2(1.0, 1.0) + vec2(-time * 0.006, time * 0.0015)).rgb;
    float pulse = 0.5 + 0.5 * sin(time * 0.8 + vUv.x * 40.0 + vUv.y * 25.0);
    vec3 color = mix(a, b, 0.45 + 0.1 * pulse);
    float limb = clamp(dot(vNormalV, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
    color *= mix(vec3(1.0, 0.42, 0.12), vec3(1.12, 0.92, 0.7), pow(limb, 0.6));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const starVertex = /* glsl */ `
  attribute float size;
  attribute float phase;
  attribute vec3 tint;
  uniform float time;
  uniform float pixelRatio;
  varying vec3 vTint;
  varying float vTwinkle;
  void main() {
    vTint = tint;
    vTwinkle = 0.62 + 0.38 * sin(time * (0.6 + phase * 0.25) + phase * 6.2831);
    gl_PointSize = size * pixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const starFragment = /* glsl */ `
  varying vec3 vTint;
  varying float vTwinkle;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.5, 0.0, d);
    float alpha = pow(core, 2.2) * vTwinkle;
    gl_FragColor = vec4(vTint * (0.6 + 0.8 * vTwinkle), alpha);
  }
`

const easeOutBack = (t) => {
  const c1 = 1.5
  const c3 = c1 + 1
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
}

function toTexture(canvas, srgb = true) {
  const texture = new THREE.CanvasTexture(canvas)
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function makeAtmosphere(radius, color, sunPos, { inner = false, strength = 1, scale = 1.12 } = {}) {
  const material = new THREE.ShaderMaterial({
    vertexShader: atmosphereVertex,
    fragmentShader: atmosphereFragment,
    uniforms: {
      glowColor: { value: new THREE.Color(color) },
      sunPos: { value: sunPos },
      strength: { value: strength },
      inner: { value: inner ? 1 : 0 },
    },
    side: inner ? THREE.FrontSide : THREE.BackSide,
    transparent: true,
    depthWrite: false,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius * (inner ? 1.012 : scale), 64, 48), material)
  mesh.userData.atmosphere = true
  return mesh
}

function makeStarfield(count, radius, seed) {
  const random = mulberry32(seed)
  const positions = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const phases = new Float32Array(count)
  const tints = new Float32Array(count * 3)
  const palette = [new THREE.Color('#ffffff'), new THREE.Color('#cfe0ff'), new THREE.Color('#ffe6c4'), new THREE.Color('#bcd2ff'), new THREE.Color('#ffd6e8')]
  for (let i = 0; i < count; i += 1) {
    const z = random() * 2 - 1
    const t = random() * Math.PI * 2
    const r = Math.sqrt(1 - z * z)
    const distance = radius * (0.85 + random() * 0.15)
    positions.set([r * Math.cos(t) * distance, z * distance, r * Math.sin(t) * distance], i * 3)
    sizes[i] = random() < 0.03 ? 3.4 + random() * 2.6 : 0.8 + random() ** 2 * 2.2
    phases[i] = random()
    const c = palette[Math.floor(random() * palette.length)]
    tints.set([c.r, c.g, c.b], i * 3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
  geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1))
  geometry.setAttribute('tint', new THREE.BufferAttribute(tints, 3))
  const material = new THREE.ShaderMaterial({
    vertexShader: starVertex,
    fragmentShader: starFragment,
    uniforms: { time: { value: 0 }, pixelRatio: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  return points
}

function ringGeometry(inner, outer) {
  const geometry = new THREE.RingGeometry(inner, outer, 160, 1)
  const position = geometry.attributes.position
  const uv = geometry.attributes.uv
  const v = new THREE.Vector3()
  for (let i = 0; i < position.count; i += 1) {
    v.fromBufferAttribute(position, i)
    uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5)
  }
  return geometry
}

export class SpaceEngine {
  constructor(canvasHost, options = {}) {
    this.options = {
      mode: 'solar',
      systemId: 'solar',
      seed: 7,
      revealed: 8,
      belt: true,
      moon: true,
      interactive: false,
      zoom: false,
      autoRotate: true,
      quality: 'high',
      onPick: null,
      onReady: null,
      onComplete: null,
      labels: false,
      names: null,
      planetId: 'earth',
      cameraPreset: 'default',
      ...options,
    }
    this.host = canvasHost
    this.clock = new THREE.Clock()
    this.elapsed = 0
    this.disposed = false
    this.visible = true
    this.speed = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1
    this.planets = []
    this.selected = null
    this.sunPos = new THREE.Vector3(0, 0, 0)

    const dpr = Math.min(window.devicePixelRatio || 1, this.options.quality === 'low' ? 1.5 : 2)
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false })
    this.renderer.setPixelRatio(dpr)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.domElement.className = 'space-canvas'
    canvasHost.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 2000)
    this.root = new THREE.Group()
    this.scene.add(this.root)

    this.dark = this.options.mode === 'world' && ['galaxy', 'cyberpunk'].includes(this.options.systemId)
    if (this.dark) {
      this.stars = makeStarfield(this.options.quality === 'low' ? 900 : 1600, 600, this.options.seed + 99)
      this.stars.material.uniforms.pixelRatio.value = dpr
      this.scene.add(this.stars)
    }

    // Portrait result view: roll the camera so the long axis of the orbits runs
    // down the screen — planets get ~40% bigger on phones.
    this.rolled = this.options.mode === 'solar' && this.options.interactive && canvasHost.clientHeight > canvasHost.clientWidth * 1.1
    if (this.rolled) this.camera.up.set(1, 0, 0)

    if (this.options.labels) {
      this.labelLayer = document.createElement('div')
      this.labelLayer.className = 'space-labels'
      canvasHost.appendChild(this.labelLayer)
    }

    if (this.options.mode === 'solar') this.buildSolar()
    else if (this.options.mode === 'planet') this.buildSinglePlanet(this.options.planetId)
    else this.buildWorld(this.options.systemId)

    if (this.options.interactive) this.setupControls()
    this.setupPicking()
    this.resize()
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvasHost)
    this.intersection = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting }, { threshold: 0.01 })
    this.intersection.observe(canvasHost)
    this.renderer.setAnimationLoop(() => this.tick())
    if (import.meta.env.DEV) window.__engines = [...(window.__engines || []), this]
  }

  // ---------- backdrop ----------
  async addNebula() {
    const canvas = await planetTexture('nebula', { seed: 5, width: 512 })
    if (this.disposed) return
    const material = new THREE.MeshBasicMaterial({ map: toTexture(canvas), side: THREE.BackSide, depthWrite: false, transparent: true, opacity: 0 })
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), material)
    sphere.rotation.set(0.4, 0.8, 0.1)
    sphere.userData.fadeIn = 0.9
    this.nebula = sphere
    this.scene.add(sphere)
  }

  // ---------- solar system ----------
  buildSolar() {
    const random = mulberry32(this.options.seed)
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xffe6c4, 1.7))
    const light = new THREE.PointLight(0xfff3e2, 2.4, 0, 0)
    this.root.add(light)

    // Sun
    const sunMaterial = new THREE.ShaderMaterial({
      vertexShader: sunVertex,
      fragmentShader: sunFragment,
      uniforms: { map: { value: null }, time: { value: 0 } },
    })
    this.sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_RADIUS, 64, 48), sunMaterial)
    this.sun.visible = false
    this.root.add(this.sun)
    planetTexture('sun', { seed: 3, width: 512 }).then((canvas) => {
      if (this.disposed) return
      sunMaterial.uniforms.map.value = toTexture(canvas)
      this.sun.visible = true
      this.options.onReady?.()
    })
    const glowInner = new THREE.Sprite(new THREE.SpriteMaterial({ map: toTexture(glowTexture('rgba(255,190,90,0.9)', 'rgba(255,150,50,0)')), depthWrite: false, transparent: true, opacity: 0.55 }))
    glowInner.scale.setScalar(SUN_RADIUS * 6)
    const glowOuter = new THREE.Sprite(new THREE.SpriteMaterial({ map: toTexture(glowTexture('rgba(255,200,120,0.5)', 'rgba(255,170,90,0)')), depthWrite: false, transparent: true, opacity: 0.45 }))
    glowOuter.scale.setScalar(SUN_RADIUS * 12)
    this.sunGlows = [glowInner, glowOuter]
    this.root.add(glowInner, glowOuter)

    // Orbits + planets
    SOLAR_PLANETS.forEach((info, index) => {
      const planet = this.createPlanet(info, index, random)
      this.root.add(planet.orbit, planet.pivot)
      this.planets.push(planet)
    })

    // Asteroid belt between Mars and Jupiter
    const beltCount = this.options.quality === 'low' ? 320 : 650
    const belt = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.08, 0), new THREE.MeshStandardMaterial({ color: 0x8c7d6e, roughness: 1 }), beltCount)
    const dummy = new THREE.Object3D()
    for (let i = 0; i < beltCount; i += 1) {
      const a = random() * Math.PI * 2
      const r = 16.1 + random() * 0.9 + (random() - 0.5) * 0.3
      dummy.position.set(Math.cos(a) * r, (random() - 0.5) * 0.35, Math.sin(a) * r)
      dummy.rotation.set(random() * 3, random() * 3, random() * 3)
      dummy.scale.setScalar(0.4 + random() ** 3 * 2.4)
      dummy.updateMatrix()
      belt.setMatrixAt(i, dummy.matrix)
    }
    belt.visible = false
    belt.scale.setScalar(0.001)
    this.belt = belt
    this.root.add(belt)

    this.queueSolarTextures()
    this.setRevealed(this.options.revealed, { belt: this.options.belt, moon: this.options.moon, instant: true })
  }

  createPlanet(info, index, random) {
    const radius = info.radius * SIZE_BOOST
    const points = []
    for (let i = 0; i <= 256; i += 1) {
      const a = (i / 256) * Math.PI * 2
      points.push(new THREE.Vector3(Math.cos(a) * info.orbit, 0, Math.sin(a) * info.orbit))
    }
    const orbit = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: 0x1d1b3a, transparent: true, opacity: 0.16, depthWrite: false }),
    )

    const pivot = new THREE.Group()
    pivot.rotation.y = random() * Math.PI * 2
    const holder = new THREE.Group()
    holder.position.x = info.orbit
    holder.scale.setScalar(0.0001)
    pivot.add(holder)
    const tilt = new THREE.Group()
    tilt.rotation.z = info.tilt * DEG
    holder.add(tilt)

    const material = new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.92, metalness: 0 })
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), material)
    mesh.userData.planetIndex = index
    tilt.add(mesh)

    const planet = { info, index, radius, pivot, holder, tilt, mesh, orbit, material, revealAt: null, ready: false, extras: [] }
    const angular = 0.42 * (0.24 / info.period) ** 0.45
    planet.orbitSpeed = angular
    planet.spinSpeed = Math.sign(info.day) * Math.min(1.1, 0.55 / Math.sqrt(Math.abs(info.day)))

    if (info.id === 'earth') {
      const clouds = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.015, 64, 48), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.95, depthWrite: false, roughness: 1 }))
      clouds.visible = false
      tilt.add(clouds)
      planet.clouds = clouds
      planetTexture('clouds', { seed: 21, width: 768 }).then((canvas) => {
        if (this.disposed) return
        clouds.material.map = toTexture(canvas)
        clouds.material.needsUpdate = true
        clouds.visible = true
      })
      tilt.add(makeAtmosphere(radius, '#4aa8ff', this.sunPos, { strength: 1.3 }))
      tilt.add(makeAtmosphere(radius, '#6fc0ff', this.sunPos, { inner: true, strength: 0.9 }))

      const moonPivot = new THREE.Group()
      const moonMaterial = new THREE.MeshStandardMaterial({ color: 0x999999, roughness: 1 })
      const moon = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.27, 32, 24), moonMaterial)
      moon.position.x = radius * 1.9
      moonPivot.add(moon)
      moonPivot.rotation.z = 5 * DEG
      holder.add(moonPivot)
      planet.moonPivot = moonPivot
      planetTexture('moon', { seed: 31, width: 256 }).then((canvas) => {
        if (this.disposed) return
        moonMaterial.map = toTexture(canvas)
        moonMaterial.color.set(0xffffff)
        moonMaterial.needsUpdate = true
      })
    }
    if (info.id === 'venus') tilt.add(makeAtmosphere(radius, '#ffd59a', this.sunPos, { strength: 0.9 }))
    if (info.id === 'mars') tilt.add(makeAtmosphere(radius, '#ff9a6a', this.sunPos, { strength: 0.45, scale: 1.08 }))
    if (info.id === 'uranus') tilt.add(makeAtmosphere(radius, '#9ff3ff', this.sunPos, { strength: 0.8 }))
    if (info.id === 'neptune') tilt.add(makeAtmosphere(radius, '#4f7bff', this.sunPos, { strength: 1 }))
    if (info.id === 'jupiter') tilt.add(makeAtmosphere(radius, '#ffdcb0', this.sunPos, { strength: 0.45, scale: 1.06 }))
    if (info.rings) {
      const ringMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, color: 0xd9ceb4 })
      const ring = new THREE.Mesh(ringGeometry(radius * 1.25, radius * 2.15), ringMaterial)
      ring.rotation.x = -Math.PI / 2
      ring.visible = false
      tilt.add(ring)
      ringTexture().then((canvas) => {
        if (this.disposed) return
        ringMaterial.map = toTexture(canvas)
        ringMaterial.needsUpdate = true
        ring.visible = true
      })
    }

    return planet
  }

  async queueSolarTextures() {
    for (const planet of this.planets) {
      const big = ['earth', 'jupiter', 'saturn'].includes(planet.info.id)
      const canvas = await planetTexture(planet.info.id, { seed: 10 + planet.index, width: big ? 768 : 384 })
      if (this.disposed) return
      planet.material.map = toTexture(canvas)
      planet.material.color.set(0xffffff)
      if (['mercury', 'mars'].includes(planet.info.id)) {
        planet.material.bumpMap = planet.material.map
        planet.material.bumpScale = 2.2
      }
      planet.material.needsUpdate = true
      planet.ready = true
      planet.readyAt = this.elapsed
    }
    this.options.onComplete?.()
  }

  setRevealed(count, { belt = false, moon = false, instant = false } = {}) {
    if (this.options.mode !== 'solar' || !this.planets.length) return
    const now = this.elapsed
    this.planets.forEach((planet, index) => {
      const shown = index < count
      if (shown && planet.revealAt === null) planet.revealAt = instant ? now - 10 : now
      if (!shown) {
        planet.revealAt = null
        planet.holder.scale.setScalar(0.0001)
      }
      planet.orbit.material.opacity = shown ? 0.26 : 0.1
    })
    if (belt && !this.belt.visible) {
      this.belt.visible = true
      this.beltRevealAt = instant ? now - 10 : now
    } else if (!belt) {
      this.belt.visible = false
      this.beltRevealAt = null
    }
    // Progressive framing: the camera pulls back as new orbits appear.
    if (!this.options.interactive && this.options.cameraPreset !== 'hero') {
      let outer = 0
      this.planets.forEach((planet, index) => { if (index < count) outer = planet.info.orbit + planet.radius * 2.4 })
      if (belt) outer = Math.max(outer, 18)
      this.targetReach = Math.max(11, outer + 1)
      if (instant || this.reach === undefined) this.reach = this.targetReach
    }
    const earth = this.planets[2]
    if (earth?.moonPivot) {
      if (moon && earth.moonRevealAt == null) earth.moonRevealAt = instant ? now - 10 : now
      if (!moon) earth.moonRevealAt = null
      earth.moonPivot.visible = moon
    }
  }

  // ---------- one planet, close up (for the planet cards) ----------
  buildSinglePlanet(planetId) {
    const index = Math.max(0, SOLAR_PLANETS.findIndex((info) => info.id === planetId))
    const info = SOLAR_PLANETS[index]
    this.sunPos.set(-60, 22, 45)
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xffe6c4, 0.75))
    const key = new THREE.DirectionalLight(0xfff3e2, 2.8)
    key.position.copy(this.sunPos)
    this.scene.add(key)
    const planet = this.createPlanet(info, index, mulberry32(1))
    planet.pivot.rotation.y = 0
    planet.holder.position.set(0, 0, 0)
    planet.holder.scale.setScalar(1)
    planet.orbitSpeed = 0
    planet.revealAt = -100
    if (planet.moonPivot) planet.moonPivot.visible = false
    planet.mesh.rotation.y = 2.2
    this.root.add(planet.pivot)
    this.planets.push(planet)
    const big = ['earth', 'jupiter', 'saturn'].includes(info.id)
    planetTexture(info.id, { seed: 10 + index, width: big ? 768 : 384 }).then((canvas) => {
      if (this.disposed) return
      planet.material.map = toTexture(canvas)
      planet.material.color.set(0xffffff)
      planet.material.needsUpdate = true
      planet.ready = true
      planet.readyAt = -100
      // wait for clouds / rings textures too
      Promise.all([info.id === 'earth' ? planetTexture('clouds', { seed: 21, width: 768 }) : null, info.rings ? ringTexture() : null]).then(() => {
        setTimeout(() => { if (!this.disposed) { this.options.onReady?.(); this.options.onComplete?.() } }, 30)
      })
    })
  }

  // ---------- single personal world ----------
  buildWorld(systemId) {
    const look = WORLD_LOOKS[systemId] || WORLD_LOOKS.nature
    const random = mulberry32(this.options.seed)
    this.worldGroup = new THREE.Group()
    this.root.add(this.worldGroup)
    this.sunPos.set(-40, 18, 30)

    if (look.galaxy) {
      this.buildGalaxy(random)
      return
    }

    this.scene.add(new THREE.AmbientLight(0x6f7cff, 0.12))
    const key = new THREE.DirectionalLight(new THREE.Color(look.light), 3)
    key.position.copy(this.sunPos)
    this.scene.add(key)
    const rim = new THREE.DirectionalLight(new THREE.Color(look.atmosphere), 1.4)
    rim.position.set(30, -8, -30)
    this.scene.add(rim)

    const radius = 3
    const tilt = new THREE.Group()
    tilt.rotation.z = 0.32
    this.worldGroup.add(tilt)
    const material = new THREE.MeshStandardMaterial({ color: 0x222233, roughness: 0.85, metalness: 0.02 })
    const planet = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), material)
    planet.scale.setScalar(0.0001)
    tilt.add(planet)
    this.worldPlanet = planet
    this.worldTilt = tilt
    tilt.add(makeAtmosphere(radius, look.atmosphere, this.sunPos, { strength: 1.5, scale: 1.14 }))
    tilt.add(makeAtmosphere(radius, look.atmosphere, this.sunPos, { inner: true, strength: 1.1 }))
    this.worldAtmos = tilt.children.filter((child) => child.userData.atmosphere)
    this.worldAtmos.forEach((mesh) => { mesh.scale.setScalar(0.0001) })

    const width = this.options.quality === 'low' ? 512 : 1024
    const seed = this.options.seed
    const jobs = [planetTexture(look.surface, { seed, width })]
    if (look.glow) jobs.push(planetTexture(look.glow, { seed, width }))
    Promise.all(jobs).then(([surface, glow]) => {
      if (this.disposed) return
      material.map = toTexture(surface)
      material.color.set(0xffffff)
      if (glow) {
        material.emissiveMap = toTexture(glow)
        material.emissive.set(0xffffff)
        material.emissiveIntensity = 1.6
      }
      if (look.surface === 'fantasy' || look.surface === 'dream') {
        material.roughness = 0.55
        material.metalness = 0.15
      }
      material.needsUpdate = true
      this.worldBornAt = this.elapsed
      this.options.onReady?.()
      this.options.onComplete?.()
    })

    if (look.clouds !== undefined) {
      const cloudMaterial = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, color: new THREE.Color(look.cloudTint || '#ffffff') })
      const clouds = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.02, 96, 64), cloudMaterial)
      clouds.visible = false
      tilt.add(clouds)
      this.worldClouds = clouds
      planetTexture('clouds', { seed: seed + 3, width, options: { cover: look.clouds } }).then((canvas) => {
        if (this.disposed) return
        cloudMaterial.map = toTexture(canvas)
        cloudMaterial.needsUpdate = true
        clouds.visible = true
      })
    }

    this.moons = (look.moons || []).map((color, index) => {
      const pivot = new THREE.Group()
      pivot.rotation.set(0.25 + index * 0.4, random() * 6, 0.15 - index * 0.3)
      const moonMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.95 })
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.34 - index * 0.08, 48, 32), moonMaterial)
      moon.position.x = 5.6 + index * 1.4
      pivot.add(moon)
      this.worldGroup.add(pivot)
      planetTexture('moon', { seed: 40 + index, width: 256 }).then((canvas) => {
        if (this.disposed) return
        moonMaterial.map = toTexture(canvas)
        moonMaterial.needsUpdate = true
      })
      return { pivot, speed: 0.22 - index * 0.06 }
    })

    if (look.crystals) {
      const count = 240
      const crystals = new THREE.InstancedMesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({ color: 0xf0d2ff, emissive: 0xb46cff, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.4 }),
        count,
      )
      const dummy = new THREE.Object3D()
      for (let i = 0; i < count; i += 1) {
        const a = random() * Math.PI * 2
        const r = 4.3 + random() * 1.4
        dummy.position.set(Math.cos(a) * r, (random() - 0.5) * 0.25, Math.sin(a) * r)
        dummy.rotation.set(random() * 3, random() * 3, random() * 3)
        dummy.scale.set(0.6 + random(), 1 + random() * 2.2, 0.6 + random())
        dummy.updateMatrix()
        crystals.setMatrixAt(i, dummy.matrix)
      }
      const ring = new THREE.Group()
      ring.rotation.set(0.42, 0, 0.18)
      ring.add(crystals)
      this.worldGroup.add(ring)
      this.spinners = [...(this.spinners || []), { object: crystals, speed: 0.08 }]
    }
    if (look.neon) {
      const make = (color, r, rx, rz) => {
        const torus = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 240), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }))
        torus.rotation.set(rx, 0, rz)
        this.worldGroup.add(torus)
        return torus
      }
      make('#3dfff0', 4.4, Math.PI / 2 - 0.35, 0.2)
      make('#ff3fc8', 5.1, Math.PI / 2 + 0.25, -0.35)
      const count = 900
      const positions = new Float32Array(count * 3)
      for (let i = 0; i < count; i += 1) {
        const a = random() * Math.PI * 2
        const r = 4.4 + (random() - 0.5) * 0.25
        positions.set([Math.cos(a) * r, (random() - 0.5) * 0.08, Math.sin(a) * r], i * 3)
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const data = new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#7ffcff', size: 0.05, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }))
      const holder = new THREE.Group()
      holder.rotation.set(-0.35, 0, 0.2)
      holder.add(data)
      this.worldGroup.add(holder)
      this.spinners = [...(this.spinners || []), { object: data, speed: 0.35 }]
    }
    if (look.sparkles) {
      const count = 260
      const positions = new Float32Array(count * 3)
      for (let i = 0; i < count; i += 1) {
        const z = random() * 2 - 1
        const t = random() * Math.PI * 2
        const r = 4 + random() * 4
        const s = Math.sqrt(1 - z * z)
        positions.set([s * Math.cos(t) * r, z * r * 0.6, s * Math.sin(t) * r], i * 3)
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const sparkles = new THREE.Points(geometry, new THREE.PointsMaterial({ map: toTexture(glowTexture('rgba(255,255,255,1)', 'rgba(255,200,240,0)', 64)), color: '#ffd9f0', size: 0.28, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
      this.worldGroup.add(sparkles)
      this.spinners = [...(this.spinners || []), { object: sparkles, speed: 0.03 }]
    }
  }

  buildGalaxy(random) {
    const count = this.options.quality === 'low' ? 14000 : 30000
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const inner = new THREE.Color('#ffe2b0')
    const mid = new THREE.Color('#ed88dc')
    const outer = new THREE.Color('#6ee6ff')
    const arms = 4
    const radius = 7.5
    const color = new THREE.Color()
    for (let i = 0; i < count; i += 1) {
      const r = random() ** 1.7 * radius
      const branch = ((i % arms) / arms) * Math.PI * 2
      const spin = r * 0.85
      const spread = (axis) => (random() ** 2.6) * (random() < 0.5 ? 1 : -1) * (0.18 + r * 0.16) * axis
      positions.set([
        Math.cos(branch + spin) * r + spread(1),
        spread(0.45) * (1 - r / radius * 0.6),
        Math.sin(branch + spin) * r + spread(1),
      ], i * 3)
      const t = r / radius
      color.copy(inner).lerp(t < 0.45 ? mid : outer, t < 0.45 ? t / 0.45 : (t - 0.45) / 0.55)
      colors.set([color.r, color.g, color.b], i * 3)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const galaxy = new THREE.Points(geometry, new THREE.PointsMaterial({
      size: 0.075,
      vertexColors: true,
      map: toTexture(glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 64)),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }))
    const group = new THREE.Group()
    group.rotation.set(0.5, 0, 0.12)
    group.add(galaxy)
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: toTexture(glowTexture('rgba(255,240,215,1)', 'rgba(200,120,255,0)')), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))
    core.scale.setScalar(5.5)
    group.add(core)
    this.worldGroup.add(group)
    this.galaxy = galaxy
    this.worldBornAt = 0
    queueMicrotask(() => { this.options.onReady?.(); this.options.onComplete?.() })
  }

  // ---------- interaction ----------
  setupControls() {
    const controls = new OrbitControls(this.camera, this.renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enablePan = false
    controls.enableZoom = this.options.zoom
    controls.rotateSpeed = 0.55
    controls.minPolarAngle = 0.2
    controls.maxPolarAngle = Math.PI - 0.2
    controls.autoRotate = this.options.autoRotate && !this.rolled
    controls.autoRotateSpeed = this.options.mode === 'solar' ? 0.25 : 0.5
    this.controls = controls
  }

  setupPicking() {
    const element = this.renderer.domElement
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let down = null
    this.onPointerDown = (event) => { down = { x: event.clientX, y: event.clientY } }
    this.onPointerUp = (event) => {
      if (!down || !this.options.onPick || this.options.mode !== 'solar') return
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y)
      down = null
      if (moved > 8) return
      const rect = element.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, this.camera)
      const targets = this.planets.filter((planet) => planet.revealAt !== null).map((planet) => planet.mesh)
      const [hit] = raycaster.intersectObjects(targets, false)
      if (hit) {
        this.options.onPick(hit.object.userData.planetIndex)
        return
      }
      // forgiving taps: nearest planet on screen within 28px
      let best = null
      const projected = new THREE.Vector3()
      for (const planet of this.planets) {
        if (planet.revealAt === null) continue
        planet.mesh.getWorldPosition(projected).project(this.camera)
        const px = ((projected.x + 1) / 2) * rect.width
        const py = ((1 - projected.y) / 2) * rect.height
        const distance = Math.hypot(px - (event.clientX - rect.left), py - (event.clientY - rect.top))
        if (distance < 28 && (!best || distance < best.distance)) best = { distance, index: planet.index }
      }
      this.options.onPick(best ? best.index : null)
    }
    element.addEventListener('pointerdown', this.onPointerDown)
    element.addEventListener('pointerup', this.onPointerUp)
  }

  select(index) {
    this.selected = index
    if (!this.selectRing) {
      const ringTex = document.createElement('canvas')
      ringTex.width = 128
      ringTex.height = 128
      const context = ringTex.getContext('2d')
      context.strokeStyle = 'rgba(255,255,255,0.95)'
      context.lineWidth = 3
      context.setLineDash([10, 8])
      context.beginPath()
      context.arc(64, 64, 58, 0, Math.PI * 2)
      context.stroke()
      this.selectRing = new THREE.Sprite(new THREE.SpriteMaterial({ map: toTexture(ringTex), transparent: true, depthTest: false, color: 0xff5a36 }))
      this.selectRing.renderOrder = 10
      this.scene.add(this.selectRing)
    }
    this.selectRing.visible = index !== null && index !== undefined
    this.planets.forEach((planet, i) => {
      planet.orbit.material.color.set(i === index ? 0xff5a36 : 0x1d1b3a)
      if (planet.revealAt !== null) planet.orbit.material.opacity = i === index ? 0.85 : 0.26
    })
  }

  // ---------- frame loop ----------
  resize() {
    const width = Math.max(1, this.host.clientWidth)
    const height = Math.max(1, this.host.clientHeight)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.frameCamera()
    this.camera.updateProjectionMatrix()
  }

  frameCamera() {
    const aspect = this.camera.aspect
    const vfov = this.camera.fov * DEG
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect)
    if (this.options.mode === 'solar') {
      const hero = this.options.cameraPreset === 'hero'
      const portrait = aspect < 1
      const elevation = (hero ? 22 : this.rolled ? 42 : portrait ? 48 : 32) * DEG
      const full = this.rolled ? 36.5 : portrait ? 33 : 37
      const reach = hero ? (portrait ? 17 : 34) : Math.min(full, this.reach ?? full)
      let distance
      if (this.rolled) {
        distance = Math.max(reach / Math.tan(vfov / 2), (reach * Math.sin(elevation) + 4) / Math.tan(hfov / 2)) * 1.02
      } else {
        const distanceW = reach / Math.tan(hfov / 2)
        const distanceH = (reach * Math.sin(elevation) + 4.5) / Math.tan(vfov / 2)
        distance = Math.max(distanceW, distanceH) * 1.02
      }
      this.camera.position.set(0, Math.sin(elevation) * distance, Math.cos(elevation) * distance)
      this.camera.lookAt(0, 0, 0)
    } else if (this.options.mode === 'planet') {
      const planet = this.planets[0]
      const reach = planet.radius * (planet.info.rings ? 2.3 : 1.32)
      const distance = Math.max(reach / Math.tan(hfov / 2), reach / Math.tan(vfov / 2))
      const elevation = (planet.info.rings ? 20 : 8) * DEG
      this.camera.position.set(0, Math.sin(elevation) * distance, Math.cos(elevation) * distance)
      this.camera.lookAt(0, 0, 0)
    } else {
      const reach = this.options.systemId === 'galaxy' ? 7.8 : 6.2
      const distance = Math.max(reach / Math.tan(hfov / 2), reach / Math.tan(vfov / 2)) * 1.05
      this.camera.position.set(0, distance * 0.22, distance)
      this.camera.lookAt(0, 0, 0)
    }
    if (this.controls) {
      this.controls.target.set(0, 0, 0)
      this.controls.minDistance = this.camera.position.length() * 0.35
      this.controls.maxDistance = this.camera.position.length() * 1.6
      this.controls.update()
    }
  }

  tick() {
    if (this.disposed) return
    const delta = Math.min(this.clock.getDelta(), 0.05)
    if (!this.visible || document.hidden) return
    this.update(delta)
  }

  // Jump all birth animations to their final state (used for still thumbnails).
  settle() {
    this.elapsed += 30
    this.update(0)
  }

  update(delta) {
    const step = delta * this.speed
    this.elapsed += delta
    const t = this.elapsed

    if (this.stars) {
      this.stars.material.uniforms.time.value = t
      this.stars.rotation.y += step * 0.004
    }

    if (this.sun) {
      this.sun.material.uniforms.time.value = t
      this.sun.rotation.y += step * 0.05
      const pulse = 1 + Math.sin(t * 1.3) * 0.025
      this.sunGlows[0].scale.setScalar(SUN_RADIUS * 6 * pulse)
      this.sunGlows[1].scale.setScalar(SUN_RADIUS * 12 * (2 - pulse))
    }

    for (const planet of this.planets) {
      planet.pivot.rotation.y += step * planet.orbitSpeed
      planet.mesh.rotation.y += step * planet.spinSpeed
      if (planet.clouds) planet.clouds.rotation.y += step * planet.spinSpeed * 1.18
      if (planet.moonPivot) planet.moonPivot.rotation.y += step * 0.9
      if (planet.revealAt !== null && planet.ready) {
        const p = Math.min(1, Math.max(0, (t - Math.max(planet.revealAt, planet.readyAt)) / 1.3))
        const s = p >= 1 ? 1 : Math.max(0.0001, easeOutBack(p))
        planet.holder.scale.setScalar(s)
      }
    }
    if (this.belt?.visible) {
      this.belt.rotation.y += step * 0.03
      const p = this.beltRevealAt == null ? 1 : Math.min(1, (t - this.beltRevealAt) / 1.6)
      this.belt.scale.setScalar(Math.max(0.001, easeOutBack(p)))
    }
    const earth = this.planets[2]
    if (earth?.moonPivot && earth.moonRevealAt != null) {
      const p = Math.min(1, (t - earth.moonRevealAt) / 1.2)
      earth.moonPivot.scale.setScalar(Math.max(0.001, easeOutBack(p)))
    }

    if (this.selectRing?.visible && this.selected != null) {
      const planet = this.planets[this.selected]
      planet.mesh.getWorldPosition(this.selectRing.position)
      const size = planet.radius * (planet.info.rings ? 5.4 : 3.2) * (1 + Math.sin(t * 3) * 0.05)
      this.selectRing.scale.setScalar(size)
      this.selectRing.material.rotation += delta * 0.5
    }

    if (this.worldPlanet) {
      this.worldPlanet.rotation.y += step * 0.12
      if (this.worldClouds) this.worldClouds.rotation.y += step * 0.15
      if (this.worldBornAt !== undefined) {
        const p = Math.min(1, (t - this.worldBornAt) / 1.6)
        const s = Math.max(0.0001, easeOutBack(p))
        this.worldPlanet.scale.setScalar(s)
        if (this.worldClouds) this.worldClouds.scale.setScalar(s)
        this.worldAtmos.forEach((mesh) => mesh.scale.setScalar(s))
      }
    }
    if (this.moons) this.moons.forEach((moon) => { moon.pivot.rotation.y += step * moon.speed })
    if (this.spinners) this.spinners.forEach((spinner) => { spinner.object.rotation.y += step * spinner.speed })
    if (this.galaxy) this.galaxy.rotation.y += step * 0.06

    if (this.targetReach !== undefined && Math.abs(this.reach - this.targetReach) > 0.01) {
      this.reach += (this.targetReach - this.reach) * Math.min(1, delta * 1.4)
      this.frameCamera()
    }
    if (this.controls) this.controls.update()
    else if (this.options.autoRotate) this.root.rotation.y += step * (this.options.mode === 'solar' ? 0.01 : 0.05)

    this.renderer.render(this.scene, this.camera)
    if (this.labelLayer) this.updateLabels()
  }

  // ---------- Uzbek name tags that follow each planet ----------
  labelName(id, fallback) { return this.options.names?.[id] ?? fallback }

  setNames(names) {
    this.options.names = names
    this.labels?.forEach((entry) => {
      entry.label.querySelector('span').textContent = this.labelName(entry.id, entry.label.querySelector('span').textContent)
      entry.w = 0
    })
  }

  makeLabel(text, color, onClick) {
    const label = document.createElement('button')
    label.type = 'button'
    label.className = 'space-label'
    label.style.setProperty('--dot', color)
    label.innerHTML = '<i></i><span></span>'
    label.querySelector('span').textContent = text
    label.addEventListener('click', onClick)
    this.labelLayer.appendChild(label)
    return label
  }

  updateLabels() {
    if (!this.labels) {
      this.labels = []
      if (this.sun) this.labels.push({ id: 'sun', label: this.makeLabel(this.labelName('sun', SUN.name), SUN.color, () => this.options.onPick?.('sun')), object: this.sun, radius: SUN_RADIUS, show: () => this.sun.visible })
      this.planets.forEach((planet) => {
        this.labels.push({ id: planet.info.id, label: this.makeLabel(this.labelName(planet.info.id, planet.info.name), planet.info.color, () => this.options.onPick?.(planet.index)), object: planet.mesh, radius: planet.radius, planet, show: () => planet.revealAt !== null && planet.ready && planet.holder.scale.x > 0.6 })
      })
      const earth = this.planets[2]
      if (earth?.moonPivot) {
        const moonMesh = earth.moonPivot.children[0]
        this.labels.push({ id: 'moon', label: this.makeLabel(this.labelName('moon', EXTRA_WONDERS[1].name), EXTRA_WONDERS[1].color, () => this.options.onPick?.(9)), object: moonMesh, radius: earth.radius * 0.27, small: true, show: () => earth.moonPivot.visible && earth.moonPivot.scale.x > 0.6 })
      }
    }
    const width = this.host.clientWidth
    const height = this.host.clientHeight
    const v = this._labelVec || (this._labelVec = new THREE.Vector3())
    const pxPerUnit = height / (2 * Math.tan((this.camera.fov * DEG) / 2))
    const placed = []
    const order = [...this.labels].sort((a, b) => (b.planet?.index === this.selected) - (a.planet?.index === this.selected) || (b.object === this.sun) - (a.object === this.sun))
    for (const entry of order) {
      const visible = entry.show()
      entry.object.getWorldPosition(v)
      const depth = v.distanceTo(this.camera.position)
      v.project(this.camera)
      const onScreen = visible && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05
      if (!onScreen) {
        if (entry.visible !== false) { entry.label.style.opacity = '0'; entry.label.style.pointerEvents = 'none'; entry.visible = false }
        continue
      }
      const x = ((v.x + 1) / 2) * width
      const y = ((1 - v.y) / 2) * height + (entry.radius * pxPerUnit) / depth + 5
      if (!entry.w) entry.w = entry.label.offsetWidth || 70
      const box = { l: x - entry.w / 2 - 2, r: x + entry.w / 2 + 2, t: y - 1, b: y + 22 }
      if (placed.some((o) => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t)) {
        if (entry.visible !== false) { entry.label.style.opacity = '0'; entry.label.style.pointerEvents = 'none'; entry.visible = false }
        continue
      }
      placed.push(box)
      entry.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`
      entry.label.style.zIndex = String(1000 - Math.round(depth))
      if (entry.visible !== true) { entry.label.style.opacity = '1'; entry.label.style.pointerEvents = 'auto'; entry.visible = true }
      const active = entry.planet && entry.planet.index === this.selected
      entry.label.classList.toggle('is-active', Boolean(active))
    }
  }

  snapshot() {
    this.renderer.render(this.scene, this.camera)
    return this.renderer.domElement.toDataURL('image/png')
  }

  dispose() {
    this.disposed = true
    clearTimeout(this.nebulaTimer)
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
      materials.forEach((material) => {
        Object.values(material).forEach((value) => { if (value?.isTexture) value.dispose() })
        if (material.uniforms) Object.values(material.uniforms).forEach(({ value }) => { if (value?.isTexture) value.dispose() })
        material.dispose()
      })
    })
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    element.remove()
    this.labelLayer?.remove()
  }
}
