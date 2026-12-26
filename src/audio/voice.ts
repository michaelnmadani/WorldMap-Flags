// Poppy the narrator: plays pre-recorded clips (public/voice/*.mp3; the grown-up edition's deeper
// voice is in public/voice-atlas) through Web Audio,
// and falls back to the device's own text-to-speech voice (a female one in the kids' edition, a
// deeper one in Atlas) when a clip is missing or the player picked the phone's voice in Settings.
// Lands of Milk and Honey has no recordings: it only ever reads aloud with the phone's voice.
import { audio } from './engine';
import { saidInGrownup, type Say } from './lines';
import { store } from '../core/store';
import { atlas, bible, calm, grownUp, tx } from '../core/edition';

/**
 * Each edition has its own recorded voice: Poppy's for the kids, a deeper one for Atlas.
 * (The Bible edition has no recorded voice: it reads aloud with the phone's own, when asked to.)
 */
export const voiceDir = (): string => (atlas() ? 'voice-atlas' : 'voice');

type CaptionListener = (text: string | null) => void;

const FEMALE_NAMES = [
  'samantha', 'ava', 'allison', 'susan', 'zoe', 'nicky', 'karen', 'moira', 'tessa', 'fiona', 'victoria',
  'kate', 'serena', 'martha', 'catherine', 'veena', 'joanna', 'salli', 'kendra', 'kimberly', 'ivy',
  'aria', 'jenny', 'zira', 'hazel', 'susan', 'libby', 'sonia', 'natasha', 'clara', 'emma', 'michelle',
  'google us english', 'google uk english female', 'female',
];
const MALE_NAMES = [
  'daniel', 'alex', 'fred', 'tom', 'aaron', 'arthur', 'gordon', 'rishi', 'oliver', 'reed', 'rocko',
  'grandpa', 'eddy', 'albert', 'bruce', 'ralph', 'junior', 'jacques', 'thomas', 'david', 'mark',
  'george', 'guy', 'ryan', 'eric', 'male', 'lee', 'nathan', 'evan', 'aaron',
];
const NOVELTY = ['bells', 'boing', 'bubbles', 'cellos', 'wobble', 'bad news', 'good news', 'jester', 'organ', 'superstar', 'trinoids', 'whisper', 'zarvox', 'bahh', 'princess', 'deranged', 'hysterical', 'pipe'];

export function voiceScore(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  if (!/^en([-_]|$)/i.test(v.lang)) return -100;
  if (NOVELTY.some((n) => name.includes(n))) return -50;
  let s = 0;
  const male = MALE_NAMES.some((n) => new RegExp(`\\b${n}\\b`).test(name));
  if (grownUp()) {
    // The grown-up edition's recorded voice is a deep one, so its phone voice leans the same way.
    if (male) s += 30;
  } else {
    const fi = FEMALE_NAMES.findIndex((n) => name.includes(n));
    if (fi >= 0) s += 40 - Math.min(fi, 20);
    if (male) s -= 60;
  }
  if (/premium|enhanced|natural|neural/.test(name)) s += 15;
  if (/en[-_]us/i.test(v.lang)) s += 6;
  else if (/en[-_](gb|au|ie|nz|ca)/i.test(v.lang)) s += 3;
  if (v.localService) s += 2;
  return s;
}

export function englishVoices(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return [];
  return speechSynthesis
    .getVoices()
    .filter((v) => voiceScore(v) > -100)
    .sort((a, b) => voiceScore(b) - voiceScore(a));
}

class Narrator {
  private clips = new Set<string>();
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  private current: AudioBufferSourceNode | null = null;
  private token = 0;
  private listeners = new Set<CaptionListener>();
  private manifestLoaded: Promise<void> | null = null;
  private voicesHooked = false;
  speaking = false;

  init(): Promise<void> {
    // Nothing recorded to fetch in the Bible edition.
    if (bible()) return (this.manifestLoaded ??= Promise.resolve());
    if (!this.manifestLoaded) {
      this.manifestLoaded = fetch(`${voiceDir()}/manifest.json`)
        .then((r) => {
          if (!r.ok) throw new Error('no manifest');
          return r.json();
        })
        .then((m: { clips: string[] }) => {
          this.clips = new Set(m.clips);
        })
        .catch(() => {
          // Try again next time Poppy speaks instead of staying on the device voice all session.
          this.manifestLoaded = null;
        });
      if (!this.voicesHooked && typeof speechSynthesis !== 'undefined') {
        this.voicesHooked = true;
        speechSynthesis.getVoices();
        speechSynthesis.addEventListener?.('voiceschanged', () => speechSynthesis.getVoices());
      }
    }
    return this.manifestLoaded;
  }

