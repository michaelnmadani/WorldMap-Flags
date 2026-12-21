// Android apps run in a WebView, which has no speechSynthesis: the phone's own voice is there, but
// only through a plugin. This puts the small part of speechSynthesis the game uses on top of that
// plugin, so everything else can go on asking for speechSynthesis on every platform.
import { Capacitor } from '@capacitor/core';

type Voice = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'voiceURI' | 'localService' | 'default'>;

class Utterance {
  voice: Voice | null = null;
  lang = 'en-US';
  rate = 1;
  pitch = 1;
  volume = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly text: string) {}
}

// The plugin stays inside its module: returned by itself it would be taken for a promise, and never arrive.
const plugin = () => import('@capacitor-community/text-to-speech');

class Speech extends EventTarget {
  private voices: Voice[] = [];
  private current: Utterance | null = null;
  readonly pending = false;

  get speaking(): boolean {
    return this.current !== null;
  }

  getVoices(): Voice[] {
    return this.voices;
  }

  /** The phone's speech service takes a moment to start, so ask again until it lists its voices. */
  async loadVoices(tries = 6): Promise<void> {
    try {
      const { TextToSpeech } = await plugin();
      const { voices } = await TextToSpeech.getSupportedVoices();
      this.voices = voices;
    } catch {
      /* not started yet */
    }
    if (this.voices.length) this.dispatchEvent(new Event('voiceschanged'));
    else if (tries > 1) setTimeout(() => void this.loadVoices(tries - 1), 700);
  }

  speak(u: Utterance): void {
    // The silent line that wakes the voice up on iPhones is not needed here.
    if (!u.text.trim() || u.volume === 0) return u.onend?.();
    this.current = u;
    const done = (how: 'onend' | 'onerror') => {
      if (this.current === u) this.current = null;
      u[how]?.();
    };
    const voice = u.voice ? this.voices.indexOf(u.voice) : -1;
    plugin()
      .then(({ TextToSpeech }) => (this.current === u ? TextToSpeech.speak({ text: u.text, lang: u.lang, rate: u.rate, pitch: u.pitch, volume: u.volume, ...(voice >= 0 ? { voice } : {}) }) : undefined))
      .then(
        () => done('onend'),
        () => done('onerror'),
      );
  }

  cancel(): void {
    this.current = null;
    void plugin()
      .then(({ TextToSpeech }) => TextToSpeech.stop())
      .catch(() => {});
  }
}

export function installAndroidSpeech(): void {
  if (Capacitor.getPlatform() !== 'android' || 'speechSynthesis' in window) return;
  const speech = new Speech();
  Object.assign(window, { speechSynthesis: speech, SpeechSynthesisUtterance: Utterance });
  void speech.loadVoices();
}
