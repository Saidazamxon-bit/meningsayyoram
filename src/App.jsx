import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, BriefcaseBusiness, Check, GraduationCap, Heart, Home,
  Languages, RotateCcw, Share2, Sparkles, Trophy, Users, Volume2, VolumeX,
  X, Rocket, Star, Download,
} from 'lucide-react'
import { categories, questionsByCategory } from './data'
import { systems } from './data/systems'
import { paymentService } from './services/paymentService'
import { PremiumModal, SystemSelector } from './components/SystemSelector'
import WorldScene from './systems/WorldScene'
import { createResultPoster } from './services/shareService'
import './App.css'
import './styles/premium.css'

const iconMap = {
  handshake: Users,
  heart: Heart,
  home: Home,
  briefcase: BriefcaseBusiness,
  graduation: GraduationCap,
  trophy: Trophy,
}

const STORAGE_KEY = 'mening-sayyoram-state-v1'

function Countdown() {
  const getTime = () => {
    const now = new Date()
    let next = new Date(now.getFullYear() + 1, 0, 1)
    if (now.getMonth() === 11 && now.getDate() === 31) next = new Date(now.getFullYear() + 1, 0, 1)
    const diff = Math.max(0, next.getTime() - now.getTime())
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff / 3600000) % 24),
      minutes: Math.floor((diff / 60000) % 60),
      seconds: Math.floor((diff / 1000) % 60),
    }
  }
  const [time, setTime] = useState(getTime)

  useEffect(() => {
    const timer = setInterval(() => setTime(getTime()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="countdown-card" aria-label="Yangi yilgacha qolgan vaqt">
      <div className="countdown-stars"><i /><i /><i /><i /></div>
      <div className="countdown-copy">
        <span className="countdown-kicker"><Sparkles size={13} /> Yangi yilgacha</span>
        <div className="countdown-values">
          <div><strong>{time.days}</strong><span>kun</span></div>
          <b>:</b>
          <div><strong>{String(time.hours).padStart(2, '0')}</strong><span>soat</span></div>
          <b>:</b>
          <div><strong>{String(time.minutes).padStart(2, '0')}</strong><span>daq</span></div>
          <b>:</b>
          <div><strong>{String(time.seconds).padStart(2, '0')}</strong><span>son</span></div>
        </div>
      </div>
      <div className="mini-planet"><span /></div>
    </section>
  )
}

function BottomControls({ sound, setSound, language, setLanguage }) {
  return (
    <div className="bottom-controls">
      <button type="button" className="control-button" onClick={() => setSound((value) => !value)} aria-label="Ovoz">
        {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
      <button type="button" className="language-button" onClick={() => setLanguage(language === 'UZ' ? 'RU' : 'UZ')}>
        <Languages size={16} /> {language}
      </button>
    </div>
  )
}

function HomeScreen({ selected, setSelected, onContinue, systemId, unlockedIds, onSelectSystem, onPreviewSystem, sound, setSound, language, setLanguage }) {
  return (
    <main className="screen home-screen">
      <div className="cosmic-particles"><i /><i /><i /><i /><i /><i /></div>
      <header className="brand-header"><span className="brand-mark"><Sparkles size={17} /></span><strong>Mening Sayyoram</strong><span>SHAXSIY OLAMLAR</span></header>
      <Countdown />
      <section className="home-content">
        <p className="greeting">Har bir inson — alohida olam <span>✦</span></p>
        <h1>Yaqiningiz uchun<br />butun bir olam yarating</h1>
        <p className="lead">Yaqinlaringizni qanchalik yaxshi bilishingizni sinab ko‘ring va ular uchun o‘ziga xos sayyora yarating.</p>

        <SystemSelector selectedId={systemId} unlockedIds={unlockedIds} onSelect={onSelectSystem} onPreview={onPreviewSystem} />

        <div className="category-grid">
          {categories.map((category) => {
            const Icon = iconMap[category.icon]
            const active = selected?.id === category.id
            return (
              <button
                type="button"
                key={category.id}
                className={`category-card ${active ? 'active' : ''}`}
                style={{ '--accent': category.color, '--tint': category.tint }}
                onClick={() => setSelected(category)}
              >
                <span className="category-icon"><Icon size={21} strokeWidth={2.1} /></span>
                <span className="category-copy"><strong>{category.title}</strong><small>{category.description}</small></span>
                {active && <span className="selected-mark"><Check size={12} strokeWidth={3} /></span>}
              </button>
            )
          })}
        </div>

        <p className="info-line"><Sparkles size={14} /> 1 daqiqa <b>·</b> 10 ta savol <b>·</b> Bepul</p>
        <button type="button" className="primary-button" disabled={!selected} onClick={onContinue}>
          <Rocket size={19} /> <span>O‘z olamingni yaratish</span>
        </button>
        <section className="how-it-works"><span className="section-eyebrow">Qanday ishlaydi?</span><div><article><b>01</b><strong>Insonni tanlang</strong><small>Olti toifadan birini belgilang</small></article><article><b>02</b><strong>10 savolga javob bering</strong><small>Yaqiningizni o‘ylab tanlang</small></article><article><b>03</b><strong>Olamni kashf eting</strong><small>Natijani saqlang va ulashing</small></article></div></section>
        <footer className="home-footer">Mening Sayyoram <span>·</span> Har bir javob — yangi yulduz.</footer>
      </section>
      <BottomControls sound={sound} setSound={setSound} language={language} setLanguage={setLanguage} />
    </main>
  )
}

function NameScreen({ category, name, setName, answers, systemId, onBack, onContinue, sound, setSound, language, setLanguage }) {
  const Icon = iconMap[category.icon]
  return (
    <main className="screen name-screen">
      <div className="name-world-preview"><WorldScene systemId={systemId} compact name={name} answers={answers} /></div>
      <div className="name-heading">
        <span className="category-pill" style={{ '--accent': category.color, '--tint': category.tint }}>
          <Icon size={15} /> {category.title}
        </span>
        <h1>Sayyorangizda qanday<br />ism bo‘lsin?</h1>
        <p>Bu sayyora kimga tegishli ekanini yozing.</p>
      </div>
      <section className="name-form">
        <label htmlFor="planet-name">Planet egasi</label>
        <div className="name-input-wrap">
          <input
            id="planet-name"
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 32))}
            placeholder="Ismni kiriting..."
            autoComplete="name"
          />
          <span className="character-count">{name.length}/32</span>
        </div>
      </section>
      <div className="screen-actions name-actions">
        <button type="button" className="secondary-button" onClick={onBack}><ArrowLeft size={18} /> Orqaga</button>
        <button type="button" className="primary-button" disabled={!name.trim()} onClick={onContinue}>Davom etish <ArrowLeft className="arrow-forward" size={18} /></button>
      </div>
      <BottomControls sound={sound} setSound={setSound} language={language} setLanguage={setLanguage} />
    </main>
  )
}

