import { useLayoutEffect, useRef, useState } from 'react';

// Deferred (thumbnail/export) measurements are queued and run one per frame so
// a library with many visible posters does not measure them all in one long
// task. Non-deferred (live preview) measurements keep the synchronous path.
const deferredQueue: Array<() => void> = [];
let deferredFrame = 0;

function pumpDeferred() {
  deferredFrame = 0;
  const task = deferredQueue.shift();
  if (!task) return;
  task();
  if (deferredQueue.length > 0) {
    deferredFrame = requestAnimationFrame(pumpDeferred);
  }
}

function enqueueDeferred(task: () => void) {
  deferredQueue.push(task);
  if (!deferredFrame) deferredFrame = requestAnimationFrame(pumpDeferred);
}

function removeDeferred(task: () => void) {
  const index = deferredQueue.indexOf(task);
  if (index >= 0) deferredQueue.splice(index, 1);
}

/**
 * Fit against the actual shaped text, in both dimensions. Always search from
 * full size so changing a font or freeing space can grow text again.
 * `min` is a preferred lower bound; unusually long copy can fit below it.
 *
 * `defer` postpones the first measurement to the next animation frame. It is
 * used for off-screen/thumbnail/export copies where blocking the current frame
 * (and forcing a synchronous layout) would make scrolling and typing janky.
 */
