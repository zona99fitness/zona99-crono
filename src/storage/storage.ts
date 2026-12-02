import type { WorkoutConfig } from '../engine/types';
import { sanitizeWorkoutConfig } from '../engine/validation';
import {
  DEFAULT_PRESETS,
  DEFAULT_SETTINGS,
  PRESETS_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from './defaults';
import type { AppSettings, ImportPresetsResult, WorkoutPreset } from './types';
import { sanitizeSettings, validatePresetList } from './validation';

function resolveStorage(store?: Storage): Storage | null {
  if (store) return store;
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function cloneDefaults(): WorkoutPreset[] {
  return DEFAULT_PRESETS.map((p) => ({
    ...p,
    config: { ...p.config },
  }));
}

export function loadPresets(store?: Storage): WorkoutPreset[] {
  const storage = resolveStorage(store);
  if (!storage) {
    return cloneDefaults();
  }

  try {
    const raw = storage.getItem(PRESETS_STORAGE_KEY);
    if (raw === null) {
      return cloneDefaults();
    }
    const parsed: unknown = JSON.parse(raw);
    const validated = validatePresetList(parsed);
    return validated === null ? cloneDefaults() : validated;
  } catch {
    return cloneDefaults();
  }
}

export function savePresets(presets: WorkoutPreset[], store?: Storage): boolean {
  const storage = resolveStorage(store);
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(store?: Storage): AppSettings {
  const storage = resolveStorage(store);
  if (!storage) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    if (raw === null) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed: unknown = JSON.parse(raw);
    return sanitizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings, store?: Storage): boolean {
  const storage = resolveStorage(store);
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitizeSettings(settings)));
    return true;
  } catch {
    return false;
  }
}

export function createPreset(name: string, config: WorkoutConfig): WorkoutPreset {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `preset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    name: name.trim(),
    config: sanitizeWorkoutConfig(config),
    createdAt: Date.now(),
  };
}

export function exportPresetsJson(presets: WorkoutPreset[]): string {
  return JSON.stringify(presets, null, 2);
}

export function importPresetsJson(raw: string): ImportPresetsResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      ok: false,
      error: 'El archivo no contiene un JSON válido.',
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'El archivo debe contener una lista de presets.',
    };
  }

  const validated = validatePresetList(parsed);
  if (validated === null) {
    return {
      ok: false,
      error: 'Uno o más presets tienen un nombre o configuración inválidos.',
    };
  }

  return { ok: true, presets: validated };
}
