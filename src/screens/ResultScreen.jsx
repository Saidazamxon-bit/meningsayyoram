import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Hand, RotateCcw, Share2, Sparkles, Star, X } from 'lucide-react'
import { questionsByCategory } from '../data'
import { systems } from '../data/systems'
import { SOLAR_PLANETS, EXTRA_WONDERS, SUN } from '../data/planets'
import PlanetImage from '../components/PlanetImage'
import SpaceView from '../three/SpaceView'
import { createResultPoster } from '../services/shareService'
import { iconMap, SoundToggle } from '../components/common'
import { sound } from '../services/sound'


const categorySummary = {
  friends: 'do‘stlik', lover: 'muhabbat', family: 'oilaviy mehr',
  colleague: 'ijodiy hamkorlik', classmate: 'maktab xotiralari', sport: 'g‘alaba va ruh',
}

export function CreatingScreen({ name, onDone }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 2600)
    return () => clearTimeout(timer)
  }, [onDone])
  return (
    <main className="screen creating" aria-live="polite">
      <div className="warp" aria-hidden="true">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ '--a': `${(i * 137.5) % 360}deg`, '--d': `${(i % 7) * 0.12}s`, '--l': `${30 + (i * 13) % 50}%` }} />)}</div>
      <div className="creating-core" aria-hidden="true"><span /><span /><span /></div>
      <h1>{name}ning olami<br /><span className="gradient-text">yaratilmoqda…</span></h1>
      <p>Javoblar yulduzlarga aylanmoqda</p>
    </main>
  )
}

