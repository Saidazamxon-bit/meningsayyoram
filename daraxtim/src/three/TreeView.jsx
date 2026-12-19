import { fruitNames } from '../data/fruits'
import { useLang } from '../i18n'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { TreeEngine } from './TreeEngine'

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

const TreeView = forwardRef(function TreeView({
  mode = 'tree', systemId = 'classic', seed = 7, revealed = 10,
  interactive = false, zoom = false, autoRotate = true, quality = 'high', labels = false, fruitId,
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
    const engine = new TreeEngine(hostRef.current, {
      mode, systemId, seed, revealed, interactive, zoom, autoRotate, quality, labels, fruitId, names: fruitNames(lang),
      onPick: (index) => pickRef.current?.(index),
      onReady: () => setReady(true),
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
    // revealed/selected are pushed live below without rebuilding the scene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, systemId, seed, interactive, zoom, autoRotate, quality, labels, fruitId, supported])

  useEffect(() => { engineRef.current?.setRevealed(revealed) }, [revealed])
  useEffect(() => { engineRef.current?.select(selected) }, [selected])
  useEffect(() => { engineRef.current?.setNames(fruitNames(lang)) }, [lang])

  return (
    <div className={`space-view tree-view style-${systemId} ${ready ? 'is-ready' : ''} ${className}`} role="img" aria-label={label}>
      <div className="space-host" ref={hostRef} />
      {!supported && <div className="space-fallback"><span /></div>}
      {supported && !ready && <div className="space-loader" aria-hidden="true"><span /></div>}
    </div>
  )
})

export default TreeView
