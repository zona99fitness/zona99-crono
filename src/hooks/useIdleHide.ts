import { useEffect, useState } from 'react';

export function useIdleHide(enabled: boolean, delayMs = 4000): { isIdle: boolean } {
  const [isIdle, setIsIdle] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setIsIdle(false);
      return;
    }

    let timeoutId = window.setTimeout(() => setIsIdle(true), delayMs);

    const handleActivity = () => {
      setIsIdle(false);
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => setIsIdle(true), delayMs);
    };

    window.addEventListener('pointermove', handleActivity, { passive: true });
    window.addEventListener('pointerdown', handleActivity, { passive: true });
    window.addEventListener('keydown', handleActivity);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('pointermove', handleActivity);
      window.removeEventListener('pointerdown', handleActivity);
      window.removeEventListener('keydown', handleActivity);
    };
  }, [enabled, delayMs]);

  return { isIdle };
}
