import { type InputHTMLAttributes, type ReactNode, useId } from 'react';
import './Switch.css';

export type SwitchLabelPosition = 'left' | 'right';
export type SwitchSize = 'sm' | 'md';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  /** Label text displayed beside the switch */
  label?: ReactNode;
  /** Subtext description below label */
  description?: ReactNode;
  /** Position of label relative to the track (default: 'right') */
  labelPosition?: SwitchLabelPosition;
  /** Track size (default: 'md') */
  size?: SwitchSize;
  /** Shown inside the thumb while on, e.g. an icon */
  checkedIcon?: ReactNode;
  /** Shown inside the thumb while off */
  uncheckedIcon?: ReactNode;
}

/**
 * Switch — native `<input type="checkbox" role="switch">` styled as a track
 * and sliding thumb, for settings that take effect immediately.
 *
 * Use it instead of a Checkbox when flipping it changes something right
 * away rather than being submitted with a form. With no visible `label`,
 * pass `aria-label`.
 *
 * @example
 * ```tsx
 * <Switch label="Dark mode" checked={dark} onChange={(e) => setDark(e.target.checked)} />
 * ```
 */
export function Switch({
  label,
  description,
  labelPosition = 'right',
  size = 'md',
  checkedIcon,
  uncheckedIcon,
  disabled = false,
  id: propId,
  className = '',
  ...props
}: SwitchProps) {
  const autoId = useId();
  const id = propId ?? autoId;

  return (
    <label
      htmlFor={id}
      className={[
        'juice-switch-wrapper',
        `juice-switch-wrapper--label-${labelPosition}`,
        `juice-switch-wrapper--${size}`,
        disabled && 'juice-switch-wrapper--disabled',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="juice-switch-control">
        <input
          {...props}
          type="checkbox"
          // biome-ignore lint/a11y/useAriaPropsForRole: a native checkbox reports its own checked state; a hard-coded aria-checked would go stale when uncontrolled
          role="switch"
          id={id}
          disabled={disabled}
          className="juice-switch-input"
        />
        <span className="juice-switch-track" aria-hidden="true">
          <span className="juice-switch-thumb">
            {checkedIcon && (
              <span className="juice-switch-icon juice-switch-icon--checked">{checkedIcon}</span>
            )}
            {uncheckedIcon && (
              <span className="juice-switch-icon juice-switch-icon--unchecked">
                {uncheckedIcon}
              </span>
            )}
          </span>
        </span>
      </span>

      {(label || description) && (
        <span className="juice-switch-label-group">
          {label && <span className="juice-switch-label">{label}</span>}
          {description && <span className="juice-switch-description">{description}</span>}
        </span>
      )}
    </label>
  );
}
