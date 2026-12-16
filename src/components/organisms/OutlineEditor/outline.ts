export interface OutlineItem {
  id: string;
  text: string;
  children?: OutlineItem[];
}

/**
 * The outline as the editor works on it: one row per item in reading order,
 * each with its depth. Every structural edit is a splice on this list, and
 * the tree is rebuilt from it. A valid list starts at depth 0 and never
 * steps down more than one level at a time.
 */
export interface OutlineRow {
  item: OutlineItem;
  depth: number;
}

export function flatten(items: OutlineItem[], depth = 0): OutlineRow[] {
  return items.flatMap(({ children, ...item }) => [
    { item, depth },
    ...flatten(children ?? [], depth + 1),
  ]);
}

export function buildTree(rows: OutlineRow[]): OutlineItem[] {
  const root: OutlineItem[] = [];
  // stack[d] is the children array new items at depth d are appended to.
  const stack: OutlineItem[][] = [root];
  for (const { item, depth } of rows) {
    const node: OutlineItem = { ...item };
    const siblings = stack[Math.min(depth, stack.length - 1)];
    siblings.push(node);
    stack.length = depth + 1;
    node.children = [];
    stack[depth + 1] = node.children;
  }
  return prune(root);
}

// Leaves get no `children` key rather than an empty array.
function prune(items: OutlineItem[]): OutlineItem[] {
  return items.map(({ children, ...item }) =>
    children && children.length > 0 ? { ...item, children: prune(children) } : item
  );
}

/** Index one past the last descendant of rows[index]. */
export function blockEnd(rows: OutlineRow[], index: number): number {
  const depth = rows[index].depth;
  let end = index + 1;
  while (end < rows.length && rows[end].depth > depth) end++;
  return end;
}

function shiftDepth(block: OutlineRow[], by: number): OutlineRow[] {
  return block.map((row) => ({ ...row, depth: row.depth + by }));
}

/** Nests rows[index] (with its children) under the item above. Null when it can't. */
export function indent(rows: OutlineRow[], index: number, maxDepth: number): OutlineRow[] | null {
  if (index === 0) return null;
  const { depth } = rows[index];
  if (depth > rows[index - 1].depth) return null;
  const end = blockEnd(rows, index);
  const deepest = Math.max(...rows.slice(index, end).map((r) => r.depth));
  if (deepest + 1 >= maxDepth) return null;
  return [...rows.slice(0, index), ...shiftDepth(rows.slice(index, end), 1), ...rows.slice(end)];
}

/**
 * Moves rows[index] (with its children) out one level, placing it after its
 * old parent's remaining children so the siblings below it stay where they
 * were instead of becoming its children.
 */
export function outdent(rows: OutlineRow[], index: number): OutlineRow[] | null {
  const { depth } = rows[index];
  if (depth === 0) return null;
  const end = blockEnd(rows, index);
  const block = shiftDepth(rows.slice(index, end), -1);
  const rest = [...rows.slice(0, index), ...rows.slice(end)];
  let insertAt = index;
  while (insertAt < rest.length && rest[insertAt].depth >= depth) insertAt++;
  return [...rest.slice(0, insertAt), ...block, ...rest.slice(insertAt)];
}

/** Swaps rows[index]'s block with the previous (-1) or next (+1) sibling's. */
export function move(rows: OutlineRow[], index: number, direction: -1 | 1): OutlineRow[] | null {
  const { depth } = rows[index];
  const end = blockEnd(rows, index);
  if (direction === -1) {
    let prev = index - 1;
    while (prev >= 0 && rows[prev].depth > depth) prev--;
    if (prev < 0 || rows[prev].depth !== depth) return null;
    return [
      ...rows.slice(0, prev),
      ...rows.slice(index, end),
      ...rows.slice(prev, index),
      ...rows.slice(end),
    ];
  }
  if (end >= rows.length || rows[end].depth !== depth) return null;
  const nextEnd = blockEnd(rows, end);
  return [
    ...rows.slice(0, index),
    ...rows.slice(end, nextEnd),
    ...rows.slice(index, end),
    ...rows.slice(nextEnd),
  ];
}
