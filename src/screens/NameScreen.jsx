import { ArrowLeft, ArrowRight } from 'lucide-react'
import SpaceView from '../three/SpaceView'
import { iconMap } from '../components/common'

const suggestions = {
  friends: ['Do‘stim', 'Jo‘ram', 'Qadrdonim'],
  lover: ['Azizim', 'Jonim', 'Yorim'],
  family: ['Onajonim', 'Dadajonim', 'Opajonim', 'Akajonim'],
  colleague: ['Hamkasbim', 'Ustozim', 'Jamoam'],
  classmate: ['Sinfdoshim', 'Partadoshim'],
  sport: ['Sherigim', 'Sardorim', 'Murabbiyim'],
}

export default function NameScreen({ category, name, setName, systemId, seed, onBack, onContinue }) {
  const Icon = iconMap[category.icon]
  const submit = (event) => {
    event.preventDefault()
    if (name.trim()) onContinue()
  }
  return (
    <main className="screen name-screen">
      <header className="topbar">
        <button type="button" className="icon-button" onClick={onBack} aria-label="Orqaga"><ArrowLeft size={19} /></button>
        <span className="chip" style={{ '--accent': category.color }}><Icon size={14} /> {category.title}</span>
        <span className="icon-spacer" />
      </header>

      <div className="stage name-stage">
        {systemId === 'solar'
          ? <SpaceView mode="planet" planetId="earth" quality="high" label="Yer sayyorasi" />
          : <SpaceView mode="world" systemId={systemId} seed={seed} quality="high" label="Yangi sayyora" />}
      </div>

      <form className="name-card" onSubmit={submit}>
        <span className="eyebrow">Yangi sayyora tug‘ilmoqda</span>
        <h1>Bu olam kimga tegishli?</h1>
        <p>Ism sayyora nomiga aylanadi va natijada ko‘rinadi.</p>
        <label className="field" htmlFor="planet-name">
          <input
            id="planet-name"
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 24))}
            placeholder="Masalan, Madina"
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
          Savollarga o‘tish <ArrowRight size={18} />
        </button>
      </form>
    </main>
  )
}
