import { SpaceEngine } from './SpaceEngine'

// Renders each world once into a still image so the selector grid shows real
// 3D planets without keeping seven WebGL contexts alive.
const cache = new Map()
// Start after the hero scene has had time to build its own textures.
let queue = new Promise((resolve) => setTimeout(resolve, 1200))

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function still(key, options, size) {
  if (cache.has(key)) return cache.get(key)
  const job = queue.then(async () => {
    const host = document.createElement('div')
    host.style.cssText = `position:fixed;left:-9999px;top:0;width:${size[0]}px;height:${size[1]}px;pointer-events:none;`
    document.body.appendChild(host)
    let engine
    try {
      await new Promise((resolve, reject) => {
        engine = new SpaceEngine(host, { ...options, onComplete: resolve })
        setTimeout(() => reject(new Error('thumbnail timeout')), 15000)
      })
      await wait(60)
      engine.settle()
      return engine.snapshot()
    } finally {
      engine?.dispose()
      host.remove()
    }
  })
  queue = job.catch(() => null)
  cache.set(key, job)
  return job
}

export function worldThumbnail(systemId) {
  return still(`world:${systemId}`, { mode: systemId === 'solar' ? 'solar' : 'world', systemId, seed: 7, quality: 'low', autoRotate: false, cameraPreset: 'hero' }, [360, 260])
}

export function planetPortrait(planetId) {
  return still(`planet:${planetId}`, { mode: 'planet', planetId, quality: 'low', autoRotate: false }, planetId === 'saturn' ? [320, 220] : [220, 220])
}

// Larger, high-quality still for share images.
export function planetArt(planetId) {
  return still(`art:${planetId}`, { mode: 'planet', planetId, quality: 'high', autoRotate: false }, planetId === 'saturn' ? [600, 420] : [420, 420])
}
