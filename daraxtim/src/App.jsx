import { useCallback, useEffect, useMemo, useState } from 'react'
import { systems, isUnlocked } from './data/systems'
import { referralService, inviteLink } from './services/referralService'
import { sound as sfx } from './services/sound'
import { hashString } from './three/noise'
import { PremiumModal } from './components/SystemSelector'
import Snowfall from './components/Snowfall'
import HomeScreen from './screens/HomeScreen'
import NameScreen from './screens/NameScreen'
import QuestionsScreen from './screens/QuestionsScreen'
import ResultScreen, { CreatingScreen } from './screens/ResultScreen'
import GuessScreen, { ResultsOnlyScreen } from './screens/GuessScreen'
import { incomingTestId, incomingResultsId, shareInviteCard } from './services/testService'
import { LangContext, detectLang, translate } from './i18n'
import { QUESTIONS_VERSION, translateAnswers } from './data'
import './App.css'

const STORAGE_KEY = 'mening-daraxtim-state-v1'

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!saved) return null
    if (saved.questions === QUESTIONS_VERSION) return saved
    // answers to older questions don't fit the current ones: keep only the settings
    const { name, systemId, sound, lang } = saved
    return { name, systemId, sound, lang }
  } catch { return null }
}

export default function App() {
  const [initial] = useState(loadState)
  const [screen, setScreen] = useState(() => {
    const saved = initial?.screen
    if (!saved || (saved !== 'home' && !initial?.selected)) return 'home'
    return saved === 'creating' ? 'result' : saved
  })
  const [selected, setSelected] = useState(initial?.selected || null)
  const [name, setName] = useState(initial?.name || '')
  const [answers, setAnswers] = useState(initial?.answers || [])
  const [questionIndex, setQuestionIndex] = useState(initial?.questionIndex || 0)
  const [systemId, setSystemId] = useState('classic')
  const [sound, setSound] = useState(initial?.sound ?? true)
  const [lang, setLang] = useState(() => (initial?.lang === 'ru' || initial?.lang === 'uz' ? initial.lang : detectLang()))
  const tr = useCallback((key, vars) => translate(lang, key, vars), [lang])
  const [inviteCount, setInviteCount] = useState(0)
  const unlockedIds = useMemo(() => systems.filter((system) => isUnlocked(system, inviteCount)).map((system) => system.id), [inviteCount])
  const [previewSystem, setPreviewSystem] = useState(null)
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteMessage, setInviteMessage] = useState('')
  // A friend's test link (or the owner's results link from the bot) takes over until it is done.
  const [guestTest, setGuestTest] = useState(incomingTestId)
  const [resultsTest, setResultsTest] = useState(incomingResultsId)
  const leaveLink = useCallback(() => {
    setGuestTest('')
    setResultsTest('')
    const url = new URL(window.location.href)
    url.searchParams.delete('test')
    url.searchParams.delete('results')
    window.history.replaceState(null, '', url)
    setScreen('home')
  }, [])

  useEffect(() => { sfx.setEnabled(sound) }, [sound])
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const changeLang = useCallback((next) => {
    if (next === lang) return
    sfx.tap()
    if (selected) setAnswers((current) => translateAnswers(selected.id, current, lang, next))
    setInviteMessage('')
    setLang(next)
  }, [lang, selected])
  const langValue = useMemo(() => ({ lang, setLang: changeLang }), [lang, changeLang])

  useEffect(() => {
    const webApp = window.Telegram?.WebApp
    if (webApp?.initData) {
      webApp.ready()
      webApp.expand()
      try {
        webApp.setHeaderColor?.('#f3ead8')
        webApp.setBackgroundColor?.('#f3ead8')
      } catch { /* older Telegram clients */ }
    }
  }, [])

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ questions: QUESTIONS_VERSION, screen, selected, name, answers, questionIndex, systemId, sound, lang })) } catch { /* private mode */ }
  }, [screen, selected, name, answers, questionIndex, systemId, sound, lang])

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [screen])

  // Count this visit for whoever invited us, then load our own invite count.
  const initialSystemId = initial?.systemId
  const refreshInvites = useCallback(() => referralService.getInviteCount().then((count) => {
    setInviteCount(count)
    return count
  }), [])
  useEffect(() => {
    let active = true
    referralService.registerVisit().catch(() => { /* counted next time */ })
    refreshInvites().then((count) => {
      const saved = systems.find((system) => system.id === initialSystemId)
      if (active && saved && isUnlocked(saved, count)) setSystemId(saved.id)
    }).catch(() => { /* styles stay locked when the backend is unreachable */ })
    const onFocus = () => { refreshInvites().catch(() => {}) }
    window.addEventListener('focus', onFocus)
    return () => { active = false; window.removeEventListener('focus', onFocus) }
  }, [initialSystemId, refreshInvites])

  // The personal seed shapes the tree's branches.
  // Seeded from the Uzbek form of the answers so switching language keeps the same world.
  const seed = useMemo(() => {
    const base = selected ? translateAnswers(selected.id, answers, lang, 'uz') : answers
    return hashString(`${selected?.id}|${name.trim().toLowerCase()}|${base.join('|')}`) % 100000
  }, [selected, name, answers, lang])
  const namingSeed = useMemo(() => hashString(selected?.id || 'world') % 100000, [selected?.id])
  const questionSeed = useMemo(() => hashString(`${selected?.id}|${name.trim().toLowerCase()}`) % 100000, [selected?.id, name])

  const selectSystem = useCallback((id) => {
    const system = systems.find((item) => item.id === id)
    if (!system) return
    if (system.tier === 'free' || unlockedIds.includes(id)) {
      sfx.select()
      setSystemId(id)
      setPreviewSystem(null)
      setInviteMessage('')
    } else {
      setPreviewSystem(system)
      setInviteMessage('')
    }
  }, [unlockedIds])

  // Share the personal invite link; friends who open it unlock styles.
  const inviteFriends = async (system) => {
    if (inviteLoading) return
    sfx.tap()
    setInviteLoading(true)
    setInviteMessage('')
    const url = inviteLink()
    const text = tr('inviteText')
    try {
      const webApp = window.Telegram?.WebApp
      if (await shareInviteCard()) {
        // sent (or closed) in Telegram's own dialog
      } else if (webApp?.initData && webApp.openTelegramLink) {
        webApp.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`)
      } else if (navigator.share) {
        await navigator.share({ title: 'Mening Daraxtim', text, url })
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setInviteMessage(tr('linkCopied'))
      }
      const count = await refreshInvites().catch(() => null)
      if (count !== null && isUnlocked(system, count)) {
        setSystemId(system.id)
        setPreviewSystem(null)
      } else if (count === null) setInviteMessage(tr('inviteNoServer'))
      else setInviteMessage((current) => current || tr('inviteSent'))
    } catch (error) {
      if (error?.name !== 'AbortError') setInviteMessage(tr('inviteNoServer'))
    } finally {
      setInviteLoading(false)
    }
  }

  const chooseCategory = (category) => {
    sfx.select()
    if (category.id !== selected?.id) {
      setAnswers([])
      setQuestionIndex(0)
    }
    setSelected(category)
  }

  const restart = () => {
    setScreen('home')
    setSelected(null)
    setName('')
    setAnswers([])
    setQuestionIndex(0)
  }

  const [justCreated, setJustCreated] = useState(false)
  const finishCreating = useCallback(() => { setJustCreated(true); setScreen('result') }, [])
  const shareSeen = useCallback(() => setJustCreated(false), [])
  const editAnswers = () => { setQuestionIndex(0); setScreen('questions') }

  return (
    <LangContext.Provider value={langValue}>
    <div className="app">
      <Snowfall />
      {guestTest && <GuessScreen testId={guestTest} onDone={leaveLink} />}
      {!guestTest && resultsTest && <ResultsOnlyScreen testId={resultsTest} onDone={leaveLink} />}
      {!guestTest && !resultsTest && screen === 'home' && (
        <HomeScreen
          selected={selected}
          onSelectCategory={chooseCategory}
          onContinue={() => { sfx.tap(); setScreen('name') }}
          systemId={systemId}
          unlockedIds={unlockedIds}
          inviteCount={inviteCount}
          onSelectSystem={selectSystem}
          onPreviewSystem={(system) => { sfx.tap(); setPreviewSystem(system); setInviteMessage('') }}
          sound={sound}
          setSound={setSound}
        />
      )}
      {screen === 'name' && selected && (
        <NameScreen category={selected} name={name} setName={setName} systemId={systemId} seed={namingSeed} onBack={() => setScreen('home')} onContinue={() => { sfx.tap(); setScreen('questions') }} />
      )}
      {screen === 'questions' && selected && (
        <QuestionsScreen category={selected} name={name} answers={answers} setAnswers={setAnswers} systemId={systemId} seed={questionSeed} index={questionIndex} setIndex={setQuestionIndex} onBack={() => setScreen('name')} onFinish={() => setScreen('creating')} />
      )}
      {screen === 'creating' && <CreatingScreen name={name} onDone={finishCreating} />}
      {screen === 'result' && selected && (
        <ResultScreen name={name} category={selected} answers={answers} systemId={systemId} seed={seed} onRestart={restart} onEditAnswers={editAnswers} justCreated={justCreated} onShareSeen={shareSeen} sound={sound} setSound={setSound} />
      )}
      <PremiumModal
        system={previewSystem}
        unlocked={previewSystem ? unlockedIds.includes(previewSystem.id) : false}
        onClose={() => setPreviewSystem(null)}
        onInvite={inviteFriends}
        inviteCount={inviteCount}
        onSelect={selectSystem}
        loading={inviteLoading}
        message={inviteMessage}
      />
    </div>
    </LangContext.Provider>
  )
}
