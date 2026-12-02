export type TimerMode = 'clock' | 'amrap' | 'forTime' | 'emom' | 'intervals';

export type WorkoutMode = Exclude<TimerMode, 'clock'>;

export type TimerPhase = 'idle' | 'countdown' | 'work' | 'rest' | 'finished';

export type AudioCue = 'tick' | 'go' | 'rest' | 'round' | 'finish';

export interface AmrapConfig {
  mode: 'amrap';
  durationSeconds: number;
  prepSeconds: number;
}

export interface ForTimeConfig {
  mode: 'forTime';
  timeCapSeconds: number | null;
  prepSeconds: number;
}

export interface EmomConfig {
  mode: 'emom';
  intervalSeconds: number;
  rounds: number;
  prepSeconds: number;
}

export interface IntervalsConfig {
  mode: 'intervals';
  rounds: number;
  workSeconds: number;
  restSeconds: number;
  prepSeconds: number;
}

export type WorkoutConfig = AmrapConfig | ForTimeConfig | EmomConfig | IntervalsConfig;

export interface TimerSnapshot {
  config: WorkoutConfig;
  phase: TimerPhase;
  isRunning: boolean;
  isPaused: boolean;
  /** Tiempo a mostrar en pantalla en milisegundos (restante o transcurrido según modo) */
  displayMs: number;
  /** Progreso normalizado [0, 1] o null si no aplica */
  progress: number | null;
  currentRound: number;
  totalRounds: number | null;
  /** True durante los últimos 3 segundos de countdown, work o rest */
  isWarningWindow: boolean;
}
