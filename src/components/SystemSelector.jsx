import { LockKeyhole, Eye, Check, Sparkles } from 'lucide-react'
import { systems, priceForSystem, pricing } from '../data/systems'
import WorldScene from '../systems/WorldScene'

export function SystemSelector({ selectedId, unlockedIds, onSelect, onPreview }) {
  return (
    <section className="system-selector" aria-labelledby="systems-heading">
      <div className="section-heading">
        <div><span className="section-eyebrow"><Sparkles size={13} /> Shaxsiy olamlar</span><h2 id="systems-heading">O‘z olamingni tanla</h2></div>
        <span className="system-count">{systems.length} olam</span>
      </div>
      <div className="system-grid">
        {systems.map((system) => {
          const unlocked = system.tier === 'free' || unlockedIds.includes(system.id)
          const selected = selectedId === system.id
          return (
            <article key={system.id} className={`system-card ${selected ? 'is-selected' : ''}`} style={{ '--world-accent': system.accent }}>
              <button type="button" className="system-preview-button" onClick={() => onPreview(system)} aria-label={`${system.name} preview`}>
                <WorldScene systemId={system.id} compact />
                <span className={`system-tier ${system.tier}`}>{system.tier === 'free' ? 'BEPUL' : unlocked ? 'OCHIQ' : 'PREMIUM'}</span>
                {!unlocked && <span className="lock-badge"><LockKeyhole size={12} /></span>}
              </button>
              <div className="system-card-copy"><h3>{system.name}</h3><p>{system.tagline}</p></div>
              <div className="system-card-footer">
                <span className="system-price">{system.tier === 'free' ? 'Bepul' : `${priceForSystem(system)} ${pricing.currency}`}</span>
                {unlocked ? (
                  <button type="button" className={`system-action ${selected ? 'selected' : ''}`} onClick={() => onSelect(system.id)}>
                    {selected ? <><Check size={14} /> Tanlandi</> : 'Tanlash'}
                  </button>
                ) : (
                  <button type="button" className="system-action premium-action" onClick={() => onPreview(system)}><Eye size={14} /> Ko‘rish</button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export function PremiumModal({ system, onClose, onPurchase, loading, message }) {
  if (!system) return null
  const unlocked = system.tier === 'free'
  return (
    <div className="premium-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="premium-modal" role="dialog" aria-modal="true" aria-labelledby="premium-title">
        <button type="button" className="premium-close" onClick={onClose} aria-label="Yopish">×</button>
        <WorldScene systemId={system.id} />
        <span className="premium-eyebrow"><Sparkles size={13} /> {unlocked ? 'BEPUL OLAM' : 'PREMIUM OLAM'}</span>
        <h2 id="premium-title">{system.name}</h2>
        <p>{system.description}</p>
        {!unlocked && <div className="purchase-price"><span>Bir martalik xarid</span><strong>{priceForSystem(system)} <small>{pricing.currency}</small></strong></div>}
        {message && <p className="purchase-message" role="status">{message}</p>}
        <div className="premium-actions">
          {!unlocked && <button type="button" className="primary-button" onClick={() => onPurchase(system)} disabled={loading}>{loading ? 'Tekshirilmoqda…' : 'Sotib olish'}</button>}
          <button type="button" className="secondary-button" onClick={onClose} disabled={loading}>{unlocked ? 'Yopish' : 'Keyinroq'}</button>
        </div>
        {!unlocked && <small className="secure-note">To‘lov Telegram Stars orqali. Olam faqat server tasdiqlagandan keyin ochiladi.</small>}
      </section>
    </div>
  )
}
