import type { HTMLAttributes, ReactNode } from 'react';
import './ChipGroup.css';

export type ChipGroupOverflow = 'wrap' | 'scroll';

export interface ChipGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Wrap onto more lines, or keep one row that scrolls sideways */
  overflow?: ChipGroupOverflow;
  /** Accessible label for the group */
  label?: string;
  children: ReactNode;
}

/**
 * ChipGroup — a `role="group"` row of chips that wraps or scrolls.
 *
 * The scrolling row keeps room around its chips so their focus rings
 * aren't clipped by the scroll box.
 *
 * @example
 * ```tsx
 * <ChipGroup overflow="scroll" label="Tasks with no time yet">
 *   {tasks.map((t) => <Chip key={t.id} onClick={() => open(t)}>{t.title}</Chip>)}
 * </ChipGroup>
 * ```
 */
export function ChipGroup({
  overflow = 'wrap',
  label,
  className = '',
  children,
  ...props
}: ChipGroupProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a group of chips uses role="group", like ButtonGroup
    <div
      role="group"
      aria-label={label}
      className={['juice-chip-group', `juice-chip-group--${overflow}`, className]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
