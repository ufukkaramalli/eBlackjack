import type { LoungeId } from '@shared/types'

class SoundManager {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private reverbSend: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private ambienceGain: GainNode | null = null
  private ambienceFilter: BiquadFilterNode | null = null
  private ambienceDrone: OscillatorNode | null = null
  private ambienceNoise: AudioBufferSourceNode | null = null
  private ambienceLfo: OscillatorNode | null = null
  private currentAmbienceLounge: LoungeId | null = null
  public enabled = true
  public ambienceEnabled = true

  private ensureGraph(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null

      const ctx = new AudioCtx()

      // Warm acoustic lounge bus: gentle high-end smoothness + clean loudness control
      const lowpass = ctx.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.value = 9600
      lowpass.Q.value = 0.5

      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -14
      compressor.knee.value = 16
      compressor.ratio.value = 3
      compressor.attack.value = 0.004
      compressor.release.value = 0.16

      const master = ctx.createGain()
      master.gain.value = 0.92

      master.connect(lowpass)
      lowpass.connect(compressor)
      compressor.connect(ctx.destination)

      // Short subtle carpeted VIP lounge room impulse (~0.28s)
      const reverb = ctx.createConvolver()
      const irLen = Math.floor(ctx.sampleRate * 0.28)
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate)
      for (let ch = 0; ch < 2; ch++) {
        const channel = ir.getChannelData(ch)
        for (let i = 0; i < irLen; i++) {
          const decay = Math.pow(1 - i / irLen, 2.9)
          channel[i] = (Math.random() * 2 - 1) * decay * 0.45
        }
      }
      reverb.buffer = ir

      const reverbSend = ctx.createGain()
      reverbSend.gain.value = 0.2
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

  private route(node: AudioNode, wetAmount = 0.2): void {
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
      const modes = [
        { freq: 2420 * pitchJitter * brightScale, q: 16, gain: 0.08 * amp, decay: 0.028 },
        { freq: 4380 * pitchJitter * brightScale, q: 22, gain: 0.058 * amp, decay: 0.022 },
        { freq: 6820 * pitchJitter * brightScale, q: 18, gain: 0.032 * amp, decay: 0.015 }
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

      const body = ctx.createOscillator()
      const bodyGain = ctx.createGain()
      body.type = 'sine'
      body.frequency.setValueAtTime(620 * pitchJitter, at)
      body.frequency.exponentialRampToValueAtTime(340 * pitchJitter, at + 0.018)
      bodyGain.gain.setValueAtTime(0.042 * amp, at)
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.022)
      body.connect(bodyGain)
      this.route(bodyGain, 0.1)
      body.start(at)
      body.stop(at + 0.025)
    }

