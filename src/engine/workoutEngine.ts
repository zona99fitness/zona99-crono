import type { AudioCue, TimerPhase, TimerSnapshot, WorkoutConfig } from './types';
import { sanitizeWorkoutConfig } from './validation';

export interface EngineState {
  readonly config: WorkoutConfig;
  readonly phase: TimerPhase;
  readonly isPaused: boolean;
  readonly currentRound: number;
  readonly phaseStartedAtMs: number;
  readonly phasePausedAtMs: number | null;
  readonly accumulatedPauseMs: number;
  readonly lastWarningSecondEmitted: number | null;
}

export interface EngineStepResult {
  state: EngineState;
  cues: AudioCue[];
}

function getTotalRounds(config: WorkoutConfig): number | null {
  switch (config.mode) {
    case 'emom':
    case 'intervals':
      return config.rounds;
    default:
      return null;
  }
}

function getPhaseDurationMs(config: WorkoutConfig, phase: TimerPhase): number | null {
  if (phase === 'countdown') {
    return config.prepSeconds * 1000;
  }
  if (phase === 'work') {
    switch (config.mode) {
      case 'amrap':
        return config.durationSeconds * 1000;
      case 'forTime':
        return config.timeCapSeconds === null ? null : config.timeCapSeconds * 1000;
      case 'emom':
        return config.intervalSeconds * 1000;
      case 'intervals':
        return config.workSeconds * 1000;
    }
  }
  if (phase === 'rest' && config.mode === 'intervals') {
    return config.restSeconds * 1000;
  }
  return null;
}

function getInitialPreviewMs(config: WorkoutConfig): number {
  switch (config.mode) {
    case 'amrap':
      return config.durationSeconds * 1000;
    case 'forTime':
      return 0;
    case 'emom':
      return config.intervalSeconds * 1000;
    case 'intervals':
      return config.workSeconds * 1000;
  }
}

function getElapsedInPhaseMs(state: EngineState, nowMs: number): number {
  const effectiveNow = state.isPaused && state.phasePausedAtMs !== null ? state.phasePausedAtMs : nowMs;
  return Math.max(0, effectiveNow - state.phaseStartedAtMs - state.accumulatedPauseMs);
}

function maybeEmitWarningCue(state: EngineState, nowMs: number): {
  state: EngineState;
  cue: AudioCue | null;
} {
  if (state.phase !== 'countdown' && state.phase !== 'work' && state.phase !== 'rest') {
    return { state, cue: null };
  }
  const durationMs = getPhaseDurationMs(state.config, state.phase);
  if (durationMs === null || durationMs <= 0) {
    return { state, cue: null };
  }

  const elapsedMs = getElapsedInPhaseMs(state, nowMs);
  const remainingMs = Math.max(0, durationMs - elapsedMs);
  if (remainingMs <= 0) {
    return { state, cue: null };
  }

  const remainingSecCeil = Math.ceil(remainingMs / 1000);
  if (remainingSecCeil >= 1 && remainingSecCeil <= 3) {
    if (
      state.lastWarningSecondEmitted === null ||
      remainingSecCeil < state.lastWarningSecondEmitted
    ) {
      return {
        state: {
          ...state,
          lastWarningSecondEmitted: remainingSecCeil,
        },
        cue: 'tick',
      };
    }
  }

  return { state, cue: null };
}

