import { SoundTheme } from '../types/game';

const SOUND_THEME_STORAGE_KEY = 'snake_game_sound_theme_v1';

export const SOUND_THEMES: {
  id: SoundTheme;
  name: string;
  emoji: string;
  description: string;
}[] = [
  {
    id: 'CLASSIC_ARCADE',
    name: 'Classic Arcade',
    emoji: '🕹️',
    description: 'Crisp 8-bit retro blips and nostalgic crash buzzes.',
  },
  {
    id: 'SYNTHWAVE',
    name: 'Synthwave',
    emoji: '🌆',
    description: 'Lush 80s analog detuned plucks and deep bass sweeps.',
  },
  {
    id: 'NATURE',
    name: 'Nature',
    emoji: '🌿',
    description: 'Warm wooden marimba chimes, droplets, and soft thuds.',
  },
];

export function loadSavedSoundTheme(): SoundTheme {
  try {
    const val = localStorage.getItem(SOUND_THEME_STORAGE_KEY);
    if (val === 'CLASSIC_ARCADE' || val === 'SYNTHWAVE' || val === 'NATURE') {
      return val;
    }
  } catch {
    // ignore
  }
  return 'CLASSIC_ARCADE';
}

export function saveSoundTheme(theme: SoundTheme) {
  try {
    localStorage.setItem(SOUND_THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

// Procedural Web Audio API sound effects & theme packs
class AudioManager {
  private ctx: AudioContext | null = null;
  public soundEnabled = true;
  public musicEnabled = false;
  public theme: SoundTheme = loadSavedSoundTheme();
  private musicInterval: number | null = null;
  private musicStep = 0;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setTheme(theme: SoundTheme) {
    this.theme = theme;
    saveSoundTheme(theme);
  }

  public previewTheme(theme: SoundTheme) {
    this.setTheme(theme);
    if (!this.soundEnabled) return;
    this.playComboEat(3);
  }

  public playEat() {
    this.playComboEat(1);
  }

  public playComboEat(combo: number) {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const step = Math.max(0, combo - 1);

    if (this.theme === 'SYNTHWAVE') {
      // Detuned dual-oscillator analog synth pluck through warm lowpass filter
      const scale = [261.63, 311.13, 349.23, 392.0, 466.16, 523.25, 622.25, 783.99];
      const baseFreq = scale[Math.min(scale.length - 1, step)];

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(450, now + 0.16);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(baseFreq, now);
      osc2.frequency.setValueAtTime(baseFreq * 1.006, now); // subtle analog chorus detune

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.17);
      osc2.stop(now + 0.17);
      return;
    }

    if (this.theme === 'NATURE') {
      // Organic water-drop / bamboo marimba chime in pentatonic scale
      const pentatonic = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const freq = pentatonic[Math.min(pentatonic.length - 1, step)];

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.94, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.06);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      overGain.gain.setValueAtTime(0.08, now);
      overGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(this.ctx.destination);
      overGain.connect(this.ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.18);
      overtone.stop(now + 0.1);
      return;
    }

    // Default: CLASSIC_ARCADE
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = combo >= 4 ? 'triangle' : 'sine';
    const baseFreq = Math.min(1100, 440 + step * 75);
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.09);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playSpecialSpawn() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes =
      this.theme === 'NATURE'
        ? [523.25, 587.33, 659.25, 880.0]
        : this.theme === 'SYNTHWAVE'
        ? [392.0, 493.88, 587.33, 783.99]
        : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = this.theme === 'NATURE' ? 'sine' : 'triangle';
      const start = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(start);
      osc.stop(start + 0.14);
    });
  }

  public playSpecialEat() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const arpeggio =
      this.theme === 'NATURE'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : [587.33, 739.99, 880, 1174.66, 1479.98];

    arpeggio.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type =
        this.theme === 'NATURE'
          ? 'sine'
          : this.theme === 'SYNTHWAVE'
          ? 'sawtooth'
          : 'square';
      const startTime = now + i * 0.06;

      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(this.theme === 'SYNTHWAVE' ? 0.1 : 0.15, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.25);
    });
  }

  public playCoin() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = this.theme === 'SYNTHWAVE' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(this.theme === 'NATURE' ? 880 : 987.77, now);
    osc.frequency.setValueAtTime(this.theme === 'NATURE' ? 1174.66 : 1318.51, now + 0.08);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playTimerTick() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = this.theme === 'NATURE' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(this.theme === 'NATURE' ? 720 : 900, now);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playDie() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    if (this.theme === 'SYNTHWAVE') {
      // Deep analog power-down filter sweep
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(196, now);
      osc1.frequency.exponentialRampToValueAtTime(38, now + 0.55);
      osc2.frequency.setValueAtTime(98, now);
      osc2.frequency.exponentialRampToValueAtTime(28, now + 0.55);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(75, now + 0.55);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.56);
      osc2.stop(now + 0.56);
      return;
    }

    if (this.theme === 'NATURE') {
      // Hollow wooden log thud + soft wind rustle decay
      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(160, now);
      thud.frequency.exponentialRampToValueAtTime(42, now + 0.28);

      thudGain.gain.setValueAtTime(0.35, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      thud.connect(thudGain);
      thudGain.connect(this.ctx.destination);
      thud.start(now);
      thud.stop(now + 0.3);

      // Filtered soft noise burst (leaves/brush impact)
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.32);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const bandpass = this.ctx.createBiquadFilter();
      bandpass.type = 'lowpass';
      bandpass.frequency.setValueAtTime(600, now);
      bandpass.frequency.exponentialRampToValueAtTime(140, now + 0.32);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.2, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      noise.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start(now);
      return;
    }

    // Default: CLASSIC_ARCADE
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.45);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playLevelUp() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const chords =
      this.theme === 'NATURE'
        ? [392.0, 493.88, 587.33, 783.99]
        : [440, 554.37, 659.25, 880];
    chords.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = this.theme === 'SYNTHWAVE' ? 'triangle' : 'sine';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playClick() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = this.theme === 'NATURE' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(this.theme === 'NATURE' ? 520 : 600, now);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.03);
  }

  public setSound(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  public setMusic(enabled: boolean) {
    this.musicEnabled = enabled;
    if (enabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  private startMusic() {
    if (this.musicInterval) return;
    this.initContext();

    const bassline = [146.83, 146.83, 174.61, 196.0, 164.81, 164.81, 220.0, 196.0];
    const melody = [293.66, 349.23, 440.0, 523.25, 392.0, 440.0, 329.63, 293.66];

    this.musicInterval = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const bFreq = bassline[this.musicStep % bassline.length];
        const mFreq = melody[this.musicStep % melody.length];

        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = this.theme === 'SYNTHWAVE' ? 'sawtooth' : 'triangle';
        bOsc.frequency.setValueAtTime(bFreq / 2, now);
        bGain.gain.setValueAtTime(this.theme === 'SYNTHWAVE' ? 0.04 : 0.06, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        bOsc.connect(bGain);
        bGain.connect(this.ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.18);

        if (this.musicStep % 2 === 0) {
          const mOsc = this.ctx.createOscillator();
          const mGain = this.ctx.createGain();
          mOsc.type = 'sine';
          mOsc.frequency.setValueAtTime(mFreq, now);
          mGain.gain.setValueAtTime(0.04, now);
          mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          mOsc.connect(mGain);
          mGain.connect(this.ctx.destination);
          mOsc.start(now);
          mOsc.stop(now + 0.15);
        }

        this.musicStep = (this.musicStep + 1) % 16;
      } catch {
        // audio fail-safe
      }
    }, 220);
  }

  private stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const audio = new AudioManager();
