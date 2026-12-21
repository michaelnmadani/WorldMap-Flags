import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A Capacitor plugin answers to every name it is asked for, "then" included. Handing one back from
// an async function makes JavaScript treat it as a promise, which never finishes: the phone's voice
// and voice answers then wait for ever. These plugins behave like the real ones.
const likeCapacitor = <T extends object>(methods: T): T =>
  new Proxy(methods, {
    get: (t, name) => (name in t ? t[name as keyof T] : () => Promise.reject(new Error(`"${String(name)}()" is not implemented`))),
  });

const speak = vi.fn(async () => {});
const start = vi.fn(async () => ({}));

describe('in the apps', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('window', Object.assign(new EventTarget(), { setInterval, clearInterval, setTimeout, clearTimeout }));
    vi.doMock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } }));
    vi.doMock('@capacitor-community/text-to-speech', () => ({
      TextToSpeech: likeCapacitor({ speak, stop: async () => {}, getSupportedVoices: async () => ({ voices: [{ name: 'a', lang: 'en-US' }] }) }),
    }));
    vi.doMock('@capacitor-community/speech-recognition', () => ({
      SpeechRecognition: likeCapacitor({
        available: async () => ({ available: true }),
        checkPermissions: async () => ({ speechRecognition: 'granted' }),
        addListener: async () => ({ remove: async () => {} }),
        isListening: async () => ({ listening: true }),
        stop: async () => {},
        start,
      }),
    }));
  });
  afterEach(() => {
    vi.doUnmock('@capacitor/core');
    vi.doUnmock('@capacitor-community/text-to-speech');
    vi.doUnmock('@capacitor-community/speech-recognition');
    vi.unstubAllGlobals();
  });

  it("the phone's own voice lists its voices and speaks", { timeout: 2000 }, async () => {
    const { installAndroidSpeech } = await import('../../src/audio/androidSpeech');
    installAndroidSpeech();
    const w = window as unknown as { speechSynthesis: SpeechSynthesis; SpeechSynthesisUtterance: typeof SpeechSynthesisUtterance };
    await vi.waitFor(() => expect(w.speechSynthesis.getVoices()).toHaveLength(1));
    const u = new w.SpeechSynthesisUtterance('Hello');
    await new Promise<void>((done) => {
      u.onend = () => done();
      w.speechSynthesis.speak(u);
      expect(w.speechSynthesis.speaking).toBe(true);
    });
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ text: 'Hello' }));
    expect(w.speechSynthesis.speaking).toBe(false);
  });

  it('voice answers start listening', { timeout: 2000 }, async () => {
    const { voiceInput } = await import('../../src/audio/listen');
    expect(await voiceInput.start(() => {})).toBe(true);
    expect(voiceInput.state).toBe('listening');
    expect(start).toHaveBeenCalled();
    voiceInput.stop();
    expect(voiceInput.state).toBe('off');
  });
});
