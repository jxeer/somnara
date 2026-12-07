import React, { useMemo, useRef, useState } from 'react';
import { Archive, Download, FileJson, Pencil, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import { CorrelationInsight, SleepEntry } from '../types/sleep';
import {
  bedtimeToCircadianMinutes,
  formatDuration,
  formatShortDate,
  formatTime12h,
  formatWeekdayShort,
  getFactorLabel,
  getQualityTier,
} from '../utils/sleepAnalytics';

type TierFilter = 'all' | 'optimal' | 'moderate' | 'low';

interface SleepLogTableProps {
  entries: SleepEntry[];
  activeCorrelation: CorrelationInsight | null;
  onClearCorrelation: () => void;
  onEdit: (entry: SleepEntry) => void;
  onDelete: (id: string) => void;
  onExportCsv: () => void;
  onResetSampleData: () => void;
  onClearAll: () => void;
  onImportCsv?: (file: File) => void;
  onExportBackup?: () => void;
  onImportBackup?: (file: File) => void;
}

export const SleepLogTable: React.FC<SleepLogTableProps> = ({
  entries,
  activeCorrelation,
  onClearCorrelation,
  onEdit,
  onDelete,
  onExportCsv,
  onResetSampleData,
  onClearAll,
  onImportCsv,
  onExportBackup,
  onImportBackup,
}) => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (tierFilter === 'optimal' && entry.quality < 8) return false;
      if (tierFilter === 'moderate' && (entry.quality < 5 || entry.quality >= 8)) return false;
      if (tierFilter === 'low' && entry.quality >= 5) return false;

      if (activeCorrelation) {
        if (
          activeCorrelation.filterFactorId &&
          !entry.factors.includes(activeCorrelation.filterFactorId)
        ) {
          return false;
        }
        if (
          activeCorrelation.filterTimingRule === 'early_bedtime' &&
          bedtimeToCircadianMinutes(entry.bedtime) > -60
        ) {
          return false;
        }
        if (
          activeCorrelation.filterTimingRule === 'target_duration' &&
          entry.durationMinutes < 435
        ) {
          return false;
        }
      }

      if (!q) return true;
      const factorText = entry.factors.map(getFactorLabel).join(' ').toLowerCase();
      return (
        entry.date.includes(q) ||
        formatShortDate(entry.date).toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q) ||
        factorText.includes(q)
      );
    });
  }, [entries, search, tierFilter, activeCorrelation]);

  return (
    <section
      id="journal"
      aria-labelledby="journal-heading"
      className="glass-panel rounded-2xl p-6 sm:p-7"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-cyan-300 font-medium">Sleep Archive</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {filteredEntries.length} of {entries.length} entries shown
            </span>
            {activeCorrelation && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-indigo-200">Filtered by: {activeCorrelation.title}</span>
                <button
                  type="button"
                  onClick={onClearCorrelation}
                  className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 whitespace-nowrap"
                >
                  Clear
                </button>
              </>
            )}
          </div>
          <h2 id="journal-heading" className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-white">
            Nightly Sleep Log
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onImportCsv && (
            <>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                Import CSV
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportCsv(file);
                  e.target.value = '';
                }}
                className="hidden"
                aria-hidden="true"
              />
            </>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
            Export CSV
          </button>

          {onExportBackup && (
            <>
              <button
                type="button"
                onClick={onExportBackup}
                disabled={entries.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
              >
                <FileJson className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                Backup
              </button>
              {onImportBackup && (
                <>
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Archive className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    Restore
                  </button>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onImportBackup(file);
                      e.target.value = '';
                    }}
                    className="hidden"
                    aria-hidden="true"
                  />
                </>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onResetSampleData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restore Sample Data
          </button>

          {entries.length > 0 && (
            confirmClear ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-100 bg-rose-500/30 hover:bg-rose-500/45 border border-rose-400/50 transition-colors whitespace-nowrap shrink-0"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-2 rounded-xl text-xs text-slate-400 hover:text-slate-200 whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-rose-300/90 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 transition-colors whitespace-nowrap shrink-0"
              >
                Clear All
              </button>
            )
          )}
        </div>
      </div>

      {/* Search + Quality Tier Filter Bar */}
      <div className="mt-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, date, or habits..."
            aria-label="Search sleep log entries"
            className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-slate-950/60 border border-white/10 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter entries by sleep quality tier"
          className="inline-flex items-center p-1 rounded-xl bg-slate-950/70 border border-white/[0.08] self-start md:self-auto"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'optimal', label: 'Optimal 8+' },
              { id: 'moderate', label: 'Moderate 5–7.9' },
              { id: 'low', label: 'Low <5' },
            ] as { id: TierFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tierFilter === tab.id}
              onClick={() => setTierFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tierFilter === tab.id
                  ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table (desktop) + Cards (mobile) */}
      {filteredEntries.length === 0 ? (
        <div className="py-14 text-center">
          <p className="text-sm text-slate-400">
            {entries.length === 0
              ? 'Your sleep journal is empty. Use the Nightly Sleep Entry form above to log your first night.'
              : 'No logged nights match your current search or filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="mt-5 hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 px-4">Window</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4 text-right">Quality</th>
                  <th className="py-3 px-4 text-right">Onset / Wakeups</th>
                  <th className="py-3 px-4">Factors & Notes</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filteredEntries.map((entry) => {
                  const tier = getQualityTier(entry.quality);
                  const tierTextColor =
                    tier.tone === 'emerald'
                      ? 'text-emerald-300'
                      : tier.tone === 'cyan'
                        ? 'text-cyan-300'
                        : tier.tone === 'amber'
                          ? 'text-amber-300'
                          : 'text-rose-300';

                  return (
                    <tr
                      key={entry.id}
                      className="group hover:bg-white/[0.03] transition-colors align-top"
                    >
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <div className="font-medium text-slate-100">
                          {formatShortDate(entry.date)}
                        </div>
                        <div className="text-xs text-slate-500">
                          {formatWeekdayShort(entry.date)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-mono tabular-nums text-xs text-slate-300">
                        {formatTime12h(entry.bedtime)} → {formatTime12h(entry.wakeTime)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums font-medium text-slate-200">
                        {formatDuration(entry.durationMinutes)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className={`font-mono tabular-nums font-semibold ${tierTextColor}`}>
                          {entry.quality.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-500 ml-1.5">{tier.label}</span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums text-xs text-slate-300">
                        {entry.latencyMinutes}m · {entry.wakeups}x
                      </td>

                      <td className="py-3.5 px-4 max-w-sm">
                        {entry.factors.length > 0 && (
                          <div className="text-xs text-cyan-200/85">
                            {entry.factors.map(getFactorLabel).join(' · ')}
                          </div>
                        )}
                        {entry.notes ? (
                          <p className="mt-0.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            {entry.notes}
                          </p>
                        ) : (
                          <span className="text-xs text-slate-600">No notes</span>
                        )}
                      </td>

                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(entry)}
                            aria-label={`Edit sleep entry for ${entry.date}`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-white/[0.07] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(entry.id)}
                            aria-label={`Delete sleep entry for ${entry.date}`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="mt-5 md:hidden space-y-3">
            {filteredEntries.map((entry) => {
              const tier = getQualityTier(entry.quality);
              const tierTextColor =
                tier.tone === 'emerald'
                  ? 'text-emerald-300'
                  : tier.tone === 'cyan'
                    ? 'text-cyan-300'
                    : tier.tone === 'amber'
                      ? 'text-amber-300'
                      : 'text-rose-300';
              return (
                <li
                  key={entry.id}
                  className="rounded-xl border border-white/[0.07] bg-slate-950/40 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium text-slate-100">
                        {formatShortDate(entry.date)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatWeekdayShort(entry.date)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-mono tabular-nums text-lg font-semibold ${tierTextColor}`}>
                        {entry.quality.toFixed(1)}
                      </div>
                      <div className="text-[11px] text-slate-500">{tier.label}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                    <div className="rounded-lg bg-slate-950/60 border border-white/[0.06] px-2.5 py-2">
                      <div className="text-[10px] uppercase tracking-wide text-slate-500">Window</div>
                      <div className="text-slate-200 mt-0.5">
                        {formatTime12h(entry.bedtime)} → {formatTime12h(entry.wakeTime)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 border border-white/[0.06] px-2.5 py-2">
                      <div className="text-[10px] uppercase tracking-wide text-slate-500">Duration</div>
                      <div className="text-slate-200 mt-0.5">{formatDuration(entry.durationMinutes)}</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/60 border border-white/[0.06] px-2.5 py-2">
                      <div className="text-[10px] uppercase tracking-wide text-slate-500">Onset · Wakeups</div>
                      <div className="text-slate-200 mt-0.5">
                        {entry.latencyMinutes}m · {entry.wakeups}x
                      </div>
                    </div>
                  </div>

                  {entry.factors.length > 0 && (
                    <div className="text-xs text-cyan-200/85">
                      {entry.factors.map(getFactorLabel).join(' · ')}
                    </div>
                  )}
                  {entry.notes && (
                    <p className="text-xs text-slate-400 leading-relaxed">{entry.notes}</p>
                  )}

                  <div className="flex items-center justify-end gap-1 pt-1 border-t border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => onEdit(entry)}
                      aria-label={`Edit sleep entry for ${entry.date}`}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-cyan-200 hover:bg-white/[0.07] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(entry.id)}
                      aria-label={`Delete sleep entry for ${entry.date}`}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
};
