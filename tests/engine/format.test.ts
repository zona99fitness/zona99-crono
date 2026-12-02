import { describe, it, expect } from 'vitest';
import {
  formatCountdownMs,
  formatElapsedMs,
  formatPrepMs,
  formatClockTime,
  formatClockDateEs,
  formatConfigSummary,
} from '../../src/engine/format';
import { sanitizeWorkoutConfig, isValidWorkoutConfig } from '../../src/engine/validation';

describe('time formatting', () => {
  it('rounds countdown up so full initial second is shown and zero hits exactly at 0', () => {
    expect(formatCountdownMs(10_000)).toBe('00:10');
    expect(formatCountdownMs(9_001)).toBe('00:10');
    expect(formatCountdownMs(9_000)).toBe('00:09');
    expect(formatCountdownMs(1)).toBe('00:01');
    expect(formatCountdownMs(0)).toBe('00:00');
    expect(formatCountdownMs(-500)).toBe('00:00');
  });

  it('rounds elapsed time down and switches to H:MM:SS at 1 hour', () => {
    expect(formatElapsedMs(0)).toBe('00:00');
    expect(formatElapsedMs(999)).toBe('00:00');
    expect(formatElapsedMs(1_000)).toBe('00:01');
    expect(formatElapsedMs(3_599_999)).toBe('59:59');
    expect(formatElapsedMs(3_600_000)).toBe('1:00:00');
    expect(formatElapsedMs(3_661_000)).toBe('1:01:01');
  });

  it('formats prep countdown as bare integer seconds', () => {
    expect(formatPrepMs(10_000)).toBe('10');
    expect(formatPrepMs(2_100)).toBe('3');
    expect(formatPrepMs(0)).toBe('0');
  });

  it('formats 24h and 12h clock times including midnight and noon', () => {
    const afternoon = new Date(2026, 11, 2, 16, 5, 9);
    expect(formatClockTime(afternoon, true)).toEqual({ time: '16:05:09', period: null });
    expect(formatClockTime(afternoon, false)).toEqual({ time: '04:05:09', period: 'PM' });

    const midnight = new Date(2026, 11, 2, 0, 5, 9);
    expect(formatClockTime(midnight, true)).toEqual({ time: '00:05:09', period: null });
    expect(formatClockTime(midnight, false)).toEqual({ time: '12:05:09', period: 'AM' });

    const noon = new Date(2026, 11, 2, 12, 0, 0);
    expect(formatClockTime(noon, false)).toEqual({ time: '12:00:00', period: 'PM' });
  });

  it('formats uppercase Spanish clock date', () => {
    const d = new Date(2026, 11, 2, 16, 5, 9);
    const formatted = formatClockDateEs(d);
    expect(formatted).toBe(formatted.toUpperCase());
    expect(formatted).toContain('2');
    expect(formatted).toContain('DICIEMBRE');
  });

  it('produces concise Spanish config summaries for presets', () => {
    expect(formatConfigSummary({ mode: 'amrap', durationSeconds: 720, prepSeconds: 10 })).toBe(
      'AMRAP · 12:00'
    );
    expect(formatConfigSummary({ mode: 'forTime', timeCapSeconds: 900, prepSeconds: 10 })).toBe(
      'FOR TIME · CAP 15:00'
    );
    expect(formatConfigSummary({ mode: 'forTime', timeCapSeconds: null, prepSeconds: 10 })).toBe(
      'FOR TIME · SIN CAP'
    );
    expect(
      formatConfigSummary({ mode: 'emom', intervalSeconds: 60, rounds: 10, prepSeconds: 10 })
    ).toBe('EMOM · 10 × 01:00');
    expect(
      formatConfigSummary({
        mode: 'intervals',
        rounds: 8,
        workSeconds: 20,
        restSeconds: 10,
        prepSeconds: 10,
      })
    ).toBe('8 RONDAS · 00:20 / 00:10');
  });
});

describe('workout config validation', () => {
  it('clamps out-of-range and NaN values safely', () => {
    expect(
      sanitizeWorkoutConfig({
        mode: 'intervals',
        rounds: 0,
        workSeconds: -5,
        restSeconds: Number.NaN,
        prepSeconds: 999,
      })
    ).toEqual({
      mode: 'intervals',
      rounds: 1,
      workSeconds: 5,
      restSeconds: 0,
      prepSeconds: 60,
    });

    expect(
      sanitizeWorkoutConfig({ mode: 'amrap', durationSeconds: 2, prepSeconds: -3 })
    ).toEqual({ mode: 'amrap', durationSeconds: 10, prepSeconds: 0 });

    expect(
      sanitizeWorkoutConfig({ mode: 'emom', intervalSeconds: Number.NaN, rounds: 500, prepSeconds: 10 })
    ).toEqual({ mode: 'emom', intervalSeconds: 60, rounds: 99, prepSeconds: 10 });

    expect(
      sanitizeWorkoutConfig({ mode: 'forTime', timeCapSeconds: Number.NaN, prepSeconds: 10 })
    ).toEqual({ mode: 'forTime', timeCapSeconds: 900, prepSeconds: 10 });

    expect(
      sanitizeWorkoutConfig({ mode: 'forTime', timeCapSeconds: null, prepSeconds: 10 })
    ).toEqual({ mode: 'forTime', timeCapSeconds: null, prepSeconds: 10 });
  });

  it('rejects malformed objects in type guard', () => {
    expect(isValidWorkoutConfig(null)).toBe(false);
    expect(isValidWorkoutConfig({ mode: 'amrap', durationSeconds: '12' })).toBe(false);
    expect(
      isValidWorkoutConfig({
        mode: 'intervals',
        rounds: 0,
        workSeconds: 20,
        restSeconds: 10,
        prepSeconds: 10,
      })
    ).toBe(false);
    expect(
      isValidWorkoutConfig({ mode: 'emom', intervalSeconds: 60, rounds: 10, prepSeconds: 10 })
    ).toBe(true);
  });
});
