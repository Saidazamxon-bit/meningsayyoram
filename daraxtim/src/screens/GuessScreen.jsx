import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Crown, Sparkles, Sprout, Trophy, X } from 'lucide-react'
import { FRUITS } from '../data/fruits'
import { systems } from '../data/systems'
import { useLang, LangToggle } from '../i18n'
import TreeView from '../three/TreeView'
import FruitImage from '../components/FruitImage'
import { sound } from '../services/sound'
import { testService } from '../services/testService'
import { hashString } from '../three/noise'

// A friend opened someone's test link: guess their 10 answers.
export default function GuessScreen({ testId, onDone }) {
  const { t } = useLang()
  const [test, setTest] = useState(null)
  const [error, setError] = useState('')
  const [step, setStep] = useState('intro') // intro | questions | sending | result
  const [name, setName] = useState(() => window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name?.slice(0, 24) || '')
  const [index, setIndex] = useState(0)
  const [guesses, setGuesses] = useState([])
  const [result, setResult] = useState(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let active = true
    testService.get(testId).then((data) => { if (active) setTest(data) }).catch(() => { if (active) setError(t('guessNotFound')) })
    return () => { active = false }
  }, [testId, t])

  const seed = useMemo(() => hashString(testId) % 100000, [testId])
  const systemId = systems.some((item) => item.id === test?.systemId) ? test.systemId : 'classic'

  if (error) {
    return (
      <main className="screen guess">
        <section className="guess-card">
          <h1>{error}</h1>
          <button type="button" className="btn btn-primary btn-block" onClick={onDone}><Sprout size={18} /> {t('guessOwnTree')}</button>
        </section>
      </main>
    )
  }
  if (!test) return <main className="screen guess"><div className="space-loader guess-loader" aria-label={t('loading')}><span /></div></main>

  const questions = test.questions
  const owner = test.name

  const submit = async (all) => {
    setStep('sending')
    try {
      const outcome = await testService.guess(testId, { name: name.trim(), guesses: all })
      setResult(outcome)
      setStep('result')
      sound.finale()
    } catch {
      setError(t('guessError'))
    }
  }

  const choose = (optionIndex) => {
    if (pending) return
    setPending(true)
    sound.select()
    const next = [...guesses]
    next[index] = optionIndex
    setGuesses(next)
    setTimeout(() => {
      setPending(false)
      if (index < questions.length - 1) setIndex(index + 1)
      else submit(next)
    }, 260)
  }

  if (step === 'intro') {
    return (
      <main className="screen guess">
        <header className="topbar">
          <span className="chip"><Sparkles size={14} /> {t('guessEyebrow')}</span>
          <LangToggle />
        </header>
        <div className="stage name-stage">
          <TreeView systemId={systemId} seed={seed} revealed={Math.min(10, test.total)} quality="high" label={t('worldOf', { name: owner })} />
        </div>
        <form className="name-card" onSubmit={(event) => { event.preventDefault(); if (name.trim()) { sound.tap(); setStep('questions') } }}>
          <span className="eyebrow">{t('guessEyebrow')}</span>
          <h1>{t('guessTitle', { name: owner })}</h1>
          <p>{t('guessLead', { name: owner })}</p>
          <label className="field" htmlFor="guess-name">
            <input id="guess-name" value={name} onChange={(event) => setName(event.target.value.slice(0, 24))} placeholder={t('guessNamePlaceholder')} autoComplete="given-name" />
            <span className="field-count">{name.length}/24</span>
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={!name.trim()}>{t('guessStart')} <ArrowRight size={18} /></button>
          {test.total > 0 && <small className="guess-note"><Trophy size={13} /> {t('resultsCount', { n: test.total })}</small>}
        </form>
      </main>
    )
  }

  if (step === 'questions' || step === 'sending') {
    const current = questions[index]
    const answered = guesses.filter((value) => value !== undefined).length
    return (
      <main className="screen questions guess">
        <header className="topbar">
          <button type="button" className="icon-button" onClick={() => (index > 0 ? setIndex(index - 1) : setStep('intro'))} aria-label={t('back')} disabled={step === 'sending'}><ArrowLeft size={19} /></button>
          <div className="q-title"><small>{t('guessEyebrow')}</small><strong>{t('worldOf', { name: owner })}</strong></div>
          <span className="q-counter">{index + 1}<small>/{questions.length}</small></span>
        </header>
        <div className="segments">
          {questions.map((_, i) => <span key={i} className={`segment ${guesses[i] !== undefined ? 'is-done' : ''} ${i === index ? 'is-current' : ''}`} />)}
        </div>
        <div className="stage q-stage">
          <TreeView systemId={systemId} revealed={answered} seed={seed} quality="high" label={t('planetsShown', { n: answered })} />
        </div>
        <section className="q-card from-right" key={index} aria-live="polite">
          <span className="eyebrow">{t('guessAsks', { name: owner })}</span>
          <h1>{current.q}</h1>
          <div className="options" role="radiogroup">
            {current.options.map((option, optionIndex) => {
              const active = guesses[index] === optionIndex
              return (
                <button type="button" role="radio" aria-checked={active} key={option} className={`option ${active ? 'is-active' : ''}`} onClick={() => choose(optionIndex)} disabled={step === 'sending'} style={{ '--i': optionIndex }}>
                  <span className="option-key">{String.fromCharCode(65 + optionIndex)}</span>
                  <span className="option-text">{option}</span>
                  <span className="option-tick">{active && <Check size={14} strokeWidth={3} />}</span>
                </button>
              )
            })}
          </div>
          {step === 'sending' && <p className="guess-note">{t('guessChecking')}</p>}
        </section>
      </main>
    )
  }

  const score = result.score
  const verdict = result.own ? t('guessOwn') : score >= 8 ? t('guessGreat', { name: owner }) : score >= 5 ? t('guessGood', { name: owner }) : t('guessLow', { name: owner })
  return (
    <main className="screen guess guess-result">
      <header className="topbar">
        <span className="chip"><Sparkles size={14} /> {t('guessEyebrow')}</span>
        <LangToggle />
      </header>
      <div className="stage name-stage">
        <TreeView systemId={systemId} seed={seed} revealed={score} quality="high" label={t('planetsShown', { n: score })} />
      </div>
      <section className="guess-card">
        <span className="guess-score">{score}<small>/10</small></span>
        <h1>{verdict}</h1>
        {!result.own && <p>{t('guessRank', { rank: result.rank })}</p>}
        <button type="button" className="btn btn-primary btn-block" onClick={() => { sound.tap(); onDone() }}><Sprout size={18} /> {t('guessOwnTree')}</button>
      </section>

      <section className="guess-review">
        <h2>{t('guessReview')}</h2>
        <ol>
          {questions.map((question, i) => {
            const right = result.correct[i]
            const ok = guesses[i] === right
            return (
              <li key={i} className={ok ? 'is-ok' : 'is-miss'}>
                <FruitImage id={FRUITS[i % FRUITS.length].id} color={FRUITS[i % FRUITS.length].color} size={40} />
                <div>
                  <small>{question.q}</small>
                  <strong>{ok ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />} {question.options[right]}</strong>
                  {!ok && guesses[i] !== undefined && <span>{t('guessYour')}: {question.options[guesses[i]]}</span>}
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      {result.results?.length > 0 && <FriendsBoard results={result.results} />}
    </main>
  )
}

export function FriendsBoard({ results, title }) {
  const { t } = useLang()
  return (
    <section className="friends-board">
      <h2><Trophy size={17} /> {title || t('guessBoard')}</h2>
      <ol>
        {results.slice(0, 20).map((entry, i) => (
          <li key={`${entry.name}-${entry.at}-${i}`}>
            <span className="rank">{i === 0 ? <Crown size={15} /> : i + 1}</span>
            <span className="who">{entry.name}</span>
            <span className="pts">{entry.score}<small>/10</small></span>
          </li>
        ))}
      </ol>
    </section>
  )
}

// The owner taps "results" in the bot's notification.
export function ResultsOnlyScreen({ testId, onDone }) {
  const { t } = useLang()
  const [test, setTest] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    testService.get(testId).then(setTest).catch(() => setFailed(true))
  }, [testId])
  return (
    <main className="screen guess">
      <header className="topbar">
        <span className="chip"><Trophy size={14} /> {t('guessBoard')}</span>
        <LangToggle />
      </header>
      {!test && !failed && <div className="space-loader guess-loader"><span /></div>}
      {failed && <section className="guess-card"><h1>{t('guessNotFound')}</h1></section>}
      {test && (
        <>
          <section className="guess-card">
            <h1>{t('testBoard', { n: test.total })}</h1>
            {test.total === 0 && <p>{t('testEmpty')}</p>}
          </section>
          {test.results.length > 0 && <FriendsBoard results={test.results} />}
        </>
      )}
      <section className="guess-card">
        <button type="button" className="btn btn-primary btn-block" onClick={onDone}><Sprout size={18} /> {t('guessOwnTree')}</button>
      </section>
    </main>
  )
}
