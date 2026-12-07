import React, { useMemo, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { CorrelationInsight } from '../types/sleep';

type CorrelationFilter = 'all' | 'positive' | 'negative';

interface CorrelationHighlightsProps {
  correlations: CorrelationInsight[];
  activeCorrelationId: string | null;
  onToggleCorrelation: (insight: CorrelationInsight) => void;
}

export const CorrelationHighlights: React.FC<CorrelationHighlightsProps> = ({
  correlations,
  activeCorrelationId,
  onToggleCorrelation,
}) => {
  const [filter, setFilter] = useState<CorrelationFilter>('all');

  const visibleCorrelations = useMemo(() => {
    if (filter === 'positive') {
      return correlations.filter((c) => c.direction === 'positive');
    }
    if (filter === 'negative') {
      return correlations.filter((c) => c.direction === 'negative');
    }
    return correlations;
  }, [correlations, filter]);

  return (
    <section id="correlations" aria-labelledby="correlations-heading" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-medium text-[color:var(--accent-cyan)]">
            Habit & Timing Analytics
          </span>
          <h2 id="correlations-heading" className="mt-1 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
            Correlation Highlights
          </h2>
          <p className="mt-1 text-sm text-[color:var(--text-muted)]">
            Measured quality, duration, and onset deltas across your logged nights. Select any card to highlight matching nights.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter correlation polarity"
          className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-subtle)] self-start sm:self-auto"
        >
          {(
            [
              { id: 'all', label: 'All Signals' },
              { id: 'positive', label: 'Boosters' },
              { id: 'negative', label: 'Disruptors' },
            ] as { id: CorrelationFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-[var(--accent-cyan-soft)] text-[color:var(--accent-cyan-bright)] border border-[color:var(--accent-cyan)]'
                  : 'text-[color:var(--text-muted)] hover:text-[color:var(--text-secondary)] border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {correlations.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center">
          <p className="text-sm text-[color:var(--text-tertiary)]">
            Log at least 4 nights with varied habits or bedtimes to surface reliable habit correlations.
          </p>
        </div>
      ) : visibleCorrelations.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center">
          <p className="text-sm text-[color:var(--text-muted)]">
            No {filter === 'positive' ? 'restorative boosters' : 'sleep disruptors'} detected yet in this dataset.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleCorrelations.map((item) => {
            const isSelected = activeCorrelationId === item.id;
            const isPositive = item.direction === 'positive';
            const isNegative = item.direction === 'negative';

            const deltaTextColor = isPositive
              ? 'text-[color:var(--accent-emerald)]'
              : isNegative
                ? 'text-[color:var(--accent-rose)]'
                : 'text-[color:var(--text-tertiary)]';

            const barWidthWith = Math.min(100, Math.max(10, (item.withAvgQuality / 10) * 100));
            const barWidthWithout = Math.min(
              100,
              Math.max(10, (item.withoutAvgQuality / 10) * 100)
            );

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleCorrelation(item)}
                aria-pressed={isSelected}
                className={`glass-panel-interactive rounded-2xl p-5 text-left flex flex-col justify-between gap-4 ${
                  isSelected
                    ? 'border-cyan-400/60 shadow-[0_0_28px_-8px_var(--accent-cyan-glow)]'
                    : ''
                }`}
              >
                <div className="w-full">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[color:var(--text-muted)]">
                        <span>{item.category === 'timing' ? 'Circadian Timing' : 'Pre-Sleep Factor'}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{item.sampleWith} nights</span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-[color:var(--text-primary)]">
                        {item.title}
                      </h3>
                    </div>

                    <div className={`inline-flex items-center gap-1 font-mono tabular-nums text-lg font-semibold shrink-0 ${deltaTextColor}`}>
                      {isPositive ? (
                        <TrendingUp className="w-4 h-4" aria-hidden="true" />
                      ) : isNegative ? (
                        <TrendingDown className="w-4 h-4" aria-hidden="true" />
                      ) : null}
                      <span>
                        {item.qualityDelta >= 0 ? '+' : ''}
                        {item.qualityDelta.toFixed(1)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm text-[color:var(--text-tertiary)] leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                {/* Comparison Bars */}
                <div className="w-full pt-3 border-t border-[color:var(--border-subtle)] space-y-2.5">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[color:var(--text-muted)]">With factor</span>
                      <span className="font-mono tabular-nums text-[color:var(--text-secondary)]">
                        {item.withAvgQuality.toFixed(1)}/10
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-input)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isPositive
                            ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]'
                            : isNegative
                              ? 'bg-rose-400 shadow-[0_0_10px_#fb7185]'
                              : 'bg-cyan-400'
                        }`}
                        style={{ width: `${barWidthWith}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[color:var(--text-subtle)]">Without factor</span>
                      <span className="font-mono tabular-nums text-[color:var(--text-muted)]">
                        {item.withoutAvgQuality.toFixed(1)}/10
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-input)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[color:var(--text-subtle)]"
                        style={{ width: `${barWidthWithout}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1 text-xs font-mono tabular-nums text-[color:var(--text-muted)]">
                    <span>
                      Duration{' '}
                      <strong className="font-medium text-[color:var(--text-secondary)]">
                        {item.durationDeltaMinutes >= 0 ? '+' : ''}
                        {item.durationDeltaMinutes}m
                      </strong>
                    </span>
                    <span>
                      Onset{' '}
                      <strong className="font-medium text-[color:var(--text-secondary)]">
                        {item.latencyDeltaMinutes >= 0 ? '+' : ''}
                        {item.latencyDeltaMinutes}m
                      </strong>
                    </span>
                    <span className="text-[color:var(--accent-cyan)]/90 font-sans font-medium">
                      {isSelected ? 'Highlighted' : 'Inspect'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
