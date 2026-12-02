import { describe, it, expect } from 'vitest';
import { SoundEngine, type AudioContextLike } from '../../src/audio/soundEngine';

interface ScheduledTone {
  frequency: number;
  startTime: number;
  stopTime: number;
  type: OscillatorType;
}

function createFakeAudioContext() {
  const tones: ScheduledTone[] = [];
  let resumed = false;

  const ctx: AudioContextLike = {
    currentTime: 10,
    state: 'suspended',
    destination: {} as AudioDestinationNode,
    resume() {
      resumed = true;
      (ctx as { state: AudioContextState }).state = 'running';
      return Promise.resolve();
    },
    createOscillator() {
      const record: ScheduledTone = {
        frequency: 0,
        startTime: 0,
        stopTime: 0,
        type: 'sine',
      };
      return {
        get type() {
          return record.type;
        },
        set type(v: OscillatorType) {
          record.type = v;
        },
        frequency: {
          setValueAtTime(val: number) {
            record.frequency = val;
          },
        },
        connect() {},
        start(when = 0) {
          record.startTime = when;
        },
        stop(when = 0) {
          record.stopTime = when;
          tones.push(record);
        },
      };
    },
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
        },
        connect() {},
      };
    },
  };

  return {
    ctx,
    tones,
    wasResumed: () => resumed,
  };
}

describe('SoundEngine', () => {
  it('schedules expected single-tone frequencies for tick, go, rest, and round', () => {
    const fake = createFakeAudioContext();
    const engine = new SoundEngine(() => fake.ctx);

    engine.play('tick');
    engine.play('go');
    engine.play('rest');
    engine.play('round');

    expect(fake.tones.map((t) => t.frequency)).toEqual([880, 1320, 520, 1100]);
  });

  it('schedules the 3-tone finish sequence', () => {
    const fake = createFakeAudioContext();
    const engine = new SoundEngine(() => fake.ctx);

    engine.play('finish');

    expect(fake.tones.map((t) => t.frequency)).toEqual([880, 880, 1320]);
    expect(fake.tones[1].startTime).toBeGreaterThan(fake.tones[0].startTime);
    expect(fake.tones[2].startTime).toBeGreaterThan(fake.tones[1].startTime);
  });

  it('schedules zero tones when muted or volume is 0', () => {
    const fake = createFakeAudioContext();
    const engine = new SoundEngine(() => fake.ctx);

    engine.setMuted(true);
    engine.play('go');
    expect(fake.tones).toHaveLength(0);

    engine.setMuted(false);
    engine.setVolume(0);
    engine.play('finish');
    expect(fake.tones).toHaveLength(0);
  });

  it('degrades silently when AudioContext is unavailable', () => {
    const engine = new SoundEngine(() => null);
    expect(() => {
      engine.unlock();
      engine.play('go');
      engine.playTest();
    }).not.toThrow();
  });
});
