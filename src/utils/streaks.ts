import { SleepEntry } from '../types/sleep';

export interface StreakInfo {
  current: number;
  longest: number;
  /** ISO date of the most recent logged night (if any). */
  lastLoggedIso: string | null;
}

/**
 * Compute the user's current and longest consecutive-night streaks.
 * A "night" counts if there's an entry on `date` (wake date). The streak
 * ends as soon as a calendar day is missed.
 */
export function computeStreak(entries: SleepEntry[], today: Date = new Date()): StreakInfo {
  if (entries.length === 0) return { current: 0, longest: 0, lastLoggedIso: null };

  const isoDates = new Set(entries.map((e) => e.date));
  const sortedDesc = entries.slice().sort((a, b) => b.date.localeCompare(a.date));
  const lastLoggedIso = sortedDesc[0].date;

  const todayIso = isoDate(today);
  const yesterdayIso = isoDate(addDays(today, -1));

  // Current streak: must include today or yesterday to be "active".
  let cursor = new Date(today);
  if (!isoDates.has(todayIso) && isoDates.has(yesterdayIso)) {
    cursor = addDays(today, -1);
  } else if (!isoDates.has(todayIso) && !isoDates.has(yesterdayIso)) {
    return { current: 0, longest: longestRun(isoDates), lastLoggedIso };
  }

  let current = 0;
  while (isoDates.has(isoDate(cursor))) {
    current++;
    cursor = addDays(cursor, -1);
  }

  return {
    current,
    longest: Math.max(current, longestRun(isoDates)),
    lastLoggedIso,
  };
}

function longestRun(isoDates: Set<string>): number {
  if (isoDates.size === 0) return 0;
  const sorted = Array.from(isoDates).sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + 'T12:00:00');
    const next = new Date(sorted[i] + 'T12:00:00');
    const diff = Math.round((next.getTime() - prev.getTime()) / 86400000);
    if (diff === 1) {
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }
  return longest;
}

function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}
