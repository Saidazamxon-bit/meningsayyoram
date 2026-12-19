import { useEffect, useState } from 'react'
import { BriefcaseBusiness, GraduationCap, Heart, Home, Trophy, Users, Volume2, VolumeX, Sparkles } from 'lucide-react'

export const iconMap = { handshake: Users, heart: Heart, home: Home, briefcase: BriefcaseBusiness, graduation: GraduationCap, trophy: Trophy }

export function BrandMark({ size = 30 }) {
  return <span className="brand-orb" style={{ width: size, height: size }} aria-hidden="true"><i /></span>
}

export function SoundToggle({ sound, setSound }) {
  return (
    <button type="button" className="icon-button" onClick={() => setSound((value) => !value)} aria-label={sound ? 'Ovozni o‘chirish' : 'Ovozni yoqish'} aria-pressed={sound}>
      {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  )
}

function timeLeft() {
  const now = new Date()
  const next = new Date(now.getFullYear() + 1, 0, 1)
  const diff = Math.max(0, next.getTime() - now.getTime())
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    year: next.getFullYear(),
  }
}

export function Countdown() {
  const [time, setTime] = useState(timeLeft)
  useEffect(() => {
    const timer = setInterval(() => setTime(timeLeft()), 1000)
    return () => clearInterval(timer)
  }, [])
  const pad = (n) => String(n).padStart(2, '0')
  return (
    <div className="countdown" aria-label={`${time.year}-yilgacha ${time.days} kun ${time.hours} soat qoldi`}>
      <span className="countdown-label"><Sparkles size={12} /> {time.year}-yilgacha</span>
      <div className="countdown-cells">
        <span><b>{time.days}</b><small>kun</small></span>
        <span><b>{pad(time.hours)}</b><small>soat</small></span>
        <span><b>{pad(time.minutes)}</b><small>daq</small></span>
        <span><b className="tick">{pad(time.seconds)}</b><small>son</small></span>
      </div>
    </div>
  )
}