    triggerTransient(baseTime, 0.95 * intensity, 1.0)
    triggerTransient(baseTime + 0.016, 0.42 * intensity, 1.06)
  }

  /**
   * Staggered clay chip cascade for payouts, double down, or all-in.
   */
  public playChipCascade(count = 4, startOffsetSec = 0): void {
    const safeCount = Math.min(Math.max(count, 2), 6)
    for (let i = 0; i < safeCount; i++) {
      this.playChip(startOffsetSec + i * 0.046, 0.72 + (i / safeCount) * 0.24)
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
   * Unhurried, realistic two-wave casino riffle + square-up when the shoe reshuffles.
   */
  public playShuffle(): void {
    const ctx = this.ensureGraph()
    if (!ctx || !this.noiseBuffer) return

    const waves = [0, 0.42]
    for (const waveOffset of waves) {
      const leafCount = 9
      for (let i = 0; i < leafCount; i++) {
        const at = ctx.currentTime + waveOffset + i * 0.044 + Math.random() * 0.008
        const src = ctx.createBufferSource()
        src.buffer = this.noiseBuffer

        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(980 + i * 75, at)
        bp.Q.setValueAtTime(1.8, at)

        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0.0001, at)
        gain.gain.linearRampToValueAtTime(0.078, at + 0.006)
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.042)

        src.connect(bp)
        bp.connect(gain)
        this.route(gain, 0.2)
        src.start(at, Math.random() * 0.25, 0.055)
      }
    }

    // Soft square-up tap at the end of the riffle
    const tapAt = ctx.currentTime + 0.88
    const tapSrc = ctx.createBufferSource()
    tapSrc.buffer = this.noiseBuffer
    const tapLp = ctx.createBiquadFilter()
    tapLp.type = 'lowpass'
    tapLp.frequency.setValueAtTime(620, tapAt)
    const tapGain = ctx.createGain()
    tapGain.gain.setValueAtTime(0.0001, tapAt)
    tapGain.gain.linearRampToValueAtTime(0.09, tapAt + 0.005)
    tapGain.gain.exponentialRampToValueAtTime(0.0001, tapAt + 0.065)
    tapSrc.connect(tapLp)
    tapLp.connect(tapGain)
    this.route(tapGain, 0.24)
    tapSrc.start(tapAt, 0.05, 0.075)
  }

  /**
   * Warm acoustic lounge tone (Rhodes / vibraphone bell hybrid) clearly audible on laptop speakers.
   */
  private playLoungeTone(
    freq: number,
    startAt: number,
    duration: number,
    volume: number,
    brightness = 3200
  ): void {
    const ctx = this.ctx
    if (!ctx) return

    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const osc3 = ctx.createOscillator()

    osc1.type = 'sine'
    osc2.type = 'triangle'
    osc3.type = 'sine'

    osc1.frequency.setValueAtTime(freq, startAt)
    osc2.frequency.setValueAtTime(freq * 2, startAt)
    osc3.frequency.setValueAtTime(freq * 3, startAt)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(brightness, startAt)
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.6, 520), startAt + duration)

    const g2 = ctx.createGain()
    g2.gain.setValueAtTime(0.28, startAt)
    g2.gain.exponentialRampToValueAtTime(0.02, startAt + duration * 0.55)

    const g3 = ctx.createGain()
    g3.gain.setValueAtTime(0.11, startAt)
    g3.gain.exponentialRampToValueAtTime(0.005, startAt + duration * 0.25)

    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, startAt)
    env.gain.linearRampToValueAtTime(volume, startAt + 0.01)
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)

    osc1.connect(filter)
    osc2.connect(g2)
    g2.connect(filter)
    osc3.connect(g3)
    g3.connect(filter)
    filter.connect(env)
    this.route(env, 0.34)

    osc1.start(startAt)
    osc2.start(startAt)
    osc3.start(startAt)
    osc1.stop(startAt + duration + 0.04)
    osc2.stop(startAt + duration + 0.04)
    osc3.stop(startAt + duration + 0.04)
  }

  /**
   * Win: Clear ascending luxury lounge resolution (D4 -> F#4 -> A4 -> D5) + payout chip clink.
   */
  public playWin(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime + 0.06
    const notes = [
      { freq: 293.66, offset: 0, dur: 0.45, vol: 0.14 }, // D4
      { freq: 369.99, offset: 0.085, dur: 0.48, vol: 0.15 }, // F#4
      { freq: 440.0, offset: 0.17, dur: 0.55, vol: 0.16 }, // A4
      { freq: 587.33, offset: 0.255, dur: 0.78, vol: 0.18 } // D5
    ]

    for (const n of notes) {
      this.playLoungeTone(n.freq, now + n.offset, n.dur, n.vol, 3800)
    }

    this.playChipCascade(3, 0.22)
  }

  /**
   * Blackjack: Grand VIP salon maj9 flourish + rich celebratory chip cascade.
   */
  public playBlackjack(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime + 0.06
    const notes = [
      { freq: 293.66, offset: 0, dur: 0.55, vol: 0.15 }, // D4
      { freq: 369.99, offset: 0.065, dur: 0.55, vol: 0.15 }, // F#4
      { freq: 440.0, offset: 0.13, dur: 0.65, vol: 0.16 }, // A4
      { freq: 554.37, offset: 0.195, dur: 0.75, vol: 0.17 }, // C#5
      { freq: 659.25, offset: 0.26, dur: 0.85, vol: 0.17 }, // E5
      { freq: 739.99, offset: 0.33, dur: 1.05, vol: 0.19 } // F#5
    ]

    for (const n of notes) {
      this.playLoungeTone(n.freq, now + n.offset, n.dur, n.vol, 4600)
    }

    this.playChipCascade(5, 0.2)
  }

  /**
   * Push (Tie): Distinct balanced neutral double-chime on the same pitch (neither rising nor falling).
   */
  public playPush(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime + 0.06
    // Two identical poised fifth intervals (E4 + B4) — unmistakably neutral & even
    ;[0, 0.17].forEach((offset) => {
      this.playLoungeTone(329.63, now + offset, 0.26, 0.14, 2100) // E4
      this.playLoungeTone(493.88, now + offset, 0.24, 0.11, 2400) // B4
    })
  }

  /**
   * Lose / Bust: Distinct calm descending minor-triad resolution (G4 -> Eb4 -> C4),
   * clearly audible on laptop speakers without sounding cartoonish.
   */
  public playLose(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime + 0.08
    const notes = [
      { freq: 392.0, offset: 0, dur: 0.34, vol: 0.14 }, // G4
      { freq: 311.13, offset: 0.125, dur: 0.38, vol: 0.15 }, // Eb4
      { freq: 261.63, offset: 0.26, dur: 0.62, vol: 0.16 } // C4
    ]

    for (const n of notes) {
      this.playLoungeTone(n.freq, now + n.offset, n.dur, n.vol, 1750)
    }
  }

  /**
   * Side Bet Win: Crisp sparkling arpeggio scaled to multiplier tier.
   */
  public playSideBetWin(multiplier: number): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime + 0.04
    const notes =
      multiplier >= 25
        ? [587.33, 739.99, 880.0, 1174.66] // D5 -> F#5 -> A5 -> D6
        : [587.33, 739.99, 880.0]

    notes.forEach((freq, idx) => {
      this.playLoungeTone(freq, now + idx * 0.055, 0.42, 0.13, 5200)
    })
    this.playChipCascade(multiplier >= 25 ? 4 : 2, 0.14)
  }

  /**
   * Unlock Fanfare: Warm golden chord shimmer for newly unlocked lounges & badges.
   */
  public playUnlockFanfare(): void {
    const ctx = this.ensureGraph()
    if (!ctx) return

    const now = ctx.currentTime + 0.05
    const notes = [440.0, 554.37, 659.25, 880.0] // A4 -> C#5 -> E5 -> A5
    notes.forEach((freq, idx) => {
      this.playLoungeTone(freq, now + idx * 0.07, 0.65, 0.14, 4200)
    })
  }

  /**
   * Subtle procedural VIP lounge room atmosphere (soft velvet murmur + warm harmonic bed).
   */
  public syncLoungeAmbience(loungeId: LoungeId): void {
    if (!this.enabled || !this.ambienceEnabled || typeof window === 'undefined') {
      this.stopAmbience()
      return
    }

    const ctx = this.ensureGraph()
    if (!ctx || !this.noiseBuffer || !this.masterGain) return

    const profiles: Record<LoungeId, { droneFreq: number; roomCutoff: number; gain: number }> = {
      lounge: { droneFreq: 146.83, roomCutoff: 460, gain: 0.022 },
      'monte-carlo': { droneFreq: 164.81, roomCutoff: 540, gain: 0.024 },
      'high-roller': { droneFreq: 130.81, roomCutoff: 420, gain: 0.026 },
      'vip-privet': { droneFreq: 110.0, roomCutoff: 360, gain: 0.028 }
    }
    const profile = profiles[loungeId] ?? profiles.lounge

    if (!this.ambienceGain) {
      const now = ctx.currentTime
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(profile.roomCutoff, now)
      filter.Q.setValueAtTime(0.7, now)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(profile.gain, now + 0.8)

      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer
      noise.loop = true

      const noiseGain = ctx.createGain()
      noiseGain.gain.setValueAtTime(0.55, now)

      const drone = ctx.createOscillator()
      drone.type = 'sine'
      drone.frequency.setValueAtTime(profile.droneFreq, now)

      const droneGain = ctx.createGain()
      droneGain.gain.setValueAtTime(0.28, now)

      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.setValueAtTime(0.14, now)

      const lfoGain = ctx.createGain()
      lfoGain.gain.setValueAtTime(45, now)

      lfo.connect(lfoGain)
      lfoGain.connect(filter.frequency)

      noise.connect(noiseGain)
      noiseGain.connect(filter)
      drone.connect(droneGain)
      droneGain.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain)

      noise.start(now)
      drone.start(now)
      lfo.start(now)

      this.ambienceNoise = noise
      this.ambienceDrone = drone
      this.ambienceLfo = lfo
      this.ambienceFilter = filter
      this.ambienceGain = gain
      this.currentAmbienceLounge = loungeId
      return
    }

    if (this.currentAmbienceLounge !== loungeId && this.ambienceDrone && this.ambienceFilter) {
      const now = ctx.currentTime
      this.ambienceDrone.frequency.linearRampToValueAtTime(profile.droneFreq, now + 0.5)
      this.ambienceFilter.frequency.linearRampToValueAtTime(profile.roomCutoff, now + 0.5)
      this.ambienceGain.gain.linearRampToValueAtTime(profile.gain, now + 0.5)
      this.currentAmbienceLounge = loungeId
    }
  }

  /**
   * Deep, resonant casino table double-knock ("knock-knock") when standing on a hand.
   */
  public playTableKnock(): void {
    const ctx = this.ensureGraph()
    if (!ctx || !this.noiseBuffer) return

    const now = ctx.currentTime
    ;[0, 0.155].forEach((offset, idx) => {
      const at = now + offset
      const amp = idx === 0 ? 1 : 0.92

      // Deep mahogany body resonance
      const bodyOsc = ctx.createOscillator()
      bodyOsc.type = 'sine'
      bodyOsc.frequency.setValueAtTime(idx === 0 ? 145 : 138, at)
      bodyOsc.frequency.exponentialRampToValueAtTime(50, at + 0.085)

      const bodyGain = ctx.createGain()
      bodyGain.gain.setValueAtTime(0.0001, at)
      bodyGain.gain.linearRampToValueAtTime(0.36 * amp, at + 0.003)
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.115)

      bodyOsc.connect(bodyGain)
      this.route(bodyGain, 0.28)
      bodyOsc.start(at)
      bodyOsc.stop(at + 0.125)

      // Low sub-thump reinforcement for fuller "tok" weight on laptop speakers
      const subOsc = ctx.createOscillator()
      subOsc.type = 'triangle'
      subOsc.frequency.setValueAtTime(82, at)
      subOsc.frequency.exponentialRampToValueAtTime(42, at + 0.075)

      const subGain = ctx.createGain()
      subGain.gain.setValueAtTime(0.0001, at)
      subGain.gain.linearRampToValueAtTime(0.22 * amp, at + 0.004)
      subGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.095)

      subOsc.connect(subGain)
      this.route(subGain, 0.2)
      subOsc.start(at)
      subOsc.stop(at + 0.105)

      // Warm woody knock formant
      const woodSrc = ctx.createBufferSource()
      woodSrc.buffer = this.noiseBuffer

      const woodBp = ctx.createBiquadFilter()
      woodBp.type = 'bandpass'
      woodBp.frequency.setValueAtTime(idx === 0 ? 340 : 385, at)
      woodBp.Q.setValueAtTime(2.3, at)

      const woodGain = ctx.createGain()
      woodGain.gain.setValueAtTime(0.0001, at)
      woodGain.gain.linearRampToValueAtTime(0.24 * amp, at + 0.003)
      woodGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.048)

      woodSrc.connect(woodBp)
      woodBp.connect(woodGain)
      this.route(woodGain, 0.22)
      woodSrc.start(at, Math.random() * 0.2, 0.055)

      // Crisp short knuckle skin-on-felt click
      const clickSrc = ctx.createBufferSource()
      clickSrc.buffer = this.noiseBuffer

      const clickBp = ctx.createBiquadFilter()
      clickBp.type = 'bandpass'
      clickBp.frequency.setValueAtTime(1050, at)
      clickBp.Q.setValueAtTime(2.6, at)

      const clickGain = ctx.createGain()
      clickGain.gain.setValueAtTime(0.0001, at)
      clickGain.gain.linearRampToValueAtTime(0.08 * amp, at + 0.0015)
      clickGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.015)

      clickSrc.connect(clickBp)
      clickBp.connect(clickGain)
      this.route(clickGain, 0.14)
      clickSrc.start(at, Math.random() * 0.2, 0.025)
    })
  }

  public stopAmbience(): void {
    if (!this.ambienceGain || !this.ctx) return
    const now = this.ctx.currentTime
    try {
      this.ambienceGain.gain.linearRampToValueAtTime(0.0001, now + 0.15)
    } catch {
      // ignore audio state errors during teardown
    }
    const noise = this.ambienceNoise
    const drone = this.ambienceDrone
    const lfo = this.ambienceLfo
    this.ambienceNoise = null
    this.ambienceDrone = null
    this.ambienceLfo = null
    this.ambienceFilter = null
    this.ambienceGain = null
    this.currentAmbienceLounge = null
    setTimeout(() => {
      try {
        noise?.stop()
        drone?.stop()
        lfo?.stop()
      } catch {
        // already stopped
      }
    }, 180)
  }
}

export const soundManager = new SoundManager()
