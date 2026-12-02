import { Minus, Plus } from 'lucide-react';

interface DurationInputProps {
  label: string;
  seconds: number;
  minSeconds: number;
  maxSeconds: number;
  stepSeconds?: number;
  onChange: (seconds: number) => void;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function DurationInput({
  label,
  seconds,
  minSeconds,
  maxSeconds,
  stepSeconds = 5,
  onChange,
}: DurationInputProps) {
  const safe = clamp(seconds, minSeconds, maxSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;

  const update = (next: number) => {
    onChange(clamp(next, minSeconds, maxSeconds));
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-bold uppercase tracking-widest text-white/60">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => update(safe - stepSeconds)}
          disabled={safe <= minSeconds}
          aria-label={`Restar ${stepSeconds} segundos a ${label}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/80 transition-colors hover:border-brand/60 hover:text-brand disabled:opacity-30 cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>

        <div className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-black px-3 py-1.5">
          <div className="flex flex-col items-center">
            <input
              type="number"
              min={0}
              max={Math.floor(maxSeconds / 60)}
              value={mins}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                const nextMins = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
                update(nextMins * 60 + secs);
              }}
              aria-label={`${label} minutos`}
              className="w-14 bg-transparent text-center font-display text-3xl font-bold text-white tabular-nums outline-none"
            />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-white/40">
              MIN
            </span>
          </div>

          <span className="pb-4 font-display text-3xl font-bold text-white/40">:</span>

          <div className="flex flex-col items-center">
            <input
              type="number"
              min={0}
              max={59}
              value={String(secs).padStart(2, '0')}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                const nextSecs = Number.isNaN(parsed) ? 0 : Math.min(59, Math.max(0, parsed));
                update(mins * 60 + nextSecs);
              }}
              aria-label={`${label} segundos`}
              className="w-14 bg-transparent text-center font-display text-3xl font-bold text-white tabular-nums outline-none"
            />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-white/40">
              SEG
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => update(safe + stepSeconds)}
          disabled={safe >= maxSeconds}
          aria-label={`Sumar ${stepSeconds} segundos a ${label}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/80 transition-colors hover:border-brand/60 hover:text-brand disabled:opacity-30 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
