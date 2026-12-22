import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Hand, ImageDown, Link2, PenLine, RotateCcw, Send, Share2, Sparkles, Star, X } from 'lucide-react'
import { getQuestions, localizeCategory } from '../data'
import { useLang, LangToggle } from '../i18n'
import { systems, systemText } from '../data/systems'
import { FRUITS, fruitText } from '../data/fruits'
import Emoji from '../components/Emoji'
import FruitImage from '../components/FruitImage'
import TreeView from '../three/TreeView'
import { createShareImage } from '../services/shareService'
import { fruitArt, treeArt } from '../three/thumbnails'
import { iconMap, SoundToggle } from '../components/common'
import { sound } from '../services/sound'
import { testService, shareTest } from '../services/testService'
import { FriendsBoard } from './GuessScreen'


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
  const styleName = systemText(system, lang).name
  const questions = getQuestions(category.id, lang)
  const categoryTitle = localizeCategory(category, lang).title
  const titleParts = t('resultSolar', { name: '\u0000' }).split('\u0000')

  useEffect(() => { sound.finale() }, [])

  // The owner's answers become a friendship test; friends guess them via the shared link.
  const [test, setTest] = useState(null)
  const answersKey = answers.join('|')
  const testRef = useRef(null)
  const ensureTest = async () => {
    if (testRef.current?.key === answersKey) return testRef.current.promise
    const promise = testService.create({ name, category: category.id, systemId: system.id, lang, answers })
    testRef.current = { key: answersKey, promise }
    promise.catch(() => { if (testRef.current?.promise === promise) testRef.current = null })
    return promise
  }
  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const created = await ensureTest()
        const full = await testService.get(created.id)
        if (active) setTest(full)
      } catch { /* sharing falls back to a plain link */ }
    }
    load()
    const onFocus = () => { if (testRef.current) load() }
    window.addEventListener('focus', onFocus)
    return () => { active = false; window.removeEventListener('focus', onFocus) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answersKey, name, category.id, system.id])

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
    fruit: fruitText(FRUITS[index % FRUITS.length], lang),
    color: FRUITS[index % FRUITS.length].color,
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

  const buildImage = async (format) => createShareImage({
    format,
    name,
    subtitle: system.id === 'classic' ? t('posterSub') : t('posterSubWorld', { world: styleName }),
    badge: `${t('posterTop')}  ✦  ${String(categoryTitle || '').toUpperCase()}`,
    items: entries.map((entry) => ({ id: entry.fruit.id, name: entry.fruit.name, answer: entry.answer, color: entry.color })),
    tree: await treeArt(system.id, seed).catch(() => viewRef.current?.snapshot()),
    backdrop: system.id === 'tun' ? '#2a2350' : system.id === 'archa' ? '#dcebff' : '#ffc93c',
    art: fruitArt,
    texts: { cta: t('storyCta'), link: window.location.host },
  })

  // Share sheet with the file where the browser allows it (opens Instagram/Telegram on phones), else download.
  const deliverFile = async (file, suffix) => {
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: t('shareTitleOf', { name }) })
    else {
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `${name}-${suffix}-mening-daraxtim.png`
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
    try {
      const { link } = await ensureTest()
      await navigator.clipboard.writeText(`${t('shareText', { name })} ${link}`)
      flash(t('linkCopied'))
    } catch {
      flash(t('shareFail'))
    }
  }

  const share = async () => {
    sound.tap()
    if (busy) return
    setBusy(true)
    try {
      const created = await ensureTest()
      const how = await shareTest(created, t('shareText', { name }))
      if (how === 'copied') flash(t('linkCopied'))
    } catch (error) {
      if (error?.name !== 'AbortError') flash(t('shareFail'))
    } finally {
      setBusy(false)
    }
  }

  const stageRef = useRef(null)
  const pick = (index, { scroll = false } = {}) => {
    if (index === null || index === undefined) { setPicked(null); return }
    sound.select()
    setPicked(index)
    if (scroll) stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const pickedEntry = picked !== null ? entries[picked] : null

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
        <TreeView
          ref={viewRef}
          systemId={system.id}
          seed={seed}
          revealed={10}
          interactive
          zoom
          selected={picked}
          onPick={pick}
          label={t('view3dOf', { name })}
        />
        {!pickedEntry && <span className="stage-hint"><Hand size={13} /> {t('tapHint')}</span>}
        {pickedEntry && (
          <div className="planet-card" style={{ '--planet': pickedEntry.color }}>
            <button type="button" className="icon-button small" onClick={() => pick(null)} aria-label={t('close')}><X size={14} /></button>
            <FruitImage id={pickedEntry.fruit.id} color={pickedEntry.color} size={64} />
            <div>
              <small><b>{pickedEntry.fruit.name}</b>{` · ${t('answerN', { n: pickedEntry.index + 1 })}`}</small>
              <strong>{pickedEntry.answer}</strong>
              <p>{pickedEntry.fruit.fact}</p>
            </div>
          </div>
        )}
      </section>

      <section className="result-summary">
        <p>{summary}</p>
      </section>

      <section className="legend" aria-labelledby="legend-title">
        <h2 id="legend-title">{t('yourPlanets')}</h2>
        <p className="legend-lead">{t('legendLead')}</p>
        <ol>
          {entries.map((entry) => (
            <li key={entry.index}>
              <button type="button" className={`legend-row ${picked === entry.index ? 'is-active' : ''}`} onClick={() => pick(entry.index, { scroll: true })} style={{ '--planet': entry.color }}>
                <FruitImage id={entry.fruit.id} color={entry.color} size={58} />
                <span className="legend-copy">
                  <span className="legend-name">{entry.fruit.name}</span>
                  <strong>{entry.answer}</strong>
                  <small>{entry.question}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="friends-test">
        <h2>{t('testTitle')}</h2>
        <p>{t('testLead')}</p>
        <button type="button" className="btn btn-primary btn-block" onClick={share} disabled={busy}><Send size={17} /> {t('testShare')}</button>
      </section>
      {test?.results?.length > 0 && <FriendsBoard results={test.results} title={t('testBoard', { n: test.total })} />}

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
        {toast && <span className="toast" role="status"><Emoji>{toast}</Emoji></span>}
      </div>

      {shareOpen && (
        <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShareOpen(false) }}>
          <section className="sheet share-sheet" role="dialog" aria-modal="true" aria-labelledby="share-title">
            <span className="sheet-grip" />
            <span className="share-badge" aria-hidden="true"><Star size={30} fill="currentColor" /></span>
            <h2 id="share-title">{t('readyTitle')}</h2>
            <p>{t('readyLead', { name })}</p>
            <div className="sheet-actions">
              <button type="button" className="btn btn-primary" onClick={share} disabled={busy}><Send size={18} /> {t('shareFriends')}</button>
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
