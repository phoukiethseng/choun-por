import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  title?: string;
}

interface SelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export function Select({
  value,
  options,
  onChange,
  ariaLabel,
  id,
  className = '',
  disabled = false,
  size = 'md',
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number; width: number; placement: 'bottom' | 'top' }>({
    top: 0,
    left: 0,
    width: 220,
    placement: 'bottom',
  });
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrollbarTimerRef = useRef<number | null>(null);
  const [scrollbar, setScrollbar] = useState({ visible: false, top: 0, height: 0 });
  const listboxId = useId();
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const selected = options[selectedIndex] ?? options[0];

  const close = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const choose = (nextValue: string) => {
    onChange(nextValue);
    close(true);
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close();
    };
    const onResize = () => close();
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  useEffect(() => {
    if (open) return;
    if (scrollbarTimerRef.current) window.clearTimeout(scrollbarTimerRef.current);
    setScrollbar((current) => (current.visible ? { visible: false, top: 0, height: 0 } : current));
  }, [open]);

  useEffect(() => () => {
    if (scrollbarTimerRef.current) window.clearTimeout(scrollbarTimerRef.current);
  }, []);

  const showScrollbar = () => {
    const node = scrollRef.current;
    if (!node) return;
    const { scrollTop, scrollHeight, clientHeight } = node;
    if (scrollHeight <= clientHeight + 1) {
      setScrollbar({ visible: false, top: 0, height: 0 });
      return;
    }
    const thumbHeight = Math.max(28, (clientHeight / scrollHeight) * clientHeight);
    const maxTop = clientHeight - thumbHeight;
    const maxScroll = scrollHeight - clientHeight;
    const top = maxScroll > 0 ? (scrollTop / maxScroll) * maxTop : 0;
    setScrollbar({ visible: true, top, height: thumbHeight });
    if (scrollbarTimerRef.current) window.clearTimeout(scrollbarTimerRef.current);
    scrollbarTimerRef.current = window.setTimeout(() => {
      setScrollbar((current) => ({ ...current, visible: false }));
    }, 650);
  };

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      const option = menuRef.current?.querySelector<HTMLButtonElement>(`[data-index="${activeIndex}"]`);
      option?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, activeIndex]);

  const openMenu = (index = selectedIndex) => {
    if (disabled || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const available = Math.max(160, window.innerWidth - 24);
    const minimum = window.innerWidth <= 640 ? Math.min(available, 280) : 220;
    const width = Math.min(available, Math.max(minimum, rect.width));
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const estimatedHeight = Math.min(264, options.length * 40 + 12);
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement = spaceBelow < estimatedHeight && rect.top > spaceBelow ? 'top' : 'bottom';
    setMenuPosition({
      top: placement === 'top' ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      placement,
    });
    setActiveIndex(index);
    setOpen(true);
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openMenu(event.key === 'ArrowDown' ? selectedIndex : Math.max(0, selectedIndex - 1));
    } else if (event.key === 'Escape') {
      close();
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((current) => (current + direction + options.length) % options.length);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) choose(option.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    } else if (event.key === 'Tab') {
      close();
    }
  };

  return (
    <div
      ref={rootRef}
      className={`select select--custom select--${size} ${open ? 'is-open' : ''} ${className}`.trim()}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="select__trigger"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="select__value" title={selected?.label}>{selected?.label ?? '—'}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open ? createPortal(
        <div
          ref={menuRef}
          id={listboxId}
          className="select__menu select__menu--portal"
          role="listbox"
          aria-label={ariaLabel}
          style={{
            top: menuPosition.top,
            left: menuPosition.left,
            width: menuPosition.width,
            transform: menuPosition.placement === 'top' ? 'translateY(-100%)' : undefined,
          }}
          onKeyDown={onMenuKeyDown}
        >
          <div ref={scrollRef} className="select__menu-scroll" onScroll={showScrollbar}>
            {options.map((option, index) => (
              <button
                key={option.value}
                type="button"
                role="option"
                data-index={index}
                aria-selected={option.value === value}
                title={option.title}
                className={`select__option ${option.value === value ? 'is-selected' : ''} ${index === activeIndex ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(option.value)}
              >
                <span>{option.label}</span>
                {option.value === value ? <Check size={14} aria-hidden="true" /> : null}
              </button>
            ))}
          </div>
          {scrollbar.visible ? (
            <span
              className="select__scrollbar"
              aria-hidden="true"
              style={{ height: `${scrollbar.height}px`, transform: `translateY(${scrollbar.top}px)` }}
            />
          ) : null}
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
