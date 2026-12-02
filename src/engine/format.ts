import type { WorkoutConfig } from './types';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatTotalSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function formatCountdownMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) {
    return '00:00';
  }
  return formatTotalSeconds(Math.ceil(ms / 1000));
}

export function formatElapsedMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) {
    return '00:00';
  }
  return formatTotalSeconds(Math.floor(ms / 1000));
}

export function formatPrepMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) {
    return '0';
  }
  return String(Math.ceil(ms / 1000));
}

export function formatClockTime(
  date: Date,
  use24h: boolean
): { time: string; period: string | null } {
  const rawHours = date.getHours();
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());

  if (use24h) {
    return {
      time: `${pad2(rawHours)}:${minutes}:${seconds}`,
      period: null,
    };
  }

  const period = rawHours >= 12 ? 'PM' : 'AM';
  const hours12 = rawHours % 12 === 0 ? 12 : rawHours % 12;
  return {
    time: `${pad2(hours12)}:${minutes}:${seconds}`,
    period,
  };
}

export function formatClockDateEs(date: Date): string {
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
    .format(date)
    .toUpperCase();
}

export function formatConfigSummary(config: WorkoutConfig): string {
  switch (config.mode) {
    case 'amrap':
      return `AMRAP · ${formatTotalSeconds(config.durationSeconds)}`;
    case 'forTime':
      return config.timeCapSeconds === null
        ? 'FOR TIME · SIN CAP'
        : `FOR TIME · CAP ${formatTotalSeconds(config.timeCapSeconds)}`;
    case 'emom':
      return `EMOM · ${config.rounds} × ${formatTotalSeconds(config.intervalSeconds)}`;
    case 'intervals':
      return `${config.rounds} RONDAS · ${formatTotalSeconds(config.workSeconds)} / ${formatTotalSeconds(config.restSeconds)}`;
  }
}
