import { Check, ChevronRight, Rocket, Sparkles, MousePointerClick, ListChecks, Orbit } from 'lucide-react'
import { categories } from '../data'
import { systems } from '../data/systems'
import SpaceView from '../three/SpaceView'
import { SystemSelector } from '../components/SystemSelector'
import { BrandMark, Countdown, SoundToggle, iconMap } from '../components/common'

export default function HomeScreen({ selected, onSelectCategory, onContinue, systemId, unlockedIds, onSelectSystem, onPreviewSystem, sound, setSound }) {
  const system = systems.find((item) => item.id === systemId) || systems[0]
  return (
    <main className="screen home">
      <header className="topbar">
        <div className="brand"><BrandMark /><span><strong>Mening Sayyoram</strong><small>Shaxsiy olamlar</small></span></div>
        <SoundToggle sound={sound} setSound={setSound} />
      </header>

      <section className="hero">
        <div className="stage hero-stage">
          <SpaceView mode="solar" cameraPreset="hero" labels revealed={8} belt moon quality="high" label="Quyosh tizimining jonli 3D ko‘rinishi" />
        </div>
        <div className="hero-copy">
          <span className="eyebrow"><Sparkles size={12} /> Yangi yil sovg‘asi</span>
          <h1>Yaqiningiz uchun <span className="gradient-text">butun bir olam</span> yarating</h1>
          <p>10 ta savolga javob bering — har bir javob sayyoraga aylanib, uning shaxsiy koinotini yaratadi.</p>
          <Countdown />
        </div>
      </section>

      <section className="block" aria-labelledby="who-title">
        <div className="block-head">
          <span className="step-index">01</span>
          <div><h2 id="who-title">Kim uchun yaratamiz?</h2><p>Yaqiningiz kimligini tanlang</p></div>
        </div>
        <div className="category-grid">
          {categories.map((category) => {
            const Icon = iconMap[category.icon]
            const active = selected?.id === category.id
            return (
              <button
                type="button"
                key={category.id}
                className={`category-card ${active ? 'is-active' : ''}`}
                style={{ '--accent': category.color }}
                onClick={() => onSelectCategory(category)}
                aria-pressed={active}
              >
                <span className="category-icon"><Icon size={20} strokeWidth={2.2} /></span>
                <span className="category-copy"><strong>{category.title}</strong><small>{category.description}</small></span>
                <span className="category-check">{active && <Check size={12} strokeWidth={3.2} />}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="block" aria-labelledby="world-title">
        <div className="block-head">
          <span className="step-index">02</span>
          <div><h2 id="world-title">Olamni tanlang</h2><p>Bepul Quyosh tizimi yoki premium olamlar</p></div>
        </div>
        <SystemSelector selectedId={systemId} unlockedIds={unlockedIds} onSelect={onSelectSystem} onPreview={onPreviewSystem} />
      </section>

      <section className="block how" aria-labelledby="how-title">
        <h2 id="how-title" className="sr-only">Qanday ishlaydi</h2>
        <div className="how-grid">
          <article><MousePointerClick size={18} /><strong>Tanlang</strong><small>Inson va olam turini belgilang</small></article>
          <article><ListChecks size={18} /><strong>Javob bering</strong><small>Har javob — yangi sayyora</small></article>
          <article><Orbit size={18} /><strong>Ulashing</strong><small>3D olamni sovg‘a qiling</small></article>
        </div>
      </section>

      <footer className="footer">Mening Sayyoram · Har bir javob — yangi yulduz ✦</footer>

      <div className="dock">
        <div className="dock-inner">
          <div className="dock-summary">
            <small>{selected ? 'Tayyor' : 'Avval tanlang'}</small>
            <strong>{selected ? `${selected.title} · ${system.name}` : 'Kim uchun yaratamiz?'}</strong>
          </div>
          <button type="button" className="btn btn-primary" disabled={!selected} onClick={onContinue}>
            <Rocket size={18} /> Boshlash <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </main>
  )
}
