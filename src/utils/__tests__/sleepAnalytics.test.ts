import { describe, expect, it } from 'vitest';
import { SleepEntry } from '../../types/sleep';
import {
  bedtimeToCircadianMinutes,
  calculateDurationMinutes,
  circadianMinutesToTime24,
  computeCorrelations,
  computeWeeklySummaries,
  formatDuration,
  formatShortDate,
  getQualityTier,
  getWeekStartISO,
} from '../sleepAnalytics';
import { computeStreak } from '../streaks';
import { parseImportedCsv } from '../csvImport';
import { buildReminderCopy, nextScheduledFire } from '../reminders';

function makeEntry(overrides: Partial<SleepEntry>): SleepEntry {
  return {
    id: overrides.id ?? `e-${Math.random().toString(36).slice(2)}`,
    date: overrides.date ?? '2026-01-01',
    bedtime: overrides.bedtime ?? '22:45',
    wakeTime: overrides.wakeTime ?? '06:55',
    durationMinutes: overrides.durationMinutes ?? calculateDurationMinutes(
      overrides.bedtime ?? '22:45',
      overrides.wakeTime ?? '06:55'
    ),
    quality: overrides.quality ?? 7,
    energy: overrides.energy ?? 7,
    latencyMinutes: overrides.latencyMinutes ?? 12,
    wakeups: overrides.wakeups ?? 0,
    factors: overrides.factors ?? [],
    notes: overrides.notes ?? '',
    createdAt: overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
  };
}

describe('calculateDurationMinutes', () => {
  it('handles a normal night crossing midnight', () => {
    expect(calculateDurationMinutes('22:45', '06:55')).toBe(490);
  });

  it('rolls forward when wake is before bedtime', () => {
    expect(calculateDurationMinutes('00:30', '00:25')).toBe(1435);
  });

  it('returns 0 for malformed input', () => {
    expect(calculateDurationMinutes('bad', '06:00')).toBe(0);
  });
});

describe('formatDuration', () => {
  it('formats hours and zero-padded minutes', () => {
    expect(formatDuration(490)).toBe('8h 10m');
    expect(formatDuration(0)).toBe('0h 00m');
  });
});

describe('circadian minute helpers', () => {
  it('treats evening hours as negative offsets from midnight', () => {
    expect(bedtimeToCircadianMinutes('22:30')).toBe(-90);
    expect(bedtimeToCircadianMinutes('00:30')).toBe(30);
    expect(bedtimeToCircadianMinutes('15:00')).toBe(15 * 60);
  });

  it('round-trips negative offsets back into HH:MM', () => {
    expect(circadianMinutesToTime24(-90)).toBe('22:30');
  });
});

describe('formatShortDate', () => {
  it('renders an en-US short date', () => {
    expect(formatShortDate('2026-03-15')).toBe('Mar 15');
  });
});

describe('getQualityTier', () => {
  it('maps scores to the expected tonal tiers', () => {
    expect(getQualityTier(9).label).toBe('Peak');
    expect(getQualityTier(7.5).label).toBe('Restorative');
    expect(getQualityTier(6).label).toBe('Moderate');
    expect(getQualityTier(3).label).toBe('Fragmented');
  });
});

describe('getWeekStartISO', () => {
  it('rolls Sunday back to the prior Monday', () => {
    expect(getWeekStartISO('2026-01-04')).toBe('2025-12-29');
  });

  it('keeps Monday as the start of the week', () => {
    expect(getWeekStartISO('2026-01-05')).toBe('2026-01-05');
  });
});

describe('computeWeeklySummaries', () => {
  it('returns an empty array for an empty input', () => {
    expect(computeWeeklySummaries([])).toEqual([]);
  });

  it('groups entries by Monday-start week and attaches week-over-week deltas', () => {
    const entries: SleepEntry[] = [
      makeEntry({ id: 'a', date: '2026-01-05', quality: 7, durationMinutes: 480 }),
      makeEntry({ id: 'b', date: '2026-01-07', quality: 8, durationMinutes: 500 }),
      makeEntry({ id: 'c', date: '2026-01-12', quality: 9, durationMinutes: 510 }),
    ];

    const summaries = computeWeeklySummaries(entries);
    expect(summaries).toHaveLength(2);

    const [latest, prior] = summaries;
    expect(latest.weekKey).toBe('2026-01-12');
    expect(latest.avgQuality).toBe(9);
    expect(latest.qualityDelta).toBeCloseTo(1.5, 1);

    expect(prior.weekKey).toBe('2026-01-05');
    expect(prior.avgQuality).toBe(7.5);
    expect(prior.qualityDelta).toBeNull();
  });
});

