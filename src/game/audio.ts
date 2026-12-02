import { RegionInfo } from './types';

type Mood = RegionInfo['ambientMood'] | 'boss' | 'title';

export class AdaptiveAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private muted = false;
  private musicVol = 0.45;
  private sfxVol = 0.65;

  private currentMood: Mood = 'title';
  private stepTimer: number | null = null;
  private noteIndex = 0;
  private initialized = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.initialized) {
      this.initialized = true;
      this.startMusicSequencer();
    }
  }

  public setSettings(muted: boolean, musicVol: number, sfxVol: number): void {
    this.muted = muted;
    this.musicVol = musicVol;
    this.sfxVol = sfxVol;
    this.applyVolumes();
  }

  public setMood(mood: Mood): void {
    if (this.currentMood !== mood) {
      this.currentMood = mood;
      this.noteIndex = 0;
    }
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.05);
    this.musicGain.gain.setTargetAtTime(this.musicVol * 0.35, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.55, now, 0.04);
  }

  private startMusicSequencer(): void {
    if (this.stepTimer !== null) window.clearInterval(this.stepTimer);
    this.stepTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.musicVol <= 0.01) return;
      this.playSequencerStep();
    }, 620);
  }

  private playSequencerStep(): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;

    // Curated harmonic scales per mood (in Hz)
    const scales: Record<Mood, number[]> = {
      title: [261.63, 329.63, 392.0, 493.88, 523.25, 440.0, 392.0, 329.63],
      village: [293.66, 369.99, 440.0, 587.33, 554.37, 440.0, 369.99, 329.63],
      forest: [246.94, 293.66, 369.99, 440.0, 493.88, 369.99, 329.63, 293.66],
      frost: [329.63, 440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 440.0],
      underwater: [220.0, 277.18, 329.63, 415.3, 493.88, 415.3, 329.63, 277.18],
      desert: [220.0, 233.08, 293.66, 349.23, 440.0, 349.23, 293.66, 233.08],
      shadow: [146.83, 174.61, 207.65, 220.0, 261.63, 207.65, 174.61, 164.81],
      celestial: [392.0, 493.88, 587.33, 739.99, 783.99, 659.25, 587.33, 493.88],
      ruins: [196.0, 246.94, 293.66, 369.99, 440.0, 369.99, 293.66, 246.94],
      void: [130.81, 155.56, 185.0, 233.08, 246.94, 185.0, 155.56, 123.47],
      boss: [146.83, 146.83, 220.0, 233.08, 293.66, 233.08, 174.61, 164.81],
    };

    const notes = scales[this.currentMood] || scales.village;
    const freq = notes[this.noteIndex % notes.length];
    const isDownbeat = this.noteIndex % 4 === 0;
    this.noteIndex++;

    // Lead voice (warm piano/harp/brass depending on mood)
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    if (this.currentMood === 'boss' || this.currentMood === 'void' || this.currentMood === 'shadow') {
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isDownbeat ? 900 : 620, t);
    } else if (this.currentMood === 'frost' || this.currentMood === 'celestial') {
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, t);
    } else {
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t);
    }

    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(isDownbeat ? 0.22 : 0.14, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.95);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 1.0);

    // Warm orchestral bass pad on downbeat
    if (isDownbeat) {
      const bass = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bass.type = this.currentMood === 'boss' ? 'sawtooth' : 'sine';
      bass.frequency.setValueAtTime(freq * 0.5, t);
      bGain.gain.setValueAtTime(0.001, t);
      bGain.gain.linearRampToValueAtTime(0.18, t + 0.2);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
      bass.connect(bGain);
      bGain.connect(this.musicGain);
      bass.start(t);
      bass.stop(t + 2.25);
    }
  }

  public playSwordSwing(comboStep = 0): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 260 + comboStep * 65;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.14);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playHitImpact(heavy = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 180 : 240, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + (heavy ? 0.22 : 0.12));
    g.gain.setValueAtTime(heavy ? 0.36 : 0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.24 : 0.13));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  public playParryClang(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    [880, 1320].forEach((freq) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playBowShot(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.16);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playMagicCast(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    [330, 495, 660, 990].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 1.4, t + idx * 0.04 + 0.25);
      g.gain.setValueAtTime(0.16, t + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.04 + 0.3);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t + idx * 0.04);
      osc.stop(t + idx * 0.04 + 0.32);
    });
  }

  public playFootstep(inWater = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(inWater ? 340 : 110, t);
    osc.frequency.exponentialRampToValueAtTime(inWater ? 140 : 55, t + 0.07);
    g.gain.setValueAtTime(inWater ? 0.11 : 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  public playChime(fanfare = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = fanfare ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.08);
      g.gain.setValueAtTime(0.22, t + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.46);
    });
  }

  public playBossRoar(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.7);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.76);
  }

  public dispose(): void {
    if (this.stepTimer !== null) window.clearInterval(this.stepTimer);
    if (this.ctx) this.ctx.close().catch(() => {});
  }
}
