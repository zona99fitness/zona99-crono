import { useEffect, useState } from 'react';

export function useClock(): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let timeoutId = 0;
    const scheduleNext = () => {
      const current = new Date();
      setNow(current);
      const msToNextSecond = 1000 - current.getMilliseconds() + 10;
      timeoutId = window.setTimeout(scheduleNext, msToNextSecond);
    };

    scheduleNext();
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  return now;
}
