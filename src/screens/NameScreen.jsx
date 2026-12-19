import { ArrowLeft, ArrowRight } from 'lucide-react'
import SpaceView from '../three/SpaceView'
import { iconMap } from '../components/common'
import { localizeCategory } from '../data'
import { useLang, LangToggle } from '../i18n'

// Offer the Telegram profile name as a one-tap choice when the app runs inside Telegram.
function telegramNames() {
  const user = window.Telegram?.WebApp?.initDataUnsafe?.user
  if (!user) return []
  const first = (user.first_name || '').trim()
  const full = [first, (user.last_name || '').trim()].filter(Boolean).join(' ')
  return [...new Set([first, full].filter((item) => item && item.length <= 24))]
}

export default function NameScreen({ category, name, setName, systemId, seed, onBack, onContinue }) {
  const { lang, t } = useLang()
  const local = localizeCategory(category, lang)
  const suggestions = telegramNames()
  const Icon = iconMap[category.icon]
  const submit = (event) => {
    event.preventDefault()
    if (name.trim()) onContinue()
  }
  return (
    <main className="screen name-screen">
      <header className="topbar">
        <button type="button" className="icon-button" onClick={onBack} aria-label={t('back')}><ArrowLeft size={19} /></button>
        <span className="chip" style={{ '--accent': category.color }}><Icon size={14} /> {local.title}</span>
        <LangToggle />
      </header>

      <div className="stage name-stage">
        {systemId === 'solar'
          ? <SpaceView mode="planet" planetId="earth" quality="high" label={t('earthLabel')} />
          : <SpaceView mode="world" systemId={systemId} seed={seed} quality="high" label={t('newPlanet')} />}
      </div>

      <form className="name-card" onSubmit={submit}>
        <span className="eyebrow">{t('nameEyebrow')}</span>
        <h1>{t('nameTitle')}</h1>
        <p>{t('nameLead')}</p>
        <label className="field" htmlFor="planet-name">
          <input
            id="planet-name"
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 24))}
            placeholder={t('namePlaceholder')}
            autoComplete="given-name"
            enterKeyHint="next"
            autoFocus
          />
          <span className="field-count">{name.length}/24</span>
        </label>
        {suggestions.length > 0 && <div className="suggestions">
          {suggestions.map((item) => (
            <button type="button" key={item} className={`suggestion ${name === item ? 'is-active' : ''}`} onClick={() => setName(item)}>{item}</button>
          ))}
        </div>}
        <button type="submit" className="btn btn-primary btn-block" disabled={!name.trim()}>
          {t('toQuestions')} <ArrowRight size={18} />
        </button>
      </form>
    </main>
  )
}
