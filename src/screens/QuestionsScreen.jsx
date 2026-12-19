import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, PenLine, Sparkles, X } from 'lucide-react'
import { getQuestions, localizeCategory } from '../data'
import { SOLAR_PLANETS, EXTRA_WONDERS, planetText } from '../data/planets'
import { useLang } from '../i18n'
import SpaceView from '../three/SpaceView'
import PlanetImage from '../components/PlanetImage'
import { sound } from '../services/sound'

export function revealState(answers) {
  let revealed = 0
  while (revealed < 8 && answers[revealed]?.trim()) revealed += 1
  const filled = (n) => answers.length >= n && answers.slice(0, n).every((answer) => Boolean(answer?.trim()))
  return { revealed, belt: filled(9), moon: filled(10) }
}

function rewardFor(index) {
  return index < 8 ? SOLAR_PLANETS[index] : EXTRA_WONDERS[index - 8]
}

export default function QuestionsScreen({ category, name, answers, setAnswers, systemId, seed, index, setIndex, onBack, onFinish }) {
  const { lang, t } = useLang()
  const questions = getQuestions(category.id, lang)
  const current = questions[index]
  const saved = answers[index] || ''
  const [customOpen, setCustomOpen] = useState(Boolean(saved && !current.options.includes(saved)))
  const [direction, setDirection] = useState(1)
  const customRef = useRef(null)
  const solar = systemId === 'solar'
  const { revealed, belt, moon } = revealState(answers)
  const answeredCount = answers.filter((answer) => answer?.trim()).length
  const lastReveal = useRef(revealed + (belt ? 1 : 0) + (moon ? 1 : 0))

  useEffect(() => {
    const total = revealed + (belt ? 1 : 0) + (moon ? 1 : 0)
    if (total > lastReveal.current) sound.planet()
    lastReveal.current = total
  }, [revealed, belt, moon])

  useEffect(() => { if (customOpen) customRef.current?.focus() }, [customOpen, index])

  const updateAnswer = (value) => {
    const next = [...answers]
    next[index] = value
    setAnswers(next)
  }

  const goTo = (target) => {
    setDirection(target > index ? 1 : -1)
    setIndex(target)
    const answer = answers[target]
    setCustomOpen(Boolean(answer && !questions[target].options.includes(answer)))
  }

  const choose = (option) => {
    sound.select()
    setCustomOpen(false)
    updateAnswer(option)
  }

  const canContinue = Boolean(saved.trim())
  const isLast = index === questions.length - 1
  const next = () => {
    if (!canContinue) return
    if (isLast) {
      const missing = questions.findIndex((_, i) => !answers[i]?.trim())
      if (missing !== -1) goTo(missing)
      else onFinish()
    } else goTo(index + 1)
  }

  return (
    <main className="screen questions">
      <header className="topbar">
        <button type="button" className="icon-button" onClick={() => (index > 0 ? goTo(index - 1) : onBack())} aria-label={t('back')}><ArrowLeft size={19} /></button>
        <div className="q-title"><small>{localizeCategory(category, lang).title}</small><strong>{t('worldOf', { name })}</strong></div>
        <span className="q-counter">{index + 1}<small>/{questions.length}</small></span>
      </header>

      <div className="segments" aria-label={t('answeredAria', { n: answeredCount })}>
        {questions.map((_, i) => (
          <button
            type="button"
            key={i}
            className={`segment ${answers[i]?.trim() ? 'is-done' : ''} ${i === index ? 'is-current' : ''}`}
            onClick={() => goTo(i)}
            aria-label={t('questionAria', { n: i + 1 })}
          />
        ))}
      </div>

      <div className="stage q-stage">
        {solar
          ? <SpaceView mode="solar" labels revealed={revealed} belt={belt} moon={moon} seed={seed} quality="high" label={t('planetsShown', { n: revealed })} />
          : <SpaceView mode="world" systemId={systemId} seed={seed} quality="high" label={t('personalWorld')} />}
        <span className="q-reward">
          {solar
            ? <><PlanetImage id={rewardFor(index).id} color={rewardFor(index).color} size={26} /><span>{t('rewardA')}<b>{planetText(rewardFor(index), lang).name}</b>{t('rewardB')}</span></>
            : <><Sparkles size={12} /><span>{t('worldReward', { n: answeredCount })}</span></>}
        </span>
      </div>

      <section className={`q-card ${direction > 0 ? 'from-right' : 'from-left'}`} key={index} aria-live="polite">
        <span className="eyebrow">{t('questionN', { n: index + 1 })}</span>
        <h1>{current.text}</h1>
        <div className="options" role="radiogroup" aria-label={t('answersAria')}>
          {current.options.map((option, optionIndex) => {
            const active = saved === option && !customOpen
            return (
              <button type="button" role="radio" aria-checked={active} key={option} className={`option ${active ? 'is-active' : ''}`} onClick={() => choose(option)} style={{ '--i': optionIndex }}>
                <span className="option-key">{String.fromCharCode(65 + optionIndex)}</span>
                <span className="option-text">{option}</span>
                <span className="option-tick">{active && <Check size={14} strokeWidth={3} />}</span>
              </button>
            )
          })}
          {!customOpen ? (
            <button type="button" className="option option-custom" style={{ '--i': 4 }} onClick={() => { sound.tap(); setCustomOpen(true); if (current.options.includes(saved)) updateAnswer('') }}>
              <span className="option-key"><PenLine size={14} /></span>
              <span className="option-text">{t('writeOwn')}</span>
            </button>
          ) : (
            <div className="custom-field">
              <PenLine size={16} />
              <input
                ref={customRef}
                type="text"
                value={saved}
                maxLength={60}
                onChange={(event) => updateAnswer(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') next() }}
                placeholder={t('ownPlaceholder')}
                aria-label={t('ownAria')}
              />
              <button type="button" className="icon-button small" onClick={() => { setCustomOpen(false); updateAnswer('') }} aria-label={t('cancel')}><X size={14} /></button>
            </div>
          )}
        </div>
      </section>

      <div className="q-actions">
        <button type="button" className="btn btn-ghost" onClick={() => (index > 0 ? goTo(index - 1) : onBack())}><ArrowLeft size={17} /> {t('prev')}</button>
        <button type="button" className="btn btn-primary" disabled={!canContinue} onClick={next}>
          {isLast ? <>{t('createWorld')} <Sparkles size={17} /></> : <>{t('next')} <ArrowRight size={17} /></>}
        </button>
      </div>
    </main>
  )
}
