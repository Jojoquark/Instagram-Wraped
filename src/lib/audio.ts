/**
 * Generative soundtrack + sound effects, synthesized live with the Web Audio API.
 * No audio files: nothing to license, nothing to download, works offline.
 *
 * Music: a 16-step sequencer (kick, clap, hats, bass, pad, pluck arp with delay) whose
 * arrangement follows the "mood" of the current slide. Mood changes land on the next bar.
 */
export type Mood = 'intro' | 'groove' | 'chill' | 'hype' | 'outro'

const BPM = 112
const STEP = 60 / BPM / 4
const LOOKAHEAD = 0.12

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12)

/** Chord tones (MIDI) and bass roots per bar; 4-bar progressions */
const PROG: Record<'pop' | 'dream', { chord: number[]; root: number }[]> = {
  // Am – F – C – G
  pop: [
    { chord: [57, 60, 64, 69], root: 45 },
    { chord: [57, 60, 65, 69], root: 41 },
    { chord: [55, 60, 64, 67], root: 48 },
    { chord: [55, 59, 62, 67], root: 43 },
  ],
  // Fmaj7 – Em7 – Dm7 – Cmaj7
  dream: [
    { chord: [57, 60, 64, 65], root: 41 },
    { chord: [55, 59, 62, 64], root: 40 },
    { chord: [53, 57, 60, 62], root: 38 },
    { chord: [55, 59, 60, 64], root: 36 },
  ],
}

interface Arrangement {
  prog: keyof typeof PROG
  kick: number[]
  clap: number[]
  hat: number[]
  openHat: number[]
  bass: number[]
  arp: number[]
  pad: boolean
  cutoff: number
}

const ALL8 = [0, 2, 4, 6, 8, 10, 12, 14]
const ARR: Record<Mood, Arrangement> = {
  intro: { prog: 'pop', kick: [], clap: [], hat: [], openHat: [], bass: [0, 8], arp: ALL8, pad: true, cutoff: 900 },
  groove: { prog: 'pop', kick: [0, 6, 8], clap: [4, 12], hat: ALL8, openHat: [14], bass: [0, 3, 8, 11, 14], arp: [0, 3, 6, 8, 11, 14], pad: true, cutoff: 1500 },
  chill: { prog: 'dream', kick: [0, 10], clap: [8], hat: [2, 6, 10, 14], openHat: [], bass: [0, 10], arp: [0, 4, 7, 10, 12], pad: true, cutoff: 1100 },
  hype: { prog: 'pop', kick: [0, 4, 8, 12], clap: [4, 12], hat: [2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15], openHat: [2, 6, 10, 14], bass: [0, 2, 3, 6, 8, 10, 11, 14], arp: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], pad: true, cutoff: 2600 },
  outro: { prog: 'dream', kick: [], clap: [], hat: [], openHat: [], bass: [0], arp: [0, 4, 8, 12], pad: true, cutoff: 800 },
}

class SoundEngine {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private music!: GainNode
  private sfx!: GainNode
  private delay!: DelayNode
  private noise!: AudioBuffer
  private timer: number | null = null
  private step = 0
  private bar = 0
  private nextTime = 0
  private mood: Mood = 'intro'
  private pending: Mood | null = null
  private playing = false
  muted = false
  private listeners = new Set<() => void>()

