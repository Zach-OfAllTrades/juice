/**
 * Generic overlap layout for time-ranged items, calendar-day-view style:
 * assigns each item a lane (column) within its cluster of overlapping items
 * so they can render side by side instead of on top of each other.
 *
 * Pure and framework-free: items in, lane assignments out. Rendering (column
 * widths, ring lanes, absolute positioning) is the caller's business.
 */

export interface OverlapItem<K> {
  id: K;
  start: number;
  /** Exclusive: an item ending at 10 and one starting at 10 don't overlap. */
  end: number;
}

export interface OverlapSlot {
  /** Zero-based lane within the item's cluster */
  columnIndex: number;
  /** Lanes the item's whole cluster needs, so every item in it can share one width */
  columnCount: number;
}

/**
 * Standard sweep: items sorted by start are grouped into clusters of
 * transitively-overlapping items (if A overlaps B and B overlaps C, all three
 * share a cluster even if A and C don't overlap, since they must be laid out
 * consistently together). Within a cluster, each item reuses the first lane
 * whose previous occupant has already ended, opening a new lane otherwise.
 *
 * An item with no overlap gets `{ columnIndex: 0, columnCount: 1 }`.
 *
 * @example
 * ```ts
 * const layout = computeOverlapLayout([
 *   { id: 'a', start: 540, end: 600 },
 *   { id: 'b', start: 555, end: 585 },
 * ]);
 * layout.get('b'); // { columnIndex: 1, columnCount: 2 }
 * ```
 */
export function computeOverlapLayout<K>(items: readonly OverlapItem<K>[]): Map<K, OverlapSlot> {
  const sorted = [...items].sort((a, b) => a.start - b.start || a.end - b.end);
  const layout = new Map<K, OverlapSlot>();

  function assignCluster(cluster: OverlapItem<K>[]) {
    const laneEnds: number[] = [];
    const laneOf: number[] = [];
    for (const item of cluster) {
      let lane = laneEnds.findIndex((end) => end <= item.start);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(item.end);
      } else {
        laneEnds[lane] = item.end;
      }
      laneOf.push(lane);
    }
    cluster.forEach((item, i) => {
      layout.set(item.id, { columnIndex: laneOf[i], columnCount: laneEnds.length });
    });
  }

  let cluster: OverlapItem<K>[] = [];
  let clusterEnd = Number.NEGATIVE_INFINITY;
  for (const item of sorted) {
    if (cluster.length > 0 && item.start >= clusterEnd) {
      assignCluster(cluster);
      cluster = [];
      clusterEnd = Number.NEGATIVE_INFINITY;
    }
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  if (cluster.length > 0) assignCluster(cluster);

  return layout;
}
