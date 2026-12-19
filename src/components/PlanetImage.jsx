import { useEffect, useState } from 'react'
import { planetPortrait } from '../three/thumbnails'

const IDS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']

// A real rendered planet as a still picture; simple painted spheres for the
// Sun, the Moon and the asteroid belt.
export default function PlanetImage({ id, color = '#999', size = 56, className = '' }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    if (!IDS.includes(id)) return undefined
    let active = true
    planetPortrait(id).then((url) => { if (active && url) setSrc(url) }).catch(() => {})
    return () => { active = false }
  }, [id])
  const wide = id === 'saturn'
  return (
    <span className={`planet-img planet-${id} ${className}`} style={{ '--size': `${size}px`, '--planet': color }} aria-hidden="true">
      {src ? <img src={src} alt="" draggable="false" style={wide ? { width: '150%', maxWidth: 'none' } : undefined} /> : <span className="planet-paint" />}
    </span>
  )
}
