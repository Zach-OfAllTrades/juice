import type { HTMLAttributes, ReactNode } from 'react';
import { ChartTooltip, useChartHover } from '../../molecules/ChartTooltip';
import './ProgressTimeline.css';

export interface ProgressMilestone {
  id: string | number;
  at: number;
  label: string;
  reached: boolean;
}

export interface ProgressTimelineRow {
  id: string | number;
  label: ReactNode;
  sublabel?: ReactNode;
  /** A short verdict under the label, e.g. "on pace" */
  status?: ReactNode;
  /** Where the track starts and ends on the time axis */
  start: number;
  end: number;
  /** 0–1, drawn from `start` toward `end` */
  progress: number;
  /** Text over the end of the track, e.g. "due Mar 1" */
  endLabel?: string;
  milestones?: ProgressMilestone[];
  /** Projected finish when it's past `end`: drawn as a dashed overrun and a hollow dot */
  projectedEnd?: number;
  projectedLabel?: string;
  /** Recent activity, drawn as tiny bars at the end of the row */
  sparkline?: number[];
}

export interface ProgressTimelineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  rows: ProgressTimelineRow[];
  /** Time axis range (any units, e.g. ms since epoch) */
  domain: [number, number];
  ticks?: { at: number; label: string }[];
  /** A dashed "now" line */
  now?: number;
  nowLabel?: string;
  /** Title over the sparkline column */
  sparklineTitle?: string;
  /** Track and milestone color (default: brand) */
  color?: string;
  /** Accessible name for the whole chart */
  ariaLabel: string;
}

const W = 780;
const LEFT = 200;
const RIGHT = 660;
const SPARK_X = 682;
const ROW = 78;
const FIRST = 50;

/**
 * ProgressTimeline — one row per goal or project: a track on a shared time axis from its start
 * to its due date, filled as far as its progress, with milestones, a "now" line, and an overrun
 * to the projected finish when it's behind. Pace math stays with the app: pass `progress` and,
 * if behind, `projectedEnd`.
 *
 * @example
 * ```tsx
 * <ProgressTimeline
 *   ariaLabel="Goals against their pace"
 *   domain={[jan1, jun1]}
 *   now={today}
 *   rows={[{ id: 1, label: 'Run a 10k', start: jan1, end: apr1, progress: 0.4 }]}
 * />
 * ```
 */
export function ProgressTimeline({
  rows,
  domain,
  ticks = [],
  now,
  nowLabel = 'today',
  sparklineTitle,
  color = 'var(--juice-color-brand)',
  ariaLabel,
  className = '',
  ...props
}: ProgressTimelineProps) {
  const { frameProps, bind, hover } = useChartHover<ProgressMilestone>({
    getKey: (m) => m.id,
  });
  const [lo, hi] = domain;
  const x = (v: number) =>
    LEFT + ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo || 1)) * (RIGHT - LEFT);
  const height = FIRST + rows.length * ROW - 16;
  const sparkMax = Math.max(1, ...rows.flatMap((r) => r.sparkline ?? []));

  return (
    <div
      {...frameProps}
      className={[frameProps.className, 'juice-progress-timeline', className]
        .filter(Boolean)
        .join(' ')}
      style={{ color }}
      {...props}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: an <svg> can't be a <fieldset>; role="group" names the chart around its focusable milestones */}
      <svg viewBox={`0 0 ${W} ${height}`} role="group" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t.at}>
            <line className="juice-pt-grid" x1={x(t.at)} x2={x(t.at)} y1={22} y2={height - 12} />
            <text className="juice-pt-axis" x={x(t.at)} y={12}>
              {t.label}
            </text>
          </g>
        ))}
        {sparklineTitle && (
          <text className="juice-pt-axis" x={SPARK_X} y={12}>
            {sparklineTitle}
          </text>
        )}
        {now !== undefined && (
          <g>
            <line className="juice-pt-now" x1={x(now)} x2={x(now)} y1={18} y2={height - 12} />
            <text className="juice-pt-now-label" x={x(now)} y={height - 2} textAnchor="middle">
              {nowLabel}
            </text>
          </g>
        )}
        {rows.map((r, i) => {
          const y = FIRST + i * ROW;
          const ty = y + 14;
          const sx = x(r.start);
          const ex = x(r.end);
          const px = sx + Math.min(Math.max(r.progress, 0), 1) * (ex - sx);
          const projX =
            r.projectedEnd !== undefined && r.projectedEnd > r.end ? x(r.projectedEnd) : null;
          return (
            <g key={r.id}>
              <foreignObject x={0} y={y - 32} width={LEFT - 16} height={ROW - 6}>
                <div className="juice-pt-text">
                  <span className="juice-pt-label">{r.label}</span>
                  {r.sublabel && <span className="juice-pt-sublabel">{r.sublabel}</span>}
                  {r.status && <span className="juice-pt-status">{r.status}</span>}
                </div>
              </foreignObject>
              {r.endLabel && (
                <text className="juice-pt-axis" x={ex} y={ty - 12} textAnchor="middle">
                  {r.endLabel}
                </text>
              )}
              <line className="juice-pt-track" x1={sx} x2={ex} y1={ty} y2={ty} />
              <line className="juice-pt-fill" x1={sx} x2={px} y1={ty} y2={ty} />
              {projX !== null && (
                <g className="juice-pt-projection">
                  <line x1={ex} x2={projX} y1={ty} y2={ty} />
                  <circle cx={projX} cy={ty} r={5} />
                  {r.projectedLabel && (
                    <text x={projX} y={ty + 20} textAnchor="middle">
                      {r.projectedLabel}
                    </text>
                  )}
                </g>
              )}
              {(r.milestones ?? []).map((m) => (
                <rect
                  key={m.id}
                  className={['juice-pt-milestone', m.reached && 'juice-pt-milestone--reached']
                    .filter(Boolean)
                    .join(' ')}
                  x={x(m.at) - 5}
                  y={ty - 5}
                  width={10}
                  height={10}
                  transform={`rotate(45 ${x(m.at)} ${ty})`}
                  aria-label={`${m.label}${m.reached ? ', reached' : ''}`}
                  {...bind(m)}
                />
              ))}
              {(r.sparkline ?? []).map((v, k) => {
                const h = Math.max(2, (v / sparkMax) * 40);
                return (
                  <rect
                    // biome-ignore lint/suspicious/noArrayIndexKey: sparkline bars are positional
                    key={k}
                    className="juice-pt-spark"
                    x={SPARK_X + k * 11.5}
                    y={ty + 12 - h}
                    width={9}
                    height={h}
                    rx={2}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
      <ChartTooltip hover={hover} render={(m) => `${m.label}${m.reached ? ' · reached' : ''}`} />
    </div>
  );
}
