import {
  formatClockDateEs,
  formatClockTime,
  formatConfigSummary,
  formatCountdownMs,
  formatElapsedMs,
  formatPrepMs,
} from '../engine/format';
import type { TimerMode, TimerSnapshot } from '../engine/types';

interface TimerDisplayProps {
  mode: TimerMode;
  clockNow: Date;
  clock24h: boolean;
  showDate: boolean;
  snapshot: TimerSnapshot;
}

interface PhaseVisual {
  label: string;
  badgeClass: string;
  digitClass: string;
  barClass: string;
}

function getPhaseVisual(snapshot: TimerSnapshot): PhaseVisual {
  if (snapshot.isPaused) {
    return {
      label: 'PAUSADO',
      badgeClass: 'border-warn/50 bg-warn/15 text-warn',
      digitClass: 'text-white/75',
      barClass: 'bg-warn',
    };
  }

  switch (snapshot.phase) {
    case 'idle':
      return {
        label: 'LISTO PARA EMPEZAR',
        badgeClass: 'border-white/20 bg-white/5 text-white/70',
        digitClass: 'text-white',
        barClass: 'bg-brand',
      };
    case 'countdown':
      return {
        label: 'PREPÁRATE',
        badgeClass: 'border-warn/60 bg-warn/15 text-warn',
        digitClass: snapshot.isWarningWindow ? 'text-rest' : 'text-warn',
        barClass: snapshot.isWarningWindow ? 'bg-rest' : 'bg-warn',
      };
    case 'work':
      return {
        label: 'TRABAJO',
        badgeClass: 'border-brand/60 bg-brand/15 text-brand',
        digitClass: snapshot.isWarningWindow ? 'text-rest' : 'text-white',
        barClass: snapshot.isWarningWindow ? 'bg-rest' : 'bg-brand',
      };
    case 'rest':
      return {
        label: 'DESCANSO',
        badgeClass: 'border-rest/60 bg-rest/15 text-rest',
        digitClass: 'text-rest',
        barClass: 'bg-rest',
      };
    case 'finished':
      return {
        label: 'COMPLETADO',
        badgeClass: 'border-brand bg-brand text-black',
        digitClass: 'text-brand',
        barClass: 'bg-brand',
      };
  }
}

export function TimerDisplay({
  mode,
  clockNow,
  clock24h,
  showDate,
  snapshot,
}: TimerDisplayProps) {
  if (mode === 'clock') {
    const { time, period } = formatClockTime(clockNow, clock24h);
    const dateLabel = showDate ? formatClockDateEs(clockNow) : null;

    return (
      <section
        aria-label="Reloj actual"
        className="flex flex-1 flex-col items-center justify-center px-6 select-none"
      >
        <div className="flex items-baseline justify-center gap-3 md:gap-5">
          <div className="font-display text-[clamp(4.5rem,20vw,21rem)] font-extrabold leading-none tracking-tight text-white tabular-nums">
            {time}
          </div>
          {period && (
            <span className="font-display text-[clamp(1.75rem,5vw,5rem)] font-bold tracking-wider text-brand">
              {period}
            </span>
          )}
        </div>

        {dateLabel && (
          <p className="mt-4 text-center text-base font-semibold tracking-[0.28em] text-white/60 sm:text-xl md:mt-6 md:text-2xl">
            {dateLabel}
          </p>
        )}
      </section>
    );
  }

  const visual = getPhaseVisual(snapshot);

  let formattedTime: string;
  let sizeClass: string;

  if (snapshot.phase === 'countdown') {
    formattedTime = formatPrepMs(snapshot.displayMs);
    sizeClass = 'text-[clamp(8rem,36vw,30rem)]';
  } else if (snapshot.config.mode === 'forTime') {
    formattedTime = formatElapsedMs(snapshot.displayMs);
    sizeClass =
      formattedTime.length > 5
        ? 'text-[clamp(4rem,19vw,20rem)]'
        : 'text-[clamp(5.5rem,27vw,26rem)]';
  } else {
    formattedTime = formatCountdownMs(snapshot.displayMs);
    sizeClass =
      formattedTime.length > 5
        ? 'text-[clamp(4rem,19vw,20rem)]'
        : 'text-[clamp(5.5rem,27vw,26rem)]';
  }

  const subtitle =
    snapshot.config.mode === 'forTime' && snapshot.config.timeCapSeconds !== null
      ? `CAP ${formatCountdownMs(snapshot.config.timeCapSeconds * 1000)}`
      : snapshot.phase === 'idle'
        ? formatConfigSummary(snapshot.config)
        : null;

  const progressPercent =
    snapshot.progress !== null ? Math.round(Math.min(1, Math.max(0, snapshot.progress)) * 1000) / 10 : null;

  return (
    <section
      aria-label="Cronómetro de entrenamiento"
      className="flex flex-1 flex-col items-center justify-center px-6 select-none"
    >
      {/* Phase badge */}
      <div
        className={`mb-2 rounded-full border px-6 py-1.5 font-display text-2xl font-extrabold uppercase tracking-[0.2em] transition-colors duration-200 sm:text-3xl md:mb-4 md:text-4xl ${visual.badgeClass}`}
      >
        {visual.label}
      </div>

      {/* Massive time display */}
      <div
        className={`font-display font-extrabold leading-[0.9] tracking-tight tabular-nums transition-colors duration-150 ${sizeClass} ${visual.digitClass}`}
      >
        {formattedTime}
      </div>

      {/* Optional cap or idle config summary */}
      <div className="mt-3 min-h-[2rem] md:mt-5">
        {subtitle && (
          <p className="font-display text-xl font-bold uppercase tracking-[0.22em] text-white/55 sm:text-2xl md:text-3xl">
            {subtitle}
          </p>
        )}
      </div>

      {/* Subtle progress bar */}
      <div className="mt-5 w-full max-w-5xl md:mt-8">
        {progressPercent !== null ? (
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-[width] duration-100 ease-linear ${visual.barClass}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        ) : (
          <div className="h-2.5 w-full" />
        )}
      </div>
    </section>
  );
}
