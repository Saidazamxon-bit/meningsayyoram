import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Hand, ImageDown, Link2, PenLine, RotateCcw, Send, Share2, Sparkles, Star, X } from 'lucide-react'
import { getQuestions, localizeCategory } from '../data'
import { useLang, LangToggle } from '../i18n'
import { systems } from '../data/systems'
import { SOLAR_PLANETS, EXTRA_WONDERS, SUN, planetText } from '../data/planets'
import PlanetImage from '../components/PlanetImage'
import SpaceView from '../three/SpaceView'
import { createShareImage } from '../services/shareService'
import { planetArt } from '../three/thumbnails'
import { iconMap, SoundToggle } from '../components/common'
import { sound } from '../services/sound'


export function CreatingScreen({ name, onDone }) {
  const { t } = useLang()
  useEffect(() => {
    const timer = setTimeout(onDone, 2600)
    return () => clearTimeout(timer)
  }, [onDone])
  return (
    <main className="screen creating" aria-live="polite">
      <div className="warp" aria-hidden="true">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ '--a': `${(i * 137.5) % 360}deg`, '--d': `${(i % 7) * 0.12}s`, '--l': `${30 + (i * 13) % 50}%` }} />)}</div>
      <div className="creating-core" aria-hidden="true"><span /><span /><span /></div>
      <h1>{t('creatingA', { name })}<br /><span className="gradient-text">{t('creatingB')}</span></h1>
      <p>{t('creatingLead')}</p>
    </main>
  )
}

