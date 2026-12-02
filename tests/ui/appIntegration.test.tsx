// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, cleanup, act, screen } from '@testing-library/react';
import App from '../../src/App';
import { DurationInput } from '../../src/components/DurationInput';
import { useWakeLock } from '../../src/hooks/useWakeLock';
import { soundEngine } from '../../src/audio/soundEngine';

function WakeLockHarness({ active }: { active: boolean }) {
  useWakeLock(active);
  return null;
}

describe('App integration & review regressions', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('Critical #1: switching from a running AMRAP to Clock stops and resets the workout timer', () => {
    vi.useFakeTimers();
    const playSpy = vi.spyOn(soundEngine, 'play').mockImplementation(() => {});

    render(<App />);

    // Switch to AMRAP (2) and start
    fireEvent.keyDown(window, { key: '2', code: 'Digit2' });
    fireEvent.click(screen.getByRole('button', { name: /^iniciar$/i }));
    expect(screen.getByText('PREPÁRATE')).toBeTruthy();

    playSpy.mockClear();

    // Switch back to Clock (1)
    fireEvent.keyDown(window, { key: '1', code: 'Digit1' });

    // Advance 15 seconds — no workout cues should fire while on Clock
    act(() => {
      vi.advanceTimersByTime(15_000);
    });
    expect(playSpy).not.toHaveBeenCalled();

    // Switch back to AMRAP — must be reset to idle, not running
    fireEvent.keyDown(window, { key: '2', code: 'Digit2' });
    expect(screen.getByText('LISTO PARA EMPEZAR')).toBeTruthy();
  });

  it('Critical #2: reloading the already-active preset resets a running/paused timer to idle', () => {
    render(<App />);

    // Open presets and load AMRAP 12'
    fireEvent.keyDown(window, { key: 'p', code: 'KeyP' });
    fireEvent.click(screen.getByRole('button', { name: "Cargar preset AMRAP 12'" }));
    expect(screen.getByText("AMRAP 12'")).toBeTruthy();

    // Start then pause
    fireEvent.click(screen.getByRole('button', { name: /^iniciar$/i }));
    expect(screen.getByText('PREPÁRATE')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^pausar$/i }));
    expect(screen.getByText('PAUSADO')).toBeTruthy();

    // Reload the exact same preset — must reset to LISTO PARA EMPEZAR
    fireEvent.keyDown(window, { key: 'p', code: 'KeyP' });
    fireEvent.click(screen.getByRole('button', { name: "Cargar preset AMRAP 12'" }));
    expect(screen.getByText('LISTO PARA EMPEZAR')).toBeTruthy();
  });

  it('Critical #3: shortcuts are blocked behind open SoundPopover and ModeConfigModal, and Space on a button does not toggle timer', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: '2', code: 'Digit2' });

    // Open SoundPopover → pressing Space must NOT start the workout
    fireEvent.click(screen.getByRole('button', { name: /ajustes de sonido/i }));
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(screen.getByText('LISTO PARA EMPEZAR')).toBeTruthy();

    // Close SoundPopover, open ModeConfigModal → pressing '5' must NOT switch mode behind modal
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    fireEvent.keyDown(window, { key: 'c', code: 'KeyC' });
    expect(screen.getByRole('dialog', { name: /configurar cronómetro/i })).toBeTruthy();
    fireEvent.keyDown(window, { key: '5', code: 'Digit5' });
    // Modal heading must still be AMRAP, not Intervalos
    expect(screen.getByRole('heading', { name: 'AMRAP' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

    // Focusing a button (e.g. Reiniciar) and pressing Space must not double-trigger global start
    const resetBtn = screen.getByRole('button', { name: /reiniciar/i });
    resetBtn.focus();
    fireEvent.keyDown(resetBtn, { key: ' ', code: 'Space' });
    expect(screen.getByText('LISTO PARA EMPEZAR')).toBeTruthy();
  });

  it('Critical #5: shows explicit warning feedback when localStorage.setItem fails while saving a preset', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: '2', code: 'Digit2' });
    fireEvent.keyDown(window, { key: 'p', code: 'KeyP' });

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    const input = screen.getByPlaceholderText(/nombre/i);
    fireEvent.change(input, { target: { value: 'WOD Sin Espacio' } });
    fireEvent.click(screen.getByRole('button', { name: /^guardar$/i }));

    expect(screen.getByText(/almacenamiento local/i)).toBeTruthy();
  });

  it('Important #1: DurationInput lets user clear minutes and type 5 without jumping seconds to 10', () => {
    let current = 720; // 12:00
    const { rerender } = render(
      <DurationInput
        label="Duración total"
        seconds={current}
        minSeconds={10}
        maxSeconds={3599}
        onChange={(next) => {
          current = next;
          rerender(
            <DurationInput
              label="Duración total"
              seconds={current}
              minSeconds={10}
              maxSeconds={3599}
              onChange={(n) => {
                current = n;
              }}
            />
          );
        }}
      />
    );

    const minsInput = screen.getByLabelText('Duración total minutos') as HTMLInputElement;
    fireEvent.focus(minsInput);
    fireEvent.change(minsInput, { target: { value: '' } });
    fireEvent.change(minsInput, { target: { value: '5' } });
    fireEvent.blur(minsInput);

    expect(current).toBe(300); // 5:00, NOT 5:10
  });

  it('Important #2 & #3: saving preset from ModeConfigModal keeps badge visible and tracks active preset by id', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: '5', code: 'Digit5' });
    fireEvent.keyDown(window, { key: 'c', code: 'KeyC' });

    // Typing out-of-range rounds (0 or 500) must clamp total duration preview safely
    const modal = screen.getByRole('dialog', { name: /configurar cronómetro/i });
    const roundsInput = screen.getByLabelText('Número de rondas Intervalos');
    fireEvent.change(roundsInput, { target: { value: '-5' } });
    // Minimum 1 round * 40s work = 00:40 inside modal preview, never 00:00
    expect(modal.textContent).toContain('00:40');

    fireEvent.change(roundsInput, { target: { value: '4' } });

    // Save as preset from modal → badge must stay visible in TopBar!
    fireEvent.click(screen.getByRole('button', { name: /guardar como preset/i }));
    const nameInput = screen.getByPlaceholderText(/WOD Lunes/i);
    fireEvent.change(nameInput, { target: { value: 'Fuerza 4x' } });
    fireEvent.click(screen.getByRole('button', { name: /^guardar$/i }));

    expect(screen.getByText('Fuerza 4x')).toBeTruthy();
  });

  it('Important #7: useWakeLock releases sentinel if unmounted while request is still pending', async () => {
    let resolveRequest!: (sentinel: { released: boolean; release: () => Promise<void> }) => void;
    const releaseSpy = vi.fn().mockResolvedValue(undefined);
    const requestSpy = vi.fn(
      () =>
        new Promise<{ released: boolean; release: () => Promise<void> }>((resolve) => {
          resolveRequest = resolve;
        })
    );

    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: { request: requestSpy },
    });

    const { unmount } = render(<WakeLockHarness active={true} />);
    expect(requestSpy).toHaveBeenCalledTimes(1);

    // Unmount BEFORE wakeLock.request resolves
    unmount();

    await act(async () => {
      resolveRequest({ released: false, release: releaseSpy });
      await Promise.resolve();
    });

    expect(releaseSpy).toHaveBeenCalledTimes(1);
  });
});
