import { type HTMLAttributes, type KeyboardEvent, type PointerEvent, useId, useRef } from 'react';
import {
  DEFAULT_STEPS,
  type DurationScale,
  type DurationStep,
  formatMinutes,
  minutesToPosition,
  positionToMinutes,
  snapMinutes,
  speakMinutes,
  stepMinutes,
} from './durationScale';
import './DurationSlider.css';

export interface DurationSliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Minutes, or null when not set */
  value: number | null;
  onChange: (minutes: number | null) => void;
  /** Longest duration in minutes (default 720, 12 hours) */
  max?: number;
  /** Snap tiers: values up to `upTo` snap to `step` minutes (default 5m to 1h, 15m to 4h, then 30m) */
  steps?: DurationStep[];
  /** 'eased' (default) gives the first hour about 40% of the track; 'linear' spaces evenly */
  scale?: DurationScale;
  /** Values labeled under the track */
  ticks?: number[];
  /** Readout and tick text (default "1h 30m") */
  formatValue?: (minutes: number) => string;
  /** Visible label, also the slider's accessible name */
  label: string;
  /** Shown in the readout when there's no value (default "Not set") */
  placeholder?: string;
  disabled?: boolean;
}

const DEFAULT_TICKS = [0, 15, 30, 60, 120, 240, 480, 720];

/**
 * DurationSlider — picks a duration, e.g. an estimate. The eased scale gives short values
 * room, so 5–30 minutes are as easy to hit as several hours, and values snap to coarser steps
 * as they grow.
 *
 * Click or drag the track to set it. On the thumb, arrows move one step, PageUp/PageDown jump
 * between ticks, Home/End go to 0 and max, and Delete or Backspace clears it.
 *
 * @example
 * ```tsx
 * <DurationSlider label="Estimate" value={estimate} onChange={setEstimate} />
 * ```
 */
export function DurationSlider({
  value,
  onChange,
  max = 720,
  steps = DEFAULT_STEPS,
  scale = 'eased',
  ticks = DEFAULT_TICKS,
  formatValue = formatMinutes,
  label,
  placeholder = 'Not set',
  disabled = false,
  className = '',
  ...props
}: DurationSliderProps) {
  const labelId = useId();
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const pos = (m: number) => minutesToPosition(m, max, scale) * 100;
  const visibleTicks = ticks.filter((t) => t >= 0 && t <= max);

  const fromPointer = (clientX: number) => {
    const rect = track.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    const minutes = positionToMinutes((clientX - rect.left) / rect.width, max, scale);
    return snapMinutes(minutes, max, steps);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    thumb.current?.focus();
    const next = fromPointer(e.clientX);
    if (next !== null && next !== value) onChange(next);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || !e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    const next = fromPointer(e.clientX);
    if (next !== null && next !== value) onChange(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const current = value ?? 0;
    let next: number | null | undefined;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = value === null ? 0 : stepMinutes(current, 1, max, steps);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        next = value === null ? 0 : stepMinutes(current, -1, max, steps);
        break;
      case 'PageUp':
        next = visibleTicks.find((t) => t > current) ?? max;
        break;
      case 'PageDown':
        next = [...visibleTicks].reverse().find((t) => t < current) ?? 0;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = max;
        break;
      case 'Delete':
      case 'Backspace':
        next = null;
        break;
      default:
        return;
    }
    e.preventDefault();
    if (next !== value) onChange(next);
  };

  return (
    <div
      className={['juice-duration', disabled && 'juice-duration--disabled', className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <div className="juice-duration__header">
        <span id={labelId} className="juice-label">
          {label}
        </span>
        <span
          className={`juice-duration__readout${value === null ? ' juice-duration__readout--empty' : ''}`}
        >
          {value === null ? placeholder : formatValue(value)}
        </span>
      </div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: pointer shortcut for the slider thumb below, which carries the role and keyboard handling */}
      <div
        ref={track}
        className="juice-duration__track"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
      >
        <div className="juice-duration__rail" />
        {value !== null && (
          <div className="juice-duration__fill" style={{ width: `${pos(value)}%` }} />
        )}
        <div
          ref={thumb}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-labelledby={labelId}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={value ?? undefined}
          aria-valuetext={value === null ? placeholder : speakMinutes(value)}
          aria-disabled={disabled || undefined}
          className={`juice-duration__thumb${value === null ? ' juice-duration__thumb--empty' : ''}`}
          style={{ left: `${pos(value ?? 0)}%` }}
          onKeyDown={onKeyDown}
        />
      </div>
      <div className="juice-duration__ticks" aria-hidden="true">
        {visibleTicks.map((t) => (
          <span key={t} className="juice-duration__tick" style={{ left: `${pos(t)}%` }}>
            {formatValue(t)}
          </span>
        ))}
      </div>
    </div>
  );
}
