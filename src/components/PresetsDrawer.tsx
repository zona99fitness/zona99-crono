import { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  Play,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatConfigSummary } from '../engine/format';
import type { TimerMode, WorkoutConfig } from '../engine/types';
import type { WorkoutPreset } from '../storage/types';
import { exportPresetsJson, importPresetsJson } from '../storage/storage';

interface PresetsDrawerProps {
  isOpen: boolean;
  presets: WorkoutPreset[];
  activePresetId: string | null;
  currentMode: TimerMode;
  currentWorkoutConfig: WorkoutConfig;
  focusSaveInput?: boolean;
  onClose: () => void;
  onSelectPreset: (preset: WorkoutPreset) => void;
  onSaveCurrentAsPreset: (name: string) => boolean;
  onDeletePreset: (id: string) => boolean;
  onRestoreDefaults: () => boolean;
  onImportPresets: (presets: WorkoutPreset[]) => boolean;
}

const MODE_BADGE: Record<WorkoutConfig['mode'], string> = {
  amrap: 'AMRAP',
  forTime: 'FOR TIME',
  emom: 'EMOM',
  intervals: 'INTERVALOS',
};

const STORAGE_WARNING =
  'Cambio aplicado solo en esta sesión: el navegador bloqueó el almacenamiento local.';

export function PresetsDrawer({
  isOpen,
  presets,
  activePresetId,
  currentMode,
  currentWorkoutConfig,
  focusSaveInput = false,
  onClose,
  onSelectPreset,
  onSaveCurrentAsPreset,
  onDeletePreset,
  onRestoreDefaults,
  onImportPresets,
}: PresetsDrawerProps) {
  const [newName, setNewName] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setNewName('');
      setFeedback(null);
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSave = () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setFeedback({ type: 'error', message: 'Escribe un nombre para el preset.' });
      return;
    }
    const persisted = onSaveCurrentAsPreset(trimmed);
    setNewName('');
    setFeedback(
      persisted
        ? { type: 'ok', message: `Preset "${trimmed}" guardado.` }
        : { type: 'error', message: STORAGE_WARNING }
    );
  };

  const handleExport = () => {
    const json = exportPresetsJson(presets);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zona99-presets.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', message: 'Archivo zona99-presets.json descargado.' });
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const result = importPresetsJson(text);
      if (!result.ok) {
        setFeedback({ type: 'error', message: result.error });
        return;
      }
      const persisted = onImportPresets(result.presets);
      setFeedback(
        persisted
          ? {
              type: 'ok',
              message: `${result.presets.length} presets importados correctamente.`,
            }
          : { type: 'error', message: STORAGE_WARNING }
      );
    } catch {
      setFeedback({ type: 'error', message: 'No se pudo leer el archivo seleccionado.' });
    }
  };

  const handleDelete = (id: string) => {
    const persisted = onDeletePreset(id);
    if (!persisted) {
      setFeedback({ type: 'error', message: STORAGE_WARNING });
    }
  };

  const handleRestore = () => {
    const persisted = onRestoreDefaults();
    setFeedback(
      persisted
        ? { type: 'ok', message: 'Presets de ejemplo restaurados.' }
        : { type: 'error', message: STORAGE_WARNING }
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Presets guardados"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-md flex-col border-l border-border-subtle bg-surface shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand">ZONA99</p>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
              Presets de Entreno
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de presets"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/70 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Save current workout form */}
        {currentMode !== 'clock' && (
          <div className="border-b border-border-subtle bg-black/50 px-6 py-4">
            <p className="mb-1 text-xs font-bold uppercase tracking-widest text-white/60">
              Guardar configuración actual
            </p>
            <p className="mb-3 text-xs font-semibold text-brand">
              {formatConfigSummary(currentWorkoutConfig)} · {currentWorkoutConfig.prepSeconds}s prep
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                autoFocus={focusSaveInput}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (feedback?.type === 'error') setFeedback(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                }}
                placeholder="Nombre (ej. WOD Lunes)"
                className="flex-1 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand"
              />
              <button
                type="button"
                onClick={handleSave}
                className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-black hover:brightness-110 cursor-pointer"
              >
                <BookmarkPlus className="h-4 w-4" />
                Guardar
              </button>
            </div>
          </div>
        )}

        {/* Feedback banner */}
        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`mx-6 mt-4 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-brand/40 bg-brand/10 text-brand'
                : 'border-rest/50 bg-rest/15 text-rest'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* Presets list */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {presets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-subtle py-12 text-center">
              <p className="text-sm font-semibold text-white/70">No tienes presets guardados</p>
              <button
                type="button"
                onClick={handleRestore}
                className="mt-4 flex items-center gap-2 rounded-lg border border-brand/50 bg-brand/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-brand hover:bg-brand hover:text-black cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Restaurar ejemplos
              </button>
            </div>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {presets.map((preset) => {
                const isActive = activePresetId === preset.id;
                return (
                  <li
                    key={preset.id}
                    className={`group flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      isActive
                        ? 'border-brand bg-brand/10'
                        : 'border-border-subtle bg-black/70 hover:border-white/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPreset(preset);
                        onClose();
                      }}
                      className="flex flex-1 flex-col items-start text-left cursor-pointer"
                    >
                      <div className="mb-1 flex items-center gap-2">
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand">
                          {MODE_BADGE[preset.config.mode]}
                        </span>
                        <span className="text-sm font-bold text-white group-hover:text-brand">
                          {preset.name}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-white/60">
                        {formatConfigSummary(preset.config)} · {preset.config.prepSeconds}s prep
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPreset(preset);
                          onClose();
                        }}
                        aria-label={`Cargar preset ${preset.name}`}
                        title="Cargar preset"
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/15 text-brand transition-colors hover:bg-brand hover:text-black cursor-pointer"
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(preset.id)}
                        aria-label={`Eliminar preset ${preset.name}`}
                        title="Eliminar preset"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-white/40 transition-colors hover:border-rest/40 hover:bg-rest/15 hover:text-rest cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer: Export / Import / Restore */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-black/60 px-6 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs font-bold uppercase tracking-wider text-white/80 hover:border-white/40 hover:text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs font-bold uppercase tracking-wider text-white/80 hover:border-white/40 hover:text-white cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Importar
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleImportFile(file);
                }
                e.target.value = '';
              }}
            />
          </div>

          <button
            type="button"
            onClick={handleRestore}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-white/50 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar
          </button>
        </div>
      </aside>
    </div>
  );
}
