import { memo } from 'react';
import { MAX_INSTANCES, useElementSize, type PosterInstance } from '../hooks/usePosterWorkspace';
import { ARTBOARDS } from '../data/presets';
import { useI18n } from '../lib/i18n';
import { PosterRenderer } from '../poster/PosterRenderer';

interface PlaybillRailProps {
  instances: PosterInstance[];
  activeId: string;
  onOpen: (id: string) => void;
  onNew: () => void;
}

const PlaybillThumb = memo(function PlaybillThumb({ poster }: { poster: PosterInstance['poster'] }) {
  const { ref, size } = useElementSize<HTMLSpanElement>();
  const artboard = ARTBOARDS[poster.format] ?? ARTBOARDS.print;
  const scale = size.width > 0 ? size.width / artboard.width : 0;
  return (
    <span className="playbill__thumb" ref={ref}>
      <span
        className="playbill__thumb-scale"
        style={{
          width: `${artboard.width}px`,
          height: `${artboard.height}px`,
          transform: `scale(${scale})`,
          visibility: scale > 0 ? 'visible' : 'hidden',
        }}
        aria-hidden="true"
      >
        <PosterRenderer poster={poster} logoUrl={poster.logo} deferFit />
      </span>
    </span>
  );
});

export function PlaybillRail({ instances, activeId, onOpen, onNew }: PlaybillRailProps) {
  const { t } = useI18n();
  const filled = instances.length;
  const open = Math.max(0, MAX_INSTANCES - filled);
  const slots = Array.from({ length: MAX_INSTANCES }, (_, index) => instances[index] ?? null);

  return (
    <footer className="playbill" aria-label={t('Playbill')}>
      <div className="playbill__label">
        <b>{t('Playbill')}</b>
        <span>{t('{filled} filled · {open} open', { filled, open })}</span>
      </div>
      <div className="playbill__frames" role="list">
        {slots.map((instance, index) => {
          if (!instance) {
            const number = index + 1;
            return (
              <button
                key={`empty-${number}`}
                type="button"
                role="listitem"
                className="playbill__frame"
                onClick={onNew}
                aria-label={t('Create poster in slot {n}', { n: number })}
                title={t('Create poster in slot {n}', { n: number })}
              >
                {number}
              </button>
            );
          }
          const current = instance.id === activeId;
          return (
            <button
              key={instance.id}
              type="button"
              role="listitem"
              className={`playbill__frame is-filled${current ? ' is-current' : ''}`}
              onClick={() => onOpen(instance.id)}
              aria-label={t('Open {name}', { name: instance.name })}
              aria-current={current ? 'true' : undefined}
              title={instance.name}
            >
              <PlaybillThumb poster={instance.poster} />
            </button>
          );
        })}
      </div>
      <div className="playbill__end">
        {filled} / {MAX_INSTANCES}
        <small>{t('{open} frames still open', { open })}</small>
      </div>
    </footer>
  );
}
