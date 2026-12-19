import { useEffect, useState } from 'react'
import { LockKeyhole, Check, Sparkles, X, Star } from 'lucide-react'
import { systems, priceForSystem, pricing, systemText } from '../data/systems'
import { useLang } from '../i18n'
import { worldThumbnail } from '../three/thumbnails'
import TreeView from '../three/TreeView'

function WorldThumb({ system }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let active = true
    worldThumbnail(system.id).then((url) => { if (active && url) setSrc(url) }).catch(() => {})
    return () => { active = false }
  }, [system.id])
  return (
    <div className="world-thumb" style={{ '--c1': system.colors[0], '--c2': system.colors[1], '--c3': system.colors[2] }}>
      {src ? <img src={src} alt="" draggable="false" /> : <span className="thumb-placeholder" />}
    </div>
  )
}

export function SystemSelector({ selectedId, unlockedIds, onSelect, onPreview }) {
  const { lang, t } = useLang()
  return (
    <div className="world-rail" role="list">
      {systems.map((system) => {
        const unlocked = system.tier === 'free' || unlockedIds.includes(system.id)
        const selected = selectedId === system.id
        return (
          <article role="listitem" key={system.id} className={`world-card ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}`} style={{ '--accent': system.accent }}>
            <button type="button" className="world-card-hit" onClick={() => (unlocked ? onSelect(system.id) : onPreview(system))} aria-label={`${systemText(system, lang).name} — ${unlocked ? t('pick') : t('view')}`}>
              <WorldThumb system={system} />
              <span className="world-card-badge">
                {system.tier === 'free' ? t('free') : unlocked ? t('open') : <><Star size={11} fill="currentColor" /> {priceForSystem(system)}</>}
              </span>
              {!unlocked && <span className="world-card-lock"><LockKeyhole size={13} /></span>}
              {selected && <span className="world-card-check"><Check size={14} strokeWidth={3} /></span>}
              <span className="world-card-copy">
                <strong>{systemText(system, lang).name}</strong>
                <small>{systemText(system, lang).tagline}</small>
              </span>
            </button>
          </article>
        )
      })}
    </div>
  )
}

export function PremiumModal({ system, onClose, onPurchase, onSelect, loading, message, unlocked }) {
  const { lang, t } = useLang()
  useEffect(() => {
    if (!system) return undefined
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [system, onClose])
  if (!system) return null
  const isFree = system.tier === 'free' || unlocked
  return (
    <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" style={{ '--accent': system.accent }}>
        <span className="sheet-grip" />
        <button type="button" className="icon-button sheet-close" onClick={onClose} aria-label={t('close')}><X size={18} /></button>
        <div className="sheet-stage">
          <TreeView systemId={system.id} seed={7} interactive quality="high" label={t('view3d', { name: systemText(system, lang).name })} />
          <span className="stage-hint">{t('rotateHint')}</span>
        </div>
        <div className="sheet-body">
          <span className="eyebrow"><Sparkles size={12} /> {system.tier === 'free' ? t('freeWorld') : t('premiumWorld')}</span>
          <h2 id="sheet-title">{systemText(system, lang).name}</h2>
          <p>{systemText(system, lang).description}</p>
          {!isFree && (
            <div className="price-row">
              <span>{t('oneTime')}</span>
              <strong><Star size={16} fill="currentColor" /> {priceForSystem(system)} <small>{pricing.currency}</small></strong>
            </div>
          )}
          {message && <p className="sheet-message" role="status">{message}</p>}
          <div className="sheet-actions">
            {isFree
              ? <button type="button" className="btn btn-primary" onClick={() => onSelect(system.id)}><Check size={18} /> {t('chooseThis')}</button>
              : <button type="button" className="btn btn-primary" onClick={() => onPurchase(system)} disabled={loading}>{loading ? t('checking') : <><Star size={17} fill="currentColor" /> {t('buyStars')}</>}</button>}
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>{t('later')}</button>
          </div>
          {!isFree && <small className="sheet-note"><LockKeyhole size={12} /> {t('payNote')}</small>}
        </div>
      </section>
    </div>
  )
}
