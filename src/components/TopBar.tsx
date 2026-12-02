import { Bookmark, Maximize, Minimize, SlidersHorizontal } from 'lucide-react';
import type { TimerMode } from '../engine/types';
import { SoundPopover } from './SoundPopover';

const MODE_LABELS: Record<TimerMode, string> = {
  clock: 'RELOJ',
  amrap: 'AMRAP',
  forTime: 'FOR TIME',
  emom: 'EMOM',
  intervals: 'INTERVALOS',
};

interface TopBarProps {
  mode: TimerMode;
  activePresetName: string | null;
  currentRound: number;
  totalRounds: number | null;
  controlsHidden: boolean;
  volume: number;
  muted: boolean;
  soundOpen: boolean;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  onToggleSoundOpen: () => void;
  onCloseSound: () => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onTestSound: () => void;
  onOpenPresets: () => void;
  onOpenConfig: () => void;
  onToggleFullscreen: () => void;
}

export function TopBar({
  mode,
  activePresetName,
  currentRound,
  totalRounds,
  controlsHidden,
  volume,
  muted,
  soundOpen,
  isFullscreen,
  fullscreenSupported,
  onToggleSoundOpen,
  onCloseSound,
  onToggleMute,
  onVolumeChange,
  onTestSound,
  onOpenPresets,
  onOpenConfig,
  onToggleFullscreen,
}: TopBarProps) {
  return (
    <header className="relative z-20 grid w-full shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 pt-5 pb-2 md:px-10 md:pt-7">
      {/* Left: ZONA99 Logo */}
      <div className="flex items-center justify-self-start">
        <img
          src={`${import.meta.env.BASE_URL}logos/zona99-horizontal-dark.jpg`}
          alt="ZONA99 Actitud al 100%"
          className="h-14 w-auto select-none object-contain sm:h-16 md:h-20"
          draggable={false}
        />
      </div>

      {/* Center: Mode & Round indicator (always visible on TV) */}
      <div className="flex flex-wrap items-center justify-center justify-self-center gap-3">
        <div className="flex items-center gap-2.5 rounded-full border border-border-subtle bg-surface/90 px-4 py-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brand shadow-[0_0_10px_#00FF00]" />
          <span className="font-display text-xl font-bold uppercase tracking-widest text-white md:text-2xl">
            {MODE_LABELS[mode]}
          </span>
          {activePresetName && mode !== 'clock' && (
            <>
              <span className="text-white/30">·</span>
              <span className="max-w-[220px] truncate text-sm font-semibold text-brand md:text-base">
                {activePresetName}
              </span>
            </>
          )}
        </div>

        {mode !== 'clock' && totalRounds !== null && (
          <div className="rounded-full border border-brand/40 bg-brand/10 px-4 py-1.5 font-display text-xl font-extrabold uppercase tracking-widest text-brand tabular-nums md:text-2xl">
            RONDA {currentRound} / {totalRounds}
          </div>
        )}
      </div>

      {/* Right: Utility Controls (fade out on TV idle) */}
      <div
        className={`flex items-center justify-self-end gap-2 transition-opacity duration-300 ${
          controlsHidden ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={onOpenPresets}
          aria-label="Abrir presets (P)"
          title="Presets (P)"
          className="flex h-11 items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 text-sm font-semibold text-white/90 transition-colors hover:border-brand/60 hover:text-white cursor-pointer"
        >
          <Bookmark className="h-4 w-4 text-brand" />
          <span className="hidden md:inline">Presets</span>
        </button>

        <button
          type="button"
          onClick={onOpenConfig}
          aria-label="Configurar modo actual (C)"
          title="Configurar (C)"
          className="flex h-11 items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 text-sm font-semibold text-white/90 transition-colors hover:border-brand/60 hover:text-white cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4 text-brand" />
          <span className="hidden lg:inline">Ajustes</span>
        </button>

        <SoundPopover
          volume={volume}
          muted={muted}
          isOpen={soundOpen}
          onToggleOpen={onToggleSoundOpen}
          onClose={onCloseSound}
          onToggleMute={onToggleMute}
          onVolumeChange={onVolumeChange}
          onTestSound={onTestSound}
        />

        {fullscreenSupported && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Salir de pantalla completa (F)' : 'Pantalla completa (F)'}
            title="Pantalla completa (F)"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-surface text-white/90 transition-colors hover:border-brand/60 hover:text-brand cursor-pointer"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        )}
      </div>
    </header>
  );
}
