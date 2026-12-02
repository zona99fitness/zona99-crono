import { describe, it, expect } from 'vitest';
import {
  createEngineState,
  start,
  pause,
  resume,
  reset,
  tick,
  getSnapshot,
} from '../../src/engine/workoutEngine';
import type { AudioCue, WorkoutConfig } from '../../src/engine/types';

function collectTicks(
  config: WorkoutConfig,
  startMs: number,
  endMs: number,
  stepMs: number
) {
  let state = createEngineState(config);
  const events: Array<{ atMs: number; cue: AudioCue; phase: string; round: number }> = [];

  const started = start(state, startMs);
  state = started.state;
  for (const cue of started.cues) {
    const snap = getSnapshot(state, startMs);
    events.push({ atMs: startMs, cue, phase: snap.phase, round: snap.currentRound });
  }

  for (let now = startMs + stepMs; now <= endMs; now += stepMs) {
    const step = tick(state, now);
    state = step.state;
    const snap = getSnapshot(state, now);
    for (const cue of step.cues) {
      events.push({ atMs: now, cue, phase: snap.phase, round: snap.currentRound });
    }
  }

  return { state, events };
}

describe('workoutEngine', () => {
  it('runs AMRAP with 3s countdown, unique 3-2-1 ticks, go cue, and finish cue', () => {
    const config: WorkoutConfig = { mode: 'amrap', durationSeconds: 10, prepSeconds: 3 };
    const idleSnap = getSnapshot(createEngineState(config), 0);
    expect(idleSnap.phase).toBe('idle');
    expect(idleSnap.displayMs).toBe(10_000);
    expect(idleSnap.isRunning).toBe(false);

    const { state, events } = collectTicks(config, 1000, 15_000, 50);
    const snap = getSnapshot(state, 15_000);

    expect(snap.phase).toBe('finished');
    expect(snap.displayMs).toBe(0);
    expect(snap.progress).toBe(1);
    expect(snap.isRunning).toBe(false);

    expect(events.map((e) => e.cue)).toEqual([
      'tick', // countdown 3
      'tick', // countdown 2
      'tick', // countdown 1
      'go', // enter work
      'tick', // work 3s left
      'tick', // work 2s left
      'tick', // work 1s left
      'finish', // work done
    ]);
  });

  it('starts directly in work emitting go when prepSeconds is 0', () => {
    const config: WorkoutConfig = { mode: 'amrap', durationSeconds: 60, prepSeconds: 0 };
    const state = createEngineState(config);
    const res = start(state, 500);

    expect(res.cues).toEqual(['go']);
    const snap = getSnapshot(res.state, 500);
    expect(snap.phase).toBe('work');
    expect(snap.displayMs).toBe(60_000);
    expect(snap.isRunning).toBe(true);
  });

  it('runs For Time without cap counting upwards indefinitely with null progress', () => {
    const config: WorkoutConfig = { mode: 'forTime', timeCapSeconds: null, prepSeconds: 0 };
    const initial = createEngineState(config);
    expect(getSnapshot(initial, 0).displayMs).toBe(0);

    const { state, events } = collectTicks(config, 0, 125_000, 500);
    const snap = getSnapshot(state, 125_000);

    expect(events.map((e) => e.cue)).toEqual(['go']);
    expect(snap.phase).toBe('work');
    expect(snap.displayMs).toBe(125_000);
    expect(snap.progress).toBeNull();
    expect(snap.isWarningWindow).toBe(false);
  });

  it('runs For Time with cap emitting 3-2-1 ticks and finishing at exact cap', () => {
    const config: WorkoutConfig = { mode: 'forTime', timeCapSeconds: 10, prepSeconds: 0 };
    const { state, events } = collectTicks(config, 0, 11_000, 50);
    const snap = getSnapshot(state, 11_000);

    expect(events.map((e) => e.cue)).toEqual(['go', 'tick', 'tick', 'tick', 'finish']);
    expect(snap.phase).toBe('finished');
    expect(snap.displayMs).toBe(10_000);
    expect(snap.progress).toBe(1);
  });

  it('runs EMOM across multiple rounds emitting round cues and finish on final round', () => {
    const config: WorkoutConfig = { mode: 'emom', intervalSeconds: 10, rounds: 3, prepSeconds: 0 };
    const { state, events } = collectTicks(config, 0, 31_000, 50);
    const snap = getSnapshot(state, 31_000);

    expect(snap.phase).toBe('finished');
    expect(snap.currentRound).toBe(3);
    expect(snap.totalRounds).toBe(3);

    const transitionCues = events.filter((e) => e.cue !== 'tick');
    expect(transitionCues.map((e) => ({ cue: e.cue, round: e.round }))).toEqual([
      { cue: 'go', round: 1 },
      { cue: 'round', round: 2 },
      { cue: 'round', round: 3 },
      { cue: 'finish', round: 3 },
    ]);
  });

  it('runs Intervals alternating work and rest and skips rest after the final round', () => {
    const config: WorkoutConfig = {
      mode: 'intervals',
      rounds: 2,
      workSeconds: 10,
      restSeconds: 5,
      prepSeconds: 0,
    };
    const { state, events } = collectTicks(config, 0, 30_000, 50);
    const snap = getSnapshot(state, 30_000);

    expect(snap.phase).toBe('finished');
    expect(snap.currentRound).toBe(2);
    expect(snap.totalRounds).toBe(2);

    const transitionCues = events.filter((e) => e.cue !== 'tick');
    expect(transitionCues.map((e) => ({ cue: e.cue, phase: e.phase, round: e.round }))).toEqual([
      { cue: 'go', phase: 'work', round: 1 },
      { cue: 'rest', phase: 'rest', round: 1 },
      { cue: 'round', phase: 'work', round: 2 },
      { cue: 'finish', phase: 'finished', round: 2 },
    ]);
    // Finishes at 10s + 5s + 10s = 25s (not 30s)
    const finishEvent = transitionCues.find((e) => e.cue === 'finish');
    expect(finishEvent?.atMs).toBe(25_000);
  });

  it('runs Intervals with restSeconds === 0 transitioning work to next round directly', () => {
    const config: WorkoutConfig = {
      mode: 'intervals',
      rounds: 2,
      workSeconds: 10,
      restSeconds: 0,
      prepSeconds: 0,
    };
    const { state, events } = collectTicks(config, 0, 21_000, 50);
    expect(getSnapshot(state, 21_000).phase).toBe('finished');
    const transitionCues = events.filter((e) => e.cue !== 'tick');
    expect(transitionCues.map((e) => ({ cue: e.cue, round: e.round }))).toEqual([
      { cue: 'go', round: 1 },
      { cue: 'round', round: 2 },
      { cue: 'finish', round: 2 },
    ]);
  });

  it('pauses and resumes accurately across phases without shifting time or duplicating cues', () => {
    const config: WorkoutConfig = {
      mode: 'intervals',
      rounds: 2,
      workSeconds: 10,
      restSeconds: 5,
      prepSeconds: 3,
    };

    let state = start(createEngineState(config), 0).state;
    // Pause during countdown at 1200ms (1800ms remaining)
    state = tick(state, 1200).state;
    state = pause(state, 1200);
    // Repeated pause is idempotent
    state = pause(state, 1500);
    expect(getSnapshot(state, 5000).displayMs).toBe(1800);
    expect(getSnapshot(state, 5000).isPaused).toBe(true);

    // Resume at 5000ms (3800ms paused); repeated resume is idempotent
    state = resume(state, 5000);
    state = resume(state, 5100);
    expect(getSnapshot(state, 5000).displayMs).toBe(1800);

    // Advance 1800ms to 6800ms → enters work
    const toWork = tick(state, 6800);
    state = toWork.state;
    expect(toWork.cues).toContain('go');
    expect(getSnapshot(state, 6800).phase).toBe('work');

    // Pause in work after 7500ms (at 14300ms, 2500ms remaining, warning tick for 3s emitted)
    const beforePause = tick(state, 14_300);
    state = beforePause.state;
    expect(beforePause.cues).toEqual(['tick']);

    state = pause(state, 14_300);
    state = resume(state, 20_000);
    // Tick immediately after resume at 20050ms (2450ms remaining → still ceiling 3s) must NOT re-emit tick
    const afterResume = tick(state, 20_050);
    expect(afterResume.cues).toEqual([]);
    expect(getSnapshot(afterResume.state, 20_050).displayMs).toBe(2450);

    // Reset restores clean idle state
    const resetState = reset(config);
    expect(getSnapshot(resetState, 25_000).phase).toBe('idle');
    expect(getSnapshot(resetState, 25_000).displayMs).toBe(10_000);
  });

  it('handles huge timestamp jumps cleanly without hanging, negative displayMs, or audio cue flooding', () => {
    const config: WorkoutConfig = {
      mode: 'intervals',
      rounds: 3,
      workSeconds: 20,
      restSeconds: 10,
      prepSeconds: 5,
    };
    const started = start(createEngineState(config), 0);
    // Jump 10 minutes ahead in a single tick
    const jumped = tick(started.state, 600_000);
    const snap = getSnapshot(jumped.state, 600_000);

    expect(snap.phase).toBe('finished');
    expect(snap.displayMs).toBe(0);
    expect(snap.currentRound).toBe(3);
    // Must emit only the final landed cue ('finish'), not all 6 skipped cues simultaneously
    expect(jumped.cues).toEqual(['finish']);
  });

  it('handles multi-round mid-workout jump emitting only the landed transition cue', () => {
    const config: WorkoutConfig = {
      mode: 'emom',
      intervalSeconds: 10,
      rounds: 5,
      prepSeconds: 0,
    };
    const started = start(createEngineState(config), 0);
    // Jump 25s ahead → lands halfway through round 3 (5s remaining)
    const jumped = tick(started.state, 25_000);
    const snap = getSnapshot(jumped.state, 25_000);

    expect(snap.phase).toBe('work');
    expect(snap.currentRound).toBe(3);
    expect(snap.displayMs).toBe(5_000);
    expect(jumped.cues).toEqual(['round']);
  });

  it('handles max 99-round Intervals jump without hitting phase-jump cap', () => {
    const config: WorkoutConfig = {
      mode: 'intervals',
      rounds: 99,
      workSeconds: 10,
      restSeconds: 5,
      prepSeconds: 3,
    };
    const started = start(createEngineState(config), 0);
    const jumped = tick(started.state, 10_000_000);
    const snap = getSnapshot(jumped.state, 10_000_000);

    expect(snap.phase).toBe('finished');
    expect(snap.currentRound).toBe(99);
    expect(jumped.cues).toEqual(['finish']);
  });

  it('does not emit simultaneous rest and tick cues when entering a short (1-3s) rest phase', () => {
    const config: WorkoutConfig = {
      mode: 'intervals',
      rounds: 2,
      workSeconds: 10,
      restSeconds: 2,
      prepSeconds: 0,
    };
    const started = start(createEngineState(config), 0);
    const atRestStart = tick(started.state, 10_000);

    expect(getSnapshot(atRestStart.state, 10_000).phase).toBe('rest');
    expect(atRestStart.cues).toEqual(['rest']);

    // Next second (1s remaining) emits tick normally
    const atOneSecLeft = tick(atRestStart.state, 11_000);
    expect(atOneSecLeft.cues).toEqual(['tick']);
  });

  it('tracks For Time beyond 60 minutes accurately end-to-end', () => {
    const config: WorkoutConfig = { mode: 'forTime', timeCapSeconds: null, prepSeconds: 0 };
    const started = start(createEngineState(config), 0);
    const step = tick(started.state, 3_665_000);
    const snap = getSnapshot(step.state, 3_665_000);

    expect(snap.phase).toBe('work');
    expect(snap.displayMs).toBe(3_665_000);
    expect(snap.progress).toBeNull();
  });
});
