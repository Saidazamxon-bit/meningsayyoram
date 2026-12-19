import { useEffect, useState } from 'react'
import { fruitPortrait } from '../three/thumbnails'

// A rendered 3D fruit as a still picture, with a painted circle until it loads.
export default function FruitImage({ id, color = '#999', size = 56, className = '' }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let active = true
    fruitPortrait(id).then((url) => { if (active && url) setSrc(url) }).catch(() => {})
    return () => { active = false }
  }, [id])
  return (
    <span className={`planet-img fruit-img ${className}`} style={{ '--size': `${size}px`, '--planet': color }} aria-hidden="true">
      {src ? <img src={src} alt="" draggable="false" /> : <span className="planet-paint" />}
    </span>
  )
}
