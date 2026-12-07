import React, { useMemo, useState } from 'react';
import { SleepEntry } from '../types/sleep';
import { formatShortDate, formatTime12h } from '../utils/sleepAnalytics';

interface CalendarHeatmapProps {
  entries: SleepEntry[];
  /** Number of weeks to render (default 26 = ~6 months). */
  weeks?: number;
  onSelectEntry?: (entry: SleepEntry) => void;
}

interface DayCell {
  iso: string;
  date: Date;
  quality: number | null;
  inFuture: boolean;
}

function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function colorFor(quality: number): string {
  if (quality >= 8.5) return 'var(--quality-peak)';
  if (quality >= 7.5) return 'var(--quality-restorative)';
  if (quality >= 6) return 'var(--accent-indigo)';
  if (quality >= 4) return 'var(--quality-moderate)';
  return 'var(--quality-fragmented)';
}

export const CalendarHeatmap: React.FC<CalendarHeatmapProps> = ({ entries, weeks = 26, onSelectEntry }) => {
  const [hoveredIso, setHoveredIso] = useState<string | null>(null);

  const { grid, monthLabels, todayIso } = useMemo(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const todayIso = isoDate(today);

    // Anchor: end the grid on the current Saturday so each column is a full week (Sun→Sat).
    const lastDay = new Date(today);
    const lastDayOfWeek = lastDay.getDay(); // 0 = Sun
    lastDay.setDate(lastDay.getDate() + (6 - lastDayOfWeek));

    const firstDay = new Date(lastDay);
    firstDay.setDate(firstDay.getDate() - (weeks - 1) * 7 - lastDayOfWeek);

    const byDate = new Map(entries.map((e) => [e.date, e.quality] as const));

    const grid: DayCell[][] = [];
    const monthLabels: { weekIndex: number; label: string }[] = [];
    let prevMonth = -1;

    for (let w = 0; w < weeks; w++) {
      const column: DayCell[] = [];
      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(firstDay);
        cellDate.setDate(cellDate.getDate() + w * 7 + d);
        const iso = isoDate(cellDate);
        const month = cellDate.getMonth();
        if (d === 0 && month !== prevMonth) {
          monthLabels.push({
            weekIndex: w,
            label: cellDate.toLocaleDateString('en-US', { month: 'short' }),
          });
          prevMonth = month;
        }
        column.push({
          iso,
          date: cellDate,
          quality: byDate.get(iso) ?? null,
          inFuture: iso > todayIso,
        });
      }
      grid.push(column);
    }
    return { grid, monthLabels, todayIso };
  }, [entries, weeks]);

  const cell = 12;
  const gap = 3;
  const labelHeight = 16;
  const dayLabelsHeight = 16;
  const width = grid.length * (cell + gap);
  const height = labelHeight + dayLabelsHeight + 7 * (cell + gap);

  const hoveredEntry = hoveredIso ? entries.find((e) => e.date === hoveredIso) ?? null : null;

  return (
    <section
      aria-labelledby="heatmap-heading"
      className="glass-panel rounded-2xl p-6 sm:p-7"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[color:var(--border-subtle)]">
        <div>
          <span className="text-xs font-medium text-[color:var(--accent-cyan)]">Sleep Quality Map</span>
          <h2 id="heatmap-heading" className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
            Last {weeks} weeks
          </h2>
          <p className="mt-1 text-xs text-[color:var(--text-muted)]">
            Each cell is one night. Hover or focus to inspect.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[color:var(--text-muted)]">
          <span>Low</span>
          <span className="inline-flex items-center gap-1">
            {[
              { v: 3, c: '#FB7185' },
              { v: 5, c: '#FBBF24' },
              { v: 6.5, c: '#818CF8' },
              { v: 8, c: '#22D3EE' },
              { v: 9, c: '#34D399' },
            ].map((s) => (
              <span
                key={s.v}
                aria-hidden="true"
                className="inline-block w-3 h-3 rounded-sm"
                style={{ backgroundColor: s.c }}
              />
            ))}
          </span>
          <span>Peak</span>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="block min-w-full select-none"
          role="img"
          aria-label={`Sleep quality heatmap for the last ${weeks} weeks`}
        >
          {/* Month labels */}
          {monthLabels.map((m) => (
            <text
              key={`${m.weekIndex}-${m.label}`}
              x={m.weekIndex * (cell + gap)}
              y={labelHeight - 4}
              className="fill-[color:var(--text-subtle)] text-[10px] font-mono"
            >
              {m.label}
            </text>
          ))}

          {/* Day-of-week labels (Mon, Wed, Fri only) */}
          {[1, 3, 5].map((d) => (
            <text
              key={`day-${d}`}
              x={0}
              y={labelHeight + dayLabelsHeight + d * (cell + gap) - 2}
              className="fill-[color:var(--text-faint)] text-[9px] font-mono"
            >
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]}
            </text>
          ))}

          {/* Cells */}
          {grid.map((column, wi) =>
            column.map((c, di) => {
              const x = wi * (cell + gap);
              const y = labelHeight + dayLabelsHeight + di * (cell + gap);
              const isHovered = hoveredIso === c.iso;
              const hasEntry = c.quality !== null;
              const fill = hasEntry
                ? colorFor(c.quality as number)
                : c.inFuture
                  ? 'var(--heatmap-future)'
                  : 'var(--heatmap-empty)';
              const matchingEntry = hasEntry
                ? entries.find((e) => e.date === c.iso)
                : null;
              return (
                <g
                  key={c.iso}
                  tabIndex={hasEntry && matchingEntry ? 0 : -1}
                  role={hasEntry && matchingEntry ? 'button' : undefined}
                  aria-label={
                    hasEntry
                      ? `${c.iso}: quality ${(c.quality as number).toFixed(1)}`
                      : `${c.iso}: no entry`
                  }
                  onMouseEnter={() => setHoveredIso(c.iso)}
                  onMouseLeave={() => setHoveredIso((prev) => (prev === c.iso ? null : prev))}
                  onFocus={() => setHoveredIso(c.iso)}
                  onBlur={() => setHoveredIso((prev) => (prev === c.iso ? null : prev))}
                  onClick={() => {
                    if (matchingEntry && onSelectEntry) onSelectEntry(matchingEntry);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && matchingEntry && onSelectEntry) {
                      e.preventDefault();
                      onSelectEntry(matchingEntry);
                    }
                  }}
                  className={hasEntry && onSelectEntry ? 'cursor-pointer focus:outline-none' : ''}
                >
                  <rect
                    x={x}
                    y={y}
                    width={cell}
                    height={cell}
                    rx={2}
                    fill={fill}
                    stroke={isHovered ? 'var(--accent-cyan)' : 'transparent'}
                    strokeWidth={1}
                  />
                </g>
              );
            })
          )}
        </svg>
      </div>

      {/* Live region for hover */}
      <div aria-live="polite" className="mt-3 min-h-[1.25rem] text-xs text-[color:var(--text-tertiary)]">
        {hoveredEntry ? (
          <span>
            <strong className="text-[color:var(--text-primary)]">{formatShortDate(hoveredEntry.date)}</strong>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{hoveredEntry.quality.toFixed(1)}/10</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">
              {formatTime12h(hoveredEntry.bedtime)} → {formatTime12h(hoveredEntry.wakeTime)}
            </span>
          </span>
        ) : hoveredIso ? (
          <span className="text-[color:var(--text-subtle)]">{hoveredIso} · no entry logged</span>
        ) : null}
      </div>
    </section>
  );
};
