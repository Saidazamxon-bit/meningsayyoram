import { SpaceEngine } from './SpaceEngine'

// Renders each world once into a still image so the selector grid shows real
// 3D planets without keeping seven WebGL contexts alive.
const cache = new Map()
// Start after the hero scene has had time to build its own textures.
let queue = new Promise((resolve) => setTimeout(resolve, 2500))

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function worldThumbnail(systemId) {
  if (cache.has(systemId)) return cache.get(systemId)
  const job = queue.then(async () => {
    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;left:-9999px;top:0;width:360px;height:260px;pointer-events:none;'
    document.body.appendChild(host)
    let engine
    try {
      await new Promise((resolve, reject) => {
        engine = new SpaceEngine(host, {
          mode: systemId === 'solar' ? 'solar' : 'world',
          systemId,
          seed: 7,
          quality: 'low',
          autoRotate: false,
          cameraPreset: 'hero',
          onComplete: resolve,
        })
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
  cache.set(systemId, job)
  return job
}
