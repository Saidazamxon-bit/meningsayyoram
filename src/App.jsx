import { useCallback, useEffect, useMemo, useState } from 'react'
import { systems } from './data/systems'
import { paymentService } from './services/paymentService'
import { sound as sfx } from './services/sound'
import { hashString } from './three/noise'
import { PremiumModal } from './components/SystemSelector'
import HomeScreen from './screens/HomeScreen'
import NameScreen from './screens/NameScreen'
import QuestionsScreen from './screens/QuestionsScreen'
import ResultScreen, { CreatingScreen } from './screens/ResultScreen'
import { LangContext, detectLang, translate } from './i18n'
import { translateAnswers } from './data'
import './App.css'

const STORAGE_KEY = 'mening-sayyoram-state-v2'

function loadState() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null } catch { return null }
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
  const [systemId, setSystemId] = useState('solar')
  const [sound, setSound] = useState(initial?.sound ?? true)
  const [lang, setLang] = useState(() => (initial?.lang === 'ru' || initial?.lang === 'uz' ? initial.lang : detectLang()))
  const tr = useCallback((key, vars) => translate(lang, key, vars), [lang])
  const [unlockedIds, setUnlockedIds] = useState([])
  const [previewSystem, setPreviewSystem] = useState(null)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentMessage, setPaymentMessage] = useState('')

  useEffect(() => { sfx.setEnabled(sound) }, [sound])
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const changeLang = useCallback((next) => {
    if (next === lang) return
    sfx.tap()
    if (selected) setAnswers((current) => translateAnswers(selected.id, current, lang, next))
    setPaymentMessage('')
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
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ screen, selected, name, answers, questionIndex, systemId, sound, lang })) } catch { /* private mode */ }
  }, [screen, selected, name, answers, questionIndex, systemId, sound, lang])

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [screen])

  const initialSystemId = initial?.systemId
  useEffect(() => {
    let active = true
    paymentService.getEntitlements().then((ids) => {
      if (!active) return
      setUnlockedIds(ids)
      if (initialSystemId && ids.includes(initialSystemId)) setSystemId(initialSystemId)
    }).catch(() => { /* premium stays locked when the backend is unreachable */ })
    return () => { active = false }
  }, [initialSystemId])

  // The personal seed shapes the world's surface and planet positions.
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
      setPaymentMessage('')
    } else {
      setPreviewSystem(system)
      setPaymentMessage('')
    }
  }, [unlockedIds])

  const purchaseSystem = async (system) => {
    if (paymentLoading) return
    setPaymentLoading(true)
    setPaymentMessage('')
    try {
      const { invoiceLink } = await paymentService.createStarsInvoice(system.id)
      const telegram = window.Telegram?.WebApp
      if (!invoiceLink || !telegram?.openInvoice) {
        setPaymentMessage(tr('payTelegramOnly'))
        setPaymentLoading(false)
        return
      }
      telegram.openInvoice(invoiceLink, async (status) => {
        if (status !== 'paid') {
          setPaymentLoading(false)
          setPaymentMessage(status === 'cancelled' ? tr('payCancelled') : tr('payFailed'))
          return
        }
        try {
          const verifiedIds = await paymentService.getEntitlements()
          setUnlockedIds(verifiedIds)
          if (verifiedIds.includes(system.id)) {
            setSystemId(system.id)
            setPreviewSystem(null)
            setPaymentMessage(tr('payOk'))
          } else setPaymentMessage(tr('payPending'))
        } catch {
          setPaymentMessage(tr('payNoServer'))
        } finally {
          setPaymentLoading(false)
        }
      })
    } catch (error) {
      setPaymentMessage(lang === 'uz' && error.message ? error.message : tr('payError'))
      setPaymentLoading(false)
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
      {screen === 'home' && (
        <HomeScreen
          selected={selected}
          onSelectCategory={chooseCategory}
          onContinue={() => { sfx.tap(); setScreen('name') }}
          systemId={systemId}
          unlockedIds={unlockedIds}
          onSelectSystem={selectSystem}
          onPreviewSystem={(system) => { sfx.tap(); setPreviewSystem(system); setPaymentMessage('') }}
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
        onPurchase={purchaseSystem}
        onSelect={selectSystem}
        loading={paymentLoading}
        message={paymentMessage}
      />
    </div>
    </LangContext.Provider>
  )
}
