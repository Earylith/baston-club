export type MusicTheme = 'hub' | 'battle' | 'boss' | 'none';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  public muted = false;
  public musicMuted = false;

  private activeTheme: MusicTheme = 'none';
  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private stepIdx = 0;
  private nextStepTime = 0;

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf && this.noiseBuf.sampleRate === ctx.sampleRate) return this.noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.9);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    return buf;
  }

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

        // Cinematic master bus with warm compression
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 16;
        compressor.ratio.value = 3.5;
        compressor.attack.value = 0.006;
        compressor.release.value = 0.18;

        const musicBus = ctx.createGain();
        musicBus.gain.value = 0.94;
        musicBus.connect(compressor);
        compressor.connect(ctx.destination);

        // Featherweight Dual-Tap Hall Reverb (zero ConvolverNode CPU spikes on mobile!)
        const reverbSend = ctx.createGain();
        reverbSend.gain.value = 0.28;
        const reverbLp = ctx.createBiquadFilter();
        reverbLp.type = 'lowpass';
        reverbLp.frequency.value = 2150;

        const tapA = ctx.createDelay(0.5);
        tapA.delayTime.value = 0.071;
        const tapB = ctx.createDelay(0.5);
        tapB.delayTime.value = 0.119;
        const fbA = ctx.createGain();
        fbA.gain.value = 0.34;
        const fbB = ctx.createGain();
        fbB.gain.value = 0.31;

        reverbSend.connect(reverbLp);
        reverbLp.connect(tapA);
        reverbLp.connect(tapB);
        tapA.connect(fbA);
        fbA.connect(tapB);
        tapB.connect(fbB);
        fbB.connect(tapA);
        tapA.connect(compressor);
        tapB.connect(compressor);

        // Subtle rhythmic echo send for heroic horn leads
        const delaySend = ctx.createGain();
        delaySend.gain.value = 0.14;
        const delayNode = ctx.createDelay(0.6);
        delayNode.delayTime.value = 0.227;
        const delayFilter = ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.value = 1600;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.2;

        delaySend.connect(delayNode);
        delayNode.connect(delayFilter);
        delayFilter.connect(feedback);
        feedback.connect(delayNode);
        delayFilter.connect(compressor);

        this.musicBus = musicBus;
        this.reverbSend = reverbSend;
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
    if (this.activeTheme !== 'none' && !this.schedulerTimer && !this.muted && !this.musicMuted) {
      this.startSequencer(this.activeTheme);
    }
  }

  public setMusicTheme(theme: MusicTheme): void {
    if (this.activeTheme === theme && this.schedulerTimer) return;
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
    } else if (!this.schedulerTimer) {
      this.startSequencer(this.activeTheme);
    }
  }

  private stopSequencer(): void {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private startSequencer(theme: 'hub' | 'battle' | 'boss'): void {
    this.stopSequencer();
    this.stepIdx = 0;
    const ctx = this.ctx;
    this.nextStepTime = ctx ? ctx.currentTime + 0.06 : 0;

    // Sample-accurate WebAudio lookahead scheduler with wide 340ms buffer (zero stutter on mobile!)
    const stepDur = theme === 'boss' ? 60 / 142 / 4 : theme === 'battle' ? 60 / 132 / 4 : 60 / 96 / 4;

    const pump = () => {
      if (this.muted || this.musicMuted) return;
      const c = this.ctx;
      if (!c || c.state !== 'running') return;
      if (this.nextStepTime < c.currentTime - 0.45) {
        this.nextStepTime = c.currentTime + 0.05;
      }
      const lookahead = 0.34;
      let guard = 0;
      while (this.nextStepTime < c.currentTime + lookahead && guard < 12) {
        const t = this.nextStepTime;
        if (theme === 'boss') {
          this.playBossStep(c, this.stepIdx, t, stepDur);
        } else if (theme === 'battle') {
          this.playBattleStep(c, this.stepIdx, t, stepDur);
        } else {
          this.playHubStep(c, this.stepIdx, t, stepDur);
        }
        this.stepIdx = (this.stepIdx + 1) % 128;
        this.nextStepTime += stepDur;
        guard++;
      }
    };

    pump();
    this.schedulerTimer = setInterval(pump, 50);
  }

  // Theme 1: "Cour du Colisée" — 8-bar atmospheric Mediterranean hub theme (96 BPM, D Dorian)
  private playHubStep(ctx: AudioContext, step: number, t: number, stepDur: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;

    const chords: number[][] = [
      [146.83, 220.0, 293.66, 349.23],
      [116.54, 174.61, 233.08, 293.66],
      [130.81, 196.0, 261.63, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [146.83, 220.0, 293.66, 349.23],
      [196.0, 233.08, 293.66, 392.0],
      [116.54, 174.61, 233.08, 293.66],
      [110.0, 164.81, 220.0, 277.18],
    ];

    if (s === 0) {
      this.synthStringPad(ctx, t, chords[bar].slice(0, 3), 0.028, stepDur * 15.5);
    }

    const arpPattern = [0, -1, 1, -1, 2, -1, 3, -1, 2, -1, 1, -1, 2, -1, 3, -1];
    const idx = arpPattern[s];
    if (idx >= 0) {
      const freq = chords[bar][idx] * 2;
      this.synthHarp(ctx, t, freq, 0.036, 0.42);
    }

    if (bar >= 4) {
      const mel4: number[] = [
        587.33, 0, 0, 659.25, 698.46, 0, 587.33, 0, 523.25, 0, 440.0, 0, 523.25, 0, 0, 0,
        587.33, 0, 0, 698.46, 783.99, 0, 698.46, 0, 587.33, 0, 523.25, 0, 466.16, 0, 0, 0,
        466.16, 0, 523.25, 0, 587.33, 0, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 0, 0,
        554.37, 0, 0, 587.33, 659.25, 0, 554.37, 0, 440.0, 0, 0, 0, 523.25, 0, 0, 0,
      ];
      const n = mel4[(bar - 4) * 16 + s];
      if (n > 0) this.synthHarp(ctx, t, n, 0.044, 0.55);
    }

    if (s === 0 || s === 10) this.synthTaiko(ctx, t, 0.065, 92, 42, false);
    if (s === 6 || s === 14) this.synthHat(ctx, t, 0.014, 0.025);
  }

  // Theme 2: "Gloire de l'Arène" — 8-bar Epic Orchestral Gladiator Battle Anthem (132 BPM, D Minor)
  private playBattleStep(ctx: AudioContext, step: number, t: number, stepDur: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const isChorus = bar >= 4;

    const roots = [73.42, 58.27, 87.31, 65.41, 73.42, 58.27, 98.0, 55.0];
    const chords: number[][] = [
      [146.83, 220.0, 293.66, 349.23],
      [116.54, 174.61, 233.08, 293.66],
      [174.61, 220.0, 261.63, 349.23],
      [130.81, 196.0, 261.63, 329.63],
      [146.83, 220.0, 293.66, 349.23],
      [116.54, 174.61, 233.08, 293.66],
      [196.0, 233.08, 293.66, 392.0],
      [110.0, 164.81, 220.0, 277.18],
    ];

    // 1) THUNDEROUS TAIKO WAR DRUMS & MARCHING PERCUSSION
    if (s === 0 || s === 6 || s === 8 || (isChorus && (s === 3 || s === 10))) {
      this.synthTaiko(ctx, t, s === 0 ? 0.24 : 0.17, s === 0 ? 128 : 110, 36, s === 0);
    }
    if (s === 4 || s === 12) {
      this.synthWarSnare(ctx, t, isChorus ? 0.115 : 0.088);
    }
    if (s === 14 && bar % 2 === 1) {
      this.synthWarSnare(ctx, t, 0.075);
    }
    if (s % 2 === 0) {
      this.synthHat(ctx, t, s % 4 === 2 ? 0.028 : 0.016, 0.024);
    }
    if (s === 0 && (bar === 0 || bar === 4 || bar === 6)) {
      this.synthAnvilCrash(ctx, t, bar === 4 ? 0.11 : 0.08);
    }
    if ((bar === 3 || bar === 7) && s >= 12) {
      const tomF = [190, 165, 138, 112][s - 12];
      this.synthTaiko(ctx, t, 0.16, tomF, 48, false);
    }

    // 2) DEEP CINEMATIC SUB-BASS & LOW BRASS STABS
    const root = roots[bar];
    if (s === 0 || s === 6 || s === 8 || s === 12 || s === 14) {
      const accent = s === 0 || s === 8;
      const pitch = s === 14 ? root * 1.5 : root;
      this.synthSubBass(ctx, t, pitch, accent ? 0.115 : 0.085, stepDur * (accent ? 2.4 : 1.5));
    }

    // 3) DRIVING SPICCATO ORCHESTRAL STRING OSTINATO
    const ostiNotes = chords[bar];
    const ostiPattern = [0, 1, 2, 1, 3, 2, 1, 2];
    if (s % 2 === 0) {
      const oFreq = ostiNotes[ostiPattern[s / 2]];
      const accents = s === 0 || s === 6 || s === 12;
      this.synthStringOstinato(ctx, t, oFreq, accents ? 0.044 : 0.028, stepDur * 1.45);
    }

    // 4) MASSIVE ARENA CHOIR & STRING SWELL ON CHORUS (Bars 4-7)
    if (s === 0) {
      if (isChorus) {
        this.synthChoirPad(ctx, t, chords[bar].slice(1, 4), 0.048, stepDur * 15.8);
        this.synthStringPad(ctx, t, chords[bar].slice(0, 3), 0.036, stepDur * 15.8);
      } else if (bar === 0 || bar === 2) {
        this.synthStringPad(ctx, t, chords[bar].slice(0, 3), 0.026, stepDur * 15.2);
      }
    }

    // 5) SOARING HEROIC FRENCH HORN / TRUMPET BATTLE MELODY
    const battleTheme: Record<number, [number, number]> = {
      0: [293.66, 3], 3: [349.23, 1], 4: [440.0, 4], 8: [523.25, 2], 10: [440.0, 2], 12: [392.0, 4],
      16: [349.23, 3], 19: [392.0, 1], 20: [466.16, 4], 24: [440.0, 2], 26: [392.0, 2], 28: [349.23, 4],
      32: [523.25, 3], 35: [587.33, 1], 36: [698.46, 4], 40: [659.25, 2], 42: [587.33, 2], 44: [523.25, 4],
      48: [587.33, 2], 50: [523.25, 2], 52: [440.0, 4], 56: [392.0, 4], 60: [440.0, 3],

      64: [587.33, 3], 67: [659.25, 1], 68: [698.46, 4], 72: [880.0, 4], 76: [783.99, 2], 78: [698.46, 2],
      80: [698.46, 3], 83: [659.25, 1], 84: [587.33, 4], 88: [523.25, 2], 90: [587.33, 2], 92: [698.46, 4],
      96: [783.99, 3], 99: [880.0, 1], 100: [932.33, 4], 104: [880.0, 2], 106: [783.99, 2], 108: [698.46, 4],
      112: [659.25, 4], 116: [554.37, 2], 118: [659.25, 2], 120: [880.0, 4], 124: [783.99, 2], 126: [659.25, 2],
    };
    const hit = battleTheme[step];
    if (hit) {
      const [freq, lenSteps] = hit;
      const dur = stepDur * lenSteps * 0.96;
      this.synthEpicBrass(ctx, t, freq, isChorus ? 0.074 : 0.062, dur, isChorus);
    }
  }

  // Theme 3: "Choc des Titans" — 8-bar Cataclysmic Boss Battle Anthem (142 BPM, E Harmonic Minor)
  private playBossStep(ctx: AudioContext, step: number, t: number, stepDur: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const isClimax = bar >= 4;

    const roots = [82.41, 65.41, 55.0, 61.74, 82.41, 98.0, 65.41, 61.74];
    const chords: number[][] = [
      [164.81, 246.94, 329.63, 392.0],
      [130.81, 196.0, 261.63, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [123.47, 185.0, 246.94, 311.13],
      [164.81, 246.94, 329.63, 392.0],
      [196.0, 246.94, 293.66, 392.0],
      [130.81, 196.0, 261.63, 329.63],
      [123.47, 185.0, 246.94, 311.13],
    ];

    if (s === 0 || s === 2 || s === 6 || s === 8 || s === 10 || (isClimax && s === 14)) {
      this.synthTaiko(ctx, t, s === 0 ? 0.25 : 0.16, 138, 35, s === 0);
    }
    if (s === 4 || s === 12) {
      this.synthWarSnare(ctx, t, 0.12);
    }
    if (s % 2 === 1) {
      this.synthHat(ctx, t, 0.028, 0.02);
    }
    if (s === 0 && (bar === 0 || bar === 4 || bar === 7)) {
      this.synthAnvilCrash(ctx, t, 0.12);
    }
    if ((bar === 3 || bar === 7) && s >= 12) {
      this.synthTaiko(ctx, t, 0.18, 220 - (s - 12) * 28, 46, false);
    }

    const root = roots[bar];
    if (s % 2 === 0) {
      this.synthSubBass(ctx, t, s === 14 ? root * 1.5 : root, s % 4 === 0 ? 0.12 : 0.085, stepDur * 1.4);
    }

    // Driving 8th-note boss string ostinato (lightweight & crisp)
    if (s % 2 === 0) {
      const arp = chords[bar];
      this.synthStringOstinato(ctx, t, arp[(s / 2) % 4] * (s % 8 >= 4 ? 1.5 : 1), 0.036, stepDur * 1.35);
    }

    if (s === 0) {
      this.synthChoirPad(ctx, t, chords[bar].slice(1, 4), isClimax ? 0.056 : 0.042, stepDur * 15.6);
    }

    const bossTheme: Record<number, [number, number]> = {
      0: [659.25, 3], 3: [622.25, 1], 4: [659.25, 4], 8: [783.99, 4], 12: [739.99, 4],
      16: [523.25, 3], 19: [587.33, 1], 20: [659.25, 4], 24: [783.99, 2], 26: [659.25, 2], 28: [523.25, 4],
      32: [440.0, 3], 35: [493.88, 1], 36: [523.25, 4], 40: [659.25, 4], 44: [587.33, 4],
      48: [622.25, 4], 52: [493.88, 4], 56: [622.25, 4], 60: [739.99, 4],

      64: [987.77, 3], 67: [932.33, 1], 68: [987.77, 4], 72: [880.0, 2], 74: [783.99, 2], 76: [659.25, 4],
      80: [783.99, 3], 83: [880.0, 1], 84: [987.77, 4], 88: [1174.66, 4], 92: [987.77, 4],
      96: [1046.5, 4], 100: [987.77, 2], 102: [880.0, 2], 104: [783.99, 4], 108: [659.25, 4],
      112: [739.99, 3], 115: [622.25, 1], 116: [493.88, 4], 120: [622.25, 4], 124: [739.99, 3],
    };
    const hit = bossTheme[step];
    if (hit) {
      const [freq, lenSteps] = hit;
      const dur = stepDur * lenSteps * 0.96;
      this.synthEpicBrass(ctx, t, freq, 0.074, dur, true);
    }
  }

  private getMusicTarget(ctx: AudioContext): AudioNode {
    return this.musicBus ?? ctx.destination;
  }

  private synthStringPad(ctx: AudioContext, t: number, freqs: number[], vol: number, dur: number): void {
    const out = this.getMusicTarget(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, t);
    filter.frequency.linearRampToValueAtTime(1400, t + dur * 0.45);
    filter.frequency.linearRampToValueAtTime(840, t + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.linearRampToValueAtTime(vol * 1.25, t + 0.16);
    gain.gain.setValueAtTime(vol * 1.1, t + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    filter.connect(gain);
    gain.connect(out);
    if (this.reverbSend) gain.connect(this.reverbSend);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.detune.setValueAtTime(idx % 2 === 0 ? -5 : 5, t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
  }

  private synthChoirPad(ctx: AudioContext, t: number, freqs: number[], vol: number, dur: number): void {
    const out = this.getMusicTarget(ctx);
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.value = 840;
    formant.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.linearRampToValueAtTime(vol * 1.35, t + 0.24);
    gain.gain.setValueAtTime(vol * 1.2, t + dur * 0.74);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    formant.connect(gain);
    gain.connect(out);
    if (this.reverbSend) gain.connect(this.reverbSend);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.detune.setValueAtTime(idx % 2 === 0 ? -7 : 7, t);
      osc.connect(formant);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
  }

  private synthEpicBrass(ctx: AudioContext, t: number, freq: number, vol: number, dur: number, withSubOctave = false): void {
    const out = this.getMusicTarget(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.5;
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.exponentialRampToValueAtTime(Math.min(3200, freq * 5.0), t + 0.05);
    filter.frequency.exponentialRampToValueAtTime(Math.max(720, freq * 2.1), t + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.028);
    gain.gain.setValueAtTime(vol * 0.86, t + Math.max(0.05, dur * 0.72));
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.035);

    filter.connect(gain);
    gain.connect(out);
    if (this.reverbSend) gain.connect(this.reverbSend);
    if (this.delaySend) gain.connect(this.delaySend);

    for (const det of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.setValueAtTime(det, t);
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
    if (withSubOctave) {
      const sub = ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(freq * 0.5, t);
      sub.connect(filter);
      sub.start(t);
      sub.stop(t + dur + 0.05);
    }
  }

  private synthStringOstinato(ctx: AudioContext, t: number, freq: number, vol: number, dur: number): void {
    const out = this.getMusicTarget(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2050, t);
    filter.frequency.exponentialRampToValueAtTime(560, t + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.linearRampToValueAtTime(vol * 1.2, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    filter.connect(gain);
    gain.connect(out);
    if (this.reverbSend) gain.connect(this.reverbSend);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(filter);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private synthSubBass(ctx: AudioContext, t: number, freq: number, vol: number, dur: number): void {
    const out = this.getMusicTarget(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(160, t + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    filter.connect(gain);
    gain.connect(out);

    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.setValueAtTime(freq, t);
    saw.connect(filter);
    saw.start(t);
    saw.stop(t + dur + 0.02);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, t);
    const subG = ctx.createGain();
    subG.gain.value = 0.7;
    sub.connect(subG);
    subG.connect(gain);
    sub.start(t);
    sub.stop(t + dur + 0.02);
  }

  private synthHarp(ctx: AudioContext, t: number, freq: number, vol: number, dur: number): void {
    const out = this.getMusicTarget(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, t);
    filter.frequency.exponentialRampToValueAtTime(620, t + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    filter.connect(gain);
    gain.connect(out);
    if (this.reverbSend) gain.connect(this.reverbSend);

    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(freq, t);
    o1.connect(filter);
    o1.start(t);
    o1.stop(t + dur + 0.02);

    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(freq * 2, t);
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;
    o2.connect(g2);
    g2.connect(filter);
    o2.start(t);
    o2.stop(t + dur * 0.55);
  }

  private synthTaiko(ctx: AudioContext, t: number, vol: number, startF: number, endF: number, bigReverb: boolean): void {
    const out = this.getMusicTarget(ctx);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(endF, t + 0.14);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
    osc.connect(gain);
    gain.connect(out);
    if (bigReverb && this.reverbSend) gain.connect(this.reverbSend);
    osc.start(t);
    osc.stop(t + 0.26);

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 680;
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.42, t);
    ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    src.start(t);
    src.stop(t + 0.055);
  }

  private synthWarSnare(ctx: AudioContext, t: number, vol: number): void {
    const out = this.getMusicTarget(ctx);
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1850;
    hp.Q.value = 0.85;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(out);
    if (this.reverbSend) gain.connect(this.reverbSend);
    src.start(t);
    src.stop(t + 0.16);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, t);
    body.frequency.exponentialRampToValueAtTime(115, t + 0.06);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(vol * 0.55, t);
    bg.gain.exponentialRampToValueAtTime(0.0008, t + 0.07);
    body.connect(bg);
    bg.connect(out);
    body.start(t);
    body.stop(t + 0.08);
  }

  private synthAnvilCrash(ctx: AudioContext, t: number, vol: number): void {
    const out = this.getMusicTarget(ctx);
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.72);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(out);
    if (this.reverbSend) gain.connect(this.reverbSend);
    src.start(t);
    src.stop(t + 0.75);

    for (const f of [920, 1470, 2310]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      const og = ctx.createGain();
      og.gain.setValueAtTime(vol * 0.14, t);
      og.gain.exponentialRampToValueAtTime(0.0005, t + 0.42);
      o.connect(og);
      og.connect(out);
      if (this.reverbSend) og.connect(this.reverbSend);
      o.start(t);
      o.stop(t + 0.45);
    }
  }

  private synthHat(ctx: AudioContext, t: number, vol: number, dur: number): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getMusicTarget(ctx));
    src.start(t);
    src.stop(t + dur + 0.01);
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

  /** Deux battements de cœur : un combattant ne tient plus qu'à un fil. */
  public playHeartbeat(strength = 1): void {
    const ctx = this.sfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [at, level] of [[0, 0.3], [0.17, 0.2]] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(74, now + at);
      osc.frequency.exponentialRampToValueAtTime(42, now + at + 0.13);
      gain.gain.setValueAtTime(0.0001, now + at);
      gain.gain.exponentialRampToValueAtTime(level * strength, now + at + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + at + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + at);
      osc.stop(now + at + 0.19);
    }
  }

  /** Gémissement bref d'un familier touché. */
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