function advancePhase(state: EngineState, nextPhaseStartedAtMs: number): {
  state: EngineState;
  cue: AudioCue;
} {
  const { config, phase, currentRound } = state;

  if (phase === 'countdown') {
    return {
      state: {
        ...state,
        phase: 'work',
        currentRound: 1,
        phaseStartedAtMs: nextPhaseStartedAtMs,
        accumulatedPauseMs: 0,
        phasePausedAtMs: null,
        lastWarningSecondEmitted: null,
      },
      cue: 'go',
    };
  }

  if (phase === 'work') {
    if (config.mode === 'amrap' || config.mode === 'forTime') {
      return {
        state: {
          ...state,
          phase: 'finished',
          isPaused: false,
          phaseStartedAtMs: nextPhaseStartedAtMs,
          accumulatedPauseMs: 0,
          phasePausedAtMs: null,
          lastWarningSecondEmitted: null,
        },
        cue: 'finish',
      };
    }

    if (config.mode === 'emom') {
      if (currentRound < config.rounds) {
        return {
          state: {
            ...state,
            phase: 'work',
            currentRound: currentRound + 1,
            phaseStartedAtMs: nextPhaseStartedAtMs,
            accumulatedPauseMs: 0,
            phasePausedAtMs: null,
            lastWarningSecondEmitted: null,
          },
          cue: 'round',
        };
      }
      return {
        state: {
          ...state,
          phase: 'finished',
          isPaused: false,
          phaseStartedAtMs: nextPhaseStartedAtMs,
          accumulatedPauseMs: 0,
          phasePausedAtMs: null,
          lastWarningSecondEmitted: null,
        },
        cue: 'finish',
      };
    }

    if (config.mode === 'intervals') {
      if (currentRound >= config.rounds) {
        return {
          state: {
            ...state,
            phase: 'finished',
            isPaused: false,
            phaseStartedAtMs: nextPhaseStartedAtMs,
            accumulatedPauseMs: 0,
            phasePausedAtMs: null,
            lastWarningSecondEmitted: null,
          },
          cue: 'finish',
        };
      }

      if (config.restSeconds > 0) {
        return {
          state: {
            ...state,
            phase: 'rest',
            phaseStartedAtMs: nextPhaseStartedAtMs,
            accumulatedPauseMs: 0,
            phasePausedAtMs: null,
            lastWarningSecondEmitted: null,
          },
          cue: 'rest',
        };
      }

      return {
        state: {
          ...state,
          phase: 'work',
          currentRound: currentRound + 1,
          phaseStartedAtMs: nextPhaseStartedAtMs,
          accumulatedPauseMs: 0,
          phasePausedAtMs: null,
          lastWarningSecondEmitted: null,
        },
        cue: 'round',
      };
    }
  }

  if (phase === 'rest' && config.mode === 'intervals') {
    return {
      state: {
        ...state,
        phase: 'work',
        currentRound: currentRound + 1,
        phaseStartedAtMs: nextPhaseStartedAtMs,
        accumulatedPauseMs: 0,
        phasePausedAtMs: null,
        lastWarningSecondEmitted: null,
      },
      cue: 'round',
    };
  }

  return {
    state: {
      ...state,
      phase: 'finished',
      isPaused: false,
      phaseStartedAtMs: nextPhaseStartedAtMs,
      accumulatedPauseMs: 0,
      phasePausedAtMs: null,
      lastWarningSecondEmitted: null,
    },
    cue: 'finish',
  };
}

export function createEngineState(config: WorkoutConfig): EngineState {
  return {
    config: sanitizeWorkoutConfig(config),
    phase: 'idle',
    isPaused: false,
    currentRound: 1,
    phaseStartedAtMs: 0,
    phasePausedAtMs: null,
    accumulatedPauseMs: 0,
    lastWarningSecondEmitted: null,
  };
}

export function reset(config: WorkoutConfig): EngineState {
  return createEngineState(config);
}

export function start(state: EngineState, nowMs: number): EngineStepResult {
  if (state.phase !== 'idle' && state.phase !== 'finished') {
    return { state, cues: [] };
  }

  const cues: AudioCue[] = [];
  if (state.config.prepSeconds > 0) {
    let nextState: EngineState = {
      ...state,
      phase: 'countdown',
      isPaused: false,
      currentRound: 1,
      phaseStartedAtMs: nowMs,
      phasePausedAtMs: null,
      accumulatedPauseMs: 0,
      lastWarningSecondEmitted: null,
    };
    const warn = maybeEmitWarningCue(nextState, nowMs);
    nextState = warn.state;
    if (warn.cue) cues.push(warn.cue);
    return { state: nextState, cues };
  }

  const nextState: EngineState = {
    ...state,
    phase: 'work',
    isPaused: false,
    currentRound: 1,
    phaseStartedAtMs: nowMs,
    phasePausedAtMs: null,
    accumulatedPauseMs: 0,
    lastWarningSecondEmitted: null,
  };
  cues.push('go');
  return { state: nextState, cues };
}

export function pause(state: EngineState, nowMs: number): EngineState {
  if (
    state.isPaused ||
    state.phase === 'idle' ||
    state.phase === 'finished'
  ) {
    return state;
  }

  return {
    ...state,
    isPaused: true,
    phasePausedAtMs: nowMs,
  };
}

