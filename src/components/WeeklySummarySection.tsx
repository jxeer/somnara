import React from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { SleepEntry, WeeklySummary } from '../types/sleep';
import {
  formatDuration,
  formatShortDate,
  formatTime12h,
  formatWeekdayShort,
} from '../utils/sleepAnalytics';

interface WeeklySummarySectionProps {
  summaries: WeeklySummary[];
  selectedWeekIndex: number;
  onSelectWeekIndex: (index: number) => void;
  onEditEntry: (entry: SleepEntry) => void;
  onQuickLog: () => void;
}

export const WeeklySummarySection: React.FC<WeeklySummarySectionProps> = ({
  summaries,
  selectedWeekIndex,
  onSelectWeekIndex,
  onEditEntry,
  onQuickLog,
}) => {
  const summary = summaries[selectedWeekIndex];

  if (!summary) {
    return (
      <section
        id="weekly-summary"
        aria-labelledby="weekly-heading"
        className="glass-panel rounded-2xl p-6 sm:p-7 flex flex-col items-center justify-center text-center min-h-[380px]"
      >
        <h2 id="weekly-heading" className="text-xl font-semibold text-[color:var(--text-primary)]">
          Weekly Pattern Summary
        </h2>
        <p className="mt-2 max-w-md text-sm text-[color:var(--text-muted)]">
          Log your first night of sleep on the left to unlock weekly averages, circadian
          consistency metrics, and quality pattern summaries.
        </p>
        <button
          type="button"
          onClick={onQuickLog}
          className="neon-cta mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap"
        >
          Log First Night
        </button>
      </section>
    );
  }

  const canGoNewer = selectedWeekIndex > 0;
  const canGoOlder = selectedWeekIndex < summaries.length - 1;

  const renderDelta = (value: number | null, unit: string, precision = 1) => {
    if (value === null) {
      return <span className="text-xs text-[color:var(--text-subtle)]">Baseline week</span>;
    }
    const positive = value > 0;
    const neutral = Math.abs(value) < (precision === 1 ? 0.1 : 2);
    if (neutral) {
      return <span className="text-xs font-mono tabular-nums text-[color:var(--text-muted)]">Steady vs prior wk</span>;
    }
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-xs font-mono tabular-nums font-medium ${
          positive ? 'text-[color:var(--accent-emerald)]' : 'text-[color:var(--accent-rose)]'
        }`}
      >
        {positive ? (
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        {positive ? '+' : ''}
        {precision === 0 ? Math.round(value) : value.toFixed(precision)}
        {unit} vs prior wk
      </span>
    );
  };

  // Build 7-day Monday..Sunday slots for the visual weekly rhythm strip
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const [y, m, d] = summary.weekKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d + i);
    const iso = `${dt.getFullYear()}-${(dt.getMonth() + 1)
      .toString()
      .padStart(2, '0')}-${dt.getDate().toString().padStart(2, '0')}`;
    const entry = summary.entries.find((e) => e.date === iso) ?? null;
    return {
      iso,
      dayLabel: dt.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: dt.getDate(),
      entry,
    };
  });

  return (
    <section
      id="weekly-summary"
      aria-labelledby="weekly-heading"
      className="glass-panel rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6"
    >
      {/* Header & Week Selector */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[color:var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2 text-xs text-[color:var(--accent-cyan)] font-medium">
            <span>Weekly Pattern Summary</span>
            <span aria-hidden="true" className="text-[color:var(--text-faint)]">·</span>
            <span className="text-[color:var(--text-muted)] font-mono tabular-nums">
              {summary.entriesCount} of 7 nights logged
            </span>
          </div>
          <h2 id="weekly-heading" className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
            {summary.rangeText}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canGoOlder}
            onClick={() => onSelectWeekIndex(selectedWeekIndex + 1)}
            aria-label="Previous week"
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[var(--hover-soft)] border border-[color:var(--border-default)] text-[color:var(--text-tertiary)] hover:bg-[var(--hover-strong)] hover:text-[color:var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-xs font-medium text-[color:var(--text-tertiary)] whitespace-nowrap">
            {selectedWeekIndex === 0 ? 'Current Week' : `${selectedWeekIndex}w ago`}
          </span>
          <button
            type="button"
            disabled={!canGoNewer}
            onClick={() => onSelectWeekIndex(selectedWeekIndex - 1)}
            aria-label="Next week"
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[var(--hover-soft)] border border-[color:var(--border-default)] text-[color:var(--text-tertiary)] hover:bg-[var(--hover-strong)] hover:text-[color:var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip with hairline dividers (no nested cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
        <div className="py-2 sm:pr-4">
          <p className="text-xs text-[color:var(--text-muted)]">Mean Quality</p>
          <p className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[color:var(--text-primary)]">
            {summary.avgQuality.toFixed(1)}
            <span className="text-sm font-normal text-[color:var(--text-subtle)]">/10</span>
          </p>
          <div className="mt-1">{renderDelta(summary.qualityDelta, ' pts', 1)}</div>
        </div>

        <div className="py-2 sm:px-4">
          <p className="text-xs text-[color:var(--text-muted)]">Mean Duration</p>
          <p className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[color:var(--accent-cyan)]">
            {formatDuration(summary.avgDurationMinutes)}
          </p>
          <div className="mt-1">{renderDelta(summary.durationDeltaMinutes, 'm', 0)}</div>
        </div>

        <div className="py-2 sm:px-4">
          <p className="text-xs text-[color:var(--text-muted)]">Lights-Out Drift</p>
          <p className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[color:var(--accent-indigo)]">
            ±{summary.bedtimeSpreadMinutes}
            <span className="text-sm font-normal text-[color:var(--text-muted)]">m</span>
          </p>
          <p className="mt-1 text-xs font-mono tabular-nums text-[color:var(--text-muted)]">
            Avg {summary.avgBedtimeFormatted}
          </p>
        </div>

        <div className="py-2 sm:pl-4">
          <p className="text-xs text-[color:var(--text-muted)]">Optimal Nights</p>
          <p className="mt-1 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[color:var(--accent-emerald)]">
            {summary.optimalNightsCount}
            <span className="text-sm font-normal text-[color:var(--text-subtle)]">/{summary.entriesCount}</span>
          </p>
          <p className="mt-1 text-xs font-mono tabular-nums text-[color:var(--text-muted)]">
            Avg onset {Math.round(summary.avgLatencyMinutes)}m
          </p>
        </div>
      </div>

      {/* 7-Day Rhythm Strip */}
      <div className="pt-4 border-t border-[color:var(--border-subtle)]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-[color:var(--text-tertiary)]">
            Nightly Quality Rhythm
          </span>
          <span className="text-xs text-[color:var(--text-subtle)]">Click any logged bar to inspect or edit</span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map(({ iso, dayLabel, dayNum, entry }) => {
            const heightPct = entry ? Math.max(14, (entry.quality / 10) * 100) : 8;
            const barColor = !entry
              ? 'bg-[var(--hover-medium)]'
              : entry.quality >= 8
                ? 'bg-gradient-to-t from-cyan-500/80 to-emerald-300 shadow-[0_0_16px_var(--accent-emerald-glow)]'
                : entry.quality >= 6.5
                  ? 'bg-gradient-to-t from-indigo-500/70 to-cyan-300 shadow-[0_0_14px_var(--accent-cyan-glow)]'
                  : 'bg-gradient-to-t from-rose-500/70 to-amber-300 shadow-[0_0_14px_var(--accent-rose)]';

            return (
              <button
                key={iso}
                type="button"
                disabled={!entry}
                onClick={() => entry && onEditEntry(entry)}
                title={
                  entry
                    ? `${dayLabel} ${dayNum}: ${entry.quality}/10 · ${formatDuration(entry.durationMinutes)}`
                    : `${dayLabel} ${dayNum}: No entry`
                }
                className="group flex flex-col items-center gap-2 py-1.5 rounded-xl hover:bg-[var(--hover-soft)] disabled:hover:bg-transparent disabled:cursor-default transition-colors"
              >
                <span className="font-mono tabular-nums text-xs text-[color:var(--text-tertiary)] group-hover:text-[color:var(--accent-cyan-bright)]">
                  {entry ? entry.quality.toFixed(1) : '—'}
                </span>
                <div className="w-full max-w-[30px] h-20 rounded-lg bg-[var(--bg-input)] border border-[color:var(--border-subtle)] flex items-end justify-center p-1 overflow-hidden">
                  <div
                    className={`w-full rounded-md transition-all duration-300 ${barColor}`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <div className="text-center leading-tight">
                  <div className="text-[11px] font-medium text-[color:var(--text-muted)]">{dayLabel}</div>
                  <div className="text-[11px] font-mono tabular-nums text-[color:var(--text-faint)]">{dayNum}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Synthesized Weekly Patterns + Best/Lowest Split */}
      <div className="pt-4 border-t border-[color:var(--border-subtle)] space-y-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[color:var(--accent-indigo)] mb-2">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Surfaced Quality Patterns</span>
          </div>
          <ul className="space-y-1.5">
            {summary.patternInsights.map((line, i) => (
              <li key={i} className="text-sm text-[color:var(--text-tertiary)] leading-relaxed flex items-start gap-2.5">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 shadow-[0_0_8px_var(--accent-cyan-glow)]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-3 border-t border-[color:var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[color:var(--text-muted)]">Peak Night</span>
            <span className="font-mono tabular-nums text-[color:var(--accent-emerald)]">
              {formatWeekdayShort(summary.bestNight.date)} {formatShortDate(summary.bestNight.date)} ·{' '}
              {summary.bestNight.quality.toFixed(1)}/10 · {formatTime12h(summary.bestNight.bedtime)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[color:var(--text-muted)]">Toughest Night</span>
            <span className="font-mono tabular-nums text-[color:var(--accent-rose)]">
              {formatWeekdayShort(summary.lowestNight.date)} {formatShortDate(summary.lowestNight.date)} ·{' '}
              {summary.lowestNight.quality.toFixed(1)}/10 · {formatTime12h(summary.lowestNight.bedtime)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
