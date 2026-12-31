/** Lightweight Web Audio synthesizer for dry-erase marker sounds */

let ctx: AudioContext | null = null
let noiseBuffer: AudioBuffer | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    ctx = new AudioCtx()
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  return ctx
}

function getNoiseBuffer(ac: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer
  const length = ac.sampleRate * 1.2
  const buf = ac.createBuffer(1, length, ac.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  noiseBuffer = buf
  return buf
}

/** Soft felt-tip tap + smooth dry-erase slide/squeak */
export function playSlipSound(power: number) {
  const ac = getCtx()
  if (!ac) return
  const now = ac.currentTime
  const dur = 0.24 + power * 0.28

  // Filtered noise for dry-erase glide on glossy board
  const src = ac.createBufferSource()
  src.buffer = getNoiseBuffer(ac)

  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1600 + power * 700, now)
  filter.frequency.exponentialRampToValueAtTime(750, now + dur)
  filter.Q.value = 3.2

  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.08 + power * 0.05, now + 0.025)
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(ac.destination)
  src.start(now)
  src.stop(now + dur + 0.02)

  // Subtle marker squeak harmonic on stronger slips
  if (power > 0.35 && Math.random() > 0.3) {
    const osc = ac.createOscillator()
    const oscGain = ac.createGain()
    osc.type = 'sine'
    const base = 1400 + Math.random() * 450
    osc.frequency.setValueAtTime(base, now + 0.03)
    osc.frequency.exponentialRampToValueAtTime(base * (0.85 + Math.random() * 0.25), now + 0.16)
    oscGain.gain.setValueAtTime(0.001, now + 0.03)
    oscGain.gain.linearRampToValueAtTime(0.018, now + 0.06)
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(oscGain)
    oscGain.connect(ac.destination)
    osc.start(now + 0.03)
    osc.stop(now + 0.2)
  }
}

/** Plastic frame bounce clack */
export function playBounceSound() {
  const ac = getCtx()
  if (!ac) return
  const now = ac.currentTime
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(280, now)
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.07)
  gain.gain.setValueAtTime(0.11, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
  osc.connect(gain)
  gain.connect(ac.destination)
  osc.start(now)
  osc.stop(now + 0.09)
}

/** Dramatic collision bonk */
export function playCrashSound() {
  const ac = getCtx()
  if (!ac) return
  const now = ac.currentTime

  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(210, now)
  osc.frequency.exponentialRampToValueAtTime(58, now + 0.24)
  gain.gain.setValueAtTime(0.12, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26)

  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 600

  osc.connect(lp)
  lp.connect(gain)
  gain.connect(ac.destination)
  osc.start(now)
  osc.stop(now + 0.28)
}

/** Soft felt eraser whoosh */
export function playEraseSound() {
  const ac = getCtx()
  if (!ac) return
  const now = ac.currentTime
  const src = ac.createBufferSource()
  src.buffer = getNoiseBuffer(ac)

  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(900, now)
  filter.frequency.linearRampToValueAtTime(1500, now + 0.14)
  filter.frequency.linearRampToValueAtTime(500, now + 0.34)

  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.08, now + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(ac.destination)
  src.start(now)
  src.stop(now + 0.38)
}
