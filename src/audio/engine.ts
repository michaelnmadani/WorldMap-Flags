// Shared Web Audio graph: master -> { sfx, music, voice } with ducking while Poppy talks.

type Ctx = AudioContext;

class AudioEngine {
  ctx: Ctx | null = null;
  master!: GainNode;
  sfx!: GainNode;
  music!: GainNode;
  voice!: GainNode;
  private musicLevel = 0.35;
  private sfxLevel = 0.8;
  private ducked = false;
  private noise: AudioBuffer | null = null;
  private unlocked = false;

  /** Create (or resume) the AudioContext. Must run inside a user gesture on iOS. */
  unlock(): void {
    try {
      if (!this.ctx) {
        const AC: typeof AudioContext | undefined =
          window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC({ latencyHint: 'interactive' });
        // iOS pauses sound after a phone call, Siri or the microphone starting: pick it back up.
        this.ctx.onstatechange = () => {
          if (document.visibilityState === 'visible') this.resumeIfNeeded();
        };
        this.master = this.ctx.createGain();
        this.master.gain.value = 1;
        this.master.connect(this.ctx.destination);
        this.sfx = this.ctx.createGain();
        this.music = this.ctx.createGain();
        this.voice = this.ctx.createGain();
        this.sfx.gain.value = this.sfxLevel;
        this.music.gain.value = this.musicLevel;
        this.voice.gain.value = 1;
        // A gentle compressor keeps sudden sounds friendly on phone speakers.
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 3;
        this.sfx.connect(comp);
        this.music.connect(comp);
        this.voice.connect(comp);
        comp.connect(this.master);
      }
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
      if (!this.unlocked) {
        // iOS: playing a silent buffer during the gesture unlocks output.
        const b = this.ctx.createBuffer(1, 1, 22050);
        const s = this.ctx.createBufferSource();
        s.buffer = b;
        s.connect(this.ctx.destination);
        s.start(0);
        this.unlocked = true;
      }
    } catch {
      /* audio unavailable: game still works silently */
    }
  }

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  get now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  setSfxVolume(v: number, on: boolean): void {
    this.sfxLevel = on ? v : 0;
    if (this.ctx) this.sfx.gain.setTargetAtTime(this.sfxLevel, this.ctx.currentTime, 0.02);
  }

  setMusicVolume(v: number, on: boolean): void {
    this.musicLevel = on ? v : 0;
    this.applyMusic();
  }

  duck(on: boolean): void {
    this.ducked = on;
    this.applyMusic();
  }

  private applyMusic(): void {
    if (!this.ctx) return;
    const target = this.ducked ? this.musicLevel * 0.35 : this.musicLevel;
    this.music.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  noiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.noise) {
      const len = this.ctx.sampleRate * 1.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  /** Try to get sound running again, waiting up to `ms`. Resolves true when it is. */
  async wake(ms: number): Promise<boolean> {
    if (!this.ctx) return false;
    if (this.ctx.state !== 'running') {
      await Promise.race([this.ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
    }
    return this.ready;
  }

  /** Silence everything while the app is in the background (resumeIfNeeded starts it again). */
  sleep(): void {
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {});
  }

  /** Keep the context alive when the app comes back from the background. */
  resumeIfNeeded(): void {
    if (this.ctx && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
  }
}

export const audio = new AudioEngine();

export function installAudioUnlock(onFirst?: () => void): void {
  let first = true;
  const handler = () => {
    audio.unlock();
    if (first) {
      first = false;
      onFirst?.();
    }
  };
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) {
    document.addEventListener(ev, handler, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') audio.resumeIfNeeded();
    // iPhones silence an app that is put away; Android lets the music play on, so stop it here.
    else if (/Android/i.test(navigator.userAgent)) audio.sleep();
  });
}
