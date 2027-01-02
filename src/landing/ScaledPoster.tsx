import { useLayoutEffect, useRef, useState } from 'react';
import type { PosterState } from '../data/presets';
import { PosterRenderer } from '../poster/PosterRenderer';

interface ScaledPosterProps {
  poster: PosterState;
  className?: string;
  animated?: boolean;
  deferFit?: boolean;
}

/**
 * Renders the real 1080×1620 poster and scales it to the available width.
 * Layout size stays at the artboard size so the app's fit engine measures
 * exactly what it measures inside the editor.
 */
export function ScaledPoster({ poster, className = '', animated = false, deferFit = false }: ScaledPosterProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const update = () => {
      const width = wrap.clientWidth;
      if (width > 0) setScale(width / 1080);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className={`scaled-poster ${className}`.trim()} style={{ aspectRatio: '2 / 3' }}>
      <div
        className="scaled-poster__inner"
        style={{ width: 1080, height: 1620, transform: `scale(${scale})` }}
      >
        <PosterRenderer poster={poster} logoUrl={poster.logo} animated={animated} deferFit={deferFit} />
      </div>
    </div>
  );
}
