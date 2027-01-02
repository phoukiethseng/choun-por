const THUMB_SIZE = 16;
const THUMB_HIT_RADIUS = 18;

function isOnThumb(input: HTMLInputElement, clientX: number) {
  const rect = input.getBoundingClientRect();
  if (rect.width <= 0) return false;
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = Number(input.value);
  const ratio = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  const thumb = Math.min(THUMB_SIZE, rect.width);
  const thumbCenter = rect.left + thumb / 2 + ratio * (rect.width - thumb);
  return Math.abs(clientX - thumbCenter) <= THUMB_HIT_RADIUS;
}

function blockTrackPointer(event: PointerEvent | MouseEvent) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.type !== 'range' || target.disabled) return;
  if (isOnThumb(target, event.clientX)) return;
  event.preventDefault();
  event.stopPropagation();
}

export function installSliderThumbGuard() {
  document.addEventListener('pointerdown', blockTrackPointer, { capture: true });
  document.addEventListener('mousedown', blockTrackPointer, { capture: true });
}
