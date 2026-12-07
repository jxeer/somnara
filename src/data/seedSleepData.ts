import { SleepEntry, SleepFactorId } from '../types/sleep';
import { calculateDurationMinutes } from '../utils/sleepAnalytics';

interface RawSeedNight {
  daysAgo: number;
  bedtime: string;
  wakeTime: string;
  quality: number;
  energy: number;
  latencyMinutes: number;
  wakeups: number;
  factors: SleepFactorId[];
  notes: string;
}

const RAW_SEED_NIGHTS: RawSeedNight[] = [
  {
    daysAgo: 20,
    bedtime: '23:15',
    wakeTime: '06:45',
    quality: 6.8,
    energy: 6.5,
    latencyMinutes: 22,
    wakeups: 1,
    factors: ['screens', 'high_stress'],
    notes: 'Wrapped sprint planning late; mind stayed busy for 20 minutes.',
  },
  {
    daysAgo: 19,
    bedtime: '22:40',
    wakeTime: '06:50',
    quality: 8.2,
    energy: 8.0,
    latencyMinutes: 11,
    wakeups: 0,
    factors: ['cool_room', 'exercise', 'wind_down'],
    notes: 'Evening run at 5 PM and 25 minutes of fiction before lights out.',
  },
  {
    daysAgo: 18,
    bedtime: '23:55',
    wakeTime: '06:40',
    quality: 5.4,
    energy: 5.0,
    latencyMinutes: 34,
    wakeups: 2,
    factors: ['caffeine', 'screens'],
    notes: 'Double espresso at 3:30 PM delayed sleep onset noticeably.',
  },
  {
    daysAgo: 17,
    bedtime: '22:50',
    wakeTime: '06:55',
    quality: 7.9,
    energy: 7.8,
    latencyMinutes: 14,
    wakeups: 0,
    factors: ['cool_room', 'wind_down'],
    notes: 'Thermostat dropped to 65°F; woke up right before the alarm.',
  },
  {
    daysAgo: 16,
    bedtime: '23:30',
    wakeTime: '07:05',
    quality: 6.2,
    energy: 6.0,
    latencyMinutes: 18,
    wakeups: 2,
    factors: ['alcohol', 'late_meal'],
    notes: 'Late ramen and two drinks out with friends; restless second half.',
  },
  {
    daysAgo: 15,
    bedtime: '22:35',
    wakeTime: '07:20',
    quality: 8.9,
    energy: 8.7,
    latencyMinutes: 9,
    wakeups: 0,
    factors: ['cool_room', 'exercise', 'wind_down'],
    notes: 'Deep uninterrupted rest; vivid morning recall and zero grogginess.',
  },
  {
    daysAgo: 14,
    bedtime: '23:05',
    wakeTime: '07:35',
    quality: 8.3,
    energy: 8.2,
    latencyMinutes: 12,
    wakeups: 1,
    factors: ['cool_room', 'wind_down'],
    notes: 'Sunday recovery night with herbal tea and phone parked in hallway.',
  },
  {
    daysAgo: 13,
    bedtime: '23:45',
    wakeTime: '06:45',
    quality: 5.9,
    energy: 5.6,
    latencyMinutes: 29,
    wakeups: 2,
    factors: ['caffeine', 'high_stress', 'screens'],
    notes: 'Late matcha and inbox triage until 11:20 PM.',
  },
  {
    daysAgo: 12,
    bedtime: '22:45',
    wakeTime: '06:50',
    quality: 8.0,
    energy: 7.9,
    latencyMinutes: 13,
    wakeups: 0,
    factors: ['exercise', 'cool_room'],
    notes: 'Strength session at noon; cooled bedroom 30m ahead of bedtime.',
  },
  {
    daysAgo: 11,
    bedtime: '22:55',
    wakeTime: '06:55',
    quality: 7.7,
    energy: 7.5,
    latencyMinutes: 15,
    wakeups: 1,
    factors: ['wind_down', 'cool_room'],
    notes: 'Quick 3 AM wake-up, fell right back asleep within a few minutes.',
  },
  {
    daysAgo: 10,
    bedtime: '00:15',
    wakeTime: '06:50',
    quality: 5.1,
    energy: 4.8,
    latencyMinutes: 31,
    wakeups: 3,
    factors: ['caffeine', 'screens', 'late_meal'],
    notes: 'Late dinner + cold brew after lunch; short fragmented cycle.',
  },
  {
    daysAgo: 9,
    bedtime: '22:30',
    wakeTime: '06:55',
    quality: 8.6,
    energy: 8.5,
    latencyMinutes: 10,
    wakeups: 0,
    factors: ['cool_room', 'wind_down', 'exercise'],
    notes: 'Zero screens after 9:45 PM. Cleanest morning focus of the week.',
  },
  {
    daysAgo: 8,
    bedtime: '23:20',
    wakeTime: '07:45',
    quality: 7.1,
    energy: 6.9,
    latencyMinutes: 16,
    wakeups: 2,
    factors: ['alcohol', 'cool_room'],
    notes: 'One glass of wine at dinner; mild 4 AM awakening despite cool room.',
  },
  {
    daysAgo: 7,
    bedtime: '22:45',
    wakeTime: '07:30',
    quality: 8.8,
    energy: 8.6,
    latencyMinutes: 9,
    wakeups: 0,
    factors: ['cool_room', 'wind_down', 'exercise'],
    notes: 'Long afternoon hike + magnesium and stretching before sleep.',
  },
  {
    daysAgo: 6,
    bedtime: '22:50',
    wakeTime: '06:50',
    quality: 8.1,
    energy: 8.0,
    latencyMinutes: 12,
    wakeups: 0,
    factors: ['cool_room', 'wind_down'],
    notes: 'Steady Monday onset; woke refreshed with minimal inertia.',
  },
  {
    daysAgo: 5,
    bedtime: '23:35',
    wakeTime: '06:45',
    quality: 6.3,
    energy: 6.1,
    latencyMinutes: 25,
    wakeups: 1,
    factors: ['screens', 'high_stress'],
    notes: 'Watched design reviews on laptop in bed; slower wind-down.',
  },
  {
    daysAgo: 4,
    bedtime: '22:30',
    wakeTime: '06:55',
    quality: 9.1,
    energy: 9.0,
    latencyMinutes: 8,
    wakeups: 0,
    factors: ['cool_room', 'exercise', 'wind_down'],
    notes: 'Best night in three weeks. Early dinner, cool air, 10m breathwork.',
  },
  {
    daysAgo: 3,
    bedtime: '23:50',
    wakeTime: '06:40',
    quality: 5.6,
    energy: 5.3,
    latencyMinutes: 36,
    wakeups: 2,
    factors: ['caffeine', 'screens', 'late_meal'],
    notes: 'Afternoon iced coffee + late takeout pushed latency past 35 mins.',
  },
  {
    daysAgo: 2,
    bedtime: '22:40',
    wakeTime: '07:00',
    quality: 8.5,
    energy: 8.4,
    latencyMinutes: 11,
    wakeups: 0,
    factors: ['cool_room', 'wind_down'],
    notes: 'Rebounded quickly after cutting caffeine before 1 PM.',
  },
  {
    daysAgo: 1,
    bedtime: '23:10',
    wakeTime: '07:40',
    quality: 7.4,
    energy: 7.2,
    latencyMinutes: 14,
    wakeups: 1,
    factors: ['alcohol', 'cool_room', 'wind_down'],
    notes: 'Cocktail at 8 PM slightly muted deep sleep despite 8.5h in bed.',
  },
  {
    daysAgo: 0,
    bedtime: '22:35',
    wakeTime: '07:05',
    quality: 8.9,
    energy: 8.8,
    latencyMinutes: 9,
    wakeups: 0,
    factors: ['cool_room', 'exercise', 'wind_down'],
    notes: 'Crisp room, morning sunlight yesterday, effortless wake-up.',
  },
];

function formatOffsetDate(daysAgo: number): string {
  const dt = new Date();
  dt.setHours(12, 0, 0, 0);
  dt.setDate(dt.getDate() - daysAgo);
  const y = dt.getFullYear();
  const m = (dt.getMonth() + 1).toString().padStart(2, '0');
  const d = dt.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSeedSleepEntries(): SleepEntry[] {
  return RAW_SEED_NIGHTS.map((raw, index) => {
    const date = formatOffsetDate(raw.daysAgo);
    return {
      id: `seed-${index + 1}`,
      date,
      bedtime: raw.bedtime,
      wakeTime: raw.wakeTime,
      durationMinutes: calculateDurationMinutes(raw.bedtime, raw.wakeTime),
      quality: raw.quality,
      energy: raw.energy,
      latencyMinutes: raw.latencyMinutes,
      wakeups: raw.wakeups,
      factors: raw.factors,
      notes: raw.notes,
      createdAt: new Date(Date.now() - raw.daysAgo * 86400000).toISOString(),
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
}
