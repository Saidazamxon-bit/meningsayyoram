import { planetNames } from '../data/planets'
import { useLang } from '../i18n'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { SpaceEngine } from './SpaceEngine'

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

const SpaceView = forwardRef(function SpaceView({
  mode = 'solar', systemId = 'solar', seed = 7, revealed = 8, belt = true, moon = true,
  interactive = false, zoom = false, autoRotate = true, quality = 'high', cameraPreset = 'default', labels = false, planetId,
  selected = null, onPick, className = '', label,
}, ref) {
  const hostRef = useRef(null)
  const engineRef = useRef(null)
  const pickRef = useRef(onPick)
  const { lang } = useLang()
  const [ready, setReady] = useState(false)
  const [supported] = useState(webglAvailable)

  useEffect(() => { pickRef.current = onPick }, [onPick])

  useImperativeHandle(ref, () => ({ snapshot: () => engineRef.current?.snapshot() }), [])

  useEffect(() => {
    if (!supported || !hostRef.current) return undefined
    setReady(false)
    const engine = new SpaceEngine(hostRef.current, {
      mode, systemId, seed, revealed, belt, moon, interactive, zoom, autoRotate, quality, cameraPreset, labels, planetId, names: planetNames(lang),
      onPick: (index) => pickRef.current?.(index),
      onReady: () => setReady(true),
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
    // revealed/belt/moon/selected are pushed live below without rebuilding the scene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, systemId, seed, interactive, zoom, autoRotate, quality, cameraPreset, labels, planetId, supported])

  useEffect(() => { engineRef.current?.setRevealed(revealed, { belt, moon }) }, [revealed, belt, moon])
  useEffect(() => { engineRef.current?.select(selected) }, [selected])
  useEffect(() => { engineRef.current?.setNames(planetNames(lang)) }, [lang])

  return (
    <div className={`space-view ${mode === 'world' ? `world-${systemId}` : ''} ${ready ? 'is-ready' : ''} ${className}`} role="img" aria-label={label}>
      <div className="space-host" ref={hostRef} />
      {!supported && <div className="space-fallback"><span /></div>}
      {supported && !ready && <div className="space-loader" aria-hidden="true"><span /></div>}
    </div>
  )
})

export default SpaceView