export function resume(state: EngineState, nowMs: number): EngineState {
  if (
    !state.isPaused ||
    state.phasePausedAtMs === null ||
    state.phase === 'idle' ||
    state.phase === 'finished'
  ) {
    return state;
  }

  const pausedDuration = Math.max(0, nowMs - state.phasePausedAtMs);
  return {
    ...state,
    isPaused: false,
    phasePausedAtMs: null,
    accumulatedPauseMs: state.accumulatedPauseMs + pausedDuration,
  };
}

export function tick(state: EngineState, nowMs: number): EngineStepResult {
  if (state.isPaused || state.phase === 'idle' || state.phase === 'finished') {
    return { state, cues: [] };
  }

  let current = state;
  const cues: AudioCue[] = [];
  let lastTransitionCue: AudioCue | null = null;

  // Advance across as many completed finite phases as needed (handles background tab jumps cleanly)
  const MAX_PHASE_JUMPS = 500;
  let jumps = 0;
  while (current.phase !== 'finished' && jumps < MAX_PHASE_JUMPS) {
    const durationMs = getPhaseDurationMs(current.config, current.phase);
    if (durationMs === null) {
      break;
    }

    const elapsedMs = getElapsedInPhaseMs(current, nowMs);
    if (elapsedMs < durationMs) {
      break;
    }

    const phaseEndMs = current.phaseStartedAtMs + current.accumulatedPauseMs + durationMs;
    const advanced = advancePhase(current, phaseEndMs);
    current = advanced.state;
    lastTransitionCue = advanced.cue;
    jumps++;
  }

  if (lastTransitionCue !== null) {
    // Emit only the final landed transition cue so large tab-sleep jumps never flood audio
    cues.push(lastTransitionCue);
  }

  if (current.phase !== 'finished') {
    const warn = maybeEmitWarningCue(current, nowMs);
    current = warn.state;
    // Never overlap a 'tick' cue on the exact same frame as a transition cue (e.g. entering 1-3s rest)
    if (warn.cue && lastTransitionCue === null) {
      cues.push(warn.cue);
    }
  }

  return { state: current, cues };
}

export function getSnapshot(state: EngineState, nowMs: number): TimerSnapshot {
  const totalRounds = getTotalRounds(state.config);

  if (state.phase === 'idle') {
    return {
      config: state.config,
      phase: 'idle',
      isRunning: false,
      isPaused: false,
      displayMs: getInitialPreviewMs(state.config),
      progress: 0,
      currentRound: 1,
      totalRounds,
      isWarningWindow: false,
    };
  }

  if (state.phase === 'finished') {
    const finishedDisplayMs =
      state.config.mode === 'forTime' && state.config.timeCapSeconds !== null
        ? state.config.timeCapSeconds * 1000
        : 0;
    return {
      config: state.config,
      phase: 'finished',
      isRunning: false,
      isPaused: false,
      displayMs: finishedDisplayMs,
      progress: state.config.mode === 'forTime' && state.config.timeCapSeconds === null ? null : 1,
      currentRound: state.currentRound,
      totalRounds,
      isWarningWindow: false,
    };
  }

  const durationMs = getPhaseDurationMs(state.config, state.phase);
  const elapsedMs = getElapsedInPhaseMs(state, nowMs);

  if (state.phase === 'work' && state.config.mode === 'forTime') {
    const clampedElapsed = durationMs !== null ? Math.min(elapsedMs, durationMs) : elapsedMs;
    const remainingMs = durationMs !== null ? Math.max(0, durationMs - clampedElapsed) : null;
    return {
      config: state.config,
      phase: 'work',
      isRunning: !state.isPaused,
      isPaused: state.isPaused,
      displayMs: clampedElapsed,
      progress: durationMs !== null && durationMs > 0 ? clampedElapsed / durationMs : null,
      currentRound: state.currentRound,
      totalRounds,
      isWarningWindow: remainingMs !== null && remainingMs > 0 && remainingMs <= 3000,
    };
  }

  const remainingMs = durationMs !== null ? Math.max(0, durationMs - elapsedMs) : 0;
  const progress =
    durationMs !== null && durationMs > 0
      ? Math.min(1, Math.max(0, elapsedMs / durationMs))
      : null;

  return {
    config: state.config,
    phase: state.phase,
    isRunning: !state.isPaused,
    isPaused: state.isPaused,
    displayMs: remainingMs,
    progress,
    currentRound: state.currentRound,
    totalRounds,
    isWarningWindow: remainingMs > 0 && remainingMs <= 3000,
  };
}
