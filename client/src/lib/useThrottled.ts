import { useEffect, useRef, useState } from 'react';

/**
 * Returns `value` at most once per `ms`. Live ticks arrive ~3×/sec per symbol; for
 * heavy Canvas widgets (Chart.js redraws the whole canvas) this caps the redraw
 * rate. Idle (unchanged reference) produces no re-render — React bails on Object.is.
 */
export function useThrottled<T>(value: T, ms: number): T {
  const [throttled, setThrottled] = useState(value);
  const latest = useRef(value);
  latest.current = value;

  useEffect(() => {
    const id = setInterval(() => setThrottled(latest.current), ms);
    return () => clearInterval(id);
  }, [ms]);

  return throttled;
}
