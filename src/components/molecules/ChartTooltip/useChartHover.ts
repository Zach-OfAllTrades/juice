import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

export interface ChartHoverState<T> {
  /** The hovered or focused item, or null when nothing is active */
  item: T | null;
  /** Anchor point, in px relative to the chart frame */
  x: number;
  y: number;
  /** Bottom edge of the active mark, used when the tooltip flips below it */
  bottom: number;
  /** Tooltip element id, referenced by the active mark's aria-describedby */
  id: string;
}

export interface UseChartHoverOptions<T> {
  /** Where the tooltip anchors: the mark's top-center, or the pointer itself (for large marks like areas) */
  anchor?: 'mark' | 'pointer';
  /** Identity for items, so re-created item objects still count as the active one */
  getKey?: (item: T) => string | number;
  /** Called when the active item changes (once per change, not on every pointer move) */
  onChange?: (item: T | null) => void;
}

type MarkEvent = PointerEvent<Element> | FocusEvent<Element>;

/**
 * useChartHover — shared hover/focus state for chart marks.
 *
 * Spread `frameProps` on the element that wraps the chart, and `bind(item)` on each mark's
 * hit target. Render a `ChartTooltip` inside the frame with the returned `hover` state.
 * Marks become focusable, so keyboard users get the same tooltip; Escape dismisses it.
 *
 * @example
 * ```tsx
 * const { frameProps, bind, hover } = useChartHover<Point>();
 * <div {...frameProps}>
 *   <svg>{points.map((p) => <circle key={p.id} {...bind(p)} />)}</svg>
 *   <ChartTooltip hover={hover} render={(p) => p.label} />
 * </div>
 * ```
 */
export function useChartHover<T>({
  anchor = 'mark',
  getKey,
  onChange,
}: UseChartHoverOptions<T> = {}) {
  const id = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<ChartHoverState<T>>({
    item: null,
    x: 0,
    y: 0,
    bottom: 0,
    id,
  });

  // Report changes by identity, so re-renders and pointer moves over the same mark stay quiet.
  const keyOf = (item: T | null) =>
    item === null ? null : getKey ? getKey(item) : (item as unknown as object);
  const lastKey = useRef<unknown>(null);
  useEffect(() => {
    const key = keyOf(hover.item);
    if (Object.is(key, lastKey.current)) return;
    lastKey.current = key;
    onChange?.(hover.item);
  });

  const clear = useCallback(
    () => setHover((h) => (h.item === null ? h : { ...h, item: null })),
    []
  );

  const show = useCallback(
    (item: T, event: MarkEvent) => {
      const frame = frameRef.current;
      if (!frame) return;
      const f = frame.getBoundingClientRect();
      const mark = event.currentTarget.getBoundingClientRect();
      if (anchor === 'pointer' && 'clientX' in event) {
        const y = event.clientY - f.top;
        setHover({ item, x: event.clientX - f.left, y, bottom: y, id });
      } else {
        setHover({
          item,
          x: mark.left + mark.width / 2 - f.left,
          y: mark.top - f.top,
          bottom: mark.bottom - f.top,
          id,
        });
      }
    },
    [anchor, id]
  );

  const isActive = useCallback(
    (item: T) => {
      if (hover.item === null) return false;
      return getKey ? getKey(hover.item) === getKey(item) : Object.is(hover.item, item);
    },
    [hover.item, getKey]
  );

  const bind = (item: T) => ({
    // Marks are focusable so keyboard users can inspect them; role="img" lets the mark's
    // aria-label name it. Override the role after the spread for actionable marks.
    role: 'img' as const,
    tabIndex: 0,
    'aria-describedby': isActive(item) ? id : undefined,
    onPointerEnter: (e: PointerEvent<Element>) => show(item, e),
    onPointerMove: anchor === 'pointer' ? (e: PointerEvent<Element>) => show(item, e) : undefined,
    onPointerLeave: clear,
    onFocus: (e: FocusEvent<Element>) => show(item, e),
    onBlur: clear,
    onKeyDown: (e: KeyboardEvent<Element>) => {
      if (e.key === 'Escape') clear();
    },
  });

  return {
    hover,
    bind,
    isActive,
    clear,
    frameProps: { ref: frameRef, className: 'juice-chart-frame', onPointerLeave: clear },
  };
}
