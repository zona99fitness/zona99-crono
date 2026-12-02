import type {
  AmrapConfig,
  EmomConfig,
  ForTimeConfig,
  IntervalsConfig,
  WorkoutConfig,
  WorkoutMode,
} from './types';

export const CONFIG_LIMITS = {
  prepSeconds: { min: 0, max: 60 },
  amrapDurationSeconds: { min: 10, max: 3599 },
  forTimeCapSeconds: { min: 10, max: 7200 },
  emomIntervalSeconds: { min: 10, max: 1800 },
  emomRounds: { min: 1, max: 99 },
  intervalsRounds: { min: 1, max: 99 },
  intervalsWorkSeconds: { min: 5, max: 3599 },
  intervalsRestSeconds: { min: 0, max: 3599 },
} as const;

export const DEFAULT_CONFIGS: {
  amrap: AmrapConfig;
  forTime: ForTimeConfig;
  emom: EmomConfig;
  intervals: IntervalsConfig;
} = {
  amrap: {
    mode: 'amrap',
    durationSeconds: 720,
    prepSeconds: 10,
  },
  forTime: {
    mode: 'forTime',
    timeCapSeconds: 900,
    prepSeconds: 10,
  },
  emom: {
    mode: 'emom',
    intervalSeconds: 60,
    rounds: 10,
    prepSeconds: 10,
  },
  intervals: {
    mode: 'intervals',
    rounds: 8,
    workSeconds: 40,
    restSeconds: 20,
    prepSeconds: 10,
  },
};

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  const rounded = Math.round(value);
  if (rounded < min) return min;
  if (rounded > max) return max;
  return rounded;
}

function isFiniteIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

export function sanitizeWorkoutConfig(config: WorkoutConfig): WorkoutConfig {
  const prepSeconds = clampInt(
    config.prepSeconds,
    CONFIG_LIMITS.prepSeconds.min,
    CONFIG_LIMITS.prepSeconds.max,
    10
  );

  switch (config.mode) {
    case 'amrap':
      return {
        mode: 'amrap',
        durationSeconds: clampInt(
          config.durationSeconds,
          CONFIG_LIMITS.amrapDurationSeconds.min,
          CONFIG_LIMITS.amrapDurationSeconds.max,
          DEFAULT_CONFIGS.amrap.durationSeconds
        ),
        prepSeconds,
      };
    case 'forTime':
      return {
        mode: 'forTime',
        timeCapSeconds:
          config.timeCapSeconds === null
            ? null
            : clampInt(
                config.timeCapSeconds,
                CONFIG_LIMITS.forTimeCapSeconds.min,
                CONFIG_LIMITS.forTimeCapSeconds.max,
                DEFAULT_CONFIGS.forTime.timeCapSeconds ?? 900
              ),
        prepSeconds,
      };
    case 'emom':
      return {
        mode: 'emom',
        intervalSeconds: clampInt(
          config.intervalSeconds,
          CONFIG_LIMITS.emomIntervalSeconds.min,
          CONFIG_LIMITS.emomIntervalSeconds.max,
          DEFAULT_CONFIGS.emom.intervalSeconds
        ),
        rounds: clampInt(
          config.rounds,
          CONFIG_LIMITS.emomRounds.min,
          CONFIG_LIMITS.emomRounds.max,
          DEFAULT_CONFIGS.emom.rounds
        ),
        prepSeconds,
      };
    case 'intervals':
      return {
        mode: 'intervals',
        rounds: clampInt(
          config.rounds,
          CONFIG_LIMITS.intervalsRounds.min,
          CONFIG_LIMITS.intervalsRounds.max,
          DEFAULT_CONFIGS.intervals.rounds
        ),
        workSeconds: clampInt(
          config.workSeconds,
          CONFIG_LIMITS.intervalsWorkSeconds.min,
          CONFIG_LIMITS.intervalsWorkSeconds.max,
          DEFAULT_CONFIGS.intervals.workSeconds
        ),
        restSeconds: clampInt(
          config.restSeconds,
          CONFIG_LIMITS.intervalsRestSeconds.min,
          CONFIG_LIMITS.intervalsRestSeconds.max,
          0
        ),
        prepSeconds,
      };
  }
}

export function isValidWorkoutConfig(value: unknown): value is WorkoutConfig {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  const mode = candidate.mode as WorkoutMode;

  if (
    !isFiniteIntInRange(
      candidate.prepSeconds,
      CONFIG_LIMITS.prepSeconds.min,
      CONFIG_LIMITS.prepSeconds.max
    )
  ) {
    return false;
  }

  switch (mode) {
    case 'amrap':
      return isFiniteIntInRange(
        candidate.durationSeconds,
        CONFIG_LIMITS.amrapDurationSeconds.min,
        CONFIG_LIMITS.amrapDurationSeconds.max
      );
    case 'forTime':
      return (
        candidate.timeCapSeconds === null ||
        isFiniteIntInRange(
          candidate.timeCapSeconds,
          CONFIG_LIMITS.forTimeCapSeconds.min,
          CONFIG_LIMITS.forTimeCapSeconds.max
        )
      );
    case 'emom':
      return (
        isFiniteIntInRange(
          candidate.intervalSeconds,
          CONFIG_LIMITS.emomIntervalSeconds.min,
          CONFIG_LIMITS.emomIntervalSeconds.max
        ) &&
        isFiniteIntInRange(
          candidate.rounds,
          CONFIG_LIMITS.emomRounds.min,
          CONFIG_LIMITS.emomRounds.max
        )
      );
    case 'intervals':
      return (
        isFiniteIntInRange(
          candidate.rounds,
          CONFIG_LIMITS.intervalsRounds.min,
          CONFIG_LIMITS.intervalsRounds.max
        ) &&
        isFiniteIntInRange(
          candidate.workSeconds,
          CONFIG_LIMITS.intervalsWorkSeconds.min,
          CONFIG_LIMITS.intervalsWorkSeconds.max
        ) &&
        isFiniteIntInRange(
          candidate.restSeconds,
          CONFIG_LIMITS.intervalsRestSeconds.min,
          CONFIG_LIMITS.intervalsRestSeconds.max
        )
      );
    default:
      return false;
  }
}
