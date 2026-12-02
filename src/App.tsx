import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ControlBar } from './components/ControlBar';
import { ModeConfigModal } from './components/ModeConfigModal';
import { PresetsDrawer } from './components/PresetsDrawer';
import { TimerDisplay } from './components/TimerDisplay';
import { TopBar } from './components/TopBar';
import type { AudioCue, TimerMode, WorkoutConfig, WorkoutMode } from './engine/types';
import { DEFAULT_CONFIGS, sanitizeWorkoutConfig } from './engine/validation';
import { useClock } from './hooks/useClock';
import { useFullscreen } from './hooks/useFullscreen';
import { useIdleHide } from './hooks/useIdleHide';
import { useWakeLock } from './hooks/useWakeLock';
import { useWorkoutTimer } from './hooks/useWorkoutTimer';
import { DEFAULT_PRESETS } from './storage/defaults';
import {
  createPreset,
  loadPresets,
  loadSettings,
  savePresets,
  saveSettings,
} from './storage/storage';
import type { AppSettings, WorkoutPreset } from './storage/types';

type ModeConfigMap = Record<WorkoutMode, WorkoutConfig>;

const SHORTCUT_MODES: Record<string, TimerMode> = {
  '1': 'clock',
  '2': 'amrap',
  '3': 'forTime',
  '4': 'emom',
  '5': 'intervals',
};

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [presets, setPresets] = useState<WorkoutPreset[]>(() => loadPresets());
  const [mode, setMode] = useState<TimerMode>(() => loadSettings().lastMode);
  const [modeConfigs, setModeConfigs] = useState<ModeConfigMap>(() => ({
    amrap: { ...DEFAULT_CONFIGS.amrap },
    forTime: { ...DEFAULT_CONFIGS.forTime },
    emom: { ...DEFAULT_CONFIGS.emom },
    intervals: { ...DEFAULT_CONFIGS.intervals },
  }));
  const [activePresetName, setActivePresetName] = useState<string | null>(null);

  const [configOpen, setConfigOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [focusPresetSave, setFocusPresetSave] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);

  const activeWorkoutConfig: WorkoutConfig =
    mode === 'clock' ? modeConfigs.amrap : modeConfigs[mode];

  const handleCue = useCallback((cue: AudioCue) => {
    soundEngine.play(cue);
  }, []);

  const { snapshot, togglePlayPause, reset } = useWorkoutTimer(activeWorkoutConfig, handleCue);
  const clockNow = useClock();
  const { isFullscreen, isSupported: fullscreenSupported, toggleFullscreen } = useFullscreen();

  // Keep screen awake while TV tab is visible
  useWakeLock(true);

  const anyOverlayOpen = configOpen || presetsOpen || soundOpen;
  const shouldAutoHide = !anyOverlayOpen && (mode === 'clock' || snapshot.isRunning);
  const { isIdle } = useIdleHide(shouldAutoHide, 4000);

  // Sync audio engine & persist settings
  useEffect(() => {
    soundEngine.setVolume(settings.volume);
    soundEngine.setMuted(settings.muted);
    saveSettings(settings);
  }, [settings]);

  // Unlock Web Audio on first user interaction
  useEffect(() => {
    const unlock = () => soundEngine.unlock();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectMode = useCallback(
    (nextMode: TimerMode) => {
      setMode(nextMode);
      setActivePresetName(null);
      updateSettings({ lastMode: nextMode });
    },
    [updateSettings]
  );

  const handleApplyWorkoutConfig = useCallback((config: WorkoutConfig) => {
    const clean = sanitizeWorkoutConfig(config);
    setModeConfigs((prev) => ({
      ...prev,
      [clean.mode]: clean,
    }));
    setActivePresetName(null);
  }, []);

  const handleSavePreset = useCallback((name: string, config: WorkoutConfig) => {
    const created = createPreset(name, config);
    setPresets((prev) => {
      const next = [created, ...prev];
      savePresets(next);
      return next;
    });
    setActivePresetName(created.name);
  }, []);

  const handleSelectPreset = useCallback(
    (preset: WorkoutPreset) => {
      const clean = sanitizeWorkoutConfig(preset.config);
      setModeConfigs((prev) => ({
        ...prev,
        [clean.mode]: clean,
      }));
      setMode(clean.mode);
      setActivePresetName(preset.name);
      updateSettings({ lastMode: clean.mode });
    },
    [updateSettings]
  );

  const handleDeletePreset = useCallback((id: string) => {
    setPresets((prev) => {
      const deleted = prev.find((p) => p.id === id);
      if (deleted) {
        setActivePresetName((curr) => (curr === deleted.name ? null : curr));
      }
      const next = prev.filter((p) => p.id !== id);
      savePresets(next);
      return next;
    });
  }, []);

  const handleRestoreDefaults = useCallback(() => {
    const cloned = DEFAULT_PRESETS.map((p) => ({ ...p, config: { ...p.config } }));
    setPresets(cloned);
    savePresets(cloned);
  }, []);

  const handleImportPresets = useCallback((imported: WorkoutPreset[]) => {
    setPresets(imported);
    savePresets(imported);
  }, []);

  // Global keyboard shortcuts (Spec §2)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        setConfigOpen(false);
        setPresetsOpen(false);
        setSoundOpen(false);
        return;
      }

      if (isEditableElement(e.target)) {
        return;
      }

      if (e.code === 'Space') {
        if (mode !== 'clock' && !configOpen && !presetsOpen) {
          e.preventDefault();
          soundEngine.unlock();
          togglePlayPause();
        }
        return;
      }

      const lower = e.key.toLowerCase();

      if (SHORTCUT_MODES[lower]) {
        e.preventDefault();
        handleSelectMode(SHORTCUT_MODES[lower]);
        return;
      }

      if (lower === 'r' && mode !== 'clock' && !configOpen && !presetsOpen) {
        e.preventDefault();
        reset();
      } else if (lower === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (lower === 'm') {
        e.preventDefault();
        updateSettings({ muted: !settings.muted });
      } else if (lower === 'p') {
        e.preventDefault();
        setFocusPresetSave(false);
        setConfigOpen(false);
        setSoundOpen(false);
        setPresetsOpen((prev) => !prev);
      } else if (lower === 'c') {
        e.preventDefault();
        setPresetsOpen(false);
        setSoundOpen(false);
        setConfigOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    mode,
    configOpen,
    presetsOpen,
    settings.muted,
    togglePlayPause,
    reset,
    handleSelectMode,
    toggleFullscreen,
    updateSettings,
  ]);

  return (
    <div
      className={`flex h-full w-full flex-col justify-between bg-black text-white ${
        isIdle ? 'cursor-none' : ''
      }`}
    >
      <TopBar
        mode={mode}
        activePresetName={activePresetName}
        currentRound={snapshot.currentRound}
        totalRounds={snapshot.totalRounds}
        controlsHidden={isIdle}
        volume={settings.volume}
        muted={settings.muted}
        soundOpen={soundOpen}
        isFullscreen={isFullscreen}
        fullscreenSupported={fullscreenSupported}
        onToggleSoundOpen={() => setSoundOpen((prev) => !prev)}
        onCloseSound={() => setSoundOpen(false)}
        onToggleMute={() => updateSettings({ muted: !settings.muted })}
        onVolumeChange={(volume) => updateSettings({ volume, muted: volume === 0 ? true : false })}
        onTestSound={() => {
          soundEngine.unlock();
          soundEngine.playTest();
        }}
        onOpenPresets={() => {
          setFocusPresetSave(false);
          setSoundOpen(false);
          setPresetsOpen(true);
        }}
        onOpenConfig={() => {
          setSoundOpen(false);
          setConfigOpen(true);
        }}
        onToggleFullscreen={toggleFullscreen}
      />

      <TimerDisplay
        mode={mode}
        clockNow={clockNow}
        clock24h={settings.clock24h}
        showDate={settings.showDate}
        snapshot={snapshot}
      />

      <ControlBar
        mode={mode}
        phase={snapshot.phase}
        isRunning={snapshot.isRunning}
        isPaused={snapshot.isPaused}
        controlsHidden={isIdle}
        onSelectMode={handleSelectMode}
        onTogglePlayPause={() => {
          soundEngine.unlock();
          togglePlayPause();
        }}
        onReset={reset}
        onOpenConfig={() => {
          setSoundOpen(false);
          setConfigOpen(true);
        }}
        onQuickSavePreset={() => {
          setFocusPresetSave(true);
          setSoundOpen(false);
          setPresetsOpen(true);
        }}
      />

      <ModeConfigModal
        isOpen={configOpen}
        mode={mode}
        workoutConfig={activeWorkoutConfig}
        clock24h={settings.clock24h}
        showDate={settings.showDate}
        onClose={() => setConfigOpen(false)}
        onApplyClockSettings={(clock24h, showDate) => updateSettings({ clock24h, showDate })}
        onApplyWorkoutConfig={handleApplyWorkoutConfig}
        onSaveAsPreset={handleSavePreset}
      />

      <PresetsDrawer
        isOpen={presetsOpen}
        presets={presets}
        activePresetName={activePresetName}
        currentMode={mode}
        currentWorkoutConfig={activeWorkoutConfig}
        focusSaveInput={focusPresetSave}
        onClose={() => {
          setPresetsOpen(false);
          setFocusPresetSave(false);
        }}
        onSelectPreset={handleSelectPreset}
        onSaveCurrentAsPreset={(name) => handleSavePreset(name, activeWorkoutConfig)}
        onDeletePreset={handleDeletePreset}
        onRestoreDefaults={handleRestoreDefaults}
        onImportPresets={handleImportPresets}
      />
    </div>
  );
}