function QuestionsScreen({ category, name, answers, setAnswers, systemId, index, setIndex, onBack, onFinish, sound, setSound, language, setLanguage }) {
  const questions = questionsByCategory[category.id]
  const currentQuestion = questions[index]
  const [customOpen, setCustomOpen] = useState(false)
  const progress = ((index + 1) / questions.length) * 100

  const updateAnswer = (value) => {
    const next = [...answers]
    next[index] = value
    setAnswers(next)
  }

  const goToQuestion = (target) => {
    setIndex(target)
    const savedAnswer = answers[target]
    setCustomOpen(Boolean(savedAnswer && !questions[target].options.includes(savedAnswer)))
  }

  const selectCustom = () => {
    setCustomOpen(true)
    if (!answers[index] || currentQuestion.options.includes(answers[index])) updateAnswer('')
  }

  const canContinue = Boolean(answers[index]?.trim())
  const next = () => {
    if (!canContinue) return
    if (index === questions.length - 1) onFinish()
    else goToQuestion(index + 1)
  }

  const anotherQuestion = () => {
    const unanswered = questions
      .map((_, target) => target)
      .find((target) => target !== index && !answers[target])

    if (unanswered !== undefined) goToQuestion(unanswered)
    else if (index < questions.length - 1) goToQuestion(index + 1)
  }

  return (
    <main className="screen questions-screen">
      <header className="question-header">
        <button type="button" className="header-back" onClick={() => index > 0 ? goToQuestion(index - 1) : onBack()}><ArrowLeft size={20} /></button>
        <span>{category.title}</span>
        <strong>{index + 1} / {questions.length}</strong>
      </header>
      <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>

      <section className="question-body">
        <div className="question-orbit">{systemId === 'solar' ? <SolarSystem name={name} answers={answers} compact /> : <WorldScene systemId={systemId} name={name} compact answers={answers} />}</div>
        <div className="question-card" key={index}>
          <span className="question-kicker">Savol {index + 1}</span>
          <h1>{currentQuestion.text}</h1>
          <div className="answer-options" role="radiogroup" aria-label="Javob variantlari">
            {currentQuestion.options.map((option, optionIndex) => {
              const selectedOption = answers[index] === option
              return (
                <button
                  className={`answer-option ${selectedOption ? 'selected' : ''}`}
                  type="button"
                  role="radio"
                  aria-checked={selectedOption}
                  key={option}
                  onClick={() => { setCustomOpen(false); updateAnswer(option) }}
                >
                  <span className="option-index">{String.fromCharCode(65 + optionIndex)}</span>
                  <span className="option-label">{option}</span>
                  <span className="option-check">{selectedOption && <Check size={15} strokeWidth={3} />}</span>
                </button>
              )
            })}
            <button
              className={`answer-option ${customOpen ? 'selected' : ''}`}
              type="button"
              role="radio"
              aria-checked={customOpen}
              onClick={selectCustom}
            >
              <span className="option-index">✎</span>
              <span className="option-label">O‘zim yozaman</span>
              <span className="option-check">{customOpen && <Check size={15} strokeWidth={3} />}</span>
            </button>
            {customOpen && (
              <div className="custom-answer">
                <input
                  type="text"
                  value={answers[index] || ''}
                  onChange={(e) => updateAnswer(e.target.value)}
                  placeholder="Javobingizni kiriting..."
                  aria-label="Javobingiz"
                />
                <button type="button" className="remove-custom" onClick={() => updateAnswer('')}>
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="question-actions">
          {index > 0 && <button type="button" className="text-back" onClick={() => goToQuestion(index - 1)}><ArrowLeft size={16} /> Oldingi savol</button>}
          <button type="button" className="primary-button" disabled={!canContinue} onClick={next}>
            {index === questions.length - 1 ? 'Sayyorani yaratish' : 'Keyingi savol'}
            {index === questions.length - 1 ? <Sparkles size={18} /> : <ArrowLeft className="arrow-forward" size={18} />}
          </button>
          <button type="button" className="secondary-button" onClick={anotherQuestion}>
            <RotateCcw size={16} /> Boshqa savol
          </button>
        </div>
      </section>
      <BottomControls sound={sound} setSound={setSound} language={language} setLanguage={setLanguage} />
    </main>
  )
}

function ResultScreen({ name, category, answers, systemId, onRestart, sound, setSound, language, setLanguage }) {
  const [shareText, setShareText] = useState('')
  const Icon = iconMap[category.icon]
  const system = systems.find((item) => item.id === systemId) || systems[0]
  const selectedQuestions = questionsByCategory[category.id]
  const highlights = useMemo(() => selectedQuestions
    .map((question, index) => ({ question: question.text, answer: answers[index] }))
    .filter((entry) => Boolean(entry.answer)).slice(0, 3), [answers, selectedQuestions])
  const summary = useMemo(() => {
    const chosen = answers.filter(Boolean).slice(0, 2)
    const categorySummary = {
      friends: 'do‘stlik olamining', lover: 'sevgilar koinotining', family: 'oilaviy xotiralar olamining',
      colleague: 'ijodiy hamkorlik olamining', classmate: 'maktab xotiralari olamining', sport: 'g‘alaba va ruh olamining',
    }
    return `${name} — ${categorySummary[category.id] || 'shaxsiy koinotining'} yorqin olami. ${chosen.length ? `Javoblarida ${chosen.map((answer) => `“${answer}”`).join(' va ')} kabi jihatlar namoyon bo‘ladi.` : 'Uning javoblari o‘ziga xos olamini belgilaydi.'}`
  }, [answers, category.id, name])

  const savePoster = async () => {
    try {
      const file = await createResultPoster({ name, system, summary })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `${name}ning ${system.name}` })
      else {
        const url = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = url
        link.download = `${name}-${system.id}-poster.png`
        link.click()
        URL.revokeObjectURL(url)
      }
      setShareText('Poster tayyor — Instagram uchun saqlang')
    } catch (error) {
      if (error?.name !== 'AbortError') setShareText('Posterni tayyorlab bo‘lmadi')
    }
    setTimeout(() => setShareText(''), 2600)
  }

  const share = async () => {
    const text = `${name}ning ${system.name} olami — Mening Sayyoram. ${category.title} uchun yaratilgan shaxsiy olam. Yangi yil bilan!`
    try {
      if (window.Telegram?.WebApp?.openTelegramLink) {
        const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(text)}`
        window.Telegram.WebApp.openTelegramLink(shareUrl)
        return
      }
      if (navigator.share) await navigator.share({ title: 'Mening Sayyoram', text, url: window.location.href })
      else {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`)
        setShareText('Havola nusxalandi')
        setTimeout(() => setShareText(''), 2200)
      }
    } catch (error) {
      if (error?.name !== 'AbortError') setShareText('Ulashib bo‘lmadi')
    }
  }

  const restartWithConfirmation = () => {
    if (window.confirm('O‘yinni qaytadan boshlashni xohlaysizmi?')) onRestart()
  }

  return (
    <main className="screen result-screen">
      <div className="result-cosmos" aria-hidden="true">
        <div className="nebula nebula-cyan" />
        <div className="nebula nebula-violet" />
        {Array.from({ length: 18 }, (_, index) => <i className={`cosmic-dot dot-${index + 1}`} key={index} />)}
      </div>

      <section className={`result-hero result-world-${system.id}`}>
        <header className="reveal-head">
          <div className="reveal-badge"><Star size={12} fill="currentColor" /> SAYYORALAR TIZIMI TAYYOR</div>
          <h1>{system.id === 'solar' ? `${name}ning sayyoralar tizimi` : `${name}ning ${system.name} olami`}</h1>
          <div className="reveal-category" style={{ '--category': category.color }}>
            <Icon size={13} strokeWidth={2.4} />
            <span>{category.title}</span>
          </div>
        </header>
        <p className="system-description">{system.name} — {name}ning javoblaridan ilhomlangan shaxsiy olam.</p>
        {system.id === 'solar'
          ? <SolarSystem name={name} answers={answers} complete />
          : <WorldScene systemId={system.id} name={name} answers={answers} />}
      </section>

      <section className="result-panel">
        <div className="result-panel-header">
          <div>
            <span>Sayyora tavsifi</span>
            <strong>{system.name} · {category.title}</strong>
          </div>
          <div className="result-index">01 <i /> 03</div>
        </div>

        <p className="personal-summary">{summary}</p>

        <div className="answer-highlights">
          {highlights.map((entry, index) => (
            <div className="answer-highlight" key={`${entry.answer}-${index}`}>
              <span>0{index + 1}</span>
              <p>{entry.question} <strong>{entry.answer}</strong></p>
            </div>
          ))}
        </div>

        <div className="new-year-message">
          <div className="message-icon"><Sparkles size={15} /></div>
          <p>Yangi yil sizni yangi kashfiyotlar, iliq xotiralar va ulkan rejalar bilan kutib tursin.</p>
        </div>
      </section>

      <div className="result-actions">
        <button type="button" className="share-button" onClick={share}>
          <Share2 size={17} strokeWidth={2.2} />
          <span>Do‘stlarga ulashish</span>
        </button>
        <button type="button" className="poster-button" onClick={savePoster} aria-label="Poster saqlash"><Download size={17} /></button>
        <button type="button" className="restart-button" onClick={restartWithConfirmation} aria-label="Qaytadan boshlash">
          <RotateCcw size={17} />
        </button>
        {shareText && <span className="share-toast">{shareText}</span>}
      </div>

      <BottomControls sound={sound} setSound={setSound} language={language} setLanguage={setLanguage} />
    </main>
  )
}

