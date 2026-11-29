// A small looping background tune (ukulele-ish chords, bouncy bass, soft drums).
import { audio } from './engine';

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// 16th-note grid, 8 bars of 4/4 = 128 steps. Chords: C | Am | F | G | C | Am | F | G
const CHORDS = [
  [60, 64, 67],
  [57, 60, 64],
  [53, 57, 60],
  [55, 59, 62],
  [60, 64, 67],
  [57, 60, 64],
  [53, 57, 60],
  [55, 59, 62],
];
const BASS = [48, 45, 41, 43, 48, 45, 41, 43];

// Melody as [step, midi, lengthInSteps]; pentatonic so it always sounds friendly.
const MELODY: [number, number, number][] = [
  [0, 72, 4], [4, 76, 2], [6, 79, 2], [8, 81, 4], [12, 79, 4],
  [16, 76, 4], [20, 72, 2], [22, 74, 2], [24, 76, 8],
  [32, 81, 4], [36, 79, 2], [38, 76, 2], [40, 74, 4], [44, 72, 4],
  [48, 74, 4], [52, 76, 2], [54, 79, 2], [56, 74, 8],
  [64, 72, 2], [66, 76, 2], [68, 79, 2], [70, 84, 6], [76, 81, 4],
  [80, 81, 4], [84, 79, 2], [86, 76, 2], [88, 72, 8],
  [96, 81, 2], [98, 79, 2], [100, 76, 2], [102, 74, 2], [104, 72, 4], [108, 74, 4],
  [112, 74, 4], [116, 71, 4], [120, 72, 8],
];

type Track = 'menu' | 'game';

class Music {
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private track: Track = 'menu';
  private bpm = 108;
  playing = false;

  start(track: Track = 'menu'): void {
    this.track = track;
    this.bpm = track === 'menu' ? 108 : 96;
    if (this.playing || !audio.ctx) return;
    this.playing = true;
    this.step = 0;
    this.nextTime = audio.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  setTrack(track: Track): void {
    if (!this.playing) return this.start(track);
    this.track = track;
    this.bpm = track === 'menu' ? 108 : 96;
  }

  stop(): void {
    this.playing = false;
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  private schedule(): void {
    const ctx = audio.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const stepDur = 60 / this.bpm / 4;
    // Recover gracefully after the app was in the background.
    if (this.nextTime < ctx.currentTime - 0.5) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime, stepDur);
      this.nextTime += stepDur;
      this.step = (this.step + 1) % 128;
    }
  }

  private playStep(step: number, t: number, sd: number): void {
    const bar = Math.floor(step / 16);
    const inBar = step % 16;
    const game = this.track === 'game';
    // Bass on beats 1 and 3 (+ a little pickup).
    if (inBar === 0 || inBar === 8) this.pluck(NOTE(BASS[bar]), t, sd * 6, 'triangle', 0.16);
    if (!game && inBar === 14) this.pluck(NOTE(BASS[bar] + 7), t, sd * 2, 'triangle', 0.1);
    // Ukulele-style chord strums on the off-beats.
    if (inBar === 4 || inBar === 12 || (!game && inBar === 10)) {
      CHORDS[bar].forEach((n, i) => this.pluck(NOTE(n + 12), t + i * 0.012, sd * 3, 'triangle', game ? 0.035 : 0.05));
    }
    // Melody (menu only — the game track stays calm so kids can think).
    if (!game) {
      for (const [s, n, len] of MELODY) if (s === step) this.pluck(NOTE(n), t, sd * len, 'square', 0.035, 2600);
    } else if (inBar % 4 === 2) {
      const n = CHORDS[bar][(inBar / 4) % 3 | 0] + 24;
      this.pluck(NOTE(n), t, sd * 2, 'sine', 0.03);
    }
    // Drums.
    if (inBar === 0 || inBar === 8) this.kick(t);
    if (!game && (inBar === 4 || inBar === 12)) this.snare(t);
    if (inBar % 2 === 0) this.hat(t, inBar % 4 === 2 ? 0.02 : 0.01);
  }

  private pluck(freq: number, t: number, dur: number, type: OscillatorType, gain: number, filter?: number): void {
    const ctx = audio.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    let last: AudioNode = o;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filter;
      o.connect(f);
      last = f;
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.08, dur));
    last.connect(g);
    g.connect(audio.music);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private kick(t: number): void {
    const ctx = audio.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g);
    g.connect(audio.music);
    o.start(t);
    o.stop(t + 0.2);
  }

  private noiseHit(t: number, dur: number, freq: number, gain: number, type: BiquadFilterType): void {
    const ctx = audio.ctx!;
    const buf = audio.noiseBuffer();
    if (!buf) return;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(audio.music);
    s.start(t, Math.random());
    s.stop(t + dur + 0.02);
  }

  private snare(t: number): void {
    this.noiseHit(t, 0.12, 1800, 0.07, 'bandpass');
  }

  private hat(t: number, gain: number): void {
    this.noiseHit(t, 0.03, 8000, gain, 'highpass');
  }
}

export const music = new Music();
