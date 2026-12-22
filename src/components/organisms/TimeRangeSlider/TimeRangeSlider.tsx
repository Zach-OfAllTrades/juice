import {
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from 'react';
import {
  type Span,
  type TimeRange,
  fitLens,
  formatHm,
  formatLength,
  minutesAt,
  ordered,
  percentOf,
  snapToStep,
  ticksFor,
  widenTo,
} from './timeRangeScale';
import './TimeRangeSlider.css';

export type { TimeRange } from './timeRangeScale';

/** Labels too close together merge into one; within this share of the lens, they would collide. */
const MERGE_BELOW = 22;
/** Within this share of the lens edge, a label flips to the inside of its handle. */
const EDGE = 15;

type LabelAlign = 'before' | 'after' | 'center';

/**
 * The time labels over the lens handles. The start reads to the left of its handle and the
 * end to the right, flipping inward near the edges so neither runs outside the slider. A short
 * range gets one "start–end" label over the band instead, kept inside the lens.
 */
function handleLabels(
  value: TimeRange,
  win: Span,
  formatTime: (minutes: number) => string
): { key: string; at: number; align: LabelAlign; text: string }[] {
  const { start, end } = value;
  if (start === null) return [];
  const ps = percentOf(start, win);
  if (end === null) {
    return [
      { key: 'start', at: ps, align: ps < EDGE ? 'after' : 'before', text: formatTime(start) },
    ];
  }
  const pe = percentOf(end, win);
  if (pe - ps < MERGE_BELOW) {
    const mid = (ps + pe) / 2;
    const [at, align]: [number, LabelAlign] =
      mid < EDGE ? [ps, 'after'] : mid > 100 - EDGE ? [pe, 'before'] : [mid, 'center'];
    return [{ key: 'range', at, align, text: `${formatTime(start)}–${formatTime(end)}` }];
  }
  return [
    { key: 'start', at: ps, align: ps < EDGE ? 'after' : 'before', text: formatTime(start) },
    { key: 'end', at: pe, align: pe > 100 - EDGE ? 'before' : 'after', text: formatTime(end) },
  ];
}

/** A tick at either end of a track reads inward, so its text stays inside the slider. */
function tickClass(at: number): string {
  if (at < 4) return 'juice-timerange__tick juice-timerange__tick--first';
  if (at > 96) return 'juice-timerange__tick juice-timerange__tick--last';
  return 'juice-timerange__tick';
}

export interface TimeRangeSliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  value: TimeRange;
  onChange: (next: TimeRange) => void;
  /** Day strip bounds in minutes since midnight (default the whole day, 0–1440) */
  range?: Span;
  /** Snap in minutes (default 5) */
  step?: number;
  /** Narrowest lens window in minutes (default 60) */
  minLens?: number;
  /** Share of the range's length added to each side of the lens (default 0.25) */
  lensPadding?: number;
  /** Where the keyboard puts the start when none is set (default the start of `range`) */
  defaultStart?: number;
  /** How long the keyboard makes a range when only the start is set (default 30) */
  defaultLength?: number;
  /** Time text for the readout, labels and ticks (default 24h "HH:MM") */
  formatTime?: (minutes: number) => string;
  /** Accessible names for the handles (default "Start" and "End") */
  startLabel?: string;
  endLabel?: string;
  /** Visible label, also the group's accessible name */
  label: string;
  /** Shows a Clear button when a time is set, with this text */
  clearLabel?: string;
  disabled?: boolean;
}

type Track = 'strip' | 'lens';

/** What a pointer press is moving, and the lens window to hold still while it does. */
type Grab =
  | { kind: 'start-only'; win: Span }
  // One handle moves; `fixed` is the other end. Crossing it swaps them.
  | { kind: 'handle'; fixed: number; win: Span }
  // The whole range moves, keeping its length; `offset` is where in the band it was grabbed.
  | { kind: 'band'; offset: number; length: number; win: Span };

/**
 * TimeRangeSlider — picks a start and end time within a day. A thin day strip shows where the
 * range sits; the lens underneath zooms to the range (plus padding), so a 5-minute block and an
 * 8-hour one are both easy to read and adjust at `step` resolution.
 *
 * With nothing set, the first press places the start and the second the end; hold and slide to
 * adjust either before letting go. Once set, drag a handle, drag the band between them to move
 * the whole range, or press elsewhere to bring the nearest handle there. Dragging past the lens
 * edge widens it. Each handle is a keyboard slider: arrows move by `step`, Shift+arrows by 15
 * minutes, PageUp/PageDown by an hour, Home/End to the bounds, Delete clears.
 *
 * @example
 * ```tsx
 * <TimeRangeSlider label="Planned" range={{ start: 240, end: 1260 }}
 *   value={{ start: 600, end: 615 }} onChange={setRange} />
 * ```
 */
