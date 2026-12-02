import { useEffect, useState } from 'react';
import { BookmarkPlus, Check, Minus, Plus, X } from 'lucide-react';
import { formatCountdownMs } from '../engine/format';
import type { TimerMode, WorkoutConfig } from '../engine/types';
import { CONFIG_LIMITS, sanitizeWorkoutConfig } from '../engine/validation';
import { DurationInput } from './DurationInput';

interface ModeConfigModalProps {
  isOpen: boolean;
  mode: TimerMode;
  workoutConfig: WorkoutConfig;
  clock24h: boolean;
  showDate: boolean;
  onClose: () => void;
  onApplyClockSettings: (clock24h: boolean, showDate: boolean) => void;
  onApplyWorkoutConfig: (config: WorkoutConfig) => void;
  onSaveAsPreset: (name: string, config: WorkoutConfig) => boolean;
}

const PREP_QUICK_OPTIONS = [0, 3, 5, 10];
const EMOM_QUICK_INTERVALS = [
  { label: '1:00', seconds: 60 },
  { label: '2:00', seconds: 120 },
  { label: '3:00', seconds: 180 },
];

export function ModeConfigModal({
  isOpen,
  mode,
  workoutConfig,
  clock24h,
  showDate,
  onClose,
  onApplyClockSettings,
  onApplyWorkoutConfig,
  onSaveAsPreset,
}: ModeConfigModalProps) {
  const [draftConfig, setDraftConfig] = useState<WorkoutConfig>(workoutConfig);
  const [draft24h, setDraft24h] = useState(clock24h);
  const [draftShowDate, setDraftShowDate] = useState(showDate);
  const [savingPreset, setSavingPreset] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [presetError, setPresetError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftConfig(workoutConfig);
      setDraft24h(clock24h);
      setDraftShowDate(showDate);
      setSavingPreset(false);
      setPresetName('');
      setPresetError(null);
    }
  }, [isOpen, workoutConfig, clock24h, showDate]);

  if (!isOpen) {
    return null;
  }

  const handleApply = () => {
    if (mode === 'clock') {
      onApplyClockSettings(draft24h, draftShowDate);
      onClose();
      return;
    }
    onApplyWorkoutConfig(sanitizeWorkoutConfig(draftConfig));
    onClose();
  };

  const handleSavePresetSubmit = () => {
    const trimmed = presetName.trim();
    if (!trimmed) {
      setPresetError('Escribe un nombre para guardar el preset.');
      return;
    }
    const clean = sanitizeWorkoutConfig(draftConfig);
    onApplyWorkoutConfig(clean);
    const persisted = onSaveAsPreset(trimmed, clean);
    if (!persisted) {
      setPresetError(
        'Guardado solo en esta sesión: el navegador bloqueó el almacenamiento local.'
      );
      return;
    }
    onClose();
  };

  const sanitizedDraft = sanitizeWorkoutConfig(draftConfig);
  const intervalsTotalSeconds =
    sanitizedDraft.mode === 'intervals'
      ? sanitizedDraft.rounds * sanitizedDraft.workSeconds +
        Math.max(0, sanitizedDraft.rounds - 1) * sanitizedDraft.restSeconds
      : null;

  const updateRounds = (delta: number, current: number, min: number, max: number) =>
    Math.min(max, Math.max(min, current + delta));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configurar cronómetro"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface p-6 shadow-2xl">
        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand">Configuración</p>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">
              {mode === 'clock'
                ? 'Reloj Actual'
                : mode === 'amrap'
                  ? 'AMRAP'
                  : mode === 'forTime'
                    ? 'For Time'
                    : mode === 'emom'
                      ? 'EMOM'
                      : 'Intervalos / Set Timer'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/70 transition-colors hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-5">
          {mode === 'clock' && (
            <div className="flex flex-col gap-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-black px-4 py-3.5">
                <div>
                  <span className="block text-sm font-bold text-white">Formato 24 horas</span>
                  <span className="text-xs text-white/50">Ej. 16:30:00 en lugar de 04:30:00 PM</span>
                </div>
                <input
                  type="checkbox"
                  checked={draft24h}
                  onChange={(e) => setDraft24h(e.target.checked)}
                  className="h-5 w-5 accent-[#00FF00] cursor-pointer"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-black px-4 py-3.5">
                <div>
                  <span className="block text-sm font-bold text-white">Mostrar fecha</span>
                  <span className="text-xs text-white/50">Día de la semana y fecha bajo el reloj</span>
                </div>
                <input
                  type="checkbox"
                  checked={draftShowDate}
                  onChange={(e) => setDraftShowDate(e.target.checked)}
                  className="h-5 w-5 accent-[#00FF00] cursor-pointer"
                />
              </label>
            </div>
          )}

          {mode === 'amrap' && draftConfig.mode === 'amrap' && (
            <DurationInput
              label="Duración total"
              seconds={draftConfig.durationSeconds}
              minSeconds={CONFIG_LIMITS.amrapDurationSeconds.min}
              maxSeconds={CONFIG_LIMITS.amrapDurationSeconds.max}
              stepSeconds={30}
              onChange={(durationSeconds) =>
                setDraftConfig({ ...draftConfig, durationSeconds })
              }
            />
          )}

          {mode === 'forTime' && draftConfig.mode === 'forTime' && (
            <div className="flex flex-col gap-4">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border-subtle bg-black px-4 py-3.5">
                <div>
                  <span className="block text-sm font-bold text-white">Con Time Cap</span>
                  <span className="text-xs text-white/50">
                    Detiene y avisa al alcanzar el tiempo límite
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draftConfig.timeCapSeconds !== null}
                  onChange={(e) =>
                    setDraftConfig({
                      ...draftConfig,
                      timeCapSeconds: e.target.checked ? 900 : null,
                    })
                  }
                  className="h-5 w-5 accent-[#00FF00] cursor-pointer"
                />
              </label>

              {draftConfig.timeCapSeconds !== null && (
                <DurationInput
                  label="Time Cap"
                  seconds={draftConfig.timeCapSeconds}
                  minSeconds={CONFIG_LIMITS.forTimeCapSeconds.min}
                  maxSeconds={CONFIG_LIMITS.forTimeCapSeconds.max}
                  stepSeconds={30}
                  onChange={(timeCapSeconds) =>
                    setDraftConfig({ ...draftConfig, timeCapSeconds })
                  }
                />
              )}
            </div>
          )}

          {mode === 'emom' && draftConfig.mode === 'emom' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <DurationInput
                  label="Cada intervalo"
                  seconds={draftConfig.intervalSeconds}
                  minSeconds={CONFIG_LIMITS.emomIntervalSeconds.min}
                  maxSeconds={CONFIG_LIMITS.emomIntervalSeconds.max}
                  stepSeconds={15}
                  onChange={(intervalSeconds) =>
                    setDraftConfig({ ...draftConfig, intervalSeconds })
                  }
                />
                <div className="flex gap-2">
                  {EMOM_QUICK_INTERVALS.map((opt) => (
                    <button
                      key={opt.seconds}
                      type="button"
                      onClick={() =>
                        setDraftConfig({ ...draftConfig, intervalSeconds: opt.seconds })
                      }
                      className={`flex-1 rounded-lg border py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        draftConfig.intervalSeconds === opt.seconds
                          ? 'border-brand bg-brand text-black'
                          : 'border-border-subtle bg-black text-white/70 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-white/60">
                  Número de rondas
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftConfig({
                        ...draftConfig,
                        rounds: updateRounds(
                          -1,
                          draftConfig.rounds,
                          CONFIG_LIMITS.emomRounds.min,
                          CONFIG_LIMITS.emomRounds.max
                        ),
                      })
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/80 hover:border-brand/60 hover:text-brand cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={CONFIG_LIMITS.emomRounds.min}
                    max={CONFIG_LIMITS.emomRounds.max}
                    value={draftConfig.rounds}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      setDraftConfig({
                        ...draftConfig,
                        rounds: Number.isNaN(val) ? 1 : val,
                      });
                    }}
                    onBlur={() =>
                      setDraftConfig({
                        ...draftConfig,
                        rounds: updateRounds(
                          0,
                          draftConfig.rounds,
                          CONFIG_LIMITS.emomRounds.min,
                          CONFIG_LIMITS.emomRounds.max
                        ),
                      })
                    }
                    aria-label="Número de rondas EMOM"
                    className="h-11 flex-1 rounded-lg border border-border-subtle bg-black text-center font-display text-3xl font-bold text-white tabular-nums outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftConfig({
                        ...draftConfig,
                        rounds: updateRounds(
                          1,
                          draftConfig.rounds,
                          CONFIG_LIMITS.emomRounds.min,
                          CONFIG_LIMITS.emomRounds.max
                        ),
                      })
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/80 hover:border-brand/60 hover:text-brand cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {mode === 'intervals' && draftConfig.mode === 'intervals' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-white/60">
                  Número de rondas
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftConfig({
                        ...draftConfig,
                        rounds: updateRounds(
                          -1,
                          draftConfig.rounds,
                          CONFIG_LIMITS.intervalsRounds.min,
                          CONFIG_LIMITS.intervalsRounds.max
                        ),
                      })
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/80 hover:border-brand/60 hover:text-brand cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={CONFIG_LIMITS.intervalsRounds.min}
                    max={CONFIG_LIMITS.intervalsRounds.max}
                    value={draftConfig.rounds}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      setDraftConfig({
                        ...draftConfig,
                        rounds: Number.isNaN(val) ? 1 : val,
                      });
                    }}
                    onBlur={() =>
                      setDraftConfig({
                        ...draftConfig,
                        rounds: updateRounds(
                          0,
                          draftConfig.rounds,
                          CONFIG_LIMITS.intervalsRounds.min,
                          CONFIG_LIMITS.intervalsRounds.max
                        ),
                      })
                    }
                    aria-label="Número de rondas Intervalos"
                    className="h-11 flex-1 rounded-lg border border-border-subtle bg-black text-center font-display text-3xl font-bold text-white tabular-nums outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftConfig({
                        ...draftConfig,
                        rounds: updateRounds(
                          1,
                          draftConfig.rounds,
                          CONFIG_LIMITS.intervalsRounds.min,
                          CONFIG_LIMITS.intervalsRounds.max
                        ),
                      })
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/80 hover:border-brand/60 hover:text-brand cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DurationInput
                  label="Trabajo"
                  seconds={draftConfig.workSeconds}
                  minSeconds={CONFIG_LIMITS.intervalsWorkSeconds.min}
                  maxSeconds={CONFIG_LIMITS.intervalsWorkSeconds.max}
                  stepSeconds={5}
                  onChange={(workSeconds) =>
                    setDraftConfig({ ...draftConfig, workSeconds })
                  }
                />
                <DurationInput
                  label="Descanso"
                  seconds={draftConfig.restSeconds}
                  minSeconds={CONFIG_LIMITS.intervalsRestSeconds.min}
                  maxSeconds={CONFIG_LIMITS.intervalsRestSeconds.max}
                  stepSeconds={5}
                  onChange={(restSeconds) =>
                    setDraftConfig({ ...draftConfig, restSeconds })
                  }
                />
              </div>

              {intervalsTotalSeconds !== null && (
                <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-black px-4 py-2.5 text-sm">
                  <span className="text-white/60">Duración total del entreno</span>
                  <span className="font-display text-xl font-bold text-brand tabular-nums">
                    {formatCountdownMs(intervalsTotalSeconds * 1000)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Prep countdown shared by all workout modes */}
          {mode !== 'clock' && (
            <div className="flex flex-col gap-2 border-t border-border-subtle pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest text-white/60">
                  Cuenta atrás previa (Prepárate)
                </span>
                <span className="font-display text-lg font-bold text-warn tabular-nums">
                  {draftConfig.prepSeconds}s
                </span>
              </div>

              <div className="flex items-center gap-2">
                {PREP_QUICK_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDraftConfig({ ...draftConfig, prepSeconds: sec })}
                    className={`flex-1 rounded-lg border py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      draftConfig.prepSeconds === sec
                        ? 'border-warn bg-warn text-black'
                        : 'border-border-subtle bg-black text-white/75 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
                <input
                  type="number"
                  min={CONFIG_LIMITS.prepSeconds.min}
                  max={CONFIG_LIMITS.prepSeconds.max}
                  value={draftConfig.prepSeconds}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setDraftConfig({
                      ...draftConfig,
                      prepSeconds: Number.isNaN(parsed)
                        ? 0
                        : Math.min(CONFIG_LIMITS.prepSeconds.max, Math.max(0, parsed)),
                    });
                  }}
                  aria-label="Segundos de cuenta atrás previa"
                  className="w-16 rounded-lg border border-border-subtle bg-black py-1.5 text-center text-sm font-bold text-white tabular-nums outline-none focus:border-warn"
                />
              </div>
            </div>
          )}

          {/* Inline save-as-preset box */}
          {mode !== 'clock' && savingPreset && (
            <div className="flex flex-col gap-2 rounded-xl border border-brand/40 bg-black p-3.5">
              <label className="text-xs font-bold uppercase tracking-widest text-brand">
                Nombre del preset
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  autoFocus
                  placeholder="Ej. WOD Lunes 40/20"
                  value={presetName}
                  onChange={(e) => {
                    setPresetName(e.target.value);
                    setPresetError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSavePresetSubmit();
                  }}
                  className="flex-1 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-white outline-none focus:border-brand"
                />
                <button
                  type="button"
                  onClick={handleSavePresetSubmit}
                  className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-bold uppercase tracking-wider text-black hover:brightness-110 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  Guardar
                </button>
              </div>
              {presetError && <p className="text-xs text-rest">{presetError}</p>}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {mode !== 'clock' ? (
            <button
              type="button"
              onClick={() => setSavingPreset((prev) => !prev)}
              className="flex items-center gap-2 rounded-xl border border-border-subtle bg-black px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white/80 transition-colors hover:border-brand/60 hover:text-brand cursor-pointer"
            >
              <BookmarkPlus className="h-4 w-4" />
              Guardar como preset
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border-subtle bg-black px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white/75 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="rounded-xl bg-brand px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black hover:brightness-110 cursor-pointer"
            >
              Aplicar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
