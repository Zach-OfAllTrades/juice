import { type RefObject, useLayoutEffect, useState } from 'react';

/**
 * The live width of a chart's frame, in px, for charts that draw one viewBox unit per pixel:
 * they fill their container while their text stays the same size, instead of scaling up
 * with it. Returns `fallback` until measured, and never less than `min`.
 */
export function useFrameWidth(ref: RefObject<HTMLElement | null>, fallback: number, min: number) {
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setWidth(Math.max(min, Math.round(w)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, min]);
  return width;
}
