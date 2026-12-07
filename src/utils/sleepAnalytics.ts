import {
  CorrelationInsight,
  SLEEP_FACTORS,
  SleepEntry,
  SleepFactorId,
  WeeklySummary,
} from '../types/sleep';

export function calculateDurationMinutes(bedtime: string, wakeTime: string): number {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  if ([bh, bm, wh, wm].some((n) => Number.isNaN(n))) return 0;
  const bedMins = bh * 60 + bm;
  const wakeMins = wh * 60 + wm;
  let diff = wakeMins - bedMins;
  if (diff <= 0) {
    diff += 24 * 60;
  }
  return diff;
}

export function formatDuration(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m.toString().padStart(2, '0')} ${suffix}`;
}

export function bedtimeToCircadianMinutes(bedtime: string): number {
  const [h, m] = bedtime.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  const total = h * 60 + m;
  // Treat evening hours (>= 16:00) as relative to midnight (e.g. 22:30 => -90, 00:30 => +30)
  return total >= 16 * 60 ? total - 24 * 60 : total;
}

export function circadianMinutesToTime24(offsetMins: number): string {
  let mins = Math.round(offsetMins);
  if (mins < 0) mins += 24 * 60;
  mins = ((mins % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatWeekdayShort(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { weekday: 'short' });
}

export function getQualityTier(quality: number): {
  label: string;
  tone: 'emerald' | 'cyan' | 'amber' | 'rose';
} {
  if (quality >= 8.5) return { label: 'Peak', tone: 'emerald' };
  if (quality >= 7) return { label: 'Restorative', tone: 'cyan' };
  if (quality >= 5) return { label: 'Moderate', tone: 'amber' };
  return { label: 'Fragmented', tone: 'rose' };
}

export function getWeekStartISO(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const day = dt.getDay(); // 0 = Sun, 1 = Mon...
  const diffToMon = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMon);
  const wy = dt.getFullYear();
  const wm = (dt.getMonth() + 1).toString().padStart(2, '0');
  const wd = dt.getDate().toString().padStart(2, '0');
  return `${wy}-${wm}-${wd}`;
}

function addDaysISO(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const wy = dt.getFullYear();
  const wm = (dt.getMonth() + 1).toString().padStart(2, '0');
  const wd = dt.getDate().toString().padStart(2, '0');
  return `${wy}-${wm}-${wd}`;
}

export function getFactorLabel(id: SleepFactorId): string {
  return SLEEP_FACTORS.find((f) => f.id === id)?.shortLabel ?? id;
}

export function computeWeeklySummaries(entries: SleepEntry[]): WeeklySummary[] {
  if (entries.length === 0) return [];

  const grouped = new Map<string, SleepEntry[]>();
  for (const entry of entries) {
    const wk = getWeekStartISO(entry.date);
    const arr = grouped.get(wk) ?? [];
    arr.push(entry);
    grouped.set(wk, arr);
  }

  // Sort week keys ascending first to calculate deltas against previous week
  const sortedKeys = Array.from(grouped.keys()).sort((a, b) => a.localeCompare(b));

  const summariesAsc: WeeklySummary[] = sortedKeys.map((weekKey, idx) => {
    const weekEntries = (grouped.get(weekKey) ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const count = weekEntries.length;

    const avgQuality =
      weekEntries.reduce((acc, e) => acc + e.quality, 0) / count;
    const avgDurationMinutes =
      weekEntries.reduce((acc, e) => acc + e.durationMinutes, 0) / count;
    const avgEnergy =
      weekEntries.reduce((acc, e) => acc + e.energy, 0) / count;
    const avgLatencyMinutes =
      weekEntries.reduce((acc, e) => acc + e.latencyMinutes, 0) / count;
    const avgWakeups =
      weekEntries.reduce((acc, e) => acc + e.wakeups, 0) / count;

    const bedtimeOffsets = weekEntries.map((e) => bedtimeToCircadianMinutes(e.bedtime));
    const meanBedtimeOffset =
      bedtimeOffsets.reduce((acc, v) => acc + v, 0) / count;
    const variance =
      bedtimeOffsets.reduce((acc, v) => acc + (v - meanBedtimeOffset) ** 2, 0) / count;
    const bedtimeSpreadMinutes = Math.round(Math.sqrt(variance));
    const avgBedtimeFormatted = formatTime12h(circadianMinutesToTime24(meanBedtimeOffset));

    const optimalNightsCount = weekEntries.filter((e) => e.quality >= 8).length;

    const sortedByQuality = weekEntries.slice().sort((a, b) => b.quality - a.quality);
    const bestNight = sortedByQuality[0];
    const lowestNight = sortedByQuality[sortedByQuality.length - 1];

    const weekEnd = addDaysISO(weekKey, 6);
    const rangeText = `${formatShortDate(weekKey)} – ${formatShortDate(weekEnd)}`;

    // Synthesize weekly patterns from actual week entries
    const patternInsights: string[] = [];

    // 1. Weekday vs Weekend pattern
    const weekendNights = weekEntries.filter((e) => {
      const [y, m, d] = e.date.split('-').map(Number);
      const day = new Date(y, m - 1, d).getDay();
      return day === 0 || day === 6;
    });
    const weekdayNights = weekEntries.filter((e) => {
      const [y, m, d] = e.date.split('-').map(Number);
      const day = new Date(y, m - 1, d).getDay();
      return day !== 0 && day !== 6;
    });

    if (weekendNights.length > 0 && weekdayNights.length > 0) {
      const wkndAvg =
        weekendNights.reduce((s, e) => s + e.quality, 0) / weekendNights.length;
      const wkdyAvg =
        weekdayNights.reduce((s, e) => s + e.quality, 0) / weekdayNights.length;
      const diff = wkndAvg - wkdyAvg;
      if (Math.abs(diff) >= 0.4) {
        patternInsights.push(
          diff > 0
            ? `Weekend quality averaged ${wkndAvg.toFixed(1)}/10 vs ${wkdyAvg.toFixed(1)}/10 on weekdays (+${diff.toFixed(1)} pts).`
            : `Weekday sleep outperformed weekends by ${Math.abs(diff).toFixed(1)} pts (${wkdyAvg.toFixed(1)} vs ${wkndAvg.toFixed(1)}).`
        );
      }
    }

    // 2. Strongest single factor inside this week
    let bestFactorNote: { absDelta: number; text: string } | null = null;
    for (const meta of SLEEP_FACTORS) {
      const withF = weekEntries.filter((e) => e.factors.includes(meta.id));
      const withoutF = weekEntries.filter((e) => !e.factors.includes(meta.id));
      if (withF.length >= 1 && withoutF.length >= 1) {
        const wAvg = withF.reduce((s, e) => s + e.quality, 0) / withF.length;
        const woAvg = withoutF.reduce((s, e) => s + e.quality, 0) / withoutF.length;
        const delta = wAvg - woAvg;
        if (!bestFactorNote || Math.abs(delta) > bestFactorNote.absDelta) {
          bestFactorNote = {
            absDelta: Math.abs(delta),
            text:
              delta >= 0
                ? `${meta.shortLabel} appeared on ${withF.length} night${withF.length > 1 ? 's' : ''}, lifting average quality by +${delta.toFixed(1)} pts.`
                : `${meta.shortLabel} appeared on ${withF.length} night${withF.length > 1 ? 's' : ''}, coinciding with a ${delta.toFixed(1)} pt dip in quality.`,
          };
        }
      }
    }
    if (bestFactorNote && bestFactorNote.absDelta >= 0.3) {
      patternInsights.push(bestFactorNote.text);
    }

    // 3. Bedtime timing consistency insight
    if (count >= 3) {
      if (bedtimeSpreadMinutes <= 25) {
        patternInsights.push(
          `Circadian timing stayed tightly anchored around ${avgBedtimeFormatted} (±${bedtimeSpreadMinutes}m variance).`
        );
      } else {
        patternInsights.push(
          `Bedtime drifted by ±${bedtimeSpreadMinutes}m around ${avgBedtimeFormatted}, widening sleep-onset variability.`
        );
      }
    }

    if (patternInsights.length === 0) {
      patternInsights.push(
        `Logged ${count} night${count > 1 ? 's' : ''} averaging ${avgQuality.toFixed(1)}/10 quality and ${formatDuration(avgDurationMinutes)} duration.`
      );
    }

    return {
      weekKey,
      label: idx === sortedKeys.length - 1 ? 'Latest Logged Week' : `Week of ${formatShortDate(weekKey)}`,
      rangeText,
      entries: weekEntries,
      entriesCount: count,
      avgQuality,
      qualityDelta: null,
      avgDurationMinutes,
      durationDeltaMinutes: null,
      avgEnergy,
      avgLatencyMinutes,
      avgWakeups,
      bedtimeSpreadMinutes,
      avgBedtimeFormatted,
      optimalNightsCount,
      bestNight,
      lowestNight,
      patternInsights,
    };
  });

  // Attach week-over-week deltas
  for (let i = 1; i < summariesAsc.length; i++) {
    const prev = summariesAsc[i - 1];
    const curr = summariesAsc[i];
    curr.qualityDelta = Number((curr.avgQuality - prev.avgQuality).toFixed(2));
    curr.durationDeltaMinutes = Math.round(curr.avgDurationMinutes - prev.avgDurationMinutes);
  }

  return summariesAsc.reverse();
}

export function computeCorrelations(entries: SleepEntry[]): CorrelationInsight[] {
  if (entries.length < 4) return [];

  const insights: CorrelationInsight[] = [];

  // 1. Pre-sleep habit correlations
  for (const factor of SLEEP_FACTORS) {
    const withGroup = entries.filter((e) => e.factors.includes(factor.id));
    const withoutGroup = entries.filter((e) => !e.factors.includes(factor.id));

    if (withGroup.length < 2 || withoutGroup.length < 2) continue;

    const withAvgQuality =
      withGroup.reduce((s, e) => s + e.quality, 0) / withGroup.length;
    const withoutAvgQuality =
      withoutGroup.reduce((s, e) => s + e.quality, 0) / withoutGroup.length;
    const qualityDelta = withAvgQuality - withoutAvgQuality;

    const withAvgDuration =
      withGroup.reduce((s, e) => s + e.durationMinutes, 0) / withGroup.length;
    const withoutAvgDuration =
      withoutGroup.reduce((s, e) => s + e.durationMinutes, 0) / withoutGroup.length;
    const durationDeltaMinutes = Math.round(withAvgDuration - withoutAvgDuration);

    const withAvgLatency =
      withGroup.reduce((s, e) => s + e.latencyMinutes, 0) / withGroup.length;
    const withoutAvgLatency =
      withoutGroup.reduce((s, e) => s + e.latencyMinutes, 0) / withoutGroup.length;
    const latencyDeltaMinutes = Math.round(withAvgLatency - withoutAvgLatency);

    const absDelta = Math.abs(qualityDelta);
    const direction: CorrelationInsight['direction'] =
      qualityDelta >= 0.25 ? 'positive' : qualityDelta <= -0.25 ? 'negative' : 'neutral';
    const strength: CorrelationInsight['strength'] =
      absDelta >= 1.2 ? 'strong' : absDelta >= 0.55 ? 'moderate' : 'subtle';

    const summary =
      direction === 'positive'
        ? `Nights with ${factor.shortLabel.toLowerCase()} averaged ${withAvgQuality.toFixed(1)}/10 vs ${withoutAvgQuality.toFixed(1)}/10 without (${withGroup.length} nights).`
        : direction === 'negative'
          ? `Nights with ${factor.shortLabel.toLowerCase()} dropped to ${withAvgQuality.toFixed(1)}/10 vs ${withoutAvgQuality.toFixed(1)}/10 without (${withGroup.length} nights).`
          : `Minimal quality shift (${qualityDelta >= 0 ? '+' : ''}${qualityDelta.toFixed(1)} pts) across ${withGroup.length} nights with ${factor.shortLabel.toLowerCase()}.`;

    insights.push({
      id: `factor-${factor.id}`,
      title: factor.label,
      category: 'habit',
      filterFactorId: factor.id,
      sampleWith: withGroup.length,
      sampleWithout: withoutGroup.length,
      withAvgQuality,
      withoutAvgQuality,
      qualityDelta,
      durationDeltaMinutes,
      latencyDeltaMinutes,
      direction,
      strength,
      summary,
    });
  }

  // 2. Circadian timing correlation: Bedtime <= 23:00 (-60 mins from midnight)
  const earlyGroup = entries.filter((e) => bedtimeToCircadianMinutes(e.bedtime) <= -60);
  const lateGroup = entries.filter((e) => bedtimeToCircadianMinutes(e.bedtime) > -60);
  if (earlyGroup.length >= 2 && lateGroup.length >= 2) {
    const withAvgQuality = earlyGroup.reduce((s, e) => s + e.quality, 0) / earlyGroup.length;
    const withoutAvgQuality = lateGroup.reduce((s, e) => s + e.quality, 0) / lateGroup.length;
    const qualityDelta = withAvgQuality - withoutAvgQuality;
    const durationDeltaMinutes = Math.round(
      earlyGroup.reduce((s, e) => s + e.durationMinutes, 0) / earlyGroup.length -
        lateGroup.reduce((s, e) => s + e.durationMinutes, 0) / lateGroup.length
    );
    const latencyDeltaMinutes = Math.round(
      earlyGroup.reduce((s, e) => s + e.latencyMinutes, 0) / earlyGroup.length -
        lateGroup.reduce((s, e) => s + e.latencyMinutes, 0) / lateGroup.length
    );
    const absDelta = Math.abs(qualityDelta);
    insights.push({
      id: 'timing-early-bedtime',
      title: 'Lights Out Before 11:00 PM',
      category: 'timing',
      filterTimingRule: 'early_bedtime',
      sampleWith: earlyGroup.length,
      sampleWithout: lateGroup.length,
      withAvgQuality,
      withoutAvgQuality,
      qualityDelta,
      durationDeltaMinutes,
      latencyDeltaMinutes,
      direction: qualityDelta >= 0.25 ? 'positive' : qualityDelta <= -0.25 ? 'negative' : 'neutral',
      strength: absDelta >= 1.2 ? 'strong' : absDelta >= 0.55 ? 'moderate' : 'subtle',
      summary: `Falling asleep by 11:00 PM yielded ${withAvgQuality.toFixed(1)}/10 quality vs ${withoutAvgQuality.toFixed(1)}/10 on later nights.`,
    });
  }

  // 3. Duration Sweet Spot (>= 7h 15m / 435m)
  const longGroup = entries.filter((e) => e.durationMinutes >= 435);
  const shortGroup = entries.filter((e) => e.durationMinutes < 435);
  if (longGroup.length >= 2 && shortGroup.length >= 2) {
    const withAvgQuality = longGroup.reduce((s, e) => s + e.quality, 0) / longGroup.length;
    const withoutAvgQuality = shortGroup.reduce((s, e) => s + e.quality, 0) / shortGroup.length;
    const qualityDelta = withAvgQuality - withoutAvgQuality;
    const durationDeltaMinutes = Math.round(
      longGroup.reduce((s, e) => s + e.durationMinutes, 0) / longGroup.length -
        shortGroup.reduce((s, e) => s + e.durationMinutes, 0) / shortGroup.length
    );
    const latencyDeltaMinutes = Math.round(
      longGroup.reduce((s, e) => s + e.latencyMinutes, 0) / longGroup.length -
        shortGroup.reduce((s, e) => s + e.latencyMinutes, 0) / shortGroup.length
    );
    const absDelta = Math.abs(qualityDelta);
    insights.push({
      id: 'timing-target-duration',
      title: '7h 15m+ Sleep Window',
      category: 'timing',
      filterTimingRule: 'target_duration',
      sampleWith: longGroup.length,
      sampleWithout: shortGroup.length,
      withAvgQuality,
      withoutAvgQuality,
      qualityDelta,
      durationDeltaMinutes,
      latencyDeltaMinutes,
      direction: qualityDelta >= 0.25 ? 'positive' : qualityDelta <= -0.25 ? 'negative' : 'neutral',
      strength: absDelta >= 1.2 ? 'strong' : absDelta >= 0.55 ? 'moderate' : 'subtle',
      summary: `Nights exceeding 7h 15m scored ${withAvgQuality.toFixed(1)}/10 on average vs ${withoutAvgQuality.toFixed(1)}/10 on shorter nights.`,
    });
  }

  return insights.sort((a, b) => Math.abs(b.qualityDelta) - Math.abs(a.qualityDelta));
}
