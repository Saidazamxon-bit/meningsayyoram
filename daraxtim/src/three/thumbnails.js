import { TreeEngine } from './TreeEngine'

// Renders each tree style / fruit once into a still image so grids show real
// 3D renders without keeping many WebGL contexts alive.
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
        engine = new TreeEngine(host, { ...options, onComplete: resolve })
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
  return still(`tree:${systemId}`, { mode: 'tree', systemId, seed: 7, revealed: 10, quality: 'low', autoRotate: false }, [360, 300])
}

export function fruitPortrait(fruitId) {
  return still(`fruit:${fruitId}`, { mode: 'fruit', fruitId, quality: 'low', autoRotate: false }, [200, 200])
}

// Larger, high-quality still for share images.
export function fruitArt(fruitId) {
  return still(`art:${fruitId}`, { mode: 'fruit', fruitId, quality: 'high', autoRotate: false }, [400, 400])
}

export function treeArt(systemId, seed, revealed = 10) {
  return still(`treeart:${systemId}:${seed}:${revealed}`, { mode: 'tree', systemId, seed, revealed, quality: 'high', autoRotate: false }, [900, 900])
}
