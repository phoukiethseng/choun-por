import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Shrinks a block of text just enough to fit inside a fixed-height frame.
 * The inner block sizes its type in `em`, so every child scales with the
 * returned fit factor. Measurement only ever shrinks (never bounces back up),
 * which keeps line wrapping stable even when a Khmer webfont swaps in late.
 */
export function useFitText(deps: unknown[], min = 0.62, max = 1) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const fitRef = useRef(fit);
  fitRef.current = fit;

  const signature = `${JSON.stringify(deps)}|${min}|${max}`;
  const signatureRef = useRef(signature);
  const rafRef = useRef(0);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    // New copy (or a new text size) starts from a clean, full-size measurement.
    if (signatureRef.current !== signature) {
      signatureRef.current = signature;
      if (fitRef.current !== 1) {
        setFit(1);
        return;
      }
    }

    const measure = () => {
      const available = outer.clientHeight;
      if (available <= 0) return;
      const contentHeight = inner.scrollHeight;
      const current = fitRef.current;
      if (contentHeight > available + 0.5) {
        const raw = current * (available / contentHeight) * 0.994;
        const next = Math.round(Math.min(max, Math.max(min, raw)) * 1000) / 1000;
        if (next < current - 0.002) setFit(next);
      }
    };

    // Measure before paint so the fitted size is what the user sees first.
    measure();

    const schedule = () => {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = window.requestAnimationFrame(measure);
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(outer);
    observer.observe(inner);

    const onFontsDone = () => schedule();
    document.fonts?.addEventListener?.('loadingdone', onFontsDone);
    document.fonts?.ready.then(schedule).catch(() => undefined);
    const followUps = [window.setTimeout(schedule, 280), window.setTimeout(schedule, 1050)];

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      observer.disconnect();
      followUps.forEach((timer) => window.clearTimeout(timer));
      document.fonts?.removeEventListener?.('loadingdone', onFontsDone);
    };
  }, [signature, fit, min, max]);

  return { outerRef, innerRef, fit };
}