export default function ResultScreen({ name, category, answers, systemId, seed, onRestart, onEditAnswers, justCreated = false, onShareSeen, sound: soundOn, setSound }) {
  const { lang, t } = useLang()
  const [toast, setToast] = useState('')
  const [picked, setPicked] = useState(null)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const viewRef = useRef(null)
  const Icon = iconMap[category.icon]
  const system = systems.find((item) => item.id === systemId) || systems[0]
  const solar = system.id === 'solar'
  const questions = getQuestions(category.id, lang)
  const categoryTitle = localizeCategory(category, lang).title
  const titleParts = t(solar ? 'resultSolar' : 'resultWorld', { name: '\u0000', world: system.name }).split('\u0000')

  useEffect(() => { sound.finale() }, [])

  // Right after creation, offer sharing once the 3D world has had a moment to show itself.
  useEffect(() => {
    if (!justCreated) return undefined
    const timer = setTimeout(() => { setShareOpen(true); onShareSeen?.() }, 2600)
    return () => clearTimeout(timer)
  }, [justCreated, onShareSeen])

  const entries = useMemo(() => questions.map((question, index) => ({
    index,
    question: question.text,
    answer: answers[index] || '—',
    planet: (() => { const base = index < 8 ? SOLAR_PLANETS[index] : EXTRA_WONDERS[index - 8]; return { ...base, ...planetText(base, lang) } })(),
    color: index < 8 ? SOLAR_PLANETS[index].color : EXTRA_WONDERS[index - 8].color,
  })), [answers, questions, lang])

  const summary = useMemo(() => {
    const chosen = answers.filter(Boolean)
    const picks = [chosen[2], chosen[6]].filter(Boolean)
    const list = picks.map((answer) => `«${answer}»`).join(t('and'))
    return t('summary', { name, theme: t(`theme_${category.id}`), picks: picks.length ? t('summaryPicks', { list }) : '' }).replace(/\s+/g, ' ')
  }, [answers, category.id, name, t])

  const flash = (text) => {
    setToast(text)
    setTimeout(() => setToast(''), 2600)
  }

  const buildImage = (format) => createShareImage({
    format,
    name,
    subtitle: solar ? t('posterSub') : t('posterSubWorld', { world: system.name }),
    badge: `${t('posterTop')}  ✦  ${String(categoryTitle || '').toUpperCase()}`,
    items: entries.map((entry) => ({ id: entry.planet.id, name: entry.planet.name, answer: entry.answer, color: entry.color })),
    solar,
    snapshot: viewRef.current?.snapshot(),
    art: planetArt,
    texts: { cta: t('storyCta'), link: window.location.host },
  })

  // Share sheet with the file where the browser allows it (opens Instagram/Telegram on phones), else download.
  const deliverFile = async (file, suffix) => {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: t('shareTitleOf', { name }) })
    else {
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `${name}-${suffix}-mening-sayyoram.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }

  const savePoster = async () => {
    if (busy) return
    sound.tap()
    setBusy(true)
    try {
      await deliverFile(await buildImage('post'), system.id)
      flash(t('posterReady'))
    } catch (error) {
      if (error?.name !== 'AbortError') flash(t('posterFail'))
    } finally {
      setBusy(false)
    }
  }

  const saveStory = async () => {
    if (busy) return
    sound.tap()
    setBusy(true)
    try {
      const story = await buildImage('story')
      await deliverFile(story, 'story')
      flash(t('storyReady'))
    } catch (error) {
      if (error?.name !== 'AbortError') flash(t('posterFail'))
    } finally {
      setBusy(false)
    }
  }

  const copyLink = async () => {
    sound.tap()
    const url = window.location.origin
    try {
      await navigator.clipboard.writeText(`${t('shareText', { name })} ${url}`)
      flash(t('linkCopied'))
    } catch {
      flash(t('shareFail'))
    }
  }

  const share = async () => {
    sound.tap()
    const url = window.location.origin
    const text = t('shareText', { name })
    try {
      if (window.Telegram?.WebApp?.openTelegramLink && window.Telegram.WebApp.initData) {
        window.Telegram.WebApp.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`)
        return
      }
      if (navigator.share) await navigator.share({ title: 'Mening Sayyoram', text, url })
      else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        flash(t('linkCopied'))
      }
    } catch (error) {
      if (error?.name !== 'AbortError') flash(t('shareFail'))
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
    ? { index: -1, sun: true, planet: { ...SUN, ...planetText(SUN, lang) }, color: SUN.color, answer: name, fact: t('sunIsYou', { name }) }
    : picked !== null ? entries[picked] : null

  return (
    <main className="screen result">
      <header className="topbar">
        <span className="chip" style={{ '--accent': category.color }}><Icon size={14} /> {categoryTitle}</span>
        <div className="topbar-actions"><LangToggle /><SoundToggle sound={soundOn} setSound={setSound} /></div>
      </header>

      <section className="result-head">
        <span className="eyebrow"><Star size={11} fill="currentColor" /> {t('worldReady')}</span>
        <h1>{titleParts[0]}<span className="gradient-text">{name}</span>{titleParts[1]}</h1>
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
          label={t('view3dOf', { name })}
        />
        {solar && !pickedEntry && <span className="stage-hint"><Hand size={13} /> {t('tapHint')}</span>}
        {pickedEntry && (
          <div className="planet-card" style={{ '--planet': pickedEntry.color }}>
            <button type="button" className="icon-button small" onClick={() => pick(null)} aria-label={t('close')}><X size={14} /></button>
            <PlanetImage id={pickedEntry.planet.id} color={pickedEntry.color} size={64} />
            <div>
              <small><b>{pickedEntry.planet.name}</b>{pickedEntry.sun ? ` · ${t('center')}` : ` · ${t('answerN', { n: pickedEntry.index + 1 })}`}</small>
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
        <h2 id="legend-title">{solar ? t('yourPlanets') : t('yourStars')}</h2>
        {solar && <p className="legend-lead">{t('legendLead')}</p>}
        <ol>
          {entries.map((entry) => (
            <li key={entry.index}>
              <button type="button" className={`legend-row ${picked === entry.index ? 'is-active' : ''}`} onClick={() => { if (solar && entry.index !== 8) pick(entry.index, { scroll: true }) }} style={{ '--planet': entry.color }}>
                {solar ? <PlanetImage id={entry.planet.id} color={entry.color} size={58} /> : <span className="legend-dot" />}
                <span className="legend-copy">
                  <span className="legend-name">{solar ? entry.planet.name : t('starN', { n: entry.index + 1 })}</span>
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
        <p>{t('wish')}</p>
      </section>

      <nav className="result-links">
        <button type="button" onClick={() => { sound.tap(); onEditAnswers?.() }}><PenLine size={16} /> {t('editAnswers')}</button>
        <button type="button" onClick={() => setConfirmRestart(true)}><RotateCcw size={16} /> {t('newWorld')}</button>
      </nav>

      <div className="dock">
        <div className="dock-inner result-dock">
          <button type="button" className="btn btn-primary" onClick={() => { sound.tap(); setShareOpen(true) }}><Share2 size={17} /> {t('share')}</button>
          <button type="button" className="icon-button big" onClick={savePoster} disabled={busy} aria-label={t('savePoster')} title={t('savePoster')}><Download size={18} /></button>
        </div>
        {toast && <span className="toast" role="status">{toast}</span>}
      </div>

      {shareOpen && (
        <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShareOpen(false) }}>
          <section className="sheet share-sheet" role="dialog" aria-modal="true" aria-labelledby="share-title">
            <span className="sheet-grip" />
            <span className="share-badge" aria-hidden="true"><Star size={30} fill="currentColor" /></span>
            <h2 id="share-title">{t('readyTitle')}</h2>
            <p>{t('readyLead', { name })}</p>
            <div className="sheet-actions">
              <button type="button" className="btn btn-primary" onClick={share}><Send size={18} /> {t('shareFriends')}</button>
              <button type="button" className="btn btn-story" onClick={saveStory} disabled={busy}>
                <ImageDown size={18} />
                <span className="btn-stack"><b>{t('shareStory')}</b><small>{t('storyHint')}</small></span>
              </button>
              <button type="button" className="btn btn-ghost" onClick={copyLink}><Link2 size={18} /> {t('copyLink')}</button>
            </div>
            <button type="button" className="text-link" onClick={() => setShareOpen(false)}>{t('later')}</button>
          </section>
        </div>
      )}

      {confirmRestart && (
        <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmRestart(false) }}>
          <section className="sheet confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
            <h2 id="confirm-title">{t('restartTitle')}</h2>
            <p>{t('restartLead')}</p>
            <div className="sheet-actions">
              <button type="button" className="btn btn-primary" onClick={onRestart}><RotateCcw size={17} /> {t('restartYes')}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmRestart(false)}>{t('stay')}</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
