export type SleepFactorId =
  | 'caffeine'
  | 'screens'
  | 'alcohol'
  | 'late_meal'
  | 'exercise'
  | 'cool_room'
  | 'wind_down'
  | 'high_stress';

export interface SleepFactorMeta {
  id: SleepFactorId;
  label: string;
  shortLabel: string;
  description: string;
  polarityHint: 'restorative' | 'disruptor';
}

export const SLEEP_FACTORS: SleepFactorMeta[] = [
  {
    id: 'cool_room',
    label: 'Cool Bedroom (<67°F)',
    shortLabel: 'Cool Room',
    description: 'Thermoregulated sleeping environment below 67°F / 19°C',
    polarityHint: 'restorative',
  },
  {
    id: 'wind_down',
    label: 'Wind-Down Ritual',
    shortLabel: 'Wind-Down',
    description: '20+ minutes of reading, breathwork, or dim lighting before bed',
    polarityHint: 'restorative',
  },
  {
    id: 'exercise',
    label: 'Daytime Exercise',
    shortLabel: 'Exercise',
    description: 'Moderate or vigorous movement completed at least 3h before bed',
    polarityHint: 'restorative',
  },
  {
    id: 'caffeine',
    label: 'Late Caffeine',
    shortLabel: 'Late Caffeine',
    description: 'Coffee, espresso, or tea consumed after 2:00 PM',
    polarityHint: 'disruptor',
  },
  {
    id: 'screens',
    label: 'Screens Before Bed',
    shortLabel: 'Late Screens',
    description: 'Phone, laptop, or TV usage within 45 minutes of sleep',
    polarityHint: 'disruptor',
  },
  {
    id: 'late_meal',
    label: 'Late Heavy Meal',
    shortLabel: 'Late Meal',
    description: 'Full meal within 2 hours of bedtime',
    polarityHint: 'disruptor',
  },
  {
    id: 'alcohol',
    label: 'Evening Alcohol',
    shortLabel: 'Alcohol',
    description: 'One or more alcoholic drinks during the evening',
    polarityHint: 'disruptor',
  },
  {
    id: 'high_stress',
    label: 'High Stress Day',
    shortLabel: 'High Stress',
    description: 'Elevated cognitive load or work stress into the evening',
    polarityHint: 'disruptor',
  },
];

export interface SleepEntry {
  id: string;
  date: string; // YYYY-MM-DD (morning wake-up date)
  bedtime: string; // HH:MM (24h)
  wakeTime: string; // HH:MM (24h)
  durationMinutes: number;
  quality: number; // 1 - 10
  energy: number; // 1 - 10 morning readiness
  latencyMinutes: number; // minutes to fall asleep
  wakeups: number; // 0 - 10
  factors: SleepFactorId[];
  notes: string;
  createdAt: string;
}

export interface WeeklySummary {
  weekKey: string; // Monday YYYY-MM-DD
  label: string;
  rangeText: string;
  entries: SleepEntry[];
  entriesCount: number;
  avgQuality: number;
  qualityDelta: number | null;
  avgDurationMinutes: number;
  durationDeltaMinutes: number | null;
  avgEnergy: number;
  avgLatencyMinutes: number;
  avgWakeups: number;
  bedtimeSpreadMinutes: number;
  avgBedtimeFormatted: string;
  optimalNightsCount: number;
  bestNight: SleepEntry;
  lowestNight: SleepEntry;
  patternInsights: string[];
}

export interface CorrelationInsight {
  id: string;
  title: string;
  category: 'habit' | 'timing';
  filterFactorId?: SleepFactorId;
  filterTimingRule?: 'early_bedtime' | 'target_duration';
  sampleWith: number;
  sampleWithout: number;
  withAvgQuality: number;
  withoutAvgQuality: number;
  qualityDelta: number;
  durationDeltaMinutes: number;
  latencyDeltaMinutes: number;
  direction: 'positive' | 'negative' | 'neutral';
  strength: 'strong' | 'moderate' | 'subtle';
  summary: string;
}