  /** Call during the first user gesture so iOS lets us speak later. */
  unlockDeviceVoice(): void {
    if (typeof speechSynthesis === 'undefined') return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    } catch {
      /* ignore */
    }
  }

  onCaption(fn: CaptionListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private talkListeners = new Set<(on: boolean) => void>();

  /** Fires when Poppy starts / stops speaking (drives her mouth). */
  onTalk(fn: (on: boolean) => void): () => void {
    this.talkListeners.add(fn);
    return () => this.talkListeners.delete(fn);
  }

  private talk(on: boolean): void {
    this.talkListeners.forEach((l) => l(on));
  }

  private caption(text: string | null): void {
    this.listeners.forEach((l) => l(text));
  }

  hasClip(id: string): boolean {
    return this.clips.has(id);
  }

  private load(id: string): Promise<AudioBuffer | null> {
    let p = this.buffers.get(id);
    if (!p) {
      p = (async () => {
        if (!this.clips.has(id) || !audio.ctx) return null;
        try {
          const res = await fetch(`${voiceDir()}/${id}.mp3`);
          if (!res.ok) return null;
          const data = await res.arrayBuffer();
          return await new Promise<AudioBuffer>((resolve, reject) => {
            // Old Safari takes callbacks, new browsers return a promise: handle both without a stray rejection.
            const p = audio.ctx!.decodeAudioData(data, resolve, reject) as Promise<AudioBuffer> | undefined;
            p?.then(resolve, reject);
          });
        } catch {
          return null;
        }
      })();
      this.buffers.set(id, p);
      if (this.buffers.size > 80) {
        const oldest = this.buffers.keys().next().value;
        if (oldest !== undefined) this.buffers.delete(oldest);
      }
      // Don't cache failures forever.
      p.then((b) => {
        if (!b) this.buffers.delete(id);
      });
    }
    return p;
  }

  preload(lines: Say[]): void {
    if (store.settings.narrator !== 'poppy') return;
    for (const l of lines) if (!l.silent) void this.load(l.id);
  }

  stop(): void {
    this.token++;
    if (this.current) {
      try {
        this.current.stop();
      } catch {
        /* already stopped */
      }
      this.current = null;
    }
    if (typeof speechSynthesis !== 'undefined' && (speechSynthesis.speaking || speechSynthesis.pending)) {
      speechSynthesis.cancel();
    }
    if (this.speaking) {
      this.speaking = false;
      audio.duck(false);
      this.talk(false);
    }
    this.caption(null);
  }

  /**
   * Say one or more lines in order. Interrupts anything already being said.
   * Resolves when finished (or when interrupted).
   */
  async say(lines: Say | Say[], opts: { caption?: string } = {}): Promise<void> {
    let list = Array.isArray(lines) ? lines : [lines];
    this.stop();
    // The grown-up edition has no chatty guide: only countries, facts and places are spoken or captioned.
    if (grownUp()) {
      list = list.filter((l) => saidInGrownup(l.id));
      if (!list.length) return;
    }
    const token = ++this.token;
    const mode = store.settings.narrator;
    // The guide's own lines are reworded for the grown-up edition; facts and names are shown as written.
    const captionText = opts.caption !== undefined ? tx(opts.caption) : list.map((l) => (l.id.startsWith('p_') ? tx(l.caption) : calm(l.caption))).join(' ');
    if (store.settings.captions && captionText) this.caption(captionText);
    // Quiet lines (the flag-only historical entries) are captioned but never spoken.
    const audible = list.filter((l) => !l.silent);
    if (mode === 'poppy' && !this.clips.size && audible.length) await this.init();
    if (token !== this.token) return;
    if (mode === 'off' || !audible.length) {
      // Keep the caption on screen for a moment so it can be read.
      await new Promise((r) => setTimeout(r, Math.min(4000, 900 + captionText.length * 45)));
      if (token === this.token) this.caption(null);
      return;
    }
    this.speaking = true;
    audio.duck(true);
    this.talk(true);
    try {
      for (const line of audible) {
        if (token !== this.token) return;
        let played = false;
        if (mode === 'poppy' && this.clips.has(line.id)) {
          const buf = await this.load(line.id);
          if (token !== this.token) return;
          // Coming back from the background the sound system can still be waking up: give it a moment
          // rather than switching to the robot voice or skipping the line.
          if (buf && !audio.ready) await audio.wake(700);
          if (token !== this.token) return;
          if (buf && audio.ready) {
            await this.playBuffer(buf, token);
            played = true;
          }
        }
        // Keep one voice: lines marked fallback:false stay quiet if Poppy has no recording yet.
        if (!played && (mode === 'device' || line.fallback !== false)) await this.speakDevice(calm(line.text), token);
        if (token !== this.token) return;
        await new Promise((r) => setTimeout(r, 90));
      }
    } finally {
      if (token === this.token) {
        this.speaking = false;
        audio.duck(false);
        this.talk(false);
        this.caption(null);
      }
    }
  }

  private playBuffer(buf: AudioBuffer, token: number): Promise<void> {
    return new Promise((resolve) => {
      const ctx = audio.ctx!;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const rate = store.settings.voiceRate;
      src.playbackRate.value = rate;
      src.connect(audio.voice);
      this.current = src;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(safety);
        src.onended = null;
        // Make sure a clip that never started (or was cut off) can't start playing later on its own.
        try {
          src.stop();
        } catch {
          /* never started */
        }
        src.disconnect();
        if (this.current === src) this.current = null;
        resolve();
      };
      src.onended = finish;
      // Safety timer in case onended never fires (backgrounded tab).
      const safety = window.setTimeout(finish, (buf.duration / rate) * 1000 + 600);
      if (token !== this.token) return finish();
      src.start();
    });
  }

  private speakDevice(text: string, token: number): Promise<void> {
    return new Promise((resolve) => {
      if (typeof speechSynthesis === 'undefined' || token !== this.token) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      const voices = englishVoices();
      const chosen = voices.find((v) => v.voiceURI === store.settings.deviceVoice) ?? voices[0];
      if (chosen) {
        u.voice = chosen;
        u.lang = chosen.lang;
      } else {
        u.lang = 'en-US';
      }
      u.rate = 0.98 * store.settings.voiceRate;
      u.pitch = grownUp() ? 0.9 : 1.2;
      u.volume = 1;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      u.onend = finish;
      u.onerror = finish;
      setTimeout(finish, 1500 + text.length * 90);
      speechSynthesis.speak(u);
    });
  }
}

export const narrator = new Narrator();
