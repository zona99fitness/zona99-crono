import type { AppSettings, WorkoutPreset } from './types';

export const PRESETS_STORAGE_KEY = 'zona99:presets:v1';
export const SETTINGS_STORAGE_KEY = 'zona99:settings:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  volume: 0.8,
  muted: false,
  clock24h: true,
  showDate: true,
  lastMode: 'clock',
};

export const DEFAULT_PRESETS: WorkoutPreset[] = [
  {
    id: 'preset-tabata',
    name: 'Tabata Clásico',
    config: {
      mode: 'intervals',
      rounds: 8,
      workSeconds: 20,
      restSeconds: 10,
      prepSeconds: 10,
    },
    createdAt: 1,
  },
  {
    id: 'preset-hiit-40-20',
    name: 'HIIT 40/20',
    config: {
      mode: 'intervals',
      rounds: 10,
      workSeconds: 40,
      restSeconds: 20,
      prepSeconds: 10,
    },
    createdAt: 2,
  },
  {
    id: 'preset-emom-10',
    name: "EMOM 10'",
    config: {
      mode: 'emom',
      intervalSeconds: 60,
      rounds: 10,
      prepSeconds: 10,
    },
    createdAt: 3,
  },
  {
    id: 'preset-amrap-12',
    name: "AMRAP 12'",
    config: {
      mode: 'amrap',
      durationSeconds: 720,
      prepSeconds: 10,
    },
    createdAt: 4,
  },
  {
    id: 'preset-fortime-15',
    name: "For Time (Cap 15')",
    config: {
      mode: 'forTime',
      timeCapSeconds: 900,
      prepSeconds: 10,
    },
    createdAt: 5,
  },
];
