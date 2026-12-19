import { ArrowLeft, ArrowRight } from 'lucide-react'
import SpaceView from '../three/SpaceView'
import { iconMap } from '../components/common'
import { localizeCategory } from '../data'
import { useLang, LangToggle } from '../i18n'

const suggestionsByLang = { uz: {
  friends: ['Do‘stim', 'Jo‘ram', 'Qadrdonim'],
  lover: ['Azizim', 'Jonim', 'Yorim'],
  family: ['Onajonim', 'Dadajonim', 'Opajonim', 'Akajonim'],
  colleague: ['Hamkasbim', 'Ustozim', 'Jamoam'],
  classmate: ['Sinfdoshim', 'Partadoshim'],
  sport: ['Sherigim', 'Sardorim', 'Murabbiyim'],
}, ru: {
  friends: ['Друг', 'Дружище', 'Лучший друг'],
  lover: ['Любимая', 'Любимый', 'Солнышко'],
  family: ['Мама', 'Папа', 'Сестра', 'Брат'],
  colleague: ['Коллега', 'Наставник', 'Команда'],
  classmate: ['Одноклассник', 'Сосед по парте'],
  sport: ['Напарник', 'Капитан', 'Тренер'],
} }

export default function NameScreen({ category, name, setName, systemId, seed, onBack, onContinue }) {
  const { lang, t } = useLang()
  const local = localizeCategory(category, lang)
  const suggestions = suggestionsByLang[lang] || suggestionsByLang.uz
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
            autoComplete="off"
            enterKeyHint="next"
            autoFocus
          />
          <span className="field-count">{name.length}/24</span>
        </label>
        <div className="suggestions">
          {(suggestions[category.id] || []).map((item) => (
            <button type="button" key={item} className={`suggestion ${name === item ? 'is-active' : ''}`} onClick={() => setName(item)}>{item}</button>
          ))}
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={!name.trim()}>
          {t('toQuestions')} <ArrowRight size={18} />
        </button>
      </form>
    </main>
  )
}