export default function ResultScreen({ name, category, answers, systemId, seed, onRestart, sound: soundOn, setSound }) {
  const [toast, setToast] = useState('')
  const [picked, setPicked] = useState(null)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const viewRef = useRef(null)
  const Icon = iconMap[category.icon]
  const system = systems.find((item) => item.id === systemId) || systems[0]
  const solar = system.id === 'solar'
  const questions = questionsByCategory[category.id]

  useEffect(() => { sound.finale() }, [])

  const entries = useMemo(() => questions.map((question, index) => ({
    index,
    question: question.text,
    answer: answers[index] || '—',
    planet: index < 8 ? SOLAR_PLANETS[index] : EXTRA_WONDERS[index - 8],
    color: index < 8 ? SOLAR_PLANETS[index].color : EXTRA_WONDERS[index - 8].color,
  })), [answers, questions])

  const summary = useMemo(() => {
    const chosen = answers.filter(Boolean)
    const picks = [chosen[2], chosen[6]].filter(Boolean)
    return `${name} — ${categorySummary[category.id] || 'mehr'} nuridan yaralgan olam. ${picks.length ? `Uning markazida ${picks.map((answer) => `«${answer}»`).join(' va ')} porlaydi.` : ''} Har bir javob bu koinotda o‘z sayyorasiga aylandi.`
  }, [answers, category.id, name])

  const flash = (text) => {
    setToast(text)
    setTimeout(() => setToast(''), 2600)
  }

  const savePoster = async () => {
    sound.tap()
    try {
      const image = viewRef.current?.snapshot()
      const file = await createResultPoster({ name, system, summary, category: category.title, image })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `${name}ning olami` })
      else {
        const url = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = url
        link.download = `${name}-${system.id}-mening-sayyoram.png`
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      flash('Poster tayyor — saqlang va ulashing ✨')
    } catch (error) {
      if (error?.name !== 'AbortError') flash('Posterni tayyorlab bo‘lmadi')
    }
  }

  const share = async () => {
    sound.tap()
    const url = window.location.origin
    const text = `${name} uchun butun bir olam yaratdim 🌍✨ Sen ham yaqiningga sayyora sovg‘a qil — Mening Sayyoram`
    try {
      if (window.Telegram?.WebApp?.openTelegramLink && window.Telegram.WebApp.initData) {
        window.Telegram.WebApp.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`)
        return
      }
      if (navigator.share) await navigator.share({ title: 'Mening Sayyoram', text, url })
      else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        flash('Havola nusxalandi')
      }
    } catch (error) {
      if (error?.name !== 'AbortError') flash('Ulashib bo‘lmadi')
    }
  }

  const stageRef = useRef(null)
  const pick = (index, { scroll = false } = {}) => {
    if (index === null || index === undefined) { setPicked(null); return }
    sound.select()
    setPicked(index)
    if (scroll) stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const pickedEntry = picked === 'sun'
    ? { index: -1, sun: true, planet: SUN, color: SUN.color, answer: name, fact: `Quyosh — bu ${name}ning o‘zi. Butun olam uning atrofida aylanadi.` }
    : picked !== null ? entries[picked] : null

  return (
    <main className="screen result">
      <header className="topbar">
        <span className="chip" style={{ '--accent': category.color }}><Icon size={14} /> {category.title}</span>
        <SoundToggle sound={soundOn} setSound={setSound} />
      </header>

      <section className="result-head">
        <span className="eyebrow"><Star size={11} fill="currentColor" /> Olam tayyor</span>
        <h1><span className="gradient-text">{name}</span>ning {solar ? 'sayyoralar tizimi' : system.name}</h1>
      </section>

      <section className="stage result-stage" ref={stageRef}>
        <SpaceView
          ref={viewRef}
          mode={solar ? 'solar' : 'world'}
          systemId={system.id}
          seed={seed}
          revealed={8}
          belt
          moon
          interactive
          zoom
          labels={solar}
          selected={solar ? picked : null}
          onPick={solar ? pick : undefined}
          label={`${name}ning 3D olami`}
        />
        {solar && !pickedEntry && <span className="stage-hint"><Hand size={13} /> Sayyora nomiga bosing — javobni ko‘ring</span>}
        {pickedEntry && (
          <div className="planet-card" style={{ '--planet': pickedEntry.color }}>
            <button type="button" className="icon-button small" onClick={() => pick(null)} aria-label="Yopish"><X size={14} /></button>
            <PlanetImage id={pickedEntry.planet.id} color={pickedEntry.color} size={64} />
            <div>
              <small><b>{pickedEntry.planet.name}</b>{pickedEntry.sun ? ' · markaz' : ` · ${pickedEntry.index + 1}-javob`}</small>
              <strong>{pickedEntry.answer}</strong>
              <p>{pickedEntry.sun ? pickedEntry.fact : pickedEntry.planet.fact}</p>
            </div>
          </div>
        )}
      </section>

      <section className="result-summary">
        <p>{summary}</p>
      </section>

      <section className="legend" aria-labelledby="legend-title">
        <h2 id="legend-title">{solar ? 'Sayyoralaringiz' : 'Olamingiz yulduzlari'}</h2>
        {solar && <p className="legend-lead">Har bir sayyora — bitta javobingiz. Bosing, u 3D olamda ko‘rinadi.</p>}
        <ol>
          {entries.map((entry) => (
            <li key={entry.index}>
              <button type="button" className={`legend-row ${picked === entry.index ? 'is-active' : ''}`} onClick={() => { if (solar && entry.index !== 8) pick(entry.index, { scroll: true }) }} style={{ '--planet': entry.color }}>
                {solar ? <PlanetImage id={entry.planet.id} color={entry.color} size={58} /> : <span className="legend-dot" />}
                <span className="legend-copy">
                  <span className="legend-name">{solar ? entry.planet.name : `${entry.index + 1}-yulduz`}</span>
                  <strong>{entry.answer}</strong>
                  <small>{entry.question}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="wish">
        <Sparkles size={16} />
        <p>Yangi yil sizni yangi kashfiyotlar, iliq xotiralar va ulkan orzular bilan kutib olsin!</p>
      </section>

      <div className="dock">
        <div className="dock-inner result-dock">
          <button type="button" className="btn btn-primary" onClick={share}><Share2 size={17} /> Ulashish</button>
          <button type="button" className="icon-button big" onClick={savePoster} aria-label="Poster saqlash" title="Poster saqlash"><Download size={18} /></button>
          <button type="button" className="icon-button big" onClick={() => setConfirmRestart(true)} aria-label="Qaytadan boshlash" title="Qaytadan boshlash"><RotateCcw size={18} /></button>
        </div>
        {toast && <span className="toast" role="status">{toast}</span>}
      </div>

      {confirmRestart && (
        <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmRestart(false) }}>
          <section className="sheet confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
            <h2 id="confirm-title">Yangi olam yaratamizmi?</h2>
            <p>Joriy olam yopiladi. Uni avval poster sifatida saqlab olishingiz mumkin.</p>
            <div className="sheet-actions">
              <button type="button" className="btn btn-primary" onClick={onRestart}><RotateCcw size={17} /> Ha, yangidan</button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmRestart(false)}>Qolish</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
