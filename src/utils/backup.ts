import { SleepEntry } from '../types/sleep';
import { calculateDurationMinutes } from './sleepAnalytics';

export const BACKUP_FORMAT = 'somnara-backup-v1';

export interface BackupBundle {
  format: typeof BACKUP_FORMAT;
  exportedAt: string;
  appVersion: string;
  entries: SleepEntry[];
}

export function buildBackup(entries: SleepEntry[], appVersion: string): BackupBundle {
  return {
    format: BACKUP_FORMAT,
    exportedAt: new Date().toISOString(),
    appVersion,
    entries: entries
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export function downloadJsonBackup(entries: SleepEntry[], appVersion: string): void {
  const bundle = buildBackup(entries, appVersion);
  const json = JSON.stringify(bundle, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `somnara-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface RestoreResult {
  entries: SleepEntry[];
  errors: { row: number; reason: string }[];
}

export function parseBackupJson(text: string): RestoreResult {
  const result: RestoreResult = { entries: [], errors: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    result.errors.push({
      row: 0,
      reason: `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    });
    return result;
  }
  if (!parsed || typeof parsed !== 'object') {
    result.errors.push({ row: 0, reason: 'Backup must be a JSON object.' });
    return result;
  }
  const bundle = parsed as Partial<BackupBundle>;
  if (bundle.format !== BACKUP_FORMAT) {
    result.errors.push({
      row: 0,
      reason: `Unsupported backup format "${String(bundle.format)}" (expected "${BACKUP_FORMAT}").`,
    });
    return result;
  }
  if (!Array.isArray(bundle.entries)) {
    result.errors.push({ row: 0, reason: 'Backup is missing the entries array.' });
    return result;
  }

  bundle.entries.forEach((raw, index) => {
    const entry = sanitizeBackupEntry(raw, index);
    if (typeof entry === 'string') {
      result.errors.push({ row: index, reason: entry });
    } else {
      result.entries.push(entry);
    }
  });
  return result;
}

function sanitizeBackupEntry(raw: unknown, index: number): SleepEntry | string {
  if (!raw || typeof raw !== 'object') return 'entry is not an object';
  const e = raw as Partial<SleepEntry>;
  if (typeof e.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return 'invalid date';
  if (typeof e.bedtime !== 'string' || !/^\d{2}:\d{2}$/.test(e.bedtime)) return 'invalid bedtime';
  if (typeof e.wakeTime !== 'string' || !/^\d{2}:\d{2}$/.test(e.wakeTime)) return 'invalid wakeTime';
  const durationMinutes = Number(e.durationMinutes) || calculateDurationMinutes(e.bedtime, e.wakeTime);
  const quality = Number(e.quality);
  const energy = Number(e.energy);
  if (!Number.isFinite(quality) || quality < 1 || quality > 10) return 'quality out of range';
  if (!Number.isFinite(energy) || energy < 1 || energy > 10) return 'energy out of range';
  return {
    id: typeof e.id === 'string' ? e.id : `restore-${e.date}-${index}`,
    date: e.date,
    bedtime: e.bedtime,
    wakeTime: e.wakeTime,
    durationMinutes,
    quality: Number(quality.toFixed(1)),
    energy: Number(energy.toFixed(1)),
    latencyMinutes: Math.max(0, Math.round(Number(e.latencyMinutes) || 0)),
    wakeups: Math.max(0, Math.round(Number(e.wakeups) || 0)),
    factors: Array.isArray(e.factors) ? e.factors.filter((f): f is SleepEntry['factors'][number] => typeof f === 'string') : [],
    notes: typeof e.notes === 'string' ? e.notes.slice(0, 1000) : '',
    createdAt: typeof e.createdAt === 'string' ? e.createdAt : new Date().toISOString(),
  };
}
