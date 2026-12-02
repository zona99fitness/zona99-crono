import type { AudioCue } from '../engine/types';

export interface OscillatorLike {
  type: OscillatorType;
  frequency: { setValueAtTime(value: number, startTime: number): void };
  connect(destination: unknown): void;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface GainLike {
  gain: {
    setValueAtTime(value: number, startTime: number): void;
    linearRampToValueAtTime(value: number, endTime: number): void;
  };
  connect(destination: unknown): void;
}

export interface AudioContextLike {
  readonly currentTime: number;
  readonly state: AudioContextState;
  readonly destination: AudioDestinationNode;
  resume(): Promise<void>;
  createOscillator(): OscillatorLike;
  createGain(): GainLike;
}

type AudioContextFactory = () => AudioContextLike | null;

function defaultAudioContextFactory(): AudioContextLike | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

interface ToneSpec {
  frequency: number;
  durationSec: number;
  offsetSec: number;
  wave: OscillatorType;
}

const CUE_PATTERNS: Record<AudioCue, ToneSpec[]> = {
  tick: [{ frequency: 880, durationSec: 0.11, offsetSec: 0, wave: 'triangle' }],
  go: [{ frequency: 1320, durationSec: 0.45, offsetSec: 0, wave: 'triangle' }],
  round: [{ frequency: 1100, durationSec: 0.35, offsetSec: 0, wave: 'triangle' }],
  rest: [{ frequency: 520, durationSec: 0.4, offsetSec: 0, wave: 'sine' }],
  finish: [
    { frequency: 880, durationSec: 0.14, offsetSec: 0, wave: 'triangle' },
    { frequency: 880, durationSec: 0.14, offsetSec: 0.2, wave: 'triangle' },
    { frequency: 1320, durationSec: 0.55, offsetSec: 0.42, wave: 'triangle' },
  ],
};

export class SoundEngine {
  private ctx: AudioContextLike | null = null;
  private readonly factory: AudioContextFactory;
  private volume = 0.8;
  private muted = false;

  constructor(factory: AudioContextFactory = defaultAudioContextFactory) {
    this.factory = factory;
  }

  private ensureContext(): AudioContextLike | null {
    if (!this.ctx) {
      this.ctx = this.factory();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  setVolume(volume: number): void {
    if (!Number.isFinite(volume)) return;
    this.volume = Math.min(1, Math.max(0, volume));
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  play(cue: AudioCue): void {
    if (this.muted || this.volume <= 0) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    const now = ctx.currentTime;
    const peakGain = Math.min(0.65, this.volume * 0.65);
    const rampSec = 0.005;

    for (const tone of CUE_PATTERNS[cue]) {
      const startAt = now + tone.offsetSec;
      const stopAt = startAt + tone.durationSec;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = tone.wave;
      osc.frequency.setValueAtTime(tone.frequency, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(peakGain, startAt + rampSec);
      gain.gain.setValueAtTime(peakGain, Math.max(startAt + rampSec, stopAt - rampSec));
      gain.gain.linearRampToValueAtTime(0.0001, stopAt);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startAt);
      osc.stop(stopAt);
    }
  }

  playTest(): void {
    const prevMuted = this.muted;
    const prevVol = this.volume;
    if (prevMuted) this.muted = false;
    if (prevVol <= 0) this.volume = 0.5;
    this.play('go');
    this.muted = prevMuted;
    this.volume = prevVol;
  }
}

export const soundEngine = new SoundEngine();
