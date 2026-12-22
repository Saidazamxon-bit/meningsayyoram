// Tiny synthesized sound kit (no audio files): soft taps, sparkles and a
// gentle "planet born" chord. Respects the in-app sound toggle.
let context = null
let enabled = true

function audio() {
  if (!enabled) return null
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return null
    context = new AudioContext()
  }
  if (context.state === 'suspended') context.resume()
  return context
}

function tone(frequency, { start = 0, duration = 0.25, type = 'sine', volume = 0.08, glide } = {}) {
  const ctx = audio()
  if (!ctx) return
  const at = ctx.currentTime + start
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, at)
  if (glide) oscillator.frequency.exponentialRampToValueAtTime(glide, at + duration)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  oscillator.connect(gain).connect(ctx.destination)
  oscillator.start(at)
  oscillator.stop(at + duration + 0.05)
}

function haptic(kind = 'light') {
  try {
    const webApp = window.Telegram?.WebApp
    if (webApp?.HapticFeedback) {
      if (kind === 'success' || kind === 'error') webApp.HapticFeedback.notificationOccurred(kind)
      else webApp.HapticFeedback.impactOccurred(kind)
    } else if (navigator.vibrate) navigator.vibrate(kind === 'success' ? [12, 40, 18] : 8)
  } catch { /* haptics are optional */ }
}

export const sound = {
  setEnabled(value) { enabled = value },
  tap() { tone(660, { duration: 0.09, volume: 0.04, type: 'triangle' }); haptic('light') },
  select() { tone(740, { duration: 0.12, volume: 0.05 }); tone(1110, { start: 0.06, duration: 0.18, volume: 0.035 }); haptic('light') },
  planet() {
    tone(392, { duration: 0.5, volume: 0.05, glide: 784 })
    tone(1174, { start: 0.12, duration: 0.45, volume: 0.025 })
    haptic('medium')
  },
  wrong() { tone(233, { duration: 0.22, volume: 0.05, type: 'triangle', glide: 165 }); haptic('error') },
  finale() {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { start: i * 0.12, duration: 1.4, volume: 0.045 }))
    tone(130.8, { duration: 2.2, volume: 0.05, type: 'triangle' })
    haptic('success')
  },
}
