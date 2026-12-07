import { SleepEntry } from '../types/sleep';

export interface ReminderSettings {
  enabled: boolean;
  /** 24h HH:MM. */
  time: string;
  /** 0 (Sun) – 6 (Sat). Empty array = every day. */
  days: number[];
}

const REMINDER_KEY = 'somnara_reminder_v1';

export const DEFAULT_REMINDER: ReminderSettings = {
  enabled: false,
  time: '22:30',
  days: [],
};

export function loadReminderSettings(): ReminderSettings {
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    if (!raw) return { ...DEFAULT_REMINDER };
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    return {
      enabled: Boolean(parsed.enabled),
      time: typeof parsed.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time) ? parsed.time : '22:30',
      days: Array.isArray(parsed.days)
        ? parsed.days.filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6).slice(0, 7)
        : [],
    };
  } catch {
    return { ...DEFAULT_REMINDER };
  }
}

export function saveReminderSettings(settings: ReminderSettings): void {
  try {
    localStorage.setItem(REMINDER_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors.
  }
}

export function supportsNotifications(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission(): NotificationPermission {
  return supportsNotifications() ? Notification.permission : 'denied';
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!supportsNotifications()) return 'denied';
  if (Notification.permission === 'default') {
    try {
      return await Notification.requestPermission();
    } catch {
      return 'denied';
    }
  }
  return Notification.permission;
}

export interface ScheduledReminder {
  /** ms until next fire. */
  nextDelayMs: number;
  /** Next fire timestamp (ISO). */
  nextFireIso: string;
}

export function nextScheduledFire(settings: ReminderSettings, now: Date = new Date()): ScheduledReminder | null {
  if (!settings.enabled || settings.days.length === 0) return null;
  const [hh, mm] = settings.time.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;

  for (let offset = 0; offset < 14; offset++) {
    const candidate = new Date(now);
    candidate.setDate(candidate.getDate() + offset);
    candidate.setHours(hh, mm, 0, 0);
    if (settings.days.includes(candidate.getDay()) && candidate.getTime() > now.getTime()) {
      return {
        nextDelayMs: candidate.getTime() - now.getTime(),
        nextFireIso: candidate.toISOString(),
      };
    }
  }
  return null;
}

export interface FiredReminderContext {
  lastLoggedIsoDate: string | null;
  hoursSinceLastLog: number | null;
}

/**
 * Picks a contextual notification body. If the user logged tonight already,
 * skip the reminder (returns null). Otherwise choose a copy variant.
 */
export function buildReminderCopy(
  settings: ReminderSettings,
  entries: SleepEntry[],
  now: Date = new Date()
): { title: string; body: string } | null {
  if (!settings.enabled) return null;
  const todayIso = now.toISOString().slice(0, 10);
  const yesterdayIso = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
  const alreadyLoggedToday = entries.some((e) => e.date === todayIso || e.date === yesterdayIso);
  if (alreadyLoggedToday) return null;

  // Compute current streak: if the user logged yesterday (but not today),
  // they're at risk of breaking it.
  const sortedDesc = entries.slice().sort((a, b) => b.date.localeCompare(a.date));
  const lastLoggedIso = sortedDesc[0]?.date ?? null;
  const streakAtRisk = lastLoggedIso === yesterdayIso;

  const recent = sortedDesc.slice(0, 5);
  const avgQuality = recent.length
    ? recent.reduce((s, e) => s + e.quality, 0) / recent.length
    : null;

  if (streakAtRisk) {
    return {
      title: 'Don\u2019t break the streak',
      body: 'You logged last night \u2014 keep the run going. Lights out now protects your streak.',
    };
  }

  if (avgQuality !== null && avgQuality < 6.5) {
    return {
      title: 'Time to wind down',
      body: `Your last ${recent.length} nights averaged ${avgQuality.toFixed(1)}/10. A cool room and a wind-down ritual could move the needle.`,
    };
  }
  return {
    title: 'Somnara · Bedtime reminder',
    body: `Lights out at ${formatTime12h(settings.time)} keeps your circadian rhythm steady.`,
  };
}

function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m.toString().padStart(2, '0')} ${suffix}`;
}

/**
 * Schedule the next reminder. Returns a cleanup function that cancels the
 * pending timeout. Safe to call multiple times — the previous schedule is
 * cancelled first.
 */
export function scheduleNextReminder(
  settings: ReminderSettings,
  entries: SleepEntry[],
  onFire: (copy: { title: string; body: string }) => void
): () => void {
  let cancelled = false;
  let timer: number | null = null;

  const arm = () => {
    if (cancelled) return;
    const fire = nextScheduledFire(settings);
    if (!fire) return;
    timer = window.setTimeout(() => {
      if (cancelled) return;
      const copy = buildReminderCopy(settings, entries);
      if (copy) onFire(copy);
      arm();
    }, Math.min(fire.nextDelayMs, 2147483647));
  };

  arm();

  return () => {
    cancelled = true;
    if (timer !== null) window.clearTimeout(timer);
  };
}

export function fireBrowserNotification(title: string, body: string): void {
  if (!supportsNotifications() || Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, {
      body,
      tag: 'somnara-bedtime',
      icon: '/icon-192.png',
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // Notification construction can fail in sandboxed contexts; ignore.
  }
}
