import { Check, ChevronRight, Sprout, Sparkles, MousePointerClick, ListChecks, TreeDeciduous } from 'lucide-react'
import { getCategories, localizeCategory } from '../data'
import { useLang, LangToggle } from '../i18n'
import { systems, systemText } from '../data/systems'
import Emoji from '../components/Emoji'
import TreeView from '../three/TreeView'
import { SystemSelector } from '../components/SystemSelector'
import { BrandMark, Countdown, SoundToggle, iconMap } from '../components/common'

export default function HomeScreen({ selected, onSelectCategory, onContinue, systemId, unlockedIds, inviteCount, onSelectSystem, onPreviewSystem, sound, setSound }) {
  const { lang, t } = useLang()
  const categories = getCategories(lang)
  const selectedLocal = localizeCategory(selected, lang)
  const system = systems.find((item) => item.id === systemId) || systems[0]
  return (
    <main className="screen home">
      <header className="topbar">
        <div className="brand"><BrandMark /><span><strong>Mening Daraxtim</strong><small>{t('brandTag')}</small></span></div>
        <div className="topbar-actions"><LangToggle /><SoundToggle sound={sound} setSound={setSound} /></div>
      </header>

      <section className="hero">
        <div className="stage hero-stage">
          <TreeView systemId="classic" revealed={10} quality="high" label={t('heroLabel')} />
        </div>
        <div className="hero-copy">
          <span className="eyebrow"><Sparkles size={12} /> {t('heroEyebrow')}</span>
          <h1>{t('heroTitleA')}<span className="gradient-text">{t('heroTitleB')}</span>{t('heroTitleC')}</h1>
          <p>{t('heroLead')}</p>
        </div>
      </section>

      <section className={`block who-block ${selected ? '' : 'is-waiting'}`} aria-labelledby="who-title">
        <div className="block-head">
          <span className="step-index">01</span>
          <div><h2 id="who-title">{t('whoTitle')}</h2><p><Emoji>{t('whoLead')}</Emoji></p></div>
        </div>
        <div className="category-grid">
          {categories.map((category, n) => {
            const Icon = iconMap[category.icon]
            const active = selected?.id === category.id
            return (
              <button
                type="button"
                key={category.id}
                className={`category-card ${active ? 'is-active' : ''}`}
                style={{ '--accent': category.color, '--n': n }}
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
          <div><h2 id="world-title">{t('worldTitle')}</h2><p>{t('worldLead')}</p></div>
        </div>
        <SystemSelector selectedId={systemId} unlockedIds={unlockedIds} inviteCount={inviteCount} onSelect={onSelectSystem} onPreview={onPreviewSystem} />
      </section>

      <section className="block">
        <Countdown />
      </section>

      <section className="block how" aria-labelledby="how-title">
        <h2 id="how-title" className="sr-only">{t('howTitle')}</h2>
        <div className="how-grid">
          <article><MousePointerClick size={18} /><strong>{t('how1')}</strong><small>{t('how1s')}</small></article>
          <article><ListChecks size={18} /><strong>{t('how2')}</strong><small>{t('how2s')}</small></article>
          <article><TreeDeciduous size={18} /><strong>{t('how3')}</strong><small>{t('how3s')}</small></article>
        </div>
      </section>

      <footer className="footer"><Emoji>{t('footer')}</Emoji></footer>

      <div className="dock">
        <div className="dock-inner">
          <div className="dock-summary">
            <small>{selected ? t('ready') : t('chooseFirst')}</small>
            <strong>{selected ? `${selectedLocal.title} · ${systemText(system, lang).name}` : t('whoTitle')}</strong>
          </div>
          <button type="button" className="btn btn-primary" disabled={!selected} onClick={onContinue}>
            <Sprout size={18} /> {t('start')} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </main>
  )
}
