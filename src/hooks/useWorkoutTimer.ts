import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioCue, TimerSnapshot, WorkoutConfig } from '../engine/types';
import {
  createEngineState,
  getSnapshot,
  pause as enginePause,
  reset as engineReset,
  resume as engineResume,
  start as engineStart,
  tick as engineTick,
  type EngineState,
} from '../engine/workoutEngine';

export interface UseWorkoutTimerResult {
  snapshot: TimerSnapshot;
  start: () => void;
  pause: () => void;
  resume: () => void;
  togglePlayPause: () => void;
  reset: () => void;
}

export interface UseWorkoutTimerOptions {
  enabled?: boolean;
  resetToken?: number;
}

export function useWorkoutTimer(
  config: WorkoutConfig,
  onCue: (cue: AudioCue) => void,
  options: UseWorkoutTimerOptions = {}
): UseWorkoutTimerResult {
  const { enabled = true, resetToken = 0 } = options;
  const onCueRef = useRef(onCue);
  onCueRef.current = onCue;

  const stateRef = useRef<EngineState>(createEngineState(config));
  const [snapshot, setSnapshot] = useState<TimerSnapshot>(() =>
    getSnapshot(stateRef.current, performance.now())
  );

  // Reset engine whenever config changes, an explicit resetToken bumps, or timer is disabled (e.g. Clock mode)
  const configKey = JSON.stringify(config);
  useEffect(() => {
    const next = engineReset(config);
    stateRef.current = next;
    setSnapshot(getSnapshot(next, performance.now()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configKey, resetToken, enabled]);

  const emitCues = useCallback((cues: AudioCue[]) => {
    for (const cue of cues) {
      onCueRef.current(cue);
    }
  }, []);

  const start = useCallback(() => {
    if (!enabled) return;
    const now = performance.now();
    const res = engineStart(stateRef.current, now);
    stateRef.current = res.state;
    emitCues(res.cues);
    setSnapshot(getSnapshot(res.state, now));
  }, [emitCues, enabled]);

  const pause = useCallback(() => {
    const now = performance.now();
    const next = enginePause(stateRef.current, now);
    stateRef.current = next;
    setSnapshot(getSnapshot(next, now));
  }, []);

  const resume = useCallback(() => {
    if (!enabled) return;
    const now = performance.now();
    const next = engineResume(stateRef.current, now);
    stateRef.current = next;
    setSnapshot(getSnapshot(next, now));
  }, [enabled]);

  const reset = useCallback(() => {
    const now = performance.now();
    const next = engineReset(config);
    stateRef.current = next;
    setSnapshot(getSnapshot(next, now));
  }, [config]);

  const togglePlayPause = useCallback(() => {
    if (!enabled) return;
    const current = stateRef.current;
    if (current.phase === 'idle' || current.phase === 'finished') {
      start();
    } else if (current.isPaused) {
      resume();
    } else {
      pause();
    }
  }, [enabled, pause, resume, start]);

  const isRunning = snapshot.isRunning && enabled;

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    let rafId = 0;
    const step = () => {
      const now = performance.now();
      const res = engineTick(stateRef.current, now);
      stateRef.current = res.state;
      if (res.cues.length > 0) {
        emitCues(res.cues);
      }
      setSnapshot(getSnapshot(res.state, now));
    };

    const loop = () => {
      step();
      if (stateRef.current.phase !== 'finished' && !stateRef.current.isPaused) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    rafId = window.requestAnimationFrame(loop);
    // Fallback interval ensures cues still fire if rAF is throttled
    const intervalId = window.setInterval(step, 200);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
    };
  }, [isRunning, emitCues]);

  return {
    snapshot,
    start,
    pause,
    resume,
    togglePlayPause,
    reset,
  };
}
