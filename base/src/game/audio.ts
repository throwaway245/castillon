class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private volume = 0.55;
  private musicMode: 'day' | 'night' | 'menu' | 'off' = 'menu';
  private musicTimer: number | null = null;
  private step = 0;
  private lastHarvestAt = 0;
  private lastShotAt = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.sfxGain.gain.value = 0.62;
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyGain();
      this.startMusicLoop();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGain();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.applyGain();
  }

  public setMusicMode(mode: 'day' | 'night' | 'menu' | 'off'): void {
    this.musicMode = mode;
  }

  private applyGain(): void {
    if (!this.masterGain || !this.ctx) return;
    this.masterGain.gain.setTargetAtTime(
      this.muted ? 0 : this.volume,
      this.ctx.currentTime,
      0.06
    );
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    // Relaxing medieval-pentatonic harp/lute by day, subtle warm war-drum & cello pulse by night
    const dayScale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const dayPattern = [0, 2, 3, 5, 4, 3, 2, 1, 0, 3, 4, 6, 5, 4, 3, 2];
    const nightBass = [110.0, 110.0, 130.81, 98.0, 110.0, 110.0, 146.83, 123.47];
    const nightLead = [329.63, 0, 349.23, 0, 392.0, 329.63, 293.66, 0];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') {
        return;
      }
      if (this.musicMode === 'off') return;
      const now = this.ctx.currentTime;

      if (this.musicMode === 'day' || this.musicMode === 'menu') {
        const idx = dayPattern[this.step % dayPattern.length];
        const freq = dayScale[idx];
        // Soft plucked lute note
        if (this.step % 2 === 0 || Math.random() > 0.32) {
          this.playPluck(freq, 0.24, 1.15, now);
        }
        // Occasional warm lower fifth drone
        if (this.step % 4 === 0) {
          const root = this.step % 16 < 8 ? 130.81 : 146.83;
          this.playWarmPad(root, 0.14, 1.9, now);
        }
      } else if (this.musicMode === 'night') {
        const bFreq = nightBass[this.step % nightBass.length];
        // Deep low string pulse
        if (this.step % 2 === 0) {
          this.playWarmPad(bFreq, 0.28, 0.72, now, 'sawtooth', 320);
        }
        // Soft wooden war drum thump
        if (this.step % 2 === 0) {
          this.playDrum(this.step % 4 === 0 ? 78 : 62, 0.22, now);
        }
        const lead = nightLead[this.step % nightLead.length];
        if (lead > 0 && this.step % 2 === 1) {
          this.playPluck(lead, 0.14, 0.65, now);
        }
      }
      this.step = (this.step + 1) % 64;
    }, 460);
  }

  private playPluck(freq: number, vol: number, dur: number, when: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.2, when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.1), when + dur);
    gain.gain.setValueAtTime(0.001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(when);
    osc.stop(when + dur + 0.04);
  }

  private playWarmPad(
    freq: number,
    vol: number,
    dur: number,
    when: number,
    type: OscillatorType = 'sine',
    cutoff = 500
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, when);
    gain.gain.setValueAtTime(0.001, when);
    gain.gain.linearRampToValueAtTime(vol, when + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  private playDrum(pitch: number, vol: number, when: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 1.6, when);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, when + 0.18);
    gain.gain.setValueAtTime(vol, when);
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.22);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(when);
    osc.stop(when + 0.25);
  }

  // --- Soft tactile SFX ---

  public click(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public build(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.09].forEach((offset, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 190 : 285, now + offset);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 110 : 195, now + offset + 0.12);
      g.gain.setValueAtTime(0.26, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  public socketRune(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, now + i * 0.055);
      g.gain.setValueAtTime(0.18, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.38);
    });
  }

  public pickupRune(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880, 1174.66].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.2, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.38);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.4);
    });
  }

  public harvest(kind: 'wood' | 'stone' | 'gold'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHarvestAt < 90) return;
    this.lastHarvestAt = nowMs;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === 'wood') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240 + Math.random() * 40, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.075);
    } else if (kind === 'stone') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(780 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660 + Math.random() * 120, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.09);
    }
    g.gain.setValueAtTime(kind === 'stone' ? 0.07 : 0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public shoot(style: 'wand' | 'arcane' | 'holy' | 'necro' | 'catapult' | 'laser'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastShotAt < 55) return;
    this.lastShotAt = nowMs;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    if (style === 'catapult') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.18);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    } else if (style === 'laser') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620 + Math.random() * 60, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.12);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else if (style === 'holy') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.11);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (style === 'necro') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(170, now + 0.11);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(style === 'arcane' ? 680 : 560, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.085);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    }
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public explosion(big = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = big ? 0.42 : 0.22;
    // White noise burst through lowpass
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 580 : 420, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(big ? 0.38 : 0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    noise.start(now);
  }

  public warHorn(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [116.54, 174.61].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 0.96, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.25);
      osc.frequency.setValueAtTime(freq, now + 0.9);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 1.45);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.linearRampToValueAtTime(760, now + 0.4);
      filter.frequency.exponentialRampToValueAtTime(240, now + 1.45);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.22 : 0.14, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.48);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 1.5);
    });
  }

  public dawnFanfare(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.001, now + i * 0.09);
      g.gain.linearRampToValueAtTime(0.2, now + i * 0.09 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.85);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.9);
    });
  }

  public spell(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.35);
    g.gain.setValueAtTime(0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public enemyDie(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320 + Math.random() * 70, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public rally(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [440, 587.33].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.18, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.28);
    });
  }

  public defeat(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [293.66, 261.63, 220.0, 174.61].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 460;
      osc.frequency.setValueAtTime(f, now + i * 0.2);
      g.gain.setValueAtTime(0.16, now + i * 0.2);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.2 + 0.55);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.2);
      osc.stop(now + i * 0.2 + 0.6);
    });
  }
}

export const sound = new SoundEngine();
