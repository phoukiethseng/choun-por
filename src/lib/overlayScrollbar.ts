let vertical: HTMLDivElement | null = null;
let horizontal: HTMLDivElement | null = null;
let hideTimer: number | null = null;

function ensureOverlay(kind: 'vertical' | 'horizontal') {
  const existing = kind === 'vertical' ? vertical : horizontal;
  if (existing) return existing;
  const node = document.createElement('div');
  node.className = `overlay-scrollbar overlay-scrollbar--${kind}`;
  node.setAttribute('aria-hidden', 'true');
  document.body.appendChild(node);
  if (kind === 'vertical') vertical = node;
  else horizontal = node;
  return node;
}

function hideOverlays() {
  if (vertical) vertical.style.opacity = '0';
  if (horizontal) horizontal.style.opacity = '0';
}

function showOverlaysFor(element: Element) {
  if (!(element instanceof HTMLElement) && element !== document.documentElement) return;
  const target = element instanceof HTMLElement ? element : document.documentElement;
  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  let shown = false;

  if (target.scrollHeight > target.clientHeight + 1) {
    const trackHeight = target.clientHeight;
    const thumbHeight = Math.max(32, (target.clientHeight / target.scrollHeight) * trackHeight);
    const maxScroll = target.scrollHeight - target.clientHeight;
    const maxTop = trackHeight - thumbHeight;
    const top = rect.top + (maxScroll > 0 ? (target.scrollTop / maxScroll) * maxTop : 0);
    const right = Math.max(2, window.innerWidth - rect.right + 3);
    const node = ensureOverlay('vertical');
    node.style.top = `${top}px`;
    node.style.right = `${right}px`;
    node.style.height = `${thumbHeight}px`;
    node.style.opacity = '1';
    shown = true;
  } else if (vertical) {
    vertical.style.opacity = '0';
  }

  if (target.scrollWidth > target.clientWidth + 1) {
    const trackWidth = target.clientWidth;
    const thumbWidth = Math.max(32, (target.clientWidth / target.scrollWidth) * trackWidth);
    const maxScroll = target.scrollWidth - target.clientWidth;
    const maxLeft = trackWidth - thumbWidth;
    const left = rect.left + (maxScroll > 0 ? (target.scrollLeft / maxScroll) * maxLeft : 0);
    const top = Math.max(2, rect.bottom - 8);
    const node = ensureOverlay('horizontal');
    node.style.top = `${top}px`;
    node.style.left = `${left}px`;
    node.style.width = `${thumbWidth}px`;
    node.style.opacity = '1';
    shown = true;
  } else if (horizontal) {
    horizontal.style.opacity = '0';
  }

  if (!shown) return;
  if (hideTimer !== null) window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    hideTimer = null;
    hideOverlays();
  }, 650);
}

export function installOverlayScrollbars() {
  if (typeof document === 'undefined') return;
  document.addEventListener(
    'scroll',
    (event) => {
      const target = event.target;
      if (target === document) {
        if (document.scrollingElement) showOverlaysFor(document.scrollingElement);
        return;
      }
      if (target instanceof Element) showOverlaysFor(target);
    },
    true,
  );
  window.addEventListener('resize', hideOverlays);
}
