// Cartoon sound effects synthesised with Web Audio (no audio files needed).
import { audio } from './engine';
import { buzz } from '../core/haptics';
import { grownUp } from '../core/edition';

interface ToneOpts {
  freq: number;
  to?: number;
  type?: OscillatorType;
  at?: number;
  dur?: number;
  attack?: number;
  gain?: number;
  detune?: number;
  vibrato?: number;
  filter?: number;
}

function tone(o: ToneOpts): void {
  const ctx = audio.ctx;
  if (!ctx || !audio.ready) return;
  const t0 = ctx.currentTime + (o.at ?? 0);
  const dur = o.dur ?? 0.2;
  const attack = o.attack ?? 0.005;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  if (o.detune) osc.detune.value = o.detune;
  let last: AudioNode = osc;
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.filter;
    osc.connect(f);
    last = f;
  }
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 7;
    lg.gain.value = o.vibrato;
    lfo.connect(lg);
    lg.connect(osc.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.05);
  }
  const peak = o.gain ?? 0.25;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  last.connect(g);
  g.connect(audio.sfx);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

interface NoiseOpts {
  at?: number;
  dur?: number;
  gain?: number;
  type?: BiquadFilterType;
  freq?: number;
  to?: number;
  q?: number;
}

function noise(o: NoiseOpts): void {
  const ctx = audio.ctx;
  const buf = audio.noiseBuffer();
  if (!ctx || !buf || !audio.ready) return;
  const t0 = ctx.currentTime + (o.at ?? 0);
  const dur = o.dur ?? 0.2;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = o.type ?? 'bandpass';
  f.frequency.setValueAtTime(o.freq ?? 1000, t0);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  f.Q.value = o.q ?? 1;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(o.gain ?? 0.2, t0 + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(audio.sfx);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + dur + 0.05);
}

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/** Bell-ish pluck made of a fundamental and a soft overtone. */
function bell(midi: number, at = 0, gain = 0.2, dur = 0.5): void {
  tone({ freq: NOTE(midi), type: 'sine', at, dur, gain });
  tone({ freq: NOTE(midi + 12), type: 'triangle', at, dur: dur * 0.6, gain: gain * 0.35 });
}