describe('computeCorrelations', () => {
  it('returns nothing for too-few entries', () => {
    const entries = [
      makeEntry({ factors: ['cool_room'] }),
      makeEntry({ factors: ['cool_room'] }),
      makeEntry({ factors: [] }),
    ];
    expect(computeCorrelations(entries)).toEqual([]);
  });

  it('surfaces a positive correlation when cool_room nights score higher', () => {
    const entries: SleepEntry[] = [
      makeEntry({ id: '1', date: '2026-01-01', factors: ['cool_room'], quality: 9 }),
      makeEntry({ id: '2', date: '2026-01-02', factors: ['cool_room'], quality: 8.5 }),
      makeEntry({ id: '3', date: '2026-01-03', factors: [], quality: 6 }),
      makeEntry({ id: '4', date: '2026-01-04', factors: [], quality: 5.5 }),
    ];

    const insights = computeCorrelations(entries);
    const cool = insights.find((i: { id: string }) => i.id === 'factor-cool_room');
    expect(cool).toBeDefined();
    expect(cool!.direction).toBe('positive');
    expect(cool!.qualityDelta).toBeGreaterThan(2);
  });

  it('surfaces the early-bedtime timing rule', () => {
    const entries: SleepEntry[] = [
      makeEntry({ id: '1', date: '2026-01-01', bedtime: '22:30', quality: 9 }),
      makeEntry({ id: '2', date: '2026-01-02', bedtime: '22:45', quality: 8.5 }),
      makeEntry({ id: '3', date: '2026-01-03', bedtime: '23:30', quality: 6 }),
      makeEntry({ id: '4', date: '2026-01-04', bedtime: '00:15', quality: 5 }),
    ];

    const insights = computeCorrelations(entries);
    const early = insights.find((i: { id: string }) => i.id === 'timing-early-bedtime');
    expect(early).toBeDefined();
    expect(early!.sampleWith).toBe(2);
    expect(early!.sampleWithout).toBe(2);
    expect(early!.qualityDelta).toBeGreaterThan(0);
  });
});

describe('computeStreak', () => {
  it('returns 0 when there are no entries', () => {
    expect(computeStreak([])).toEqual({ current: 0, longest: 0, lastLoggedIso: null });
  });

  it('counts consecutive nights ending today', () => {
    const today = new Date('2026-03-15T12:00:00');
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const entries = [
      makeEntry({ id: 'a', date: iso(today) }),
      makeEntry({ id: 'b', date: iso(new Date('2026-03-14T12:00:00')) }),
      makeEntry({ id: 'c', date: iso(new Date('2026-03-13T12:00:00')) }),
    ];
    const streak = computeStreak(entries, today);
    expect(streak.current).toBe(3);
    expect(streak.longest).toBe(3);
  });

  it('keeps the streak alive when only yesterday is logged', () => {
    const today = new Date('2026-03-15T12:00:00');
    const entries = [
      makeEntry({ id: 'a', date: '2026-03-14' }),
      makeEntry({ id: 'b', date: '2026-03-13' }),
    ];
    expect(computeStreak(entries, today).current).toBe(2);
  });
});

describe('parseImportedCsv', () => {
  it('parses a row from a Somnara export', () => {
    const csv = [
      'Date,Bedtime,WakeTime,DurationMinutes,Quality,MorningReadiness,OnsetLatencyMinutes,Wakeups,Factors,Notes',
      '2026-01-05,22:45,06:55,490,8.2,8.0,12,0,"cool_room; wind_down","Cool room"',
    ].join('\n');
    const result = parseImportedCsv(csv);
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0].quality).toBe(8.2);
    expect(result.entries[0].factors).toEqual(['cool_room', 'wind_down']);
    expect(result.errors).toEqual([]);
  });

  it('reports per-row errors with line numbers', () => {
    const csv = [
      'Date,Bedtime,WakeTime,DurationMinutes,Quality,MorningReadiness,OnsetLatencyMinutes,Wakeups,Factors,Notes',
      'not-a-date,22:45,06:55,490,8.0,8.0,12,0,,',
      '2026-01-06,22:45,06:55,490,99,8.0,12,0,,',
    ].join('\n');
    const result = parseImportedCsv(csv);
    expect(result.entries).toHaveLength(0);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0].row).toBe(1);
    expect(result.errors[1].row).toBe(2);
  });
});

