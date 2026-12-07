import { type HTMLAttributes, type ReactNode, useLayoutEffect, useRef } from 'react';
import type { ChartHoverState } from './useChartHover';
import './ChartTooltip.css';

/** Gap between the tooltip and the mark it points at, in px */
const OFFSET = 8;
/** Minimum distance kept from the chart frame's left/right edges, in px */
const EDGE = 4;

export interface ChartTooltipProps<T> extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Hover state from `useChartHover` */
  hover: ChartHoverState<T>;
  /** Tooltip content for the active item */
  render: (item: T) => ReactNode;
}

/**
 * ChartTooltip — the tooltip for chart marks, positioned inside the chart frame.
 *
 * Sits above the active mark and flips below it when there's no room; stays inside the
 * frame horizontally. Must be rendered inside the element carrying `useChartHover`'s `frameProps`.
 *
 * @example
 * ```tsx
 * <ChartTooltip hover={hover} render={(p) => <><strong>{p.label}</strong> {p.value}</>} />
 * ```
 */
export function ChartTooltip<T>({ hover, render, className = '', ...props }: ChartTooltipProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const { item, x, y, bottom } = hover;

  // Measure after render and place before paint, so the tooltip never flashes off-position.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || item === null) return;
    const frameWidth = el.parentElement?.clientWidth ?? Number.POSITIVE_INFINITY;
    const { width, height } = el.getBoundingClientRect();
    const left = Math.max(EDGE, Math.min(x - width / 2, frameWidth - width - EDGE));
    const above = y - height - OFFSET;
    const top = above >= 0 ? above : bottom + OFFSET;
    el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }, [item, x, y, bottom]);

  if (item === null) return null;

  return (
    <div
      ref={ref}
      id={hover.id}
      role="tooltip"
      className={['juice-chart-tooltip', className].filter(Boolean).join(' ')}
      {...props}
    >
      {render(item)}
    </div>
  );
}
