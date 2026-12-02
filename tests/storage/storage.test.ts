import { describe, it, expect } from 'vitest';
import {
  loadPresets,
  savePresets,
  loadSettings,
  saveSettings,
  createPreset,
  exportPresetsJson,
  importPresetsJson,
} from '../../src/storage/storage';
import {
  DEFAULT_PRESETS,
  DEFAULT_SETTINGS,
  PRESETS_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from '../../src/storage/defaults';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function createThrowingStorage(): Storage {
  return {
    length: 0,
    clear() {
      throw new Error('SecurityError');
    },
    getItem() {
      throw new Error('SecurityError');
    },
    key() {
      throw new Error('SecurityError');
    },
    removeItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
}

describe('storage presets & settings', () => {
  it('returns the 5 default presets on first visit when storage is empty', () => {
    const store = createMemoryStorage();
    const presets = loadPresets(store);
    expect(presets).toHaveLength(5);
    expect(presets.map((p) => p.name)).toEqual([
      'Tabata Clásico',
      'HIIT 40/20',
      "EMOM 10'",
      "AMRAP 12'",
      "For Time (Cap 15')",
    ]);
  });

  it('persists and reloads custom presets and settings', () => {
    const store = createMemoryStorage();
    const custom = createPreset('WOD Lunes', {
      mode: 'amrap',
      durationSeconds: 900,
      prepSeconds: 5,
    });
    expect(savePresets([custom], store)).toBe(true);
    expect(loadPresets(store)).toEqual([custom]);

    const nextSettings = {
      ...DEFAULT_SETTINGS,
      volume: 0.5,
      muted: true,
      clock24h: false,
      lastMode: 'intervals' as const,
    };
    expect(saveSettings(nextSettings, store)).toBe(true);
    expect(loadSettings(store)).toEqual(nextSettings);
  });

  it('distinguishes explicitly saved empty preset list from first visit null', () => {
    const store = createMemoryStorage();
    expect(savePresets([], store)).toBe(true);
    expect(loadPresets(store)).toEqual([]);
  });

  it('recovers safely to defaults when localStorage holds corrupted JSON or invalid shapes', () => {
    const store = createMemoryStorage();
    store.setItem(PRESETS_STORAGE_KEY, '{broken json');
    expect(loadPresets(store)).toEqual(DEFAULT_PRESETS);

    store.setItem(PRESETS_STORAGE_KEY, JSON.stringify([{ bad: true }]));
    expect(loadPresets(store)).toEqual(DEFAULT_PRESETS);

    store.setItem(SETTINGS_STORAGE_KEY, 'not-json');
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);

    store.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ volume: 'loud', lastMode: 'unknown' }));
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
  });

  it('does not throw when storage throws QuotaExceededError or SecurityError', () => {
    const store = createThrowingStorage();
    expect(loadPresets(store)).toEqual(DEFAULT_PRESETS);
    expect(savePresets(DEFAULT_PRESETS, store)).toBe(false);
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
    expect(saveSettings(DEFAULT_SETTINGS, store)).toBe(false);
  });

  it('round-trips presets through JSON export and import', () => {
    const exported = exportPresetsJson(DEFAULT_PRESETS);
    const imported = importPresetsJson(exported);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.presets).toEqual(DEFAULT_PRESETS);
    }
  });

  it('rejects malformed or invalid preset JSON with clear Spanish errors', () => {
    const badJson = importPresetsJson('{nope');
    expect(badJson.ok).toBe(false);

    const notArray = importPresetsJson(JSON.stringify({ hello: 'world' }));
    expect(notArray.ok).toBe(false);

    const emptyName = importPresetsJson(
      JSON.stringify([
        {
          id: '1',
          name: '   ',
          config: { mode: 'amrap', durationSeconds: 600, prepSeconds: 10 },
          createdAt: 1,
        },
      ])
    );
    expect(emptyName.ok).toBe(false);

    const badConfig = importPresetsJson(
      JSON.stringify([
        {
          id: '1',
          name: 'Broken',
          config: { mode: 'intervals', rounds: 0, workSeconds: 20, restSeconds: 10, prepSeconds: 10 },
          createdAt: 1,
        },
      ])
    );
    expect(badConfig.ok).toBe(false);

    const duplicateIds = importPresetsJson(
      JSON.stringify([
        {
          id: 'dup-id',
          name: 'Uno',
          config: { mode: 'amrap', durationSeconds: 600, prepSeconds: 10 },
          createdAt: 1,
        },
        {
          id: 'dup-id',
          name: 'Dos',
          config: { mode: 'amrap', durationSeconds: 900, prepSeconds: 10 },
          createdAt: 2,
        },
      ])
    );
    expect(duplicateIds.ok).toBe(false);
  });
});
