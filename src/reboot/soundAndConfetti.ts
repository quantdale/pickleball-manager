let sharedAudioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx()
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume()
  }
  return sharedAudioCtx
}

export function playPaddlePop(enabled: boolean, pitchMultiplier = 1): void {
  if (!enabled) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(520 * pitchMultiplier, now)
  osc.frequency.exponentialRampToValueAtTime(170 * pitchMultiplier, now + 0.085)

  gain.gain.setValueAtTime(0.28, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 0.1)
}

export function playWhistle(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(2480, now)
  osc.frequency.linearRampToValueAtTime(2680, now + 0.12)
  osc.frequency.linearRampToValueAtTime(2380, now + 0.34)

  lfo.type = 'sine'
  lfo.frequency.setValueAtTime(34, now)
  lfoGain.gain.setValueAtTime(85, now)

  lfo.connect(lfoGain)
  lfoGain.connect(osc.frequency)

  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.16, now + 0.03)
  gain.gain.setValueAtTime(0.14, now + 0.28)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  lfo.start(now)
  osc.stop(now + 0.4)
  lfo.stop(now + 0.4)
}

export function playFanfare(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.08
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = idx === notes.length - 1 ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(freq, start)

    gain.gain.setValueAtTime(0.001, start)
    gain.gain.linearRampToValueAtTime(0.19, start + 0.025)
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      start + (idx === notes.length - 1 ? 0.55 : 0.24),
    )

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(start)
    osc.stop(start + 0.6)
  })
}

export function playShuffleChime(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const notes = [440, 554.37, 659.25, 880]

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.055
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)

    gain.gain.setValueAtTime(0.14, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 0.15)
  })
}

export function playMascotBoop(enabled: boolean): void {
  if (!enabled) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(360, now)
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.09)
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.16)

  gain.gain.setValueAtTime(0.2, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 0.19)
}

const CONFETTI_COLORS = [
  '#C8F135',
  '#FF6B4A',
  '#00B8A9',
  '#FFD166',
  '#FF4D8D',
  '#4CC9F0',
  '#FFFFFF',
]

export function launchConfetti(options?: {
  count?: number
  originX?: number
  originY?: number
}): void {
  if (typeof document === 'undefined') return

  const count = options?.count ?? 72
  const originX = options?.originX ?? window.innerWidth * 0.5
  const originY = options?.originY ?? window.innerHeight * 0.38

  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.inset = '0'
  container.style.pointerEvents = 'none'
  container.style.zIndex = '9999'
  container.style.overflow = 'hidden'
  document.body.appendChild(container)

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span')
    const size = 7 + Math.random() * 9
    const isCircle = Math.random() > 0.55
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length]

    piece.style.position = 'fixed'
    piece.style.left = `${originX}px`
    piece.style.top = `${originY}px`
    piece.style.width = `${size}px`
    piece.style.height = isCircle ? `${size}px` : `${size * 0.55}px`
    piece.style.borderRadius = isCircle ? '999px' : '3px'
    piece.style.background = color
    piece.style.boxShadow = '0 2px 6px rgba(0,0,0,0.16)'
    container.appendChild(piece)

    const angle = (Math.random() * Math.PI * 2)
    const velocity = 140 + Math.random() * 340
    const dx = Math.cos(angle) * velocity
    const dy = Math.sin(angle) * velocity - 170
    const fallY = dy + 420 + Math.random() * 260
    const spin = (Math.random() - 0.5) * 760
    const duration = 1100 + Math.random() * 850

    piece.animate(
      [
        {
          transform: 'translate(-50%, -50%) scale(0.4) rotate(0deg)',
          opacity: 1,
        },
        {
          transform: `translate(calc(-50% + ${dx * 0.65}px), calc(-50% + ${dy * 0.6}px)) scale(1.1) rotate(${spin * 0.5}deg)`,
          opacity: 1,
          offset: 0.35,
        },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${fallY}px)) scale(0.75) rotate(${spin}deg)`,
          opacity: 0,
        },
      ],
      {
        duration,
        easing: 'cubic-bezier(0.18, 0.72, 0.24, 1)',
        fill: 'forwards',
      },
    )
  }

  window.setTimeout(() => {
    container.remove()
  }, 2100)
}
