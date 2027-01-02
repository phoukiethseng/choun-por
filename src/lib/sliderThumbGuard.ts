const THUMB_SIZE = 16;
const THUMB_HIT_RADIUS = 14;

interface BlockedGesture {
  input: HTMLInputElement;
  value: string;
}

let blockedGesture: BlockedGesture | null = null;
let clearTimer: number | null = null;

function rangeInput(target: EventTarget | null): HTMLInputElement | null {
  if (!(target instanceof HTMLInputElement) || target.type !== 'range' || target.disabled) return null;
  return target;
}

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

function cancelScheduledClear() {
  if (clearTimer !== null) {
    window.clearTimeout(clearTimer);
    clearTimer = null;
  }
}

function blockTrackGesture(input: HTMLInputElement) {
  cancelScheduledClear();
  if (blockedGesture?.input === input) return;
  blockedGesture = { input, value: input.value };
}

function scheduleClear() {
  cancelScheduledClear();
  // Let any change/click event from the ending gesture finish while the
  // block is still active, then release it.
  clearTimer = window.setTimeout(() => {
    clearTimer = null;
    blockedGesture = null;
  }, 0);
}

function blockInputEvent(event: Event) {
  const input = rangeInput(event.target);
  if (!input || blockedGesture?.input !== input) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (input.value !== blockedGesture.value) input.value = blockedGesture.value;
}

function onPointerDown(event: PointerEvent) {
  const input = rangeInput(event.target);
  if (!input) return;
  if (isOnThumb(input, event.clientX)) return;

  blockTrackGesture(input);
  if (event.pointerType === 'touch') {
    // Do not preventDefault here: the sheet must still be scrollable when a
    // swipe starts on the slider track. The input-event guard keeps the value
    // unchanged instead.
    return;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
}

function onMouseDown(event: MouseEvent) {
  const input = rangeInput(event.target);
  if (!input || isOnThumb(input, event.clientX)) return;
  blockTrackGesture(input);
  event.preventDefault();
  event.stopImmediatePropagation();
}

function onTouchStart(event: TouchEvent) {
  const input = rangeInput(event.target);
  const touch = event.touches[0] ?? event.changedTouches[0];
  if (!input || !touch) return;
  if (isOnThumb(input, touch.clientX)) return;
  blockTrackGesture(input);
  // Keep the default scroll behaviour; blockInputEvent stops any value change.
}

export function installSliderThumbGuard() {
  document.addEventListener('pointerdown', onPointerDown, { capture: true });
  document.addEventListener('mousedown', onMouseDown, { capture: true });
  document.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
  document.addEventListener('input', blockInputEvent, { capture: true });
  document.addEventListener('change', blockInputEvent, { capture: true });
  document.addEventListener('pointerup', scheduleClear, { capture: true });
  document.addEventListener('pointercancel', scheduleClear, { capture: true });
  document.addEventListener('touchend', scheduleClear, { capture: true });
  document.addEventListener('touchcancel', scheduleClear, { capture: true });
  document.addEventListener('mouseup', scheduleClear, { capture: true });
}
