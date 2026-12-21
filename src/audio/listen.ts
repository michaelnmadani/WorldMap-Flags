// Microphone input for voice answers. Two engines behind one interface:
//  - the iPhone and Android apps use the phone's own speech recogniser through a Capacitor plugin;
//  - browsers use the Web Speech API where it exists (Safari, Chrome, Edge).
import { Capacitor } from '@capacitor/core';

export type ListenState = 'listening' | 'off' | 'denied' | 'unsupported';
export type HeardHandler = (text: string, final: boolean) => void;

interface WebRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function webCtor(): (new () => WebRecognition) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => WebRecognition) | null;
}

const isNative = () => Capacitor.isNativePlatform();

class VoiceInput {
  private wanted = false;
  private handler: HeardHandler | null = null;
  private onState: ((s: ListenState) => void) | null = null;
  private rec: WebRecognition | null = null;
  private restartTimer = 0;
  private watchTimer = 0;
  private nativeHandles: { remove: () => Promise<void> }[] = [];
  private fails = 0;
  /** goes up on every start/stop, so a slow start that was overtaken gives up */
  private gen = 0;
  state: ListenState = 'off';

  get supported(): boolean {
    return isNative() || webCtor() !== null;
  }

  private setState(s: ListenState): void {
    this.state = s;
    this.onState?.(s);
  }

  /** Start listening. Resolves false if the microphone can't be used. */
  async start(handler: HeardHandler, onState?: (s: ListenState) => void): Promise<boolean> {
    this.stop();
    this.handler = handler;
    this.onState = onState ?? null;
    if (!this.supported) {
      this.setState('unsupported');
      return false;
    }
    this.wanted = true;
    this.fails = 0;
    return isNative() ? this.startNative(this.gen) : this.startWeb();
  }

  stop(): void {
    this.gen++;
    this.wanted = false;
    window.clearTimeout(this.restartTimer);
    window.clearInterval(this.watchTimer);
    if (this.rec) {
      const r = this.rec;
      this.rec = null;
      r.onend = null;
      r.onresult = null;
      r.onerror = null;
      try {
        r.abort();
      } catch {
        /* not running */
      }
    }
    if (this.nativeHandles.length) {
      const handles = this.nativeHandles;
      this.nativeHandles = [];
      void this.native().then(async ({ SpeechRecognition: p }) => {
        for (const h of handles) await h.remove().catch(() => {});
        await p.stop().catch(() => {});
      });
    }
    if (this.state === 'listening') this.setState('off');
    this.handler = null;
  }

  /** Throw away what has been heard so far (the recogniser restarts by itself). */
  reset(): void {
    if (!this.wanted) return;
    if (isNative()) {
      void this.native().then(({ SpeechRecognition: p }) => p.stop().catch(() => {}));
    } else if (this.rec) {
      try {
        this.rec.abort();
      } catch {
        /* not running */
      }
    }
  }

  // ---------------------------------------------------------------- browser
  private startWeb(): boolean {
    const Ctor = webCtor();
    if (!Ctor || !this.wanted) return false;
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.onresult = (ev) => {
      this.fails = 0;
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        for (let j = 0; j < r.length; j++) this.handler?.(r[j].transcript, r.isFinal);
      }
    };
    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        this.wanted = false;
        this.setState('denied');
      } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        this.fails++;
      }
    };
    rec.onend = () => {
      if (this.rec !== rec) return;
      this.rec = null;
      if (!this.wanted) return;
      // Browsers stop after a pause in speech: start again, backing off if it keeps failing.
      if (this.fails >= 4) {
        this.wanted = false;
        this.setState('unsupported');
        return;
      }
      this.restartTimer = window.setTimeout(() => this.startWeb(), 250 + this.fails * 700);
    };
    try {
      rec.start();
    } catch {
      return false;
    }
    this.rec = rec;
    this.setState('listening');
    return true;
  }

  // ---------------------------------------------------------------- iPhone and Android apps
  /** The module, not the plugin in it: returned by itself a plugin is taken for a promise, and never arrives. */
  private native() {
    return import('@capacitor-community/speech-recognition');
  }

  private async startNative(gen: number): Promise<boolean> {
    try {
      const { SpeechRecognition: plugin } = await this.native();
      const { available } = await plugin.available();
      if (!available) {
        this.setState('unsupported');
        return false;
      }
      let perm = await plugin.checkPermissions();
      if (perm.speechRecognition !== 'granted') perm = await plugin.requestPermissions();
      if (perm.speechRecognition !== 'granted') {
        this.wanted = false;
        this.setState('denied');
        return false;
      }
      if (gen !== this.gen) return false;
      const results = await plugin.addListener('partialResults', (data) => {
        this.fails = 0;
        for (const m of data.matches ?? []) this.handler?.(m, false);
      });
      const status = await plugin.addListener('listeningState', (data) => {
        // Apple's recogniser stops by itself after about a minute or a long pause.
        if (data.status === 'stopped' && this.wanted && gen === this.gen) {
          window.clearTimeout(this.restartTimer);
          this.restartTimer = window.setTimeout(() => void this.listenNative(), 300);
        }
      });
      if (gen !== this.gen) {
        // stop() ran while we were setting up: don't leave listeners behind.
        void results.remove();
        void status.remove();
        return false;
      }
      this.nativeHandles.push(results, status);
      await this.listenNative();
      if (Capacitor.getPlatform() === 'android') this.watchAndroid(gen);
      return true;
    } catch {
      this.setState('unsupported');
      return false;
    }
  }

  /**
   * Android's recogniser gives up after a few seconds of silence and says nothing about it,
   * so look now and then and start it again.
   */
  private watchAndroid(gen: number): void {
    window.clearInterval(this.watchTimer);
    let quiet = 0;
    this.watchTimer = window.setInterval(() => {
      void this.native()
        .then(({ SpeechRecognition: p }) => p.isListening())
        .then(({ listening }) => {
          if (!this.wanted || gen !== this.gen) return;
          // Two looks in a row: between two starts it is briefly not listening either.
          quiet = listening ? 0 : quiet + 1;
          if (quiet < 2) return;
          quiet = 0;
          void this.listenNative();
        })
        .catch(() => {});
    }, 1000);
  }

  private async listenNative(): Promise<void> {
    if (!this.wanted) return;
    try {
      const { SpeechRecognition: plugin } = await this.native();
      this.setState('listening');
      // Not awaited on purpose: with partial results the call returns straight away.
      void plugin.start({ language: 'en-US', maxResults: 3, partialResults: true, popup: false }).catch(() => {
        this.fails++;
        if (this.wanted && this.fails < 4) this.restartTimer = window.setTimeout(() => void this.listenNative(), 800);
        else if (this.wanted) this.setState('unsupported');
      });
    } catch {
      this.setState('unsupported');
    }
  }
}

export const voiceInput = new VoiceInput();
