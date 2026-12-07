import React, { useEffect, useMemo, useState } from 'react';
import { CorrelationInsight, SleepEntry } from '../types/sleep';
import {
  bedtimeToCircadianMinutes,
  formatDuration,
  formatShortDate,
  formatTime12h,
  formatWeekdayShort,
  getFactorLabel,
} from '../utils/sleepAnalytics';

type ChartMetric = 'quality' | 'duration' | 'energy' | 'latency';
type ChartRange = '7d' | '14d' | '30d' | 'all' | 'custom';

interface SleepTrendChartProps {
  entries: SleepEntry[];
  activeCorrelation: CorrelationInsight | null;
  targetHours: number;
  onClearCorrelation: () => void;
  onSelectEntry: (entry: SleepEntry) => void;
}

function doesEntryMatchCorrelation(
  entry: SleepEntry,
  correlation: CorrelationInsight | null
): boolean {
  if (!correlation) return false;
  if (correlation.filterFactorId) {
    return entry.factors.includes(correlation.filterFactorId);
  }
  if (correlation.filterTimingRule === 'early_bedtime') {
    return bedtimeToCircadianMinutes(entry.bedtime) <= -60;
  }
  if (correlation.filterTimingRule === 'target_duration') {
    return entry.durationMinutes >= 435;
  }
  return false;
}

