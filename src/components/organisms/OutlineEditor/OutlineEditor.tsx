import {
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  type OutlineItem,
  type OutlineRow,
  blockEnd,
  buildTree,
  flatten,
  indent,
  move,
  outdent,
} from './outline';
import './OutlineEditor.css';

export type { OutlineItem } from './outline';

export interface OutlineEditorProps {
  /** The outline (controlled) */
  value: OutlineItem[];
  /** Called with the whole outline after every edit */
  onChange: (next: OutlineItem[]) => void;
  /** Number of levels allowed, e.g. 2 for top-level items plus one nested level (default: unlimited) */
  maxDepth?: number;
  /** Placeholder for an empty row, by its depth and index among its siblings */
  placeholder?: (depth: number, index: number) => string;
  /** Rendered at the start of each row in place of the level marker, e.g. a checkbox. Juice doesn't interpret it. */
  renderLeading?: (item: OutlineItem, depth: number) => ReactNode;
  /** Rendered at the end of each row, e.g. a date chip. Juice doesn't interpret it. */
  renderTrailing?: (item: OutlineItem, depth: number) => ReactNode;
  /** Extra class for a row, e.g. to style finished items */
  rowClassName?: (item: OutlineItem, depth: number) => string | undefined;
  /** Id for each new item (default: `crypto.randomUUID()`) */
  createId?: () => string;
  /** Accessible name for the outline */
  ariaLabel: string;
  /** Focus the first row on mount */
  autoFocus?: boolean;
  className?: string;
}

// Repeats past the last entry for outlines deeper than three levels.
const MARKERS = ['▸', '•', '–'];

function defaultCreateId() {
  return crypto.randomUUID();
}

/**
 * OutlineEditor — a keyboard-driven nested list for typing a whole plan
 * quickly: Enter for the next line, Tab to nest it under the line above,
 * Shift+Tab to bring it back out.
 *
 * Each row is a real text input, so selection, IME and undo behave
 * normally. Juice doesn't know what a level means; the app does.
 *
 * | Key | Action |
 * | --- | --- |
 * | Enter | New item after this one at the same level, splitting the text at the caret (the first child, if it has children) |
 * | Tab / Shift+Tab | Nest under the item above / move out one level. When neither is possible, focus moves on as usual, so the editor never traps the keyboard. |
 * | Backspace on an empty item | Remove it and focus the end of the previous one |
 * | ↑ / ↓ | Move focus between items |
 * | Alt+↑ / Alt+↓ | Move the item, with its children, past its previous or next sibling |
 *
 * @example
 * ```tsx
 * <OutlineEditor ariaLabel="Roadmap" value={outline} onChange={setOutline} maxDepth={2} />
 * ```
 */
