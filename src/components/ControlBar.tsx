import { BookmarkPlus, Pause, Play, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { TimerMode, TimerPhase } from '../engine/types';

interface ControlBarProps {
  mode: TimerMode;
  phase: TimerPhase;
  isRunning: boolean;
  isPaused: boolean;
  controlsHidden: boolean;
  onSelectMode: (mode: TimerMode) => void;
  onTogglePlayPause: () => void;
  onReset: () => void;
  onOpenConfig: () => void;
  onQuickSavePreset: () => void;
}

const MODE_TABS: Array<{ id: TimerMode; label: string; keyHint: string }> = [
  { id: 'clock', label: 'RELOJ', keyHint: '1' },
  { id: 'amrap', label: 'AMRAP', keyHint: '2' },
  { id: 'forTime', label: 'FOR TIME', keyHint: '3' },
  { id: 'emom', label: 'EMOM', keyHint: '4' },
  { id: 'intervals', label: 'INTERVALOS', keyHint: '5' },
];

export function ControlBar({
  mode,
  phase,
  isRunning,
  isPaused,
  controlsHidden,
  onSelectMode,
  onTogglePlayPause,
  onReset,
  onOpenConfig,
  onQuickSavePreset,
}: ControlBarProps) {
  const playLabel =
    isRunning
      ? 'PAUSAR'
      : isPaused
        ? 'REANUDAR'
        : phase === 'finished'
          ? 'REPETIR'
          : 'INICIAR';

  return (
    <footer
      className={`relative z-20 flex w-full shrink-0 flex-col items-center gap-3 px-6 pb-5 pt-2 transition-opacity duration-300 md:px-10 md:pb-7 ${
        controlsHidden ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Workout transport actions */}
      {mode !== 'clock' && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onTogglePlayPause}
            className={`flex h-13 min-w-[170px] items-center justify-center gap-2.5 rounded-xl px-7 font-display text-2xl font-extrabold uppercase tracking-wider transition-transform active:scale-95 cursor-pointer ${
              isRunning
                ? 'bg-warn text-black hover:brightness-110'
                : 'bg-brand text-black shadow-[0_0_24px_rgba(0,255,0,0.28)] hover:brightness-110'
            }`}
          >
            {isRunning ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current" />}
            {playLabel}
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reiniciar (R)"
            className="flex h-13 items-center gap-2 rounded-xl border border-border-subtle bg-surface px-5 text-sm font-bold uppercase tracking-wider text-white/90 transition-colors hover:border-white/40 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reiniciar
          </button>

          <button
            type="button"
            onClick={onOpenConfig}
            title="Configurar (C)"
            className="flex h-13 items-center gap-2 rounded-xl border border-border-subtle bg-surface px-5 text-sm font-bold uppercase tracking-wider text-white/90 transition-colors hover:border-brand/60 hover:text-white cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4 text-brand" />
            Configurar
          </button>

          <button
            type="button"
            onClick={onQuickSavePreset}
            title="Guardar configuración actual como preset"
            className="flex h-13 items-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 text-sm font-bold uppercase tracking-wider text-white/80 transition-colors hover:border-brand/60 hover:text-brand cursor-pointer"
          >
            <BookmarkPlus className="h-4 w-4" />
            <span className="hidden sm:inline">Guardar preset</span>
          </button>
        </div>
      )}

      {/* Mode Switcher */}
      <nav
        aria-label="Modos del cronómetro"
        className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-border-subtle bg-surface/95 p-1.5"
      >
        {MODE_TABS.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectMode(tab.id)}
              aria-pressed={active}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 font-display text-lg font-bold uppercase tracking-wider transition-colors cursor-pointer sm:px-5 sm:text-xl ${
                active
                  ? 'bg-brand text-black'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <kbd
                className={`hidden rounded px-1.5 py-0.5 font-sans text-[10px] font-bold sm:inline ${
                  active ? 'bg-black/20 text-black' : 'bg-white/10 text-white/50'
                }`}
              >
                {tab.keyHint}
              </kbd>
            </button>
          );
        })}
      </nav>
    </footer>
  );
}
