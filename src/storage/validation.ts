import type { TimerMode } from '../engine/types';
import { isValidWorkoutConfig } from '../engine/validation';
import { DEFAULT_SETTINGS } from './defaults';
import type { AppSettings, WorkoutPreset } from './types';

const VALID_MODES = new Set<TimerMode>(['clock', 'amrap', 'forTime', 'emom', 'intervals']);

export function isValidPreset(value: unknown): value is WorkoutPreset {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || candidate.id.trim().length === 0) {
    return false;
  }
  if (typeof candidate.name !== 'string' || candidate.name.trim().length === 0) {
    return false;
  }
  if (typeof candidate.createdAt !== 'number' || !Number.isFinite(candidate.createdAt)) {
    return false;
  }
  return isValidWorkoutConfig(candidate.config);
}

export function validatePresetList(value: unknown): WorkoutPreset[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const seenIds = new Set<string>();
  const validated: WorkoutPreset[] = [];
  for (const item of value) {
    if (!isValidPreset(item)) {
      return null;
    }
    const trimmedId = item.id.trim();
    if (seenIds.has(trimmedId)) {
      return null;
    }
    seenIds.add(trimmedId);
    validated.push({
      id: trimmedId,
      name: item.name.trim(),
      config: item.config,
      createdAt: item.createdAt,
    });
  }
  return validated;
}

export function sanitizeSettings(value: unknown): AppSettings {
  if (typeof value !== 'object' || value === null) {
    return { ...DEFAULT_SETTINGS };
  }

  const candidate = value as Record<string, unknown>;
  const volume =
    typeof candidate.volume === 'number' && Number.isFinite(candidate.volume)
      ? Math.min(1, Math.max(0, candidate.volume))
      : DEFAULT_SETTINGS.volume;
  const muted = typeof candidate.muted === 'boolean' ? candidate.muted : DEFAULT_SETTINGS.muted;
  const clock24h =
    typeof candidate.clock24h === 'boolean' ? candidate.clock24h : DEFAULT_SETTINGS.clock24h;
  const showDate =
    typeof candidate.showDate === 'boolean' ? candidate.showDate : DEFAULT_SETTINGS.showDate;
  const lastMode =
    typeof candidate.lastMode === 'string' && VALID_MODES.has(candidate.lastMode as TimerMode)
      ? (candidate.lastMode as TimerMode)
      : DEFAULT_SETTINGS.lastMode;

  return { volume, muted, clock24h, showDate, lastMode };
}