  /** Must be called from (or after) a user gesture. Safe to call repeatedly. */
  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    const ctx = new AC()
    this.ctx = ctx
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.ratio.value = 4
    comp.connect(ctx.destination)
    this.master = ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 0.9
    this.master.connect(comp)
    this.music = ctx.createGain()
    this.music.gain.value = 0
    this.music.connect(this.master)
    this.sfx = ctx.createGain()
    this.sfx.gain.value = 0.55
    this.sfx.connect(this.master)
    // dotted-eighth delay for plucks
    this.delay = ctx.createDelay(1)
    this.delay.delayTime.value = STEP * 3
    const fb = ctx.createGain()
    fb.gain.value = 0.32
    const dl = ctx.createBiquadFilter()
    dl.type = 'lowpass'
    dl.frequency.value = 2400
    this.delay.connect(dl).connect(fb).connect(this.delay)
    const wet = ctx.createGain()
    wet.gain.value = 0.35
    dl.connect(wet).connect(this.music)
    // white noise buffer for drums and whooshes
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const ch = this.noise.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1
    return ctx
  }

  subscribe(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }

  setMuted(m: boolean) {
    this.muted = m
    try { localStorage.setItem('iw-sound', m ? 'off' : 'on') } catch { /* private mode */ }
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.08)
    if (!m) this.unlock()
    this.listeners.forEach((f) => f())
  }

  /** resume the context after a gesture (iOS/Chrome autoplay rules) */
  unlock() {
    const ctx = this.ensure()
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {})
  }

  start(mood: Mood) {
    const ctx = this.ensure()
    if (!ctx) return
    this.unlock()
    this.mood = mood
    this.pending = null
    if (this.playing) return
    this.playing = true
    this.step = 0
    this.bar = 0
    this.nextTime = ctx.currentTime + 0.08
    this.music.gain.cancelScheduledValues(ctx.currentTime)
    this.music.gain.setTargetAtTime(0.42, ctx.currentTime, 0.5)
    this.timer = window.setInterval(() => this.schedule(), 25)
  }

  setMood(m: Mood) { if (m !== this.mood) this.pending = m }

  /** quieter + darker while paused / share sheet open */
  duck(on: boolean) {
    if (!this.ctx || !this.playing) return
    this.music.gain.setTargetAtTime(on ? 0.12 : 0.42, this.ctx.currentTime, 0.25)
  }

  stop() {
    if (!this.ctx || !this.playing) return
    this.playing = false
    this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3)
    const t = this.timer
    this.timer = null
    window.setTimeout(() => { if (t) clearInterval(t) }, 1500)
  }

  private schedule() {
    const ctx = this.ctx!
    if (!this.playing) return
    // tab was in the background: skip ahead instead of bursting
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.05
    while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
      if (this.step === 0 && this.pending) { this.mood = this.pending; this.pending = null }
      this.playStep(this.step, this.nextTime)
      this.nextTime += STEP
      this.step = (this.step + 1) % 16
      if (this.step === 0) this.bar = (this.bar + 1) % 4
    }
  }

  private playStep(s: number, t: number) {
    const a = ARR[this.mood]
    const bar = PROG[a.prog][this.bar]
    if (s === 0 && a.pad) this.pad(bar.chord, t, STEP * 16, a.cutoff)
    if (a.kick.includes(s)) this.kick(t)
    if (a.clap.includes(s)) this.clap(t)
    if (a.hat.includes(s)) this.hat(t, 0.035, s % 4 === 2 ? 0.16 : 0.09)
    if (a.openHat.includes(s)) this.hat(t, 0.16, 0.07)
    if (a.bass.includes(s)) this.bass(mtof(bar.root), t, s % 8 === 0 ? 0.42 : 0.3)
    if (a.arp.includes(s)) {
      const notes = [...bar.chord, bar.chord[1] + 12]
      this.pluck(mtof(notes[(s + this.bar * 3) % notes.length] + 12), t, this.mood === 'hype' ? 0.07 : 0.1)
    }
  }

  // ---------------- instruments ----------------
  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + a)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d)
  }

  private kick(t: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(150, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13)
    this.env(g, t, 0.004, 0.95, 0.32)
    o.connect(g).connect(this.music)
    o.start(t)
    o.stop(t + 0.4)
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, q: number, peak: number, d: number, out: AudioNode) {
    const ctx = this.ctx!
    const n = ctx.createBufferSource()
    n.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    const g = ctx.createGain()
    this.env(g, t, 0.002, peak, d)
    n.connect(f).connect(g).connect(out)
    n.start(t, Math.random() * 0.5)
    n.stop(t + d + 0.05)
  }

  private clap(t: number) {
    for (const off of [0, 0.012, 0.024]) this.noiseHit(t + off, 'bandpass', 1400, 1.2, 0.5, 0.13, this.music)
  }

  private hat(t: number, d: number, peak: number) { this.noiseHit(t, 'highpass', 7500, 0.7, peak, d, this.music) }

  private bass(f: number, t: number, peak: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = f
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(700, t)
    lp.frequency.exponentialRampToValueAtTime(180, t + 0.25)
    const g = ctx.createGain()
    this.env(g, t, 0.006, peak, 0.3)
    o.connect(lp).connect(g).connect(this.music)
    o.start(t)
    o.stop(t + 0.4)
  }

  private pad(chord: number[], t: number, len: number, cutoff: number) {
    const ctx = this.ctx!
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = cutoff
    lp.Q.value = 0.6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.6)
    g.gain.setValueAtTime(0.06, t + len - 0.4)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.3)
    lp.connect(g).connect(this.music)
    for (const m of chord) for (const det of [-7, 7]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = mtof(m)
      o.detune.value = det
      o.connect(lp)
      o.start(t)
      o.stop(t + len + 0.4)
    }
  }

  private pluck(f: number, t: number, peak: number, out?: AudioNode) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.value = f
    const g = ctx.createGain()
    this.env(g, t, 0.004, peak, 0.28)
    o.connect(g)
    g.connect(out ?? this.music)
    if (!out) g.connect(this.delay)
    o.start(t)
    o.stop(t + 0.35)
  }

  // ---------------- sound effects ----------------
  private ready() {
    if (this.muted) return null
    const ctx = this.ensure()
    return ctx && ctx.state === 'running' ? ctx : null
  }

  /** soft filtered-noise sweep for slide changes */
  whoosh(dir: 1 | -1 = 1) {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    const n = ctx.createBufferSource()
    n.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 1.4
    f.frequency.setValueAtTime(dir > 0 ? 500 : 3500, t)
    f.frequency.exponentialRampToValueAtTime(dir > 0 ? 3500 : 500, t + 0.32)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.1)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
    n.connect(f).connect(g).connect(this.sfx)
    n.start(t)
    n.stop(t + 0.45)
  }

  /** bright two-note "ding" when the big number lands */
  reveal() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    this.pluck(mtof(81), t, 0.22, this.sfx)
    this.pluck(mtof(88), t + 0.07, 0.18, this.sfx)
  }

  /** tiny click for pause/resume and buttons */
  click() {
    const ctx = this.ready()
    if (!ctx) return
    this.noiseHit(ctx.currentTime, 'highpass', 3000, 0.8, 0.25, 0.03, this.sfx)
  }

  /** rising arpeggio for the finale / successful export */
  finale() {
    const ctx = this.ready()
    if (!ctx) return
    const t = ctx.currentTime
    ;[69, 72, 76, 81, 84].forEach((m, i) => this.pluck(mtof(m), t + i * 0.07, 0.2, this.sfx))
  }
}

export const sound = new SoundEngine()
try { sound.muted = localStorage.getItem('iw-sound') === 'off' } catch { /* private mode */ }

/** Mood per slide id; anything not listed follows the slide's tone. */
export function moodFor(id: string, tone: 'light' | 'dark'): Mood {
  if (id === 'intro') return 'intro'
  if (id === 'outro' || id === 'card') return 'outro'
  if (['creators', 'music', 'emoji', 'awards', 'flags', 'reelcount', 'comments'].includes(id)) return 'hype'
  if (['clock', 'streak', 'marathon', 'stories', 'followers', 'spouse'].includes(id)) return 'chill'
  return tone === 'dark' ? 'chill' : 'groove'
}
