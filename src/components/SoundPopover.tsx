import { useEffect, useRef } from 'react';
import { Volume2, VolumeX, Bell } from 'lucide-react';

interface SoundPopoverProps {
  volume: number;
  muted: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onTestSound: () => void;
}

export function SoundPopover({
  volume,
  muted,
  isOpen,
  onToggleOpen,
  onClose,
  onToggleMute,
  onVolumeChange,
  onTestSound,
}: SoundPopoverProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, onClose]);

  const effectivePercent = muted ? 0 : Math.round(volume * 100);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="Ajustes de sonido (M para silenciar)"
        aria-expanded={isOpen}
        title="Sonido (M)"
        className={`flex h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors cursor-pointer ${
          muted || volume === 0
            ? 'border-rest/50 bg-rest/10 text-rest hover:bg-rest/20'
            : 'border-border-subtle bg-surface text-white/90 hover:border-brand/60 hover:text-white'
        }`}
      >
        {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-brand" />}
        <span className="hidden sm:inline tabular-nums">{effectivePercent}%</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-13 z-40 w-64 rounded-xl border border-border-subtle bg-surface p-4 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-white/60">
              Audio TV
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                muted
                  ? 'bg-rest text-white'
                  : 'bg-white/10 text-white/80 hover:bg-white/15 hover:text-white'
              }`}
            >
              {muted ? 'Silenciado' : 'Silenciar (M)'}
            </button>
          </div>

          <div className="mb-4 flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              aria-label="Volumen"
              className="h-2 w-full cursor-pointer accent-[#00FF00]"
            />
            <span className="w-10 text-right text-sm font-semibold tabular-nums text-white/90">
              {Math.round(volume * 100)}%
            </span>
          </div>

          <button
            type="button"
            onClick={onTestSound}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-brand/40 bg-brand/10 px-3 py-2 text-xs font-bold uppercase tracking-wider text-brand transition-colors hover:bg-brand hover:text-black cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            Probar sonido
          </button>
        </div>
      )}
    </div>
  );
}
