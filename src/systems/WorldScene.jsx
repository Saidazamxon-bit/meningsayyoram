import { Sparkles } from 'lucide-react'
import { systems } from '../data/systems'
import './worlds.css'

const motifs = {
  solar: ['☀', '☿', '♀', '♁', '♂', '♃', '♄', '♅', '♆'],
  galaxy: ['✦', '✧', '✦', '✧', '✦', '✧', '✦', '✧', '✦'],
  ocean: ['◉', '◌', '◉', '◌', '◉', '◌', '◉', '◌', '◉'],
  fantasy: ['✧', '♢', '✦', '♢', '✧', '♢', '✦', '♢', '✧'],
  cyberpunk: ['◇', '╱', '⌁', '◇', '╱', '⌁', '◇', '╱', '⌁'],
  dream: ['☾', '☁', '✧', '☁', '☾', '✧', '☁', '✧', '☁'],
  nature: ['✿', '❋', '❧', '✿', '❋', '❧', '✿', '❋', '❧'],
}

function answerColor(answers, fallback) {
  const palette = ['#7bd9d0', '#b9a2ff', '#62d8ef', '#e5a7ff', '#4fffe1', '#ffc8e6', '#9be28e']
  const seed = answers.filter(Boolean).join('|').split('').reduce((value, char) => value + char.charCodeAt(0), 0)
  return answers.some(Boolean) ? palette[seed % palette.length] : fallback
}

export default function WorldScene({ systemId = 'solar', compact = false, name = '', answers = [] }) {
  const system = systems.find((item) => item.id === systemId) || systems[0]
  return (
    <div
      className={`world-scene world-${system.id} ${compact ? 'world-compact' : ''}`}
      style={{ '--world-accent': answerColor(answers, system.accent) }}
      role="img"
      aria-label={`${name ? `${name} uchun ` : ''}${system.name} vizual olami`}
    >
      <div className="world-haze" />
      <div className="world-core"><span /></div>
      <div className="world-orbit world-orbit-a" /><div className="world-orbit world-orbit-b" />
      <div className="world-landscape"><i /><i /><i /></div>
      {motifs[system.id].map((motif, index) => <i className={`world-motif motif-${index + 1}`} key={`${motif}-${index}`}>{motif}</i>)}
      <div className="world-label"><Sparkles size={12} /> {system.name}</div>
    </div>
  )
}
