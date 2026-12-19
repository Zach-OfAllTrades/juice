import type { CSSProperties, HTMLAttributes, MouseEventHandler, ReactNode } from 'react';
import './Chip.css';

export type ChipSize = 'sm' | 'md';

export interface ChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onClick'> {
  /** The chip's label. Long labels are cut off with an ellipsis. */
  children: ReactNode;
  /** Color of a small dot before the label, e.g. a category color */
  color?: string;
  /** Icon before the label, in place of the dot */
  icon?: ReactNode;
  /** Size of the chip */
  size?: ChipSize;
  /** Makes the chip a button */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  /** Marks a clickable chip as on, for filter and toggle chips (sets `aria-pressed`) */
  selected?: boolean;
  /** Adds a remove button after the label */
  onRemove?: () => void;
  /** Accessible name for the remove button. Defaults to "Remove" plus the label when it's a string. */
  removeLabel?: string;
  /** Disables the chip's buttons */
  disabled?: boolean;
  /** Widest the chip grows before its label is cut off, e.g. `'16rem'` */
  maxWidth?: CSSProperties['maxWidth'];
}

/**
 * Chip — a compact pill for a task, tag or filter.
 *
 * Static by default. With `onClick` the label becomes a `<button>`, and
 * `selected` turns it into a toggle. With `onRemove` a separate remove
 * button follows the label, so the two never nest.
 *
 * @example
 * ```tsx
 * <Chip color="#2f80ed" onClick={() => open(task)}>Order printer ink</Chip>
 * <Chip selected={showDone} onClick={() => setShowDone(!showDone)}>Done</Chip>
 * <Chip onRemove={() => removeTag('home')}>home</Chip>
 * ```
 */
export function Chip({
  children,
  color,
  icon,
  size = 'md',
  onClick,
  selected,
  onRemove,
  removeLabel,
  disabled = false,
  maxWidth,
  className = '',
  style,
  ...props
}: ChipProps) {
  const classes = [
    'juice-chip',
    `juice-chip--${size}`,
    onClick && 'juice-chip--interactive',
    onClick && selected && 'juice-chip--selected',
    onRemove && 'juice-chip--removable',
    disabled && 'juice-chip--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const lead = icon ? (
    <span className="juice-chip__icon" aria-hidden="true">
      {icon}
    </span>
  ) : color ? (
    <span className="juice-chip__dot" style={{ background: color }} aria-hidden="true" />
  ) : null;

  const content = (
    <>
      {lead}
      <span className="juice-chip__label">{children}</span>
    </>
  );

  return (
    <span
      className={classes}
      style={maxWidth === undefined ? style : { maxWidth, ...style }}
      {...props}
    >
      {onClick ? (
        <button
          type="button"
          className="juice-chip__main"
          onClick={onClick}
          aria-pressed={selected}
          disabled={disabled}
        >
          {content}
        </button>
      ) : (
        <span className="juice-chip__main">{content}</span>
      )}
      {onRemove && (
        <button
          type="button"
          className="juice-chip__remove"
          onClick={onRemove}
          disabled={disabled}
          aria-label={
            removeLabel ?? (typeof children === 'string' ? `Remove ${children}` : 'Remove')
          }
        >
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </span>
  );
}
