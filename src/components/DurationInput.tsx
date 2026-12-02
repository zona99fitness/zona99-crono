import { useEffect, useState } from 'react';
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

  const [minsDraft, setMinsDraft] = useState(String(mins));
  const [secsDraft, setSecsDraft] = useState(String(secs).padStart(2, '0'));
  const [editingField, setEditingField] = useState<'mins' | 'secs' | null>(null);

  useEffect(() => {
    if (editingField !== 'mins') {
      setMinsDraft(String(mins));
    }
    if (editingField !== 'secs') {
      setSecsDraft(String(secs).padStart(2, '0'));
    }
  }, [mins, secs, editingField]);

  const commitClamped = (nextTotal: number) => {
    const clamped = clamp(nextTotal, minSeconds, maxSeconds);
    onChange(clamped);
    setMinsDraft(String(Math.floor(clamped / 60)));
    setSecsDraft(String(clamped % 60).padStart(2, '0'));
  };

  const commitDrafts = (nextMinsText: string, nextSecsText: string) => {
    const parsedMins = Number.parseInt(nextMinsText, 10);
    const parsedSecs = Number.parseInt(nextSecsText, 10);
    const validMins = Number.isNaN(parsedMins) ? 0 : Math.max(0, parsedMins);
    const validSecs = Number.isNaN(parsedSecs) ? 0 : Math.min(59, Math.max(0, parsedSecs));
    commitClamped(validMins * 60 + validSecs);
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-bold uppercase tracking-widest text-white/60">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setEditingField(null);
            commitClamped(safe - stepSeconds);
          }}
          disabled={safe <= minSeconds}
          aria-label={`Restar ${stepSeconds} segundos a ${label}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-black text-white/80 transition-colors hover:border-brand/60 hover:text-brand disabled:opacity-30 cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>

        <div className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-black px-3 py-1.5">
          <div className="flex flex-col items-center">
            <input
              type="text"
              inputMode="numeric"
              value={minsDraft}
              onFocus={(e) => {
                setEditingField('mins');
                e.currentTarget.select();
              }}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 3);
                setMinsDraft(digits);
                if (digits !== '') {
                  const parsedMins = Number.parseInt(digits, 10);
                  const currentSecs = Number.parseInt(secsDraft, 10) || 0;
                  const candidate = parsedMins * 60 + Math.min(59, Math.max(0, currentSecs));
                  if (candidate >= minSeconds && candidate <= maxSeconds) {
                    onChange(candidate);
                  }
                }
              }}
              onBlur={() => {
                setEditingField(null);
                commitDrafts(minsDraft, secsDraft);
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
              type="text"
              inputMode="numeric"
              value={secsDraft}
              onFocus={(e) => {
                setEditingField('secs');
                e.currentTarget.select();
              }}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
                setSecsDraft(digits);
                if (digits !== '') {
                  const parsedSecs = Math.min(59, Number.parseInt(digits, 10));
                  const currentMins = Number.parseInt(minsDraft, 10) || 0;
                  const candidate = Math.max(0, currentMins) * 60 + parsedSecs;
                  if (candidate >= minSeconds && candidate <= maxSeconds) {
                    onChange(candidate);
                  }
                }
              }}
              onBlur={() => {
                setEditingField(null);
                commitDrafts(minsDraft, secsDraft);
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
          onClick={() => {
            setEditingField(null);
            commitClamped(safe + stepSeconds);
          }}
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
