import type { TimerMode, WorkoutConfig } from '../engine/types';

export interface WorkoutPreset {
  id: string;
  name: string;
  config: WorkoutConfig;
  createdAt: number;
}

export interface AppSettings {
  volume: number;
  muted: boolean;
  clock24h: boolean;
  showDate: boolean;
  lastMode: TimerMode;
}

export type ImportPresetsResult =
  | { ok: true; presets: WorkoutPreset[] }
  | { ok: false; error: string };