export const SleepTrendChart: React.FC<SleepTrendChartProps> = ({
  entries,
  activeCorrelation,
  targetHours,
  onClearCorrelation,
  onSelectEntry,
}) => {
  const [metric, setMetric] = useState<ChartMetric>('quality');
  const [range, setRange] = useState<ChartRange>('14d');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const [customRange, setCustomRange] = useState<{ from: string; to: string }>(() => {
    const today = new Date();
    const month = new Date(today);
    month.setDate(month.getDate() - 30);
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    return { from: iso(month), to: iso(today) };
  });

  useEffect(() => {
    if (range === 'custom' && entries.length > 0) {
      const sorted = entries.slice().sort((a, b) => a.date.localeCompare(b.date));
      const earliest = sorted[0].date;
      const latest = sorted[sorted.length - 1].date;
      setCustomRange((prev) => ({
        from: prev.from < earliest ? earliest : prev.from,
        to: prev.to > latest ? latest : prev.to,
      }));
    }
  }, [range, entries]);

  const moveHover = (delta: number) => {
    setHoveredIndex((prev) => {
      if (points.length === 0) return null;
      const base = prev ?? points.length - 1;
      const next = Math.max(0, Math.min(points.length - 1, base + delta));
      return next;
    });
  };

  const chartEntries = useMemo(() => {
    const sorted = entries.slice().sort((a, b) => a.date.localeCompare(b.date));
    if (range === '7d') return sorted.slice(-7);
    if (range === '14d') return sorted.slice(-14);
    if (range === '30d') return sorted.slice(-30);
    if (range === 'custom' && customRange.from && customRange.to) {
      return sorted.filter((e) => e.date >= customRange.from! && e.date <= customRange.to!);
    }
    return sorted;
  }, [entries, range, customRange]);

  const metricConfig = useMemo(() => {
    const safeTarget =
      Number.isFinite(targetHours) && targetHours >= 4 && targetHours <= 14
        ? targetHours
        : 8;
    const targetHoursLabel = `${safeTarget % 1 === 0 ? safeTarget : safeTarget.toFixed(1)}h goal`;
    switch (metric) {
      case 'duration':
        return {
          label: 'Sleep Duration',
          unit: 'h',
          min: 4,
          max: 10.5,
          target: safeTarget,
          targetLabel: targetHoursLabel,
          ticks: [4, 6, 8, 10],
          getValue: (e: SleepEntry) => Number((e.durationMinutes / 60).toFixed(2)),
          formatValue: (e: SleepEntry) => formatDuration(e.durationMinutes),
          strokeStart: 'var(--accent-indigo)',
          strokeEnd: 'var(--accent-cyan)',
        };
      case 'energy':
        return {
          label: 'Morning Readiness',
          unit: '/10',
          min: 1,
          max: 10,
          target: 8,
          targetLabel: '8.0 target',
          ticks: [2, 4, 6, 8, 10],
          getValue: (e: SleepEntry) => e.energy,
          formatValue: (e: SleepEntry) => `${e.energy.toFixed(1)} / 10`,
          strokeStart: 'var(--accent-indigo)',
          strokeEnd: 'var(--accent-emerald)',
        };
      case 'latency':
        return {
          label: 'Sleep Onset Latency',
          unit: 'm',
          min: 0,
          max: 50,
          target: 15,
          targetLabel: '15m ideal',
          ticks: [0, 15, 30, 45],
          getValue: (e: SleepEntry) => Math.min(50, e.latencyMinutes),
          formatValue: (e: SleepEntry) => `${e.latencyMinutes} min`,
          strokeStart: 'var(--accent-cyan)',
          strokeEnd: 'var(--accent-amber)',
        };
      case 'quality':
      default:
        return {
          label: 'Sleep Quality Score',
          unit: '/10',
          min: 1,
          max: 10,
          target: 8,
          targetLabel: '8.0 optimal',
          ticks: [2, 4, 6, 8, 10],
          getValue: (e: SleepEntry) => e.quality,
          formatValue: (e: SleepEntry) => `${e.quality.toFixed(1)} / 10`,
          strokeStart: 'var(--accent-cyan)',
          strokeEnd: 'var(--accent-emerald)',
        };
    }
  }, [metric, targetHours]);

  const width = 920;
  const height = 290;
  const pad = { top: 24, right: 24, bottom: 38, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const points = useMemo(() => {
    const n = chartEntries.length;
    if (n === 0) return [];
    return chartEntries.map((entry, idx) => {
      const val = metricConfig.getValue(entry);
      const clamped = Math.max(metricConfig.min, Math.min(metricConfig.max, val));
      const x =
        n === 1 ? pad.left + plotW / 2 : pad.left + (idx / (n - 1)) * plotW;
      const ratio = (clamped - metricConfig.min) / (metricConfig.max - metricConfig.min);
      const y = pad.top + plotH - ratio * plotH;
      const highlighted = doesEntryMatchCorrelation(entry, activeCorrelation);
      return { x, y, val, entry, highlighted };
    });
  }, [chartEntries, metricConfig, activeCorrelation, plotW, plotH, pad.left, pad.top]);

  const smoothLinePath = useMemo(() => {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? i : i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length < 2) return '';
    const baselineY = pad.top + plotH;
    return `${smoothLinePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`;
  }, [smoothLinePath, points, pad.top, plotH]);

  const targetY =
    pad.top +
    plotH -
    ((metricConfig.target - metricConfig.min) / (metricConfig.max - metricConfig.min)) *
      plotH;

  const activePoint =
    hoveredIndex !== null && points[hoveredIndex]
      ? points[hoveredIndex]
      : points[points.length - 1] ?? null;

  const xLabelStep = points.length > 16 ? Math.ceil(points.length / 8) : points.length > 10 ? 2 : 1;

  return (
    <section
      id="trends"
      aria-labelledby="trends-heading"
      className="glass-panel rounded-2xl p-6 sm:p-7"
    >
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[color:var(--border-subtle)]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[color:var(--text-muted)]">
            <span className="text-[color:var(--accent-cyan)] font-medium">Circadian Trend Trajectory</span>
            {activeCorrelation && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[color:var(--accent-indigo)]">
                  Highlighting: {activeCorrelation.title}
                </span>
                <button
                  type="button"
                  onClick={onClearCorrelation}
                  className="text-[color:var(--accent-cyan)] hover:text-[color:var(--accent-cyan-bright)] underline underline-offset-2 whitespace-nowrap"
                >
                  Clear highlight
                </button>
              </>
            )}
          </div>
          <h2 id="trends-heading" className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
            {metricConfig.label}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Metric Segmented Control */}
          <div
            role="tablist"
            aria-label="Trend chart metric"
            className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-subtle)]"
          >
            {(
              [
                { id: 'quality', label: 'Quality' },
                { id: 'duration', label: 'Duration' },
                { id: 'energy', label: 'Readiness' },
                { id: 'latency', label: 'Latency' },
              ] as { id: ChartMetric; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={metric === tab.id}
                onClick={() => setMetric(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  metric === tab.id
                    ? 'bg-[var(--accent-cyan-soft)] text-[color:var(--accent-cyan-bright)] border border-[color:var(--accent-cyan)] shadow-[0_0_16px_-6px_var(--accent-cyan-glow)]'
                    : 'text-[color:var(--text-muted)] hover:text-[color:var(--text-secondary)] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Range Segmented Control */}
          <div
            role="tablist"
            aria-label="Trend chart date range"
            className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-subtle)]"
          >
            {(
              [
                { id: '7d', label: '7D' },
                { id: '14d', label: '14D' },
                { id: '30d', label: '30D' },
                { id: 'all', label: 'All' },
                { id: 'custom', label: 'Custom' },
              ] as { id: ChartRange; label: string }[]
            ).map((r) => (
              <button
                key={r.id}
                role="tab"
                type="button"
                aria-selected={range === r.id}
                onClick={() => setRange(r.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors whitespace-nowrap shrink-0 ${
                  range === r.id
                    ? 'bg-indigo-400/20 text-[color:var(--accent-indigo)] border border-indigo-400/35'
                    : 'text-[color:var(--text-muted)] hover:text-[color:var(--text-secondary)] border border-transparent'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {range === 'custom' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[color:var(--text-muted)]">
            <span>From</span>
            <input
              type="date"
              value={customRange.from}
              max={customRange.to}
              onChange={(e) => setCustomRange((r) => ({ ...r, from: e.target.value }))}
              className="h-8 px-2 rounded-lg bg-[var(--bg-input)] border border-[color:var(--border-default)] font-mono tabular-nums text-[color:var(--text-primary)] focus:outline-none focus:border-[color:var(--accent-cyan)]"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-[color:var(--text-muted)]">
            <span>to</span>
            <input
              type="date"
              value={customRange.to}
              min={customRange.from}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setCustomRange((r) => ({ ...r, to: e.target.value }))}
              className="h-8 px-2 rounded-lg bg-[var(--bg-input)] border border-[color:var(--border-default)] font-mono tabular-nums text-[color:var(--text-primary)] focus:outline-none focus:border-[color:var(--accent-cyan)]"
            />
          </label>
          <span className="text-[color:var(--text-subtle)] font-mono tabular-nums">
            {chartEntries.length} night{chartEntries.length === 1 ? '' : 's'}
          </span>
        </div>
      )}

      {/* Chart Area */}
      {points.length === 0 ? (
        <div className="py-16 text-center text-sm text-[color:var(--text-muted)]">
          Add sleep entries to visualize your multi-night trend curve.
        </div>
      ) : (
        <div className="mt-5">
          {/* Active Point Inspector Bar */}
          {activePoint && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 py-2.5 px-4 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-subtle)] text-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-medium text-[color:var(--text-primary)]">
                  {formatWeekdayShort(activePoint.entry.date)}, {formatShortDate(activePoint.entry.date)}
                </span>
                <span aria-hidden="true" className="text-[color:var(--text-faint)]">·</span>
                <span className="font-mono tabular-nums font-semibold text-[color:var(--accent-cyan)]">
                  {metricConfig.formatValue(activePoint.entry)}
                </span>
                <span aria-hidden="true" className="text-[color:var(--text-faint)]">·</span>
                <span className="font-mono tabular-nums text-[color:var(--text-tertiary)]">
                  {formatTime12h(activePoint.entry.bedtime)} → {formatTime12h(activePoint.entry.wakeTime)}
                </span>
                <span aria-hidden="true" className="text-[color:var(--text-faint)]">·</span>
                <span className="font-mono tabular-nums text-[color:var(--text-muted)]">
                  {activePoint.entry.wakeups} wakeup{activePoint.entry.wakeups === 1 ? '' : 's'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[color:var(--text-muted)]">
                {activePoint.entry.factors.length > 0 ? (
                  <span>
                    {activePoint.entry.factors.map(getFactorLabel).join(' · ')}
                  </span>
                ) : (
                  <span>No habit tags logged</span>
                )}
              </div>
            </div>
          )}

          <div className="relative w-full">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto select-none overflow-visible focus:outline-none"
              role="img"
              tabIndex={points.length > 0 ? 0 : -1}
              aria-label={`${metricConfig.label} trend chart over ${points.length} nights`}
              onMouseLeave={() => setHoveredIndex(null)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  moveHover(1);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  moveHover(-1);
                } else if (e.key === 'Home') {
                  e.preventDefault();
                  setHoveredIndex(0);
                } else if (e.key === 'End') {
                  e.preventDefault();
                  setHoveredIndex(points.length - 1);
                } else if (e.key === 'Enter' && hoveredIndex !== null) {
                  e.preventDefault();
                  const p = points[hoveredIndex];
                  if (p) onSelectEntry(p.entry);
                }
              }}
            >
              <defs>
                <linearGradient id="somnara-line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={metricConfig.strokeStart} />
                  <stop offset="100%" stopColor={metricConfig.strokeEnd} />
                </linearGradient>
                <linearGradient id="somnara-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={metricConfig.strokeStart} stopOpacity="0.28" />
                  <stop offset="75%" stopColor={metricConfig.strokeEnd} stopOpacity="0.04" />
                  <stop offset="100%" stopColor={metricConfig.strokeEnd} stopOpacity="0" />
                </linearGradient>
                <filter id="somnara-neon-glow" x="-15%" y="-15%" width="130%" height="130%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Horizontal Grid Lines & Y-Axis Ticks */}
              {metricConfig.ticks.map((tick) => {
                const y =
                  pad.top +
                  plotH -
                  ((tick - metricConfig.min) / (metricConfig.max - metricConfig.min)) *
                    plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={width - pad.right}
                      y2={y}
                      stroke="var(--chart-track)"
                      strokeWidth="1"
                    />
                    <text
                      x={pad.left - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[color:var(--text-subtle)] text-[11px] font-mono tabular-nums"
                    >
                      {metric === 'duration' ? `${tick}h` : tick}
                    </text>
                  </g>
                );
              })}

              {/* Target Reference Line */}
              <line
                x1={pad.left}
                y1={targetY}
                x2={width - pad.right}
                y2={targetY}
                stroke="var(--chart-target)"
                strokeDasharray="4 4"
                strokeWidth="1.25"
              />
              <text
                x={width - pad.right}
                y={targetY - 6}
                textAnchor="end"
                className="fill-[color:var(--accent-emerald)] text-[10px] font-mono tabular-nums"
              >
                {metricConfig.targetLabel}
              </text>

              {/* Area Fill */}
              {areaPath && <path d={areaPath} fill="url(#somnara-area-grad)" />}

              {/* Neon Glowing Curve */}
              {smoothLinePath && (
                <path
                  d={smoothLinePath}
                  fill="none"
                  stroke="url(#somnara-line-grad)"
                  strokeWidth="2.75"
                  strokeLinecap="round"
                  filter="url(#somnara-neon-glow)"
                />
              )}

              {/* Hover Vertical Guide */}
              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={pad.top}
                  x2={activePoint.x}
                  y2={pad.top + plotH}
                  stroke="var(--chart-guide)"
                  strokeWidth="1"
                />
              )}

              {/* Data Nodes & X-Axis Labels */}
              {points.map((pt, idx) => {
                const isHovered = hoveredIndex === idx;
                const dimmed = activeCorrelation && !pt.highlighted && !isHovered;
                const nodeColor = pt.highlighted
                  ? activeCorrelation?.direction === 'negative'
                    ? 'var(--accent-rose)'
                    : 'var(--accent-emerald)'
                  : 'var(--accent-cyan)';

                return (
                  <g key={pt.entry.id}>
                    {/* Invisible generous hover hit target */}
                    <rect
                      x={pt.x - 16}
                      y={pad.top}
                      width={32}
                      height={plotH + 24}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onClick={() => onSelectEntry(pt.entry)}
                    />

                    {(pt.highlighted || isHovered) && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 11 : 9}
                        fill={nodeColor}
                        fillOpacity={0.18}
                      />
                    )}

                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5.5 : pt.highlighted ? 5 : 3.75}
                      fill={dimmed ? 'var(--text-faint)' : 'var(--bg-base)'}
                      stroke={dimmed ? 'var(--text-subtle)' : nodeColor}
                      strokeWidth={isHovered || pt.highlighted ? 2.5 : 2}
                      style={{ pointerEvents: 'none' }}
                    />

                    {idx % xLabelStep === 0 && (
                      <text
                        x={pt.x}
                        y={height - 10}
                        textAnchor="middle"
                        className={`text-[10.5px] font-mono tabular-nums ${
                          isHovered ? 'fill-[color:var(--accent-cyan-bright)]' : 'fill-[color:var(--text-subtle)]'
                        }`}
                      >
                        {formatShortDate(pt.entry.date)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
};
