import { useEffect, useRef } from 'react';

const pad = (n: number, len = 2): string => String(n).padStart(len, '0');

function formatNow(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
}

/**
 * Realtime clock with millisecond precision. The text is written straight into the
 * DOM node via requestAnimationFrame + ref — never through React state — so it
 * repaints ~60fps without a single React re-render. `tabular-nums` fixes digit
 * width so the changing milliseconds never reflow the header. (For a tiny line of
 * text this is as fast as canvas, but crisp and accessible — see PROJECT-GUIDE §6.)
 */
export function HeaderClock() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (ref.current) ref.current.textContent = formatNow(new Date());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <span
      ref={ref}
      aria-label="Current time"
      className="font-mono text-sm tabular-nums text-subtle"
    >
      00:00:00.000
    </span>
  );
}