const SOLAR_PLANETS = [
  { id: 'mercury', name: 'Merkuriy', r: 5, orbit: 34, speed: 5.8, color: '#b8b3a7', shadow: '#68675f' },
  { id: 'venus', name: 'Venera', r: 7, orbit: 48, speed: 7.2, color: '#d9a85e', shadow: '#8c5c31' },
  { id: 'earth', name: 'Yer', r: 8, orbit: 62, speed: 8.8, color: '#69b8df', shadow: '#1d4e89' },
  { id: 'mars', name: 'Mars', r: 6.5, orbit: 76, speed: 10.5, color: '#c96b4a', shadow: '#742e25' },
  { id: 'jupiter', name: 'Yupiter', r: 12, orbit: 91, speed: 13.2, color: '#d6bd94', shadow: '#80664b' },
  { id: 'saturn', name: 'Saturn', r: 10.5, orbit: 106, speed: 16.2, color: '#ded09a', shadow: '#8d7c58' },
  { id: 'uranus', name: 'Uran', r: 9, orbit: 121, speed: 19.5, color: '#82d1d4', shadow: '#3c7f88' },
  { id: 'neptune', name: 'Neptun', r: 8.5, orbit: 136, speed: 23, color: '#4a75d1', shadow: '#1d326d' },
]