describe('nextScheduledFire', () => {
  it('returns null when reminders are disabled', () => {
    expect(
      nextScheduledFire({ enabled: false, time: '22:30', days: [1, 2, 3, 4, 5] })
    ).toBeNull();
  });

  it('finds the next matching weekday within 7 days', () => {
    const now = new Date('2026-03-15T10:00:00'); // Sunday
    const fire = nextScheduledFire({
      enabled: true,
      time: '22:30',
      days: [1, 3, 5], // Mon, Wed, Fri
    }, now);
    expect(fire).not.toBeNull();
    expect(fire!.nextDelayMs).toBeGreaterThan(0);
    const fireDate = new Date(fire!.nextFireIso);
    expect(fireDate.getDay()).toBe(1);
  });
});

describe('buildReminderCopy', () => {
  it('returns null when reminders are disabled', () => {
    expect(buildReminderCopy({ enabled: false, time: '22:30', days: [1] }, [])).toBeNull();
  });

  it('skips the reminder when the user already logged tonight', () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const entries = [makeEntry({ date: todayIso, quality: 9 })];
    const copy = buildReminderCopy({ enabled: true, time: '22:30', days: [1] }, entries);
    expect(copy).toBeNull();
  });

  it('returns a copy variant with an honest body', () => {
    const entries = [
      makeEntry({ id: '1', date: '2026-01-01', quality: 6 }),
      makeEntry({ id: '2', date: '2026-01-02', quality: 5.8 }),
    ];
    const copy = buildReminderCopy(
      { enabled: true, time: '22:30', days: [1, 2, 3, 4, 5, 6, 0] },
      entries
    );
    expect(copy).not.toBeNull();
    expect(copy!.body.length).toBeGreaterThan(0);
  });
});

describe('parseBackupJson', () => {
  it('round-trips a backup bundle', async () => {
    const { buildBackup, parseBackupJson } = await import('../backup');
    const entries = [
      makeEntry({ id: 'a', date: '2026-01-05', quality: 8 }),
      makeEntry({ id: 'b', date: '2026-01-06', quality: 7 }),
    ];
    const bundle = buildBackup(entries, '1.0.0');
    const text = JSON.stringify(bundle);
    const restored = parseBackupJson(text);
    expect(restored.errors).toEqual([]);
    expect(restored.entries).toHaveLength(2);
    expect(restored.entries[0].quality).toBe(8);
    expect(restored.entries[1].date).toBe('2026-01-06');
  });

  it('rejects unknown format versions', async () => {
    const { parseBackupJson } = await import('../backup');
    const text = JSON.stringify({ format: 'wrong', entries: [] });
    const result = parseBackupJson(text);
    expect(result.entries).toEqual([]);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe('theme tokens', () => {
  it('exposes a complete set of light + dark variables', () => {
    // We can't import a DOM, but we can at least confirm that the CSS file
    // contains both variants of every required semantic token. This is a
    // smoke test against accidental theme drift in future edits.
    const fs = require('fs');
    const path = require('path');
    const cssPath = path.resolve(__dirname, '../../index.css');
    const css = fs.readFileSync(cssPath, 'utf-8');
    const tokens = [
      '--bg-base',
      '--bg-elevated',
      '--bg-input',
      '--text-primary',
      '--text-secondary',
      '--text-muted',
      '--accent-cyan',
      '--accent-emerald',
      '--accent-rose',
      '--accent-amber',
      '--accent-indigo',
      '--border-subtle',
      '--hover-soft',
      '--hover-medium',
      '--hover-strong',
    ];
    for (const t of tokens) {
      const lightCount = (css.match(new RegExp(`${t}:`, 'g')) ?? []).length;
      // We expect at least 2 declarations per token (one in :root, one in .dark)
      expect(lightCount).toBeGreaterThanOrEqual(2);
    }
  });
});
