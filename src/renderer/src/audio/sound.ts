class SoundManager {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private reverbSend: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  public enabled = true

  private ensureGraph(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null

      const ctx = new AudioCtx()

      // Soft dynamics + gentle high-frequency rolloff for warm acoustic lounge feel
      const lowpass = ctx.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.value = 9200
      lowpass.Q.value = 0.5

      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -16
      compressor.knee.value = 18
      compressor.ratio.value = 3
      compressor.attack.value = 0.004
      compressor.release.value = 0.16

      const master = ctx.createGain()
      master.gain.value = 0.85

      master.connect(lowpass)
      lowpass.connect(compressor)
      compressor.connect(ctx.destination)

      // Short subtle carpeted VIP lounge room impulse (~0.24s)
      const reverb = ctx.createConvolver()
      const irLen = Math.floor(ctx.sampleRate * 0.24)
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const channel = ir.getChannelData(ch)
        for (let i = 0; i < irLen; i++) {
          const decay = Math.pow(1 - i / irLen, 3.2)
          channel[i] = (Math.random() * 2 - 1) * decay * 0.45
        }
      }
      reverb.buffer = ir

      const reverbSend = ctx.createGain()
      reverbSend.gain.value = 0.18
      reverbSend.connect(reverb)
      reverb.connect(lowpass)

      // Pre-build reusable 0.5s white noise buffer
      const noiseLen = Math.floor(ctx.sampleRate * 0.5)
      const noise = ctx.createBuffer(1, noiseLen, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < noiseLen; i++) {
        data[i] = Math.random() * 2 - 1
      }

      this.ctx = ctx
      this.masterGain = master
      this.reverbSend = reverbSend
      this.noiseBuffer = noise
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }

    return this.ctx
  }

  private route(node: AudioNode, wetAmount = 0.18): void {
    if (!this.masterGain) return
    node.connect(this.masterGain)
    if (wetAmount > 0 && this.reverbSend && this.ctx) {
      const send = this.ctx.createGain()
      send.gain.value = wetAmount
      node.connect(send)
      send.connect(this.reverbSend)
    }
  }

  /**
   * Realistic clay/ceramic casino chip clink (Paulson-style double transient).
   */
  public playChip(offsetSec = 0, intensity = 1): void {
    const ctx = this.ensureGraph()
    if (!ctx || !this.noiseBuffer) return

    const baseTime = ctx.currentTime + offsetSec
    const pitchJitter = 0.965 + Math.random() * 0.07

    const triggerTransient = (at: number, amp: number, brightScale: number): void => {
      // Short woody-ceramic modal resonances
      const modes = [
        { freq: 2420 * pitchJitter * brightScale, q: 16, gain: 0.075 * amp, decay: 0.028 },
        { freq: 4380 * pitchJitter * brightScale, q: 22, gain: 0.055 * amp, decay: 0.022 },
        { freq: 6820 * pitchJitter * brightScale, q: 18, gain: 0.03 * amp, decay: 0.015 }
      ]

      for (const m of modes) {
        const src = ctx.createBufferSource()
        src.buffer = this.noiseBuffer

        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(m.freq, at)
        bp.Q.setValueAtTime(m.q, at)

        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0.0001, at)
        gain.gain.linearRampToValueAtTime(m.gain, at + 0.0015)
        gain.gain.exponentialRampToValueAtTime(0.0001, at + m.decay)

        src.connect(bp)
        bp.connect(gain)
        this.route(gain, 0.22)

        src.start(at, Math.random() * 0.2, m.decay + 0.01)
      }

      // Subtle low clay body knock
      const body = ctx.createOscillator()
      const bodyGain = ctx.createGain()
      body.type = 'sine'
      body.frequency.setValueAtTime(620 * pitchJitter, at)
      body.frequency.exponentialRampToValueAtTime(340 * pitchJitter, at + 0.018)
      bodyGain.gain.setValueAtTime(0.038 * amp, at)
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.022)
      body.connect(bodyGain)
      this.route(bodyGain, 0.1)
      body.start(at)
      body.stop(at + 0.025)
    }

    // Primary impact + realistic micro-settle click 16ms later
    triggerTransient(baseTime, 0.95 * intensity, 1.0)
    triggerTransient(baseTime + 0.016, 0.42 * intensity, 1.06)
  }

  /**
   * Staggered clay chip cascade for payouts, double down, or all-in.
   */
  public playChipCascade(count = 4, startOffsetSec = 0): void {
    const safeCount = Math.min(Math.max(count, 2), 6)
    for (let i = 0; i < safeCount; i++) {
      this.playChip(startOffsetSec + i * 0.044, 0.72 + (i / safeCount) * 0.22)
    }
  }

  /**
   * Crisp linen playing card sliding from shoe onto felt.
   */
  public playCard(offsetSec = 0): void {
    const ctx = this.ensureGraph()
    if (!ctx || !this.noiseBuffer) return

    const now = ctx.currentTime + offsetSec
    const jitter = 0.93 + Math.random() * 0.14

    // Felt-card friction swoosh
    const slide = ctx.createBufferSource()
    slide.buffer = this.noiseBuffer

    const slideFilter = ctx.createBiquadFilter()
    slideFilter.type = 'bandpass'
    slideFilter.frequency.setValueAtTime(920 * jitter, now)
    slideFilter.frequency.exponentialRampToValueAtTime(2200 * jitter, now + 0.052)
    slideFilter.Q.setValueAtTime(1.3, now)

    const slideGain = ctx.createGain()
    slideGain.gain.setValueAtTime(0.0001, now)
    slideGain.gain.linearRampToValueAtTime(0.11, now + 0.012)
    slideGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062)

    slide.connect(slideFilter)
    slideFilter.connect(slideGain)
    this.route(slideGain, 0.15)
    slide.start(now, Math.random() * 0.25, 0.07)

    // Subtle crisp paper landing snap
    const snap = ctx.createBufferSource()
    snap.buffer = this.noiseBuffer

    const snapFilter = ctx.createBiquadFilter()
    snapFilter.type = 'highpass'
    snapFilter.frequency.setValueAtTime(2600 * jitter, now + 0.028)

    const snapGain = ctx.createGain()
    snapGain.gain.setValueAtTime(0.0001, now + 0.028)
    snapGain.gain.linearRampToValueAtTime(0.055, now + 0.031)
    snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048)

    snap.connect(snapFilter)
    snapFilter.connect(snapGain)
    this.route(snapGain, 0.12)
    snap.start(now + 0.028, Math.random() * 0.25, 0.03)
  }

  /**
   * Subtle crisp wrist-flick when dealer reveals hole card.
   */
  public playFlip(): void {
    const ctx = this.ensureGraph()
    if (!ctx || !this.noiseBuffer) return

    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1600, now)
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.038)
    bp.Q.setValueAtTime(2.0, now)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.095, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.052)

    src.connect(bp)
    bp.connect(gain)
    this.route(gain, 0.2)
    src.start(now, Math.random() * 0.2, 0.06)
  }

  /**
   * Soft acoustic riffle cascade when the shoe reshuffles.
   */
  public playShuffle(): void {
    const ctx = this.ensureGraph()
    if (!ctx || !this.noiseBuffer) return

    const count = 8
    for (let i = 0; i < count; i++) {
      const at = ctx.currentTime + i * 0.032 + Math.random() * 0.006
      const src = ctx.createBufferSource()
      src.buffer = this.noiseBuffer

      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(1500 + i * 110, at)
      bp.Q.setValueAtTime(2.2, at)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.linearRampToValueAtTime(0.055, at + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.026)

      src.connect(bp)
      bp.connect(gain)
      this.route(gain, 0.16)
      src.start(at, Math.random() * 0.3, 0.035)
    }
  }

  /**
   * Warm velvet Rhodes-style electric piano note helper.
   */
  private playVelvetNote(freq: number, startAt: number, duration: number, volume: number): void {
    const ctx = this.ctx
    if (!ctx) return

    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    osc1.type = 'sine'
    osc2.type = 'triangle'
    osc1.frequency.setValueAtTime(freq, startAt)
    osc2.frequency.setValueAtTime(freq * 2, startAt)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(Math.min(freq * 4.2, 2600), startAt)
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 420), startAt + duration)

    const harmGain = ctx.createGain()
    harmGain.gain.setValueAtTime(0.16, startAt)
    harmGain.gain.exponentialRampToValueAtTime(0.01, startAt + duration * 0.45)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(volume, startAt + 0.014)
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)

    osc1.connect(filter)
    osc2.connect(harmGain)
    harmGain.connect(filter)
    filter.connect(env)
    this.route(env, 0.36)

    osc1.start(startAt)
    osc2.start(startAt)
    osc1.stop(startAt + duration + 0.03)
    osc2.stop(startAt + duration + 0.03)
  }

  /**
   * Understated luxury lounge maj7 chord + soft payout chip clink.
   */
  public playWin(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime
    // Warm Dmaj7 voicing (D4, F#4, A4, C#5)
    const chord = [293.66, 369.99, 440.0, 554.37]
    chord.forEach((freq, idx) => {
      this.playVelvetNote(freq, now + idx * 0.032, 0.72, 0.045)
    })
    this.playChipCascade(3, 0.08)
  }

  /**
   * Rich VIP salon maj9 shimmer + celebratory clay chip cascade for natural Blackjack.
   */
  public playBlackjack(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime
    // Luxurious Dmaj9 voicing (D4, A4, C#5, E5, F#5)
    const voicing = [293.66, 440.0, 554.37, 659.25, 739.99]
    voicing.forEach((freq, idx) => {
      this.playVelvetNote(freq, now + idx * 0.042, 0.95, 0.05)
    })
    this.playChipCascade(5, 0.12)
  }

  /**
   * Dignified muted felt double-tap for Push (tie).
   */
  public playPush(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime
    ;[0, 0.075].forEach((offset, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      const freq = i === 0 ? 195 : 232
      osc.frequency.setValueAtTime(freq, now + offset)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.75, now + offset + 0.055)

      gain.gain.setValueAtTime(0.0001, now + offset)
      gain.gain.linearRampToValueAtTime(0.05, now + offset + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.075)

      osc.connect(gain)
      this.route(gain, 0.16)
      osc.start(now + offset)
      osc.stop(now + offset + 0.085)
    })
  }

  /**
   * Restrained low acoustic felt thud + warm dampened bass interval for Loss / Bust.
   */
  public playLose(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime
    // Soft muted low fifth (A2 + D2 feel, deeply low-passed)
    const notes = [146.83, 110.0]
    notes.forEach((freq, idx) => {
      const at = now + idx * 0.055
      const osc = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, at)
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, at + 0.28)

      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(320, at)

      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.linearRampToValueAtTime(0.065, at + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3)

      osc.connect(filter)
      filter.connect(gain)
      this.route(gain, 0.22)
      osc.start(at)
      osc.stop(at + 0.32)
    })
  }
}

export const soundManager = new SoundManager()
