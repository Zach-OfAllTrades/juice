import {
  type HTMLAttributes,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import type { ChartHoverState } from './useChartHover';
import './ChartTooltip.css';

/** Gap between the tooltip and the mark it points at, in px */
const OFFSET = 8;
/** Minimum distance kept from the viewport's edges, in px */
const EDGE = 4;

export interface ChartTooltipProps<T> extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Hover state from `useChartHover` */
  hover: ChartHoverState<T>;
  /** Tooltip content for the active item */
  render: (item: T) => ReactNode;
}

/**
 * The layer a chart lives in: the dialog it's inside, or the page. The tooltip renders into
 * that layer so a card's `overflow: hidden` or a scroll container can't clip it, while a
 * page tooltip still stays beneath any modal or drawer opened over it.
 */
function layerOf(el: HTMLElement): HTMLElement {
  return el.closest<HTMLElement>('dialog, [role="dialog"], [role="alertdialog"]') ?? document.body;
}

/**
 * ChartTooltip — the tooltip for chart marks.
 *
 * Sits above the active mark and flips below it when there's no room, staying inside the
 * viewport. It renders in a portal (the page, or the dialog the chart is in), so containers
 * that clip their content don't cut it off. Must be rendered inside the element carrying
 * `useChartHover`'s `frameProps`, which it measures from.
 *
 * @example
 * ```tsx
 * <ChartTooltip hover={hover} render={(p) => <><strong>{p.label}</strong> {p.value}</>} />
 * ```
 */
export function ChartTooltip<T>({ hover, render, className = '', ...props }: ChartTooltipProps<T>) {
  // A zero-size marker at the frame's top-left: hover coordinates are relative to it.
  const originRef = useRef<HTMLSpanElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const { item, x, y, bottom } = hover;

  useLayoutEffect(() => {
    if (originRef.current) setLayer(layerOf(originRef.current));
  }, []);

  // Hover coordinates are relative to the frame, and the frame is re-measured on every call,
  // so this also keeps the tooltip on its mark after a scroll or resize.
  const place = useCallback(() => {
    const el = ref.current;
    const originEl = originRef.current;
    if (!el || !originEl || !layer) return;
    const origin = originEl.getBoundingClientRect();
    const { width, height } = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;

    const left = Math.max(EDGE, Math.min(origin.left + x - width / 2, vw - width - EDGE));
    const above = origin.top + y - height - OFFSET;
    const below = origin.top + bottom + OFFSET;
    const top = above >= EDGE || below + height > vh - EDGE ? Math.max(EDGE, above) : below;

    // On the page the tooltip is position: fixed, so viewport coordinates apply directly.
    // In a dialog it's absolute within the dialog, which may itself be transformed.
    let dx = 0;
    let dy = 0;
    if (layer !== document.body) {
      const box = layer.getBoundingClientRect();
      dx = box.left + layer.clientLeft - layer.scrollLeft;
      dy = box.top + layer.clientTop - layer.scrollTop;
    }
    el.style.transform = `translate(${Math.round(left - dx)}px, ${Math.round(top - dy)}px)`;
  }, [layer, x, y, bottom]);

  // Measure after render and place before paint, so the tooltip never flashes off-position.
  useLayoutEffect(() => {
    if (item !== null) place();
  });

  const showing = item !== null;
  useEffect(() => {
    if (!showing) return;
    window.addEventListener('scroll', place, { capture: true, passive: true });
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, { capture: true });
      window.removeEventListener('resize', place);
    };
  }, [showing, place]);

  const inPage = layer === document.body;

  return (
    <>
      <span ref={originRef} className="juice-chart-tooltip-origin" aria-hidden="true" />
      {item !== null &&
        layer &&
        createPortal(
          <div
            ref={ref}
            id={hover.id}
            role="tooltip"
            className={[
              'juice-chart-tooltip',
              inPage ? 'juice-chart-tooltip--page' : 'juice-chart-tooltip--dialog',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            {...props}
          >
            {render(item)}
          </div>,
          layer
        )}
    </>
  );
}