function answerAccent(answer = '', index = 0) {
  const seed = [...String(answer)].reduce((total, char) => total + char.charCodeAt(0), index * 37)
  const palettes = ['#67d8c5', '#9b99ff', '#63b7ef', '#f1be67', '#ed8a9d', '#7ed09a']
  return palettes[seed % palettes.length]
}

function SolarSystem({ name = '', answers = [], compact = false, complete = false }) {
  let revealed = 0
  if (complete) {
    revealed = 8
  } else {
    while (revealed < 8 && answers[revealed]?.trim()) revealed += 1
  }
  const extraNine = complete || (answers.length >= 9 && answers.slice(0, 9).every((answer) => Boolean(answer?.trim())))
  const extraTen = complete || (answers.length >= 10 && answers.slice(0, 10).every((answer) => Boolean(answer?.trim())))

  return (
    <div className={`solar-system ${compact ? 'compact' : ''}`} role="img" aria-label={`${name || 'Shaxsiy'} sayyoralar tizimi`}>
      <svg viewBox="0 0 420 300" aria-hidden="true">
        <defs>
          <radialGradient id="solarCore" cx="36%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#fff9b8" />
            <stop offset="35%" stopColor="#ffd36a" />
            <stop offset="74%" stopColor="#ff9e55" />
            <stop offset="100%" stopColor="#f06d3f" />
          </radialGradient>
          <radialGradient id="mercurySurface" cx="30%" cy="25%" r="75%"><stop offset="0%" stopColor="#d8d4c7" /><stop offset="100%" stopColor="#68675f" /></radialGradient>
          <radialGradient id="venusSurface" cx="30%" cy="25%" r="75%"><stop offset="0%" stopColor="#f1cf8a" /><stop offset="100%" stopColor="#9b6336" /></radialGradient>
          <radialGradient id="earthSurface" cx="32%" cy="25%" r="75%"><stop offset="0%" stopColor="#83cae8" /><stop offset="100%" stopColor="#183e77" /></radialGradient>
          <radialGradient id="marsSurface" cx="30%" cy="25%" r="75%"><stop offset="0%" stopColor="#dc8160" /><stop offset="100%" stopColor="#743126" /></radialGradient>
          <radialGradient id="jupiterSurface" cx="32%" cy="25%" r="75%"><stop offset="0%" stopColor="#ead4ad" /><stop offset="100%" stopColor="#8e7259" /></radialGradient>
          <radialGradient id="saturnSurface" cx="32%" cy="25%" r="75%"><stop offset="0%" stopColor="#eddda9" /><stop offset="100%" stopColor="#8f7e58" /></radialGradient>
          <radialGradient id="uranusSurface" cx="32%" cy="25%" r="75%"><stop offset="0%" stopColor="#b0edf0" /><stop offset="100%" stopColor="#4a9298" /></radialGradient>
          <radialGradient id="neptuneSurface" cx="32%" cy="25%" r="75%"><stop offset="0%" stopColor="#7198e8" /><stop offset="100%" stopColor="#1d326d" /></radialGradient>
          <filter id="sunGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7" /></filter>
          <filter id="planetGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>

        {SOLAR_PLANETS.map((planet) => (
          <ellipse
            key={`orbit-${planet.id}`}
            cx="210"
            cy="150"
            rx={planet.orbit}
            ry={planet.orbit * 0.58}
            fill="none"
            stroke="rgba(169,194,235,.18)"
            strokeWidth="1"
            strokeDasharray={planet.id === 'neptune' ? '3 5' : '2 7'}
          />
        ))}

        {extraNine && (
          <g className="asteroid-belt" opacity=".8">
            {Array.from({ length: 22 }, (_, index) => (
              <circle
                key={index}
                cx={210 + Math.cos(index * 1.7) * (82 + (index % 4) * 3)}
                cy={150 + Math.sin(index * 1.7) * (48 + (index % 3) * 2)}
                r={index % 5 === 0 ? 1.8 : 1}
                fill="#aeb8c9"
              />
            ))}
          </g>
        )}

        <circle cx="210" cy="150" r="31" fill="#ffad58" opacity=".16" filter="url(#sunGlow)" />
        <circle className="solar-sun" cx="210" cy="150" r="20" fill="url(#solarCore)" />
        <circle cx="203" cy="143" r="5" fill="#fff9cb" opacity=".75" />

        {SOLAR_PLANETS.slice(0, revealed).map((planet, index) => {
          const accent = answerAccent(answers[index], index)
          const radiusX = planet.orbit
          const radiusY = planet.orbit * 0.58
          const planetX = 0
          const planetY = 0
          const fill = `url(#${planet.id}Surface)`
          return (
            <g className="solar-planet" key={planet.id}>
              <animateMotion
                dur={`${planet.speed}s`}
                begin={`${index * -0.7}s`}
                repeatCount="indefinite"
                path={`M ${210 - radiusX} 150 A ${radiusX} ${radiusY} 0 1 1 ${210 + radiusX} 150 A ${radiusX} ${radiusY} 0 1 1 ${210 - radiusX} 150`}
              />
              {extraTen && index === 2 && <circle cx={planetX + 10} cy="150" r="2.2" fill="#cfd8ff" opacity=".9" />}
              {planet.id === 'jupiter' ? (
                <g>
                  <circle cx={planetX} cy={planetY} r={planet.r + 3} fill={accent} opacity=".16" filter="url(#planetGlow)" />
                  <circle cx={planetX} cy={planetY} r={planet.r} fill={fill} />
                  <path d={`M ${planetX - planet.r} ${planetY - 3} Q ${planetX} ${planetY - 1} ${planetX + planet.r} ${planetY - 4}`} fill="none" stroke="#9b5f55" strokeWidth="2" opacity=".65" />
                  <ellipse cx={planetX + 4} cy={planetY + 3} rx="3.2" ry="1.7" fill="#9f5d4d" opacity=".72" />
                </g>
              ) : planet.id === 'earth' ? (
                <g>
                  <circle cx={planetX} cy={planetY} r={planet.r + 3} fill={accent} opacity=".18" filter="url(#planetGlow)" />
                  <circle cx={planetX} cy={planetY} r={planet.r} fill={fill} />
                  <path d={`M ${planetX - 4} ${planetY - 5} q 5 -2 8 2 q -2 5 -6 6 q -4 -1 -2 -8 Z`} fill="#79bd86" opacity=".9" />
                </g>
              ) : planet.id === 'saturn' ? (
                <g>
                  <ellipse cx={planetX} cy={planetY} rx="17" ry="5" fill="none" stroke="#cbbb8e" strokeWidth="2.5" opacity=".92" transform={`rotate(-12 ${planetX} ${planetY})`} />
                  <circle cx={planetX} cy={planetY} r={planet.r} fill={fill} />
                  <ellipse cx={planetX} cy={planetY} rx="17" ry="5" fill="none" stroke="#f1dfb1" strokeWidth="1" opacity=".7" transform={`rotate(-12 ${planetX} ${planetY})`} />
                </g>
              ) : planet.id === 'venus' ? (
                <g><circle cx={planetX} cy={planetY} r={planet.r + 3} fill={accent} opacity=".17" filter="url(#planetGlow)" /><circle cx={planetX} cy={planetY} r={planet.r} fill={fill} /></g>
              ) : (
                <g><circle cx={planetX} cy={planetY} r={planet.r + (extraTen ? 2 : 1)} fill={accent} opacity=".12" filter="url(#planetGlow)" /><circle cx={planetX} cy={planetY} r={planet.r} fill={fill} /></g>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function App() {
  const initial = (() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) } catch { return null }
  })()
  const initialSystemId = initial?.systemId

  const [screen, setScreen] = useState(initial?.screen || 'home')
  const [selected, setSelected] = useState(initial?.selected || null)
  const [name, setName] = useState(initial?.name || '')
  const [answers, setAnswers] = useState(initial?.answers || [])
  const [questionIndex, setQuestionIndex] = useState(initial?.questionIndex || 0)
  const [systemId, setSystemId] = useState('solar')
  const [sound, setSound] = useState(initial?.sound ?? true)
  const [language, setLanguage] = useState(initial?.language || 'UZ')
  const [unlockedIds, setUnlockedIds] = useState([])
  const [previewSystem, setPreviewSystem] = useState(null)
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentMessage, setPaymentMessage] = useState('')

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ screen, selected, name, answers, questionIndex, systemId, sound, language })) } catch { /* Storage may be unavailable in private browsing. */ }
  }, [screen, selected, name, answers, questionIndex, systemId, sound, language])

  useEffect(() => {
    let active = true
    paymentService.getEntitlements().then((ids) => {
      if (!active) return
      setUnlockedIds(ids)
      if (initialSystemId && ids.includes(initialSystemId)) setSystemId(initialSystemId)
    }).catch(() => {
      // Premium access stays locked when the backend cannot be reached.
    })
    return () => { active = false }
  }, [initialSystemId])

  const selectSystem = (id) => {
    const system = systems.find((item) => item.id === id)
    if (!system) return
    if (system.tier === 'free' || unlockedIds.includes(id)) {
      setSystemId(id)
      setPreviewSystem(null)
      setPaymentMessage('')
    } else {
      setPreviewSystem(system)
      setPaymentMessage('')
    }
  }

  const purchaseSystem = async (system) => {
    if (paymentLoading) return
    setPaymentLoading(true)
    setPaymentMessage('')
    try {
      const { invoiceLink } = await paymentService.createStarsInvoice(system.id)
      const telegram = window.Telegram?.WebApp
      if (!invoiceLink || !telegram?.openInvoice) {
        setPaymentMessage('Xarid faqat Telegram Mini App ichida mavjud. Hozircha olam qulflangan.')
        setPaymentLoading(false)
        return
      }
      telegram.openInvoice(invoiceLink, async (status) => {
        if (status !== 'paid') {
          setPaymentLoading(false)
          setPaymentMessage(status === 'cancelled' ? 'To‘lov bekor qilindi. Olam qulflangan.' : 'To‘lov yakunlanmadi. Olam qulflangan.')
          return
        }
        try {
          const verifiedIds = await paymentService.getEntitlements()
          setUnlockedIds(verifiedIds)
          if (verifiedIds.includes(system.id)) {
            setSystemId(system.id)
            setPreviewSystem(null)
            setPaymentMessage('To‘lov serverda tasdiqlandi. Olam ochildi!')
          } else setPaymentMessage('To‘lov qabul qilindi, server tasdig‘i kutilmoqda. Olam hozircha qulflangan.')
        } catch {
          setPaymentMessage('Server tasdig‘ini olish imkoni bo‘lmadi. Olam qulflangan holda qoladi.')
        } finally {
          setPaymentLoading(false)
        }
      })
    } catch (error) {
      setPaymentMessage(error.message || 'To‘lov xizmatiga ulanib bo‘lmadi. Olam qulflangan.')
      setPaymentLoading(false)
    }
  }

  const restart = () => {
    setScreen('home')
    setSelected(null)
    setName('')
    setAnswers([])
    setQuestionIndex(0)
    setSystemId('solar')
  }

  return (
    <div className="app-shell">
      {screen === 'home' && <HomeScreen selected={selected} setSelected={setSelected} onContinue={() => setScreen('name')} systemId={systemId} unlockedIds={unlockedIds} onSelectSystem={selectSystem} onPreviewSystem={(system) => { setPreviewSystem(system); setPaymentMessage('') }} sound={sound} setSound={setSound} language={language} setLanguage={setLanguage} />}
      {screen === 'name' && <NameScreen category={selected} name={name} setName={setName} answers={answers} systemId={systemId} onBack={() => setScreen('home')} onContinue={() => setScreen('questions')} sound={sound} setSound={setSound} language={language} setLanguage={setLanguage} />}
      {screen === 'questions' && <QuestionsScreen category={selected} name={name} answers={answers} setAnswers={setAnswers} systemId={systemId} index={questionIndex} setIndex={setQuestionIndex} onBack={() => setScreen('name')} onFinish={() => setScreen('result')} sound={sound} setSound={setSound} language={language} setLanguage={setLanguage} />}
      {screen === 'result' && <ResultScreen name={name} category={selected} answers={answers} systemId={systemId} onRestart={restart} sound={sound} setSound={setSound} language={language} setLanguage={setLanguage} />}
      <PremiumModal system={previewSystem} onClose={() => setPreviewSystem(null)} onPurchase={purchaseSystem} loading={paymentLoading} message={paymentMessage} />
    </div>
  )
}