export const sfx = {
  tap(): void {
    buzz('tap');
    tone({ freq: 520, to: 780, type: 'sine', dur: 0.08, gain: 0.18 });
  },
  select(): void {
    buzz('tap');
    tone({ freq: 880, type: 'triangle', dur: 0.07, gain: 0.12 });
    tone({ freq: 1320, type: 'sine', at: 0.03, dur: 0.06, gain: 0.08 });
  },
  back(): void {
    tone({ freq: 660, to: 440, type: 'triangle', dur: 0.1, gain: 0.12 });
  },
  correct(): void {
    buzz('success');
    if (grownUp()) {
      // The grown-up edition: a clean two-note chime, with none of the sparkle.
      bell(76, 0, 0.18, 0.3);
      bell(83, 0.1, 0.2, 0.7);
      return;
    }
    bell(84, 0, 0.22, 0.45);
    bell(88, 0.09, 0.22, 0.45);
    bell(91, 0.18, 0.24, 0.7);
    for (let i = 0; i < 6; i++) {
      tone({ freq: 2200 + Math.random() * 2400, type: 'sine', at: 0.2 + i * 0.045, dur: 0.12, gain: 0.05 });
    }
  },
  streak(level: number): void {
    const base = 72 + Math.min(level, 12);
    [0, 4, 7, 12].forEach((s, i) => bell(base + s, 0.35 + i * 0.06, 0.12, 0.3));
  },
  wrong(): void {
    buzz('error');
    if (grownUp()) {
      // Two soft notes stepping down, instead of the cartoon "wah-wah".
      tone({ freq: NOTE(62), type: 'triangle', dur: 0.15, gain: 0.2, filter: 1800 });
      tone({ freq: NOTE(57), type: 'triangle', at: 0.13, dur: 0.32, gain: 0.2, filter: 1800 });
      return;
    }
    tone({ freq: 392, to: 330, type: 'triangle', dur: 0.22, gain: 0.22, vibrato: 6 });
    tone({ freq: 311, to: 233, type: 'triangle', at: 0.2, dur: 0.38, gain: 0.22, vibrato: 8 });
    tone({ freq: 196, to: 117, type: 'square', at: 0.2, dur: 0.35, gain: 0.04, filter: 600 });
  },
  timeUp(): void {
    buzz('error');
    if (grownUp()) {
      tone({ freq: NOTE(67), type: 'triangle', dur: 0.14, gain: 0.18, filter: 1800 });
      tone({ freq: NOTE(67), type: 'triangle', at: 0.16, dur: 0.14, gain: 0.18, filter: 1800 });
      tone({ freq: NOTE(60), type: 'triangle', at: 0.32, dur: 0.4, gain: 0.2, filter: 1800 });
      return;
    }
    tone({ freq: 880, to: 220, type: 'sawtooth', dur: 0.45, gain: 0.08, filter: 1400 });
    noise({ at: 0.05, dur: 0.35, freq: 700, to: 200, gain: 0.08 });
  },
  tick(urgent = false): void {
    tone({ freq: urgent ? 1500 : 1100, type: 'sine', dur: 0.04, gain: urgent ? 0.12 : 0.07 });
  },
  whoosh(): void {
    noise({ dur: 0.55, freq: 300, to: 2400, q: 0.8, gain: 0.12 });
  },
  pop(): void {
    tone({ freq: 300, to: 1200, type: 'sine', dur: 0.09, gain: 0.16 });
  },
  poof(): void {
    noise({ dur: 0.4, type: 'lowpass', freq: 3000, to: 200, gain: 0.25 });
    tone({ freq: 700, to: 180, type: 'sine', dur: 0.3, gain: 0.1 });
  },
  hint(): void {
    bell(91, 0, 0.12, 0.4);
    bell(96, 0.08, 0.1, 0.5);
  },
  star(i: number): void {
    bell(79 + i * 4, 0, 0.22, 0.6);
    tone({ freq: NOTE(91 + i * 4), type: 'sine', at: 0.05, dur: 0.4, gain: 0.06 });
  },
  stamp(): void {
    buzz('bump');
    tone({ freq: 160, to: 60, type: 'sine', dur: 0.18, gain: 0.35 });
    noise({ dur: 0.08, type: 'lowpass', freq: 1500, gain: 0.2 });
  },
  heart(): void {
    buzz('error');
    // It always follows a wrong answer; in the grown-up edition that one sound is enough.
    if (grownUp()) return;
    tone({ freq: 523, to: 494, type: 'triangle', dur: 0.15, gain: 0.15 });
    tone({ freq: 392, to: 262, type: 'triangle', at: 0.14, dur: 0.35, gain: 0.15 });
  },
  sticker(): void {
    buzz('success');
    [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => tone({ freq: NOTE(n), type: 'sine', at: i * 0.05, dur: 0.35, gain: 0.1 }));
    noise({ at: 0.3, dur: 0.6, type: 'highpass', freq: 6000, gain: 0.04 });
  },
  count(): void {
    tone({ freq: 1800 + Math.random() * 300, type: 'square', dur: 0.025, gain: 0.025, filter: 4000 });
  },
  fanfare(): void {
    const seq: [number, number, number][] = [
      [67, 0, 0.14],
      [72, 0.14, 0.14],
      [76, 0.28, 0.14],
      [79, 0.42, 0.5],
    ];
    for (const [n, at, d] of seq) {
      tone({ freq: NOTE(n), type: 'sawtooth', at, dur: d + 0.12, gain: 0.07, filter: 2200 });
      tone({ freq: NOTE(n), type: 'triangle', at, dur: d + 0.12, gain: 0.12 });
    }
    [72, 76, 79, 84].forEach((n) => tone({ freq: NOTE(n), type: 'triangle', at: 0.42, dur: 0.9, gain: 0.06 }));
  },
  highScore(): void {
    sfx.fanfare();
    for (let i = 0; i < 5; i++) {
      noise({ at: 0.6 + i * 0.22, dur: 0.25, type: 'highpass', freq: 3000, gain: 0.08 });
      tone({ freq: 400 + Math.random() * 600, to: 1600, type: 'sine', at: 0.5 + i * 0.22, dur: 0.12, gain: 0.05 });
    }
  },
  /** Party horn and pops for Poppy's "Balloon-tastic!". */
  party(): void {
    tone({ freq: 392, to: 784, type: 'sawtooth', dur: 0.32, gain: 0.07, filter: 1800, vibrato: 14 });
    tone({ freq: 784, to: 1046, type: 'square', at: 0.3, dur: 0.22, gain: 0.04, filter: 2400 });
    for (let i = 0; i < 4; i++) {
      noise({ at: 0.45 + i * 0.13, dur: 0.06, type: 'bandpass', freq: 1400 + i * 500, gain: 0.16 });
      bell(88 + i * 3, 0.45 + i * 0.13, 0.12, 0.3);
    }
  },
  firework(): void {
    tone({ freq: 300, to: 1500, type: 'sine', dur: 0.25, gain: 0.04 });
    noise({ at: 0.25, dur: 0.5, type: 'lowpass', freq: 2500, to: 300, gain: 0.18 });
  },
};
