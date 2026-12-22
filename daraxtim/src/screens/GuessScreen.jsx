import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Crown, Sparkles, Sprout, Trophy, X } from 'lucide-react'
import { FRUITS } from '../data/fruits'
import { systems } from '../data/systems'
import { useLang, LangToggle } from '../i18n'
import TreeView from '../three/TreeView'
import Emoji from '../components/Emoji'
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
  const [answers, setAnswers] = useState({}) // index -> { guess, correct }, checked by the server
  const [tapped, setTapped] = useState(null)
  const [notice, setNotice] = useState('')
  const alive = useRef(true)
  const [result, setResult] = useState(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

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

  const listOf = (map) => questions.map((_, i) => map[i]?.guess ?? -1)

  const submit = async (map) => {
    setStep('sending')
    try {
      const outcome = await testService.guess(testId, { name: name.trim(), guesses: listOf(map) })
      setResult({ ...outcome, guesses: outcome.guesses || listOf(map) })
      setStep('result')
      sound.finale()
    } catch {
      // given answers are kept on the server, so starting again continues from here
      setNotice(t('guessError'))
      setStep('intro')
    }
  }

  // The first unanswered question, or the result when all are answered.
  const advance = (map) => {
    const next = questions.findIndex((_, i) => !map[i])
    if (next === -1) submit(map)
    else {
      setIndex(next)
      setStep('questions')
    }
  }

  const start = async () => {
    if (pending) return
    sound.tap()
    setPending(true)
    setNotice('')
    try {
      const map = { ...answers, ...(await testService.answer(testId)) }
      setAnswers(map)
      advance(map)
    } catch {
      setNotice(t('guessError'))
    } finally {
      setPending(false)
    }
  }

  const choose = async (optionIndex) => {
    if (pending || answers[index]) return
    setPending(true)
    setNotice('')
    setTapped(optionIndex)
    try {
      const map = { ...answers, ...(await testService.answer(testId, index, optionIndex)) }
      setAnswers(map)
      const right = map[index].guess === map[index].correct
      if (right) sound.planet()
      else sound.wrong()
      // leave time to read the right answer after a miss
      await new Promise((resolve) => setTimeout(resolve, right ? 1200 : 2200))
      if (alive.current) advance(map)
    } catch {
      setNotice(t('guessError'))
    } finally {
      setTapped(null)
      setPending(false)
    }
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
        <form className="name-card" onSubmit={(event) => { event.preventDefault(); if (name.trim()) start() }}>
          <span className="eyebrow">{t('guessEyebrow')}</span>
          <h1>{t('guessTitle', { name: owner })}</h1>
          <p>{t('guessLead', { name: owner })}</p>
          <label className="field" htmlFor="guess-name">
            <input id="guess-name" value={name} onChange={(event) => setName(event.target.value.slice(0, 24))} placeholder={t('guessNamePlaceholder')} autoComplete="given-name" />
            <span className="field-count">{name.length}/24</span>
          </label>
          <button type="submit" className="btn btn-primary btn-block" disabled={!name.trim() || pending}>{t('guessStart')} <ArrowRight size={18} /></button>
          {notice && <p className="guess-verdict is-wrong" role="alert">{notice}</p>}
          {test.total > 0 && <small className="guess-note"><Trophy size={13} /> {t('resultsCount', { n: test.total })}</small>}
        </form>
      </main>
    )
  }

  if (step === 'questions' || step === 'sending') {
    const current = questions[index]
    const checked = answers[index]
    const isRight = (i) => answers[i] && answers[i].guess === answers[i].correct
    const rightCount = questions.filter((_, i) => isRight(i)).length
    return (
      <main className="screen questions guess">
        <header className="topbar">
          <button type="button" className="icon-button" onClick={() => setStep('intro')} aria-label={t('back')} disabled={pending || step === 'sending'}><ArrowLeft size={19} /></button>
          <div className="q-title"><small>{t('guessEyebrow')}</small><strong>{t('worldOf', { name: owner })}</strong></div>
          <span className="q-counter">{index + 1}<small>/{questions.length}</small></span>
        </header>
        <div className="segments">
          {questions.map((_, i) => <span key={i} className={`segment ${answers[i] ? (isRight(i) ? 'is-right' : 'is-wrong') : ''} ${i === index ? 'is-current' : ''}`} />)}
        </div>
        <div className="stage q-stage">
          <TreeView systemId={systemId} revealed={rightCount} seed={seed} quality="high" label={t('planetsShown', { n: rightCount })} />
        </div>
        <section className="q-card from-right" key={index} aria-live="polite">
          <span className="eyebrow">{t('guessAsks', { name: owner })}</span>
          <h1>{current.q}</h1>
          <div className="options" role="radiogroup">
            {current.options.map((option, optionIndex) => {
              const active = checked ? checked.guess === optionIndex : tapped === optionIndex
              const state = checked ? (checked.correct === optionIndex ? 'is-right' : active ? 'is-wrong' : 'is-dim') : active ? 'is-active' : ''
              return (
                <button type="button" role="radio" aria-checked={active} key={option} className={`option ${state}`} onClick={() => choose(optionIndex)} disabled={pending || Boolean(checked) || step === 'sending'} style={{ '--i': optionIndex }}>
                  <span className="option-key">{String.fromCharCode(65 + optionIndex)}</span>
                  <span className="option-text">{option}</span>
                  <span className="option-tick">{state === 'is-right' ? <Check size={18} strokeWidth={3} /> : state === 'is-wrong' ? <X size={18} strokeWidth={3} /> : null}</span>
                </button>
              )
            })}
          </div>
          {checked && step !== 'sending' && (
            <p className={`guess-verdict ${isRight(index) ? 'is-right' : 'is-wrong'}`} role="status">
              {isRight(index) ? <Emoji>{t('guessRight')}</Emoji> : t('guessWrong', { answer: current.options[checked.correct] })}
            </p>
          )}
          {notice && !checked && <p className="guess-verdict is-wrong" role="alert">{notice}</p>}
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
        <h1><Emoji>{verdict}</Emoji></h1>
        {!result.own && <p>{t('guessRank', { rank: result.rank })}</p>}
        <button type="button" className="btn btn-primary btn-block" onClick={() => { sound.tap(); onDone() }}><Sprout size={18} /> {t('guessOwnTree')}</button>
      </section>

      <section className="guess-review">
        <h2>{t('guessReview')}</h2>
        <ol>
          {questions.map((question, i) => {
            const right = result.correct[i]
            const ok = result.guesses[i] === right
            return (
              <li key={i} className={ok ? 'is-ok' : 'is-miss'}>
                <FruitImage id={FRUITS[i % FRUITS.length].id} color={FRUITS[i % FRUITS.length].color} size={40} />
                <div>
                  <small>{question.q}</small>
                  <strong>{ok ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />} {question.options[right]}</strong>
                  {!ok && result.guesses[i] >= 0 && <span>{t('guessYour')}: {question.options[result.guesses[i]]}</span>}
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