export function OutlineEditor({
  value,
  onChange,
  maxDepth = Number.POSITIVE_INFINITY,
  placeholder,
  renderLeading,
  renderTrailing,
  rowClassName,
  createId = defaultCreateId,
  ariaLabel,
  autoFocus = false,
  className = '',
}: OutlineEditorProps) {
  const hintId = useId();
  // An empty outline still shows one row to type into. Its id is kept so
  // the row (and its focus) survives becoming the outline's first item.
  const [blankId] = useState(createId);
  const rows: OutlineRow[] =
    value.length > 0 ? flatten(value) : [{ item: { id: blankId, text: '' }, depth: 0 }];

  const inputs = useRef(new Map<string, HTMLInputElement>());
  // Where focus goes once the edit that moved it has rendered.
  const pendingFocus = useRef<{ id: string; caret: number } | null>(null);

  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    const input = inputs.current.get(target.id);
    if (!input) return;
    pendingFocus.current = null;
    input.focus();
    input.setSelectionRange(target.caret, target.caret);
  });

  function commit(next: OutlineRow[], focus?: { id: string; caret: number }) {
    if (focus) pendingFocus.current = focus;
    onChange(buildTree(next));
  }

  function focusRow(index: number, caret: number) {
    const row = rows[index];
    const input = row && inputs.current.get(row.item.id);
    if (!input) return;
    input.focus();
    const at = Math.min(caret, input.value.length);
    input.setSelectionRange(at, at);
  }

  function setText(index: number, text: string) {
    commit(rows.map((row, i) => (i === index ? { ...row, item: { ...row.item, text } } : row)));
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    const row = rows[index];
    const input = event.currentTarget;
    const caret = input.selectionStart ?? input.value.length;
    const keep = { id: row.item.id, caret };

    switch (event.key) {
      case 'Enter': {
        event.preventDefault();
        const { text } = row.item;
        const before = text.slice(0, caret);
        const after = text.slice(input.selectionEnd ?? caret);
        const added: OutlineRow = { item: { id: createId(), text: '' }, depth: row.depth };
        // At the very start of a non-empty line, open a line above instead
        // of moving the whole text down.
        if (caret === 0 && text !== '') {
          commit([...rows.slice(0, index), added, ...rows.slice(index)], {
            id: row.item.id,
            caret: 0,
          });
          return;
        }
        const hasChildren = blockEnd(rows, index) > index + 1;
        added.item.text = after;
        if (hasChildren) added.depth = row.depth + 1;
        commit(
          [
            ...rows.slice(0, index),
            { ...row, item: { ...row.item, text: before } },
            added,
            ...rows.slice(index + 1),
          ],
          { id: added.item.id, caret: 0 }
        );
        return;
      }
      case 'Tab': {
        const next = event.shiftKey ? outdent(rows, index) : indent(rows, index, maxDepth);
        if (!next) return;
        event.preventDefault();
        commit(next, keep);
        return;
      }
      case 'Backspace': {
        if (row.item.text !== '' || rows.length === 1) return;
        // A row with children stays: removing it would hand them to
        // whichever row is above, which may not be their level.
        if (blockEnd(rows, index) > index + 1) return;
        event.preventDefault();
        const focusIndex = index > 0 ? index - 1 : 1;
        const target = rows[focusIndex].item;
        commit(
          rows.filter((_, i) => i !== index),
          { id: target.id, caret: index > 0 ? target.text.length : 0 }
        );
        return;
      }
      case 'ArrowUp':
      case 'ArrowDown': {
        const direction = event.key === 'ArrowUp' ? -1 : 1;
        if (event.altKey) {
          const next = move(rows, index, direction);
          event.preventDefault();
          if (next) commit(next, keep);
          return;
        }
        if (event.shiftKey || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        focusRow(index + direction, caret);
        return;
      }
    }
  }

  // Sibling position, for per-index placeholders.
  const siblingIndex: number[] = [];
  const counters: number[] = [];
  for (const { depth } of rows) {
    counters.length = depth + 1;
    counters[depth] = (counters[depth] ?? -1) + 1;
    siblingIndex.push(counters[depth]);
  }

  // A one-level list has no nesting to describe.
  const flat = maxDepth <= 1;

  return (
    <div className={['juice-outline', className].filter(Boolean).join(' ')}>
      <ul className="juice-outline__list" aria-label={ariaLabel} aria-describedby={hintId}>
        {rows.map((row, index) => (
          <li
            key={row.item.id}
            className={[
              'juice-outline__row',
              value.length > 0 && rowClassName?.(row.item, row.depth),
            ]
              .filter(Boolean)
              .join(' ')}
            aria-level={row.depth + 1}
            style={{ '--juice-outline-depth': row.depth } as CSSProperties}
          >
            {renderLeading && value.length > 0 ? (
              <span className="juice-outline__leading">{renderLeading(row.item, row.depth)}</span>
            ) : (
              <span className="juice-outline__marker" aria-hidden="true">
                {MARKERS[Math.min(row.depth, MARKERS.length - 1)]}
              </span>
            )}
            <input
              ref={(el) => {
                if (el) inputs.current.set(row.item.id, el);
                else inputs.current.delete(row.item.id);
              }}
              className="juice-outline__input"
              type="text"
              value={row.item.text}
              placeholder={placeholder?.(row.depth, siblingIndex[index])}
              aria-label={flat ? `Item ${index + 1}` : `Level ${row.depth + 1}`}
              // biome-ignore lint/a11y/noAutofocus: opt-in, for an outline that is the whole step
              autoFocus={autoFocus && index === 0}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setText(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
            />
            {renderTrailing && value.length > 0 && (
              <span className="juice-outline__trailing">{renderTrailing(row.item, row.depth)}</span>
            )}
          </li>
        ))}
      </ul>
      <span id={hintId} className="juice-outline__hint">
        {flat
          ? 'Enter adds an item. Alt with the arrow keys moves it.'
          : 'Enter adds an item. Tab nests it under the one above, Shift+Tab moves it back out. Alt with the arrow keys moves it.'}
      </span>
    </div>
  );
}
