export type MusicTheme = 'hub' | 'battle' | 'boss' | 'none';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private delaySend: GainNode | null = null;
  public muted = false;
  public musicMuted = false;

  private activeTheme: MusicTheme = 'none';
  private musicInterval: ReturnType<typeof setInterval> | null = null;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        const ctx = new AudioCtx();
        this.ctx = ctx;

        // Warm master music bus with gentle limiter + ambient delay echo
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.008;
        compressor.release.value = 0.16;

        const musicBus = ctx.createGain();
        musicBus.gain.value = 0.92;
        musicBus.connect(compressor);
        compressor.connect(ctx.destination);

        // Warm stereo-like slapback/reverb echo send
        const delaySend = ctx.createGain();
        delaySend.gain.value = 0.24;
        const delayNode = ctx.createDelay(0.6);
        delayNode.delayTime.value = 0.22;
        const delayFilter = ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.value = 1900;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.26;

        delaySend.connect(delayNode);
        delayNode.connect(delayFilter);
        delayFilter.connect(feedback);
        feedback.connect(delayNode);
        delayFilter.connect(compressor);

        this.musicBus = musicBus;
        this.delaySend = delaySend;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    this.ensureContext();
    if (this.activeTheme !== 'none' && !this.musicInterval && !this.muted && !this.musicMuted) {
      this.startSequencer(this.activeTheme);
    }
  }

  public setMusicTheme(theme: MusicTheme): void {
    if (this.activeTheme === theme && this.musicInterval) return;
    this.activeTheme = theme;
    this.stopSequencer();
    if (theme !== 'none' && !this.muted && !this.musicMuted) {
      this.startSequencer(theme);
    }
  }

  public syncAudioSettings(muted: boolean, musicMuted: boolean): void {
    this.muted = muted;
    this.musicMuted = musicMuted;
    if (muted || musicMuted || this.activeTheme === 'none') {
      this.stopSequencer();
    } else if (!this.musicInterval) {
      this.startSequencer(this.activeTheme);
    }
  }

  private stopSequencer(): void {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  private startSequencer(theme: 'hub' | 'battle' | 'boss'): void {
    this.stopSequencer();
    this.stepIdx = 0;
    // 16th-note step duration: Hub 108 BPM (138ms), Battle 142 BPM (105ms), Boss 152 BPM (98ms)
    const stepMs = theme === 'boss' ? 98 : theme === 'battle' ? 105 : 138;
    this.musicInterval = setInterval(() => {
      if (this.muted || this.musicMuted) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      if (theme === 'boss') {
        this.playBossStep(ctx, this.stepIdx);
      } else if (theme === 'battle') {
        this.playBattleStep(ctx, this.stepIdx);
      } else {
        this.playHubStep(ctx, this.stepIdx);
      }
      this.stepIdx = (this.stepIdx + 1) % 64;
    }, stepMs);
  }

  // Theme 1: "Cour du Colisée" — Warm 4-bar Mediterranean adventure groove (D Dorian / Dm -> Bb -> C -> A7)
  private playHubStep(ctx: AudioContext, step: number): void {
    const now = ctx.currentTime;
    const bar = Math.floor(step / 16);
    const s = step % 16;

    // Warm chord pad on bar downbeats
    if (s === 0) {
      const chords = [
        [293.66, 349.23, 440.0], // Dm
        [233.08, 293.66, 349.23], // Bb
        [261.63, 329.63, 392.0], // C
        [220.0, 277.18, 329.63], // A
      ];
      this.synthPadChord(ctx, now, chords[bar], 0.022, 1.95);
    }

    // Bass groove (64 steps)
    const bassRoots = [146.83, 116.54, 130.81, 110.0];
    const bassFifths = [220.0, 174.61, 196.0, 164.81];
    if (s === 0 || s === 6 || s === 10) {
      this.synthPluck(ctx, now, bassRoots[bar], 'triangle', 0.085, 0.28, 720, false);
    } else if (s === 14) {
      this.synthPluck(ctx, now, bassFifths[bar], 'triangle', 0.065, 0.22, 780, false);
    }

    // Plucked oud / lute melody (64-step expressive phrase)
    const melody = [
      // Bar 1 (Dm)
      587.33, 0, 523.25, 0, 440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 0, 523.25, 0, 440.0, 0,
      // Bar 2 (Bb)
      466.16, 0, 523.25, 0, 587.33, 0, 698.46, 0, 587.33, 0, 523.25, 466.16, 440.0, 0, 0, 0,
      // Bar 3 (C)
      523.25, 0, 587.33, 0, 659.25, 0, 783.99, 659.25, 587.33, 0, 659.25, 0, 523.25, 0, 0, 0,
      // Bar 4 (A -> turnaround)
      440.0, 0, 523.25, 0, 554.37, 0, 659.25, 0, 587.33, 554.37, 440.0, 0, 329.63, 0, 392.0, 0,
    ];
    const note = melody[step];
    if (note > 0) {
      this.synthPluck(ctx, now, note, 'triangle', 0.055, 0.24, 2100, true);
    }

    // Warm hand-drum + shaker percussion
    if (s === 0 || s === 6 || s === 10) {
      this.synthKick(ctx, now, 0.085, 118, 44);
    }
    if (s === 4 || s === 12) {
      this.synthTom(ctx, now, 0.045, 220, 140);
    }
    if (s % 4 === 2) {
      this.synthHat(ctx, now, 0.026, 0.028);
    }
  }

  // Theme 2: "Arène de Fer" — Driving 4-bar E Phrygian Gladiator Combat Anthem (142 BPM)
  private playBattleStep(ctx: AudioContext, step: number): void {
    const now = ctx.currentTime;
    const bar = Math.floor(step / 16);
    const s = step % 16;

    // Power bassline (E -> F -> G -> D/E Phrygian cadence)
    const bassRiff = [
      // Bar 1 (E)
      82.41, 0, 82.41, 82.41, 0, 98.0, 82.41, 0, 82.41, 0, 110.0, 0, 98.0, 0, 87.31, 0,
      // Bar 2 (F -> G)
      87.31, 0, 87.31, 87.31, 0, 110.0, 98.0, 0, 98.0, 0, 123.47, 0, 110.0, 0, 98.0, 0,
      // Bar 3 (E -> B)
      82.41, 0, 82.41, 82.41, 0, 123.47, 110.0, 0, 98.0, 0, 87.31, 0, 82.41, 0, 98.0, 0,
      // Bar 4 (F -> E climax)
      87.31, 0, 98.0, 0, 110.0, 0, 123.47, 0, 98.0, 87.31, 82.41, 0, 73.42, 0, 82.41, 0,
    ];
    const b = bassRiff[step];
    if (b > 0) {
      this.synthPluck(ctx, now, b, 'sawtooth', 0.068, 0.14, 560, false);
    }

    // Staccato orchestral strings ostinato on 8th notes
    if (s % 2 === 0) {
      const ostinatoRoots = [164.81, 174.61, 196.0, 164.81];
      const f = ostinatoRoots[bar] * (s % 4 === 0 ? 1 : 1.5);
      this.synthPluck(ctx, now, f, 'sawtooth', 0.022, 0.09, 1350, false);
    }

    // Heroic dual-detuned lead melody (bars 1-2 call, bars 3-4 soaring response)
    const lead = [
      // Bar 1
      329.63, 0, 349.23, 329.63, 0, 392.0, 0, 329.63, 440.0, 0, 392.0, 349.23, 329.63, 0, 0, 0,
      // Bar 2
      349.23, 0, 392.0, 0, 440.0, 0, 493.88, 440.0, 392.0, 0, 349.23, 0, 329.63, 0, 293.66, 0,
      // Bar 3 (high soaring phrase)
      659.25, 0, 698.46, 659.25, 0, 783.99, 0, 659.25, 880.0, 0, 783.99, 698.46, 659.25, 0, 587.33, 0,
      // Bar 4 (heroic descent)
      698.46, 0, 659.25, 0, 587.33, 0, 523.25, 587.33, 659.25, 0, 493.88, 0, 329.63, 0, 0, 0,
    ];
    const r = lead[step];
    if (r > 0) {
      this.synthLeadBrass(ctx, now, r, 0.048, 0.19);
    }

    // Punchy war-drums + bar-end tom fill
    if (s === 0 || s === 6 || s === 8 || (bar % 2 === 1 && s === 10)) {
      this.synthKick(ctx, now, 0.13, 152, 42);
    }
    if (s === 4 || s === 12) {
      this.synthSnare(ctx, now, 0.082);
    }
    if (s % 2 === 1) {
      this.synthHat(ctx, now, 0.026, 0.022);
    }
    // Epic tom fill at end of Bar 2 & Bar 4
    if ((bar === 1 || bar === 3) && (s === 13 || s === 14 || s === 15)) {
      const tomFreqs = [220, 175, 130];
      this.synthTom(ctx, now, 0.085, tomFreqs[s - 13], 65);
    }
  }

  // Theme 3: "Choc des Titans" — Intense 152 BPM Champion Boss Anthem (D Harmonic Minor)
  private playBossStep(ctx: AudioContext, step: number): void {
    const now = ctx.currentTime;
    const bar = Math.floor(step / 16);
    const s = step % 16;

    // Dramatic low brass power chord on bar starts
    if (s === 0) {
      const bossChords = [
        [146.83, 220.0, 293.66], // Dm
        [155.56, 233.08, 311.13], // Eb (tension!)
        [130.81, 196.0, 261.63], // C
        [110.0, 164.81, 277.18], // A7
      ];
      this.synthPadChord(ctx, now, bossChords[bar], 0.032, 1.35);
    }

    // Relentless double-kick war percussion
    if (s === 0 || s === 2 || s === 6 || s === 8 || s === 10) {
      this.synthKick(ctx, now, 0.14, 160, 40);
    }
    if (s === 4 || s === 12) {
      this.synthSnare(ctx, now, 0.092);
    }
    if (s % 2 === 1) {
      this.synthHat(ctx, now, 0.03, 0.02);
    }
    if (bar === 3 && s >= 12) {
      this.synthTom(ctx, now, 0.095, 250 - (s - 12) * 35, 62);
    }

    // Fast harmonic-minor arpeggio pulse
    const arpPatterns = [
      [293.66, 349.23, 440.0, 587.33],
      [311.13, 392.0, 466.16, 622.25],
      [261.63, 329.63, 392.0, 523.25],
      [220.0, 277.18, 329.63, 440.0],
    ];
    const arpFreq = arpPatterns[bar][s % 4];
    this.synthPluck(ctx, now, arpFreq, 'sawtooth', 0.026, 0.085, 1600, true);

    // Boss heavy bassline
    const bassRoots = [73.42, 77.78, 65.41, 55.0];
    if (s % 2 === 0) {
      this.synthPluck(ctx, now, bassRoots[bar] * (s === 14 ? 1.5 : 1), 'sawtooth', 0.078, 0.11, 520, false);
    }

    // Soaring Boss theme brass melody
    const bossLead = [
      587.33, 0, 0, 622.25, 587.33, 0, 523.25, 0, 440.0, 0, 523.25, 0, 587.33, 0, 0, 0,
      622.25, 0, 0, 698.46, 622.25, 0, 587.33, 0, 466.16, 0, 587.33, 0, 622.25, 0, 0, 0,
      783.99, 0, 698.46, 0, 622.25, 0, 587.33, 0, 523.25, 0, 587.33, 622.25, 698.46, 0, 0, 0,
      880.0, 0, 830.61, 0, 783.99, 0, 698.46, 0, 659.25, 0, 554.37, 0, 587.33, 0, 0, 0,
    ];
    const note = bossLead[step];
    if (note > 0) {
      this.synthLeadBrass(ctx, now, note, 0.056, 0.21);
    }
  }

  private getMusicTarget(ctx: AudioContext): AudioNode {
    return this.musicBus ?? ctx.destination;
  }

  private synthPadChord(ctx: AudioContext, now: number, freqs: number[], vol: number, dur: number): void {
    const out = this.getMusicTarget(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    filter.connect(gain);
    gain.connect(out);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  private synthLeadBrass(ctx: AudioContext, now: number, freq: number, vol: number, dur: number): void {
    const out = this.getMusicTarget(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    filter.connect(gain);
    gain.connect(out);
    if (this.delaySend) gain.connect(this.delaySend);

    // Slight stereo-feel detune pair
    for (const detune of [-5, 5]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(detune, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  private synthKick(ctx: AudioContext, now: number, vol: number, startF: number, endF: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.09);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.getMusicTarget(ctx));
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private synthTom(ctx: AudioContext, now: number, vol: number, startF: number, endF: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + 0.11);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.getMusicTarget(ctx));
    osc.start(now);
    osc.stop(now + 0.13);
  }

  private synthSnare(ctx: AudioContext, now: number, vol: number): void {
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 950;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getMusicTarget(ctx));
    src.start(now);
  }

  private synthHat(ctx: AudioContext, now: number, vol: number, dur: number): void {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getMusicTarget(ctx));
    src.start(now);
  }

  private synthPluck(
    ctx: AudioContext,
    now: number,
    freq: number,
    type: OscillatorType,
    vol: number,
    dur: number,
    cutoff = 1400,
    sendEcho = false
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getMusicTarget(ctx));
    if (sendEcho && this.delaySend) {
      gain.connect(this.delaySend);
    }
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  private pitchJitter(base: number, pct = 0.08): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  private sfxCtx(): AudioContext | null {
    if (this.muted) return null;
    return this.ensureContext();
  }

  public playClick(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this.pitchJitter(340), now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.055);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playCoin(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1318.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playQuestClaim(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playWhoosh(heavy = false): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = heavy ? 0.22 : 0.13;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 480 : 980, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 180 : 320, now + duration);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.22 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playArrow(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playFireball(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.34);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 0.7);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1250, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.34);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.28);
    subG.gain.setValueAtTime(0.24, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.31);
  }

  public playLightning(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.28);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (i < len * 0.2 ? 1 : Math.pow(1 - i / len, 1.4));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.28);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    const zap = ctx.createOscillator();
    const zapG = ctx.createGain();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(980, now);
    zap.frequency.exponentialRampToValueAtTime(140, now + 0.22);
    zapG.gain.setValueAtTime(0.14, now);
    zapG.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    zap.connect(zapG);
    zapG.connect(ctx.destination);
    zap.start(now);
    zap.stop(now + 0.25);
  }

  public playShield(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 660, 880].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      gain.gain.setValueAtTime(0.12, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.24);
    });
  }

  public playHit(heavy = false, crit = false): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = crit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(this.pitchJitter(crit ? 215 : heavy ? 150 : 185), now);
    osc.frequency.exponentialRampToValueAtTime(38, now + (crit ? 0.19 : 0.12));
    oscGain.gain.setValueAtTime(crit ? 0.3 : heavy ? 0.24 : 0.18, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (crit ? 0.21 : 0.13));
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);

    const dur = crit ? 0.11 : 0.065;
    const bufLen = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(crit ? 0.24 : 0.15, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    if (crit) {
      const bell = ctx.createOscillator();
      const bGain = ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(this.pitchJitter(1080, 0.04), now);
      bell.frequency.exponentialRampToValueAtTime(1640, now + 0.15);
      bGain.gain.setValueAtTime(0.15, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bell.connect(bGain);
      bGain.connect(ctx.destination);
      bell.start(now);
      bell.stop(now + 0.23);
    }
  }

  public playBlock(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [820, 1260].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(this.pitchJitter(freq, 0.05), now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.16);
      gain.gain.setValueAtTime(idx === 0 ? 0.1 : 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    });
  }

  public playDodge(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.11);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Gémissement bref d'un compagnon touché. */
  public playWhine(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this.pitchJitter(980), now);
    osc.frequency.linearRampToValueAtTime(1250, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.26);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playDisarm(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1380, 920, 610].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playHeal(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554, 659, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playFurie(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.32);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playVictory(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playDefeat(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 349.23, 311.13, 261.63].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playParryPerfect(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Iconic ringing steel deflect harmonic triad
    [1318.5, 1975.5, 2637.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.018;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.24);
      gain.gain.setValueAtTime(i === 0 ? 0.16 : 0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playPostureBreak(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep shattering sub thud + high metallic crack
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.3);
    subGain.gain.setValueAtTime(0.2, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.34);

    [980, 620, 410].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      const t = now + i * 0.032;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playRelicPickup(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playChestShake(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Wooden rattle + iron lock clink
    [180, 260, 410].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'square' : 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(this.pitchJitter(freq, 0.1), t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.62, t + 0.08);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  public playChestDrop(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy wooden/iron landing thud
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    subG.gain.setValueAtTime(0.24, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.22);

    // Metallic clasp clink on settle
    const clink = ctx.createOscillator();
    const clinkG = ctx.createGain();
    clink.type = 'triangle';
    clink.frequency.setValueAtTime(760, now + 0.03);
    clink.frequency.exponentialRampToValueAtTime(520, now + 0.11);
    clinkG.gain.setValueAtTime(0.09, now + 0.03);
    clinkG.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    clink.connect(clinkG);
    clinkG.connect(ctx.destination);
    clink.start(now + 0.03);
    clink.stop(now + 0.13);
  }

  public playChestBurst(rarity?: string): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const isGrand = rarity === 'legendaire' || rarity === 'epique';

    // Impact bass drop + lock shatter
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isGrand ? 165 : 140, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.36);
    subG.gain.setValueAtTime(isGrand ? 0.28 : 0.23, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.4);

    // Golden fanfare burst + shimmering arpeggio
    const notes =
      rarity === 'legendaire'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093, 2637]
        : rarity === 'epique'
        ? [493.88, 622.25, 739.99, 987.77, 1244.5, 1479.98, 1975.5]
        : [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + i * (isGrand ? 0.048 : 0.055);
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(isGrand ? 0.14 : 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (isGrand ? 0.52 : 0.42));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + (isGrand ? 0.54 : 0.44));
    });
  }

  public playFrost(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crystalline shimmering shatter
    [1396.9, 1760, 2093, 2793.8].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.032;
      osc.frequency.setValueAtTime(this.pitchJitter(freq, 0.05), t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.2);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playQuake(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep earth-shattering bass rumble + rock crack
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    subG.gain.setValueAtTime(0.28, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.5);

    const len = Math.floor(ctx.sampleRate * 0.42);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 0.8);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.42);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  public playClassSpecial(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(180, now);
    sub.frequency.exponentialRampToValueAtTime(52, now + 0.34);
    subG.gain.setValueAtTime(0.22, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.38);

    [440, 659.25, 880, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.2);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playChestCrack(step = 1): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Impact punch + escalating crystal crack + metallic ring
    const punch = ctx.createOscillator();
    const punchG = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(150 + step * 25, now);
    punch.frequency.exponentialRampToValueAtTime(46, now + 0.11);
    punchG.gain.setValueAtTime(0.18, now);
    punchG.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    punch.connect(punchG);
    punchG.connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.14);

    const base = 360 + step * 175;
    [base, base * 1.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      const t = now + idx * 0.025;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.48, t + 0.15);
      g.gain.setValueAtTime(idx === 0 ? 0.15 : 0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playChestUpgrade(): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      const t = now + idx * 0.048;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playCardFlip(rarity?: string): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (rarity === 'legendaire') {
      [659.25, 987.77, 1318.5, 1975.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        const t = now + idx * 0.045;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.44);
      });
      return;
    }
    if (rarity === 'epique') {
      [587.33, 880, 1174.66].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.045;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.13, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.34);
      });
      return;
    }
    if (rarity === 'rare') {
      [523.25, 1046.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.04;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.24);
      });
      return;
    }
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.08);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playAnvilStrike(perfect = false): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = perfect ? [980, 1480, 2240] : [620, 910];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(this.pitchJitter(f, 0.04), now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + (perfect ? 0.32 : 0.16));
      g.gain.setValueAtTime(perfect ? 0.13 : 0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (perfect ? 0.34 : 0.18));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (perfect ? 0.36 : 0.2));
    });
  }

  public playTargetHit(bullsEye = false): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(bullsEye ? 880 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(bullsEye ? 1480 : 740, now + 0.09);
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export const soundEngine = new SoundEngine();
