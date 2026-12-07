import React, { useEffect, useState } from 'react';
import { Check, Moon, RotateCcw, Sun, X } from 'lucide-react';
import { SLEEP_FACTORS, SleepEntry, SleepFactorId } from '../types/sleep';
import {
  calculateDurationMinutes,
  formatDuration,
  formatShortDate,
  getQualityTier,
} from '../utils/sleepAnalytics';

interface NightlyEntryFormProps {
  editingEntry: SleepEntry | null;
  existingDates: string[];
  onSave: (entryData: Omit<SleepEntry, 'id' | 'createdAt'>, existingId?: string) => void;
  onCancelEdit: () => void;
}

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const d = now.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const NightlyEntryForm: React.FC<NightlyEntryFormProps> = ({
  editingEntry,
  existingDates,
  onSave,
  onCancelEdit,
}) => {
  const [date, setDate] = useState<string>(getTodayISO());
  const [bedtime, setBedtime] = useState<string>('22:45');
  const [wakeTime, setWakeTime] = useState<string>('06:55');
  const [quality, setQuality] = useState<number>(8.0);
  const [energy, setEnergy] = useState<number>(8.0);
  const [latencyMinutes, setLatencyMinutes] = useState<number>(12);
  const [wakeups, setWakeups] = useState<number>(0);
  const [factors, setFactors] = useState<SleepFactorId[]>(['cool_room', 'wind_down']);
  const [notes, setNotes] = useState<string>('');
  const [justSaved, setJustSaved] = useState<boolean>(false);

  useEffect(() => {
    if (editingEntry) {
      setDate(editingEntry.date);
      setBedtime(editingEntry.bedtime);
      setWakeTime(editingEntry.wakeTime);
      setQuality(editingEntry.quality);
      setEnergy(editingEntry.energy);
      setLatencyMinutes(editingEntry.latencyMinutes);
      setWakeups(editingEntry.wakeups);
      setFactors(editingEntry.factors);
      setNotes(editingEntry.notes);
    }
  }, [editingEntry]);

  const durationMinutes = calculateDurationMinutes(bedtime, wakeTime);
  const qualityTier = getQualityTier(quality);
  const isOverwritingDate = !editingEntry && existingDates.includes(date);

  const toggleFactor = (id: SleepFactorId) => {
    setFactors((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetDefaults = () => {
    setDate(getTodayISO());
    setBedtime('22:45');
    setWakeTime('06:55');
    setQuality(8.0);
    setEnergy(8.0);
    setLatencyMinutes(12);
    setWakeups(0);
    setFactors(['cool_room', 'wind_down']);
    setNotes('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(
      {
        date,
        bedtime,
        wakeTime,
        durationMinutes,
        quality: Number(quality.toFixed(1)),
        energy: Number(energy.toFixed(1)),
        latencyMinutes: Math.max(0, Math.round(latencyMinutes)),
        wakeups: Math.max(0, Math.round(wakeups)),
        factors,
        notes: notes.trim(),
      },
      editingEntry?.id
    );
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2200);
    if (!editingEntry) {
      setNotes('');
    }
  };

  const qualityAccentClass =
    qualityTier.tone === 'emerald'
      ? 'text-emerald-300'
      : qualityTier.tone === 'cyan'
        ? 'text-cyan-300'
        : qualityTier.tone === 'amber'
          ? 'text-amber-300'
          : 'text-rose-300';

  return (
    <section
      id="entry-form"
      aria-labelledby="entry-form-heading"
      className="glass-panel rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div>
            <h2
              id="entry-form-heading"
              className="text-xl font-semibold tracking-tight text-white"
            >
              {editingEntry ? `Edit Entry · ${formatShortDate(editingEntry.date)}` : 'Nightly Sleep Entry'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Record timing, subjective depth, and evening habits to update pattern metrics.
            </p>
          </div>
          {editingEntry ? (
            <button
              type="button"
              onClick={() => {
                onCancelEdit();
                resetDefaults();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={resetDefaults}
              title="Reset form defaults"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Date + Computed Duration Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-400 mb-1.5">
                Wake Date
              </span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950/60 border border-white/10 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
              />
            </label>

            <label className="block">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mb-1.5">
                <Moon className="w-3.5 h-3.5 text-indigo-300" aria-hidden="true" />
                Lights Out
              </span>
              <input
                type="time"
                required
                value={bedtime}
                onChange={(e) => setBedtime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950/60 border border-white/10 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
              />
            </label>

            <label className="block">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mb-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                Wake Time
              </span>
              <input
                type="time"
                required
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-950/60 border border-white/10 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-white/[0.06] text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <span>Calculated Window</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-sm font-semibold text-cyan-300">
                {formatDuration(durationMinutes)}
              </span>
            </div>
            {isOverwritingDate && (
              <span className="text-amber-300/90 font-medium">
                Entry exists for {formatShortDate(date)} — saving will update it
              </span>
            )}
          </div>

          {/* Quality & Morning Readiness Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label htmlFor="sleep-quality-range" className="text-xs font-medium text-slate-300">
                  Sleep Quality
                </label>
                <div className="flex items-baseline gap-2">
                  <span className={`text-xs font-medium ${qualityAccentClass}`}>
                    {qualityTier.label}
                  </span>
                  <span className="font-mono tabular-nums text-base font-semibold text-white">
                    {quality.toFixed(1)}
                    <span className="text-xs text-slate-500">/10</span>
                  </span>
                </div>
              </div>
              <input
                id="sleep-quality-range"
                type="range"
                min={1}
                max={10}
                step={0.1}
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="neon-slider w-full h-6"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label htmlFor="morning-energy-range" className="text-xs font-medium text-slate-300">
                  Morning Readiness
                </label>
                <span className="font-mono tabular-nums text-base font-semibold text-indigo-200">
                  {energy.toFixed(1)}
                  <span className="text-xs text-slate-500">/10</span>
                </span>
              </div>
              <input
                id="morning-energy-range"
                type="range"
                min={1}
                max={10}
                step={0.1}
                value={energy}
                onChange={(e) => setEnergy(parseFloat(e.target.value))}
                className="neon-slider w-full h-6"
              />
            </div>
          </div>

          {/* Sleep Latency & Interruptions */}
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-400 mb-1.5">
                Onset Latency (min)
              </span>
              <input
                type="number"
                min={0}
                max={180}
                value={latencyMinutes}
                onChange={(e) => setLatencyMinutes(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-slate-950/60 border border-white/10 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
              />
            </label>

            <div>
              <span className="block text-xs font-medium text-slate-400 mb-1.5">
                Night Wakeups
              </span>
              <div className="grid grid-cols-4 gap-1.5 h-10 p-1 rounded-xl bg-slate-950/60 border border-white/10">
                {[0, 1, 2, 3].map((count) => {
                  const active = wakeups === count || (count === 3 && wakeups >= 3);
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setWakeups(count)}
                      className={`rounded-lg text-xs font-mono tabular-nums font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                      }`}
                    >
                      {count === 3 ? '3+' : count}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pre-Sleep Habit Factors */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-300">
                Pre-Sleep Habits & Environment
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {factors.length} selected
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SLEEP_FACTORS.map((factor) => {
                const selected = factors.includes(factor.id);
                const isPositive = factor.polarityHint === 'restorative';
                return (
                  <button
                    key={factor.id}
                    type="button"
                    onClick={() => toggleFactor(factor.id)}
                    aria-pressed={selected}
                    title={factor.description}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs font-medium border transition-all whitespace-nowrap ${
                      selected
                        ? isPositive
                          ? 'bg-emerald-400/12 border-emerald-400/45 text-emerald-200 shadow-[0_0_16px_-6px_rgba(52,211,153,0.45)]'
                          : 'bg-rose-400/12 border-rose-400/45 text-rose-200 shadow-[0_0_16px_-6px_rgba(251,113,133,0.4)]'
                        : 'bg-white/[0.025] border-white/[0.07] text-slate-400 hover:text-slate-200 hover:border-white/15'
                    }`}
                  >
                    <span className="truncate">{factor.shortLabel}</span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        selected
                          ? isPositive
                            ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                            : 'bg-rose-400 shadow-[0_0_8px_#fb7185]'
                          : 'bg-slate-700'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Journal Reflection */}
          <label className="block">
            <span className="block text-xs font-medium text-slate-400 mb-1.5">
              Night Notes & Context
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Room temperature, dreams, late meals, or how you felt on waking..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20 resize-none"
            />
          </label>

          <div className="pt-1 flex items-center justify-between gap-3">
            <button
              type="submit"
              className="neon-cta w-full h-11 px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {justSaved ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Saved to Journal
                </>
              ) : editingEntry ? (
                'Update Nightly Log'
              ) : (
                'Log Nightly Sleep'
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