export function TimeRangeSlider({
  value,
  onChange,
  range = { start: 0, end: 1440 },
  step = 5,
  minLens = 60,
  lensPadding = 0.25,
  defaultStart,
  defaultLength = 30,
  formatTime = formatHm,
  startLabel = 'Start',
  endLabel = 'End',
  label,
  clearLabel,
  disabled = false,
  className = '',
  ...props
}: TimeRangeSliderProps) {
  const labelId = useId();
  const strip = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const startHandle = useRef<HTMLDivElement>(null);
  const endHandle = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab | null>(null);
  // The lens refits to the value, except mid-drag, where it holds still (widening only if a
  // handle is pulled past its edge) so the track doesn't slide out from under the pointer.
  const [heldWin, setHeldWin] = useState<Span | null>(null);

  const { start, end } = value;
  const complete = start !== null && end !== null;
  const lensWin = heldWin ?? fitLens(value, range, minLens, lensPadding);
  const snap = (m: number) => snapToStep(m, step, range);

  const emit = (next: TimeRange) => {
    if (next.start !== start || next.end !== end) onChange(next);
  };

  const pointerMinutes = (track: Track, clientX: number, win: Span) => {
    const el = (track === 'strip' ? strip : lens).current;
    const rect = el?.getBoundingClientRect();
    if (!rect) return null;
    return snap(minutesAt(clientX - rect.left, rect.width, win));
  };

  /** Applies a pointer position to whatever is grabbed. */
  const drag = (g: Grab, at: number) => {
    if (g.kind === 'start-only') {
      emit({ start: at, end: null });
    } else if (g.kind === 'handle') {
      const next = ordered(g.fixed, at, step, range);
      emit(next);
    } else {
      const from = snap(Math.min(range.end - g.length, Math.max(range.start, at - g.offset)));
      emit({ start: from, end: from + g.length });
    }
  };

  const onPointerDown = (track: Track) => (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    const win = track === 'strip' ? range : lensWin;
    const at = pointerMinutes(track, e.clientX, win);
    if (at === null) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const handle = (e.target as Element).closest?.('[data-handle]')?.getAttribute('data-handle');
    let g: Grab;
    if (start === null) {
      g = { kind: 'start-only', win };
      startHandle.current?.focus();
    } else if (end === null) {
      g = { kind: 'handle', fixed: start, win };
    } else if (handle === 'start' || handle === 'end') {
      g = { kind: 'handle', fixed: handle === 'start' ? end : start, win };
    } else if (at > start && at < end) {
      g = { kind: 'band', offset: at - start, length: end - start, win };
    } else {
      // Bring the nearest handle here.
      const moveStart = Math.abs(at - start) <= Math.abs(at - end);
      g = { kind: 'handle', fixed: moveStart ? end : start, win };
    }
    grab.current = g;
    if (track === 'lens') setHeldWin(win);
    if (g.kind !== 'band') drag(g, at);
  };

  const onPointerMove = (track: Track) => (e: PointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g || !e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    const at = pointerMinutes(track, e.clientX, track === 'strip' ? range : (heldWin ?? g.win));
    if (at === null) return;
    if (track === 'lens' && heldWin && (at < heldWin.start || at > heldWin.end)) {
      setHeldWin(widenTo(heldWin, at));
    }
    drag(g, at);
  };

  const onPointerUp = () => {
    grab.current = null;
    setHeldWin(null);
  };

  const onHandleKeyDown = (which: 'start' | 'end') => (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      emit({ start: null, end: null });
      startHandle.current?.focus();
      return;
    }
    const big = e.shiftKey ? 15 : step;
    const delta: Record<string, number> = {
      ArrowRight: big,
      ArrowUp: big,
      ArrowLeft: -big,
      ArrowDown: -big,
      PageUp: 60,
      PageDown: -60,
    };
    const isMove = e.key in delta || e.key === 'Home' || e.key === 'End';
    if (!isMove) return;
    e.preventDefault();

    if (which === 'start') {
      if (start === null) {
        emit({ start: snap(defaultStart ?? range.start), end: null });
        return;
      }
      const max = end === null ? range.end : end - step;
      const raw = e.key === 'Home' ? range.start : e.key === 'End' ? max : start + delta[e.key];
      emit({ start: Math.min(max, Math.max(range.start, snap(raw))), end });
    } else {
      if (start === null) return;
      if (end === null) {
        emit({ start, end: Math.min(range.end, snap(start + defaultLength)) });
        return;
      }
      const min = start + step;
      const raw = e.key === 'Home' ? min : e.key === 'End' ? range.end : end + delta[e.key];
      emit({ start, end: Math.max(min, Math.min(range.end, snap(raw))) });
    }
  };

  const readout =
    start === null
      ? 'Not set'
      : end === null
        ? `${formatTime(start)} – pick an end`
        : `${formatTime(start)}–${formatTime(end)} · ${formatLength(end - start)}`;

  const handle = (which: 'start' | 'end') => {
    const at = which === 'start' ? start : end;
    const ref = which === 'start' ? startHandle : endHandle;
    // The end handle only exists once there's a start to measure from.
    if (which === 'end' && start === null) return null;
    const placed = at !== null;
    return (
      <div
        ref={ref}
        data-handle={which}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={which === 'start' ? startLabel : endLabel}
        aria-valuemin={which === 'start' ? range.start : (start ?? range.start) + step}
        aria-valuemax={which === 'start' ? (end ?? range.end + step) - step : range.end}
        aria-valuenow={at ?? undefined}
        aria-valuetext={placed ? formatTime(at) : 'Not set'}
        aria-disabled={disabled || undefined}
        className={[
          'juice-timerange__handle',
          `juice-timerange__handle--${which}`,
          !placed && 'juice-timerange__handle--unset',
        ]
          .filter(Boolean)
          .join(' ')}
        style={placed ? { left: `${percentOf(at, lensWin)}%` } : undefined}
        onKeyDown={onHandleKeyDown(which)}
      />
    );
  };

  const band = (win: Span) =>
    complete && (
      <div
        className="juice-timerange__band"
        style={{
          left: `${percentOf(start, win)}%`,
          width: `${percentOf(end, win) - percentOf(start, win)}%`,
        }}
      />
    );

  const trackHandlers = (track: Track) => ({
    onPointerDown: onPointerDown(track),
    onPointerMove: onPointerMove(track),
    onPointerUp,
    onPointerCancel: onPointerUp,
  });

  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> would imply form controls; role="group" just names the two handles
    <div
      role="group"
      aria-labelledby={labelId}
      className={['juice-timerange', disabled && 'juice-timerange--disabled', className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <div className="juice-timerange__header">
        <span id={labelId} className="juice-label">
          {label}
        </span>
        <span
          className={`juice-timerange__readout${start === null ? ' juice-timerange__readout--empty' : ''}`}
        >
          {readout}
        </span>
        {clearLabel && start !== null && !disabled && (
          <button
            type="button"
            className="juice-timerange__clear"
            onClick={() => emit({ start: null, end: null })}
          >
            {clearLabel}
          </button>
        )}
      </div>

      <div ref={strip} className="juice-timerange__strip" {...trackHandlers('strip')}>
        <div className="juice-timerange__rail" />
        {complete && (lensWin.start > range.start || lensWin.end < range.end) && (
          <div
            className="juice-timerange__window"
            style={{
              left: `${percentOf(lensWin.start, range)}%`,
              width: `${percentOf(lensWin.end, range) - percentOf(lensWin.start, range)}%`,
            }}
          />
        )}
        {band(range)}
        {start !== null && (
          <div className="juice-timerange__mark" style={{ left: `${percentOf(start, range)}%` }} />
        )}
        {end !== null && (
          <div className="juice-timerange__mark" style={{ left: `${percentOf(end, range)}%` }} />
        )}
      </div>
      <div className="juice-timerange__ticks juice-timerange__ticks--strip" aria-hidden="true">
        {ticksFor(range, 6).map((t) => (
          <span
            key={t}
            className={tickClass(percentOf(t, range))}
            style={{ left: `${percentOf(t, range)}%` }}
          >
            {formatTime(t)}
          </span>
        ))}
      </div>

      <div className="juice-timerange__labels" aria-hidden="true">
        {handleLabels(value, lensWin, formatTime).map((l) => (
          <span
            key={l.key}
            className={`juice-timerange__label juice-timerange__label--${l.align}`}
            style={{ left: `${l.at}%` }}
          >
            {l.text}
          </span>
        ))}
      </div>
      <div ref={lens} className="juice-timerange__lens" {...trackHandlers('lens')}>
        <div className="juice-timerange__grid" aria-hidden="true">
          {ticksFor(lensWin, 6).map((t) => (
            <span
              key={t}
              className="juice-timerange__gridline"
              style={{ left: `${percentOf(t, lensWin)}%` }}
            />
          ))}
        </div>
        {band(lensWin)}
        {handle('start')}
        {handle('end')}
      </div>
      <div className="juice-timerange__ticks" aria-hidden="true">
        {ticksFor(lensWin, 6).map((t) => (
          <span
            key={t}
            className={tickClass(percentOf(t, lensWin))}
            style={{ left: `${percentOf(t, lensWin)}%` }}
          >
            {formatTime(t)}
          </span>
        ))}
      </div>
    </div>
  );
}
