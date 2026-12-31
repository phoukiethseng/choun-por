import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Fit against the actual shaped text, in both dimensions. Always search from
 * full size so changing a font or freeing space can grow text again.
 * `min` is a preferred lower bound; unusually long copy can fit below it.
 */
export function useFitText(deps: unknown[], min = 0.62, max = 1) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const fitRef = useRef(fit);
  fitRef.current = fit;
  const signature = JSON.stringify(deps);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    let disposed = false;
    let raf = 0;

    const measure = () => {
      if (disposed || !outer.clientHeight || !outer.clientWidth) return;
      const original = outer.style.fontSize;
      const base = parseFloat(original) / fitRef.current;
      if (!Number.isFinite(base) || base <= 0) return;
      const blocks = Array.from(inner.children) as HTMLElement[];
      const texts = Array.from(inner.querySelectorAll<HTMLElement>('.composition-text'));
      const fits = (scale: number) => {
        outer.style.fontSize = `${base * scale}px`;
        // Measure layout boxes, not scrollable overflow: preview animations
        // transform descendants (sign-off breathe, seal pulse, portrait pop),
        // and transformed boxes expand scrollWidth/scrollHeight even though
        // they never change layout. That made every scale look too wide while
        // motion was playing and collapsed the fit to its minimum.
        return inner.offsetHeight <= outer.clientHeight &&
          inner.offsetWidth <= outer.clientWidth &&
          // SVG decorations (divider, crest) do not expose offsetWidth.
          blocks.every((el) => !(el instanceof HTMLElement) || el.offsetWidth <= outer.clientWidth) &&
          texts.every((el) => el.scrollWidth <= outer.clientWidth);
      };

      let next = max;
      if (!fits(max)) {
        let low = fits(min) ? min : 0.05;
        let high = max;
        for (let i = 0; i < 12; i++) {
          const mid = (low + high) / 2;
          if (fits(mid)) low = mid;
          else high = mid;
        }
        next = Math.floor(low * 1000) / 1000;
      }
      outer.style.fontSize = original;
      if (Math.abs(next - fitRef.current) > 0.0005) setFit(next);
    };

    const schedule = () => {
      if (disposed) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    measure();
    const resize = new ResizeObserver(schedule);
    resize.observe(outer);
    resize.observe(inner);
    const poster = outer.closest('.poster');
    const attributes = new MutationObserver(schedule);
    if (poster) attributes.observe(poster, {
      attributes: true,
      attributeFilter: ['data-display', 'data-body', 'style'],
    });
    document.fonts?.addEventListener('loadingdone', schedule);
    document.fonts?.ready.then(schedule).catch(() => undefined);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      attributes.disconnect();
      document.fonts?.removeEventListener('loadingdone', schedule);
    };
  }, [signature, fit, min, max]);

  return { outerRef, innerRef, fit };
}
