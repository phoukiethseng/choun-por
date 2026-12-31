import type { CSSProperties } from 'react';
import type { TemplateId } from '../data/presets';

function bar(top: number, width: number, height: number, extra?: CSSProperties): CSSProperties {
  return { top, width, height, ...extra };
}

export function TemplateThumb({ id }: { id: TemplateId }) {
  if (id === 'emerald-blessing' || id === 'saffron' || id === 'mekong') {
    return (
      <div className={`template-thumb thumb--${id}`} aria-hidden="true">
        <div className="thumb__frame" />
        <div className="thumb__line" style={bar(13, 54, 2.5)} />
        <div className="thumb__line" style={bar(20, 42, 3)} />
        <div className="thumb__line thumb__line--sm" style={bar(26, 58, 2)} />
        <div className="thumb__circle" />
        <div className="thumb__line" style={bar(75, 64, 3)} />
        <div className="thumb__line thumb__line--sm" style={bar(85, 60, 1.5)} />
        <div className="thumb__line thumb__line--sm" style={bar(90, 56, 1.5)} />
        <div className="thumb__signoff" />
      </div>
    );
  }

  if (id === 'azure' || id === 'midnight' || id === 'rose') {
    return (
      <div className={`template-thumb thumb--${id}`} aria-hidden="true">
        <div className="thumb__frame" />
        <div className="thumb__line" style={bar(10, 40, 3)} />
        <div className="thumb__line thumb__line--sm" style={bar(15.5, 54, 2.4)} />
        <div className="thumb__line thumb__line--sm" style={bar(20.5, 62, 2.4)} />
        <div className="thumb__arch" />
        <div className="thumb__line" style={bar(82, 58, 3.2)} />
        <div className="thumb__line thumb__line--sm" style={bar(88.5, 62, 1.5)} />
        <div className="thumb__line thumb__line--sm" style={bar(92, 56, 1.5)} />
        <div className="thumb__line thumb__line--sm" style={bar(95.5, 40, 1.5)} />
        <div className="thumb__seal" />
      </div>
    );
  }

  if (id === 'ivory' || id === 'coral') {
    return (
      <div className={`template-thumb thumb--ivory thumb--${id}`} aria-hidden="true">
        <div className="thumb__frame" />
        <div className="thumb__line thumb__line--sm" style={bar(12, 38, 2)} />
        <div className="thumb__crest" />
        <div className="thumb__line thumb__line--sm" style={bar(39, 54, 2.4)} />
        <div className="thumb__line thumb__line--sm" style={bar(43.5, 48, 2.4)} />
        <div className="thumb__line" style={bar(48, 60, 3.2)} />
        <div className="thumb__oval" />
        <div className="thumb__line thumb__line--sm" style={bar(90, 62, 1.5)} />
        <div className="thumb__line thumb__line--sm" style={bar(93.5, 54, 1.5)} />
        <div className="thumb__line thumb__line--sm" style={bar(97, 38, 1.5)} />
        <div className="thumb__seal" />
      </div>
    );
  }

  return (
    <div className={`template-thumb thumb--${id}`} aria-hidden="true">
      <div className="thumb__frame" />
      <div className="thumb__line thumb__line--sm" style={bar(10.5, 40, 2.2)} />
      <div className="thumb__line thumb__line--sm" style={bar(15, 54, 2.2)} />
      <div className="thumb__line thumb__line--sm" style={bar(19.5, 62, 2.2)} />
      <div className="thumb__line" style={bar(25.5, 58, 3.2)} />
      <div className="thumb__oval" />
      <div className="thumb__line thumb__line--sm" style={bar(88, 60, 1.5)} />
      <div className="thumb__line thumb__line--sm" style={bar(91.5, 64, 1.5)} />
      <div className="thumb__line thumb__line--sm" style={bar(95, 52, 1.5)} />
      <div className="thumb__line thumb__line--sm" style={bar(98.5, 36, 1.5)} />
      <div className="thumb__seal" />
    </div>
  );
}
