import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, PenLine, Sparkles, X } from 'lucide-react'
import { getQuestions, localizeCategory } from '../data'
import { FRUITS, fruitText } from '../data/fruits'
import { useLang } from '../i18n'
import TreeView from '../three/TreeView'
import FruitImage from '../components/FruitImage'
import { sound } from '../services/sound'

// Each answered question ripens one fruit, in order.
export function revealCount(answers) {
  let revealed = 0
  while (revealed < FRUITS.length && answers[revealed]?.trim()) revealed += 1
  return revealed
}

const rewardFor = (index) => FRUITS[index % FRUITS.length]

export default function QuestionsScreen({ category, name, answers, setAnswers, systemId, seed, index, setIndex, onBack, onFinish }) {
  const { lang, t } = useLang()
  const questions = getQuestions(category.id, lang)
  const current = questions[index]
  const saved = answers[index] || ''
  const [customOpen, setCustomOpen] = useState(Boolean(saved && !current.options.includes(saved)))
  const [direction, setDirection] = useState(1)
  const customRef = useRef(null)
  const revealed = revealCount(answers)
  const answeredCount = answers.filter((answer) => answer?.trim()).length
  const lastReveal = useRef(revealed)

  useEffect(() => {
    if (revealed > lastReveal.current) sound.planet()
    lastReveal.current = revealed
  }, [revealed])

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
        <TreeView systemId={systemId} labels revealed={revealed} seed={seed} quality="high" label={t('planetsShown', { n: revealed })} />
        <span className="q-reward">
          <FruitImage id={rewardFor(index).id} color={rewardFor(index).color} size={26} /><span>{t('rewardA')}<b>{fruitText(rewardFor(index), lang).name}</b>{t('rewardB')}</span>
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