export function useFitText(deps: unknown[], min = 0.62, max = 1, defer = false) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(max);
  const fitRef = useRef(fit);
  fitRef.current = fit;
  // The outer composition box is fixed for a given artboard/layout; cache its
  // size from ResizeObserver notifications instead of reading clientWidth /
  // clientHeight on every keystroke (those reads force a synchronous layout).
  const sizeRef = useRef({ width: 0, height: 0 });
  const signature = JSON.stringify(deps);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    let disposed = false;
    let raf = 0;

    const measure = () => {
      if (disposed) return;
      let { width: outerWidth, height: outerHeight } = sizeRef.current;
      if (!outerWidth || !outerHeight) {
        outerWidth = outer.clientWidth;
        outerHeight = outer.clientHeight;
        sizeRef.current = { width: outerWidth, height: outerHeight };
      }
      if (!outerWidth || !outerHeight) return;
      const original = outer.style.fontSize;
      const base = parseFloat(original) / fitRef.current;
      if (!Number.isFinite(base) || base <= 0) return;
      const blocks = Array.from(inner.children) as HTMLElement[];
      const texts = Array.from(inner.querySelectorAll<HTMLElement>('.composition-text'));

      // Relative overflow of the tightest constraint: > 0 means too big,
      // <= 0 means it fits (and the magnitude is the remaining slack).
      // The magnitude lets the search interpolate the optimum directly instead
      // of bisecting blindly, which cuts the number of forced text layouts
      // from ~10 to ~3-5 for typical edits and text-size changes.
      const overflowAt = (scale: number) => {
        outer.style.fontSize = `${base * scale}px`;
        // Measure layout boxes, not scrollable overflow: preview animations
        // transform descendants (sign-off breathe, seal pulse, portrait pop),
        // and transformed boxes expand scrollWidth/scrollHeight even though
        // they never change layout. That made every scale look too wide while
        // motion was playing and collapsed the fit to its minimum.
        //
        // Height is the growth constraint, so a fitting layout yields negative
        // slack from the height ratio. Width boxes always fill the container
        // (scrollWidth == clientWidth even for short text), so only treat them
        // as an overflow when they actually exceed the container; otherwise
        // they would mask the real vertical slack and stop the search early.
        let overflow = (inner.offsetHeight - outerHeight) / outerHeight;
        const considerWidth = (value: number, limit: number) => {
          if (value > limit) overflow = Math.max(overflow, (value - limit) / limit);
        };
        considerWidth(inner.offsetWidth, outerWidth);
        // SVG decorations (divider, crest) do not expose offsetWidth.
        for (const el of blocks) {
          if (el instanceof HTMLElement) considerWidth(el.offsetWidth, outerWidth);
        }
        for (const el of texts) considerWidth(el.scrollWidth, outerWidth);
        return overflow;
      };

      let next = max;
      let lowScale = 0;
      let lowOverflow = 0;
      let highScale = 0;
      let highOverflow = 0;
      const probe = (scale: number) => {
        const overflow = overflowAt(scale);
        if (overflow <= 0) {
          lowScale = scale;
          lowOverflow = overflow;
        } else {
          highScale = scale;
          highOverflow = overflow;
        }
        return overflow;
      };

      // Start at the previous fit (clamped to max) instead of always probing
      // max first. Small text edits keep the optimum near the previous fit, so
      // this usually gives a tight bracket in 2-3 probes; when the text still
      // fits at max, the first probe already resolves it.
      const initial = Math.max(0.05, Math.min(fitRef.current, max));
      const initialOverflow = probe(initial);
      if (initialOverflow <= 0) {
        if (initial < max - 0.0005) {
          const maxOverflow = probe(max);
          if (maxOverflow <= 0) {
            // Fits at full size.
            next = max;
          }
        }
      } else {
        // Shrink toward the optimum using the measured overflow. The 1.5
        // factor accounts for fixed-size elements (portrait, seal, gaps) that
        // do not scale with the font, so the first estimate lands close to the
        // real root instead of undershooting. A second step handles wrapping
        // jumps; if both miss, probe the lower bound for a safe bracket.
        let guess = initial;
        let guessOverflow = initialOverflow;
        for (let i = 0; i < 2; i++) {
          const nextGuess = Math.max(
            0.05,
            Math.min(guess - 0.0005, guess / (1 + Math.max(guessOverflow, 0.0001) * 1.5)),
          );
          if (nextGuess >= guess - 0.0005) break;
          guess = nextGuess;
          guessOverflow = probe(guess);
          if (guessOverflow <= 0) break;
        }
        if (lowScale === 0) {
          const lowerProbe = Math.min(min, highScale - 0.005);
          if (lowerProbe > 0.05) probe(lowerProbe);
        }
        if (lowScale === 0) {
          const floor = 0.05;
          const floorOverflow = overflowAt(floor);
          if (floorOverflow <= 0) {
            lowScale = floor;
            lowOverflow = floorOverflow;
          } else {
            next = floor;
          }
        }
      }

      // If the fitting lower bound is below the preferred minimum, test the
      // minimum so long copy only drops below it when it really has to.
      if (lowScale > 0 && lowScale < min && highScale > min) {
        probe(min);
      }

      if (lowScale > 0 && lowOverflow <= 0) {
        if (highScale > 0) {
          // Interpolate between the fitting and overflowing bounds using the
          // measured overflow/slack. The margin guard falls back to bisection
          // when wrapping makes the curve discontinuous, so it always
          // converges while typically needing only 1-3 probes.
          for (let i = 0; i < 5 && highScale - lowScale > 0.004; i++) {
            if (-lowOverflow < 0.0005) break;
            const denom = highOverflow - lowOverflow;
            let mid = denom > 1e-6
              ? lowScale + (highScale - lowScale) * (-lowOverflow) / denom
              : (lowScale + highScale) / 2;
            if (!Number.isFinite(mid) || mid <= lowScale + 0.0005 || mid >= highScale - 0.0005) {
              mid = (lowScale + highScale) / 2;
            }
            const midOverflow = overflowAt(mid);
            if (midOverflow <= 0) {
              lowScale = mid;
              lowOverflow = midOverflow;
            } else {
              highScale = mid;
              highOverflow = midOverflow;
            }
          }
        }
        next = Math.floor(lowScale * 1000) / 1000;
      }

      outer.style.fontSize = original;
      if (Math.abs(next - fitRef.current) > 0.0005) setFit(next);
    };

    let deferredTask: (() => void) | null = null;
    const schedule = () => {
      if (disposed) return;
      if (defer) {
        if (deferredTask) return;
        deferredTask = () => {
          deferredTask = null;
          if (!disposed) measure();
        };
        enqueueDeferred(deferredTask);
        return;
      }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    if (defer) schedule();
    else measure();
    // Observe the outer box so its cached dimensions stay current without
    // reading layout in every measurement. The inner box is intentionally not
    // observed because our own fit update resizes it, which used to trigger a
    // second full bisection after every change.
    const resize = new ResizeObserver(() => {
      const width = outer.clientWidth;
      const height = outer.clientHeight;
      const cached = sizeRef.current;
      if (cached.width === width && cached.height === height) return;
      sizeRef.current = { width, height };
      schedule();
    });
    resize.observe(outer);
    document.fonts?.addEventListener('loadingdone', schedule);
    document.fonts?.ready.then(schedule).catch(() => undefined);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (deferredTask) removeDeferred(deferredTask);
      resize.disconnect();
      document.fonts?.removeEventListener('loadingdone', schedule);
    };
    // `fit` is deliberately not a dependency: the effect must only re-measure
    // when its inputs change, not when it writes back its own result.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, min, max, defer]);

  return { outerRef, innerRef, fit };
}
