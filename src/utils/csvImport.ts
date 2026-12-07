import { SleepEntry, SleepFactorId } from '../types/sleep';
import { calculateDurationMinutes } from './sleepAnalytics';

export interface ImportResult {
  entries: SleepEntry[];
  errors: { row: number; reason: string }[];
}

/**
 * Parse a CSV string produced by Somnara's export. Header is fixed and the
 * field order matches the export at src/App.tsx handleExportCsv. Returns a
 * list of clean SleepEntry objects plus per-row error reports.
 */
export function parseImportedCsv(csv: string): ImportResult {
  const result: ImportResult = { entries: [], errors: [] };
  const rows = parseCsvRows(csv);
  if (rows.length < 2) {
    result.errors.push({ row: 0, reason: 'CSV has no data rows.' });
    return result;
  }

  const header = rows[0].map((c) => c.toLowerCase());
  const required = ['date', 'bedtime', 'waketime', 'durationminutes', 'quality'];
  const missing = required.filter((c) => !header.includes(c));
  if (missing.length > 0) {
    result.errors.push({ row: 0, reason: `Missing columns: ${missing.join(', ')}` });
    return result;
  }

  const idx = (name: string) => header.indexOf(name);
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (row.every((c) => c.trim() === '')) continue;
    const date = row[idx('date')];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      result.errors.push({ row: r, reason: `Invalid date "${date}"` });
      continue;
    }
    const bedtime = row[idx('bedtime')];
    const wakeTime = row[idx('waketime')];
    if (!/^\d{2}:\d{2}$/.test(bedtime) || !/^\d{2}:\d{2}$/.test(wakeTime)) {
      result.errors.push({ row: r, reason: 'Bedtime/WakeTime must be HH:MM' });
      continue;
    }
    const quality = Number(row[idx('quality')]);
    const energy = idx('morningreadiness') >= 0 ? Number(row[idx('morningreadiness')]) : quality;
    const latency = idx('onsetlatencyminutes') >= 0 ? Number(row[idx('onsetlatencyminutes')]) : 0;
    const wakeups = idx('wakeups') >= 0 ? Number(row[idx('wakeups')]) : 0;
    const notes = idx('notes') >= 0 ? row[idx('notes')] : '';
    const factorsRaw = idx('factors') >= 0 ? row[idx('factors')] : '';

    if (!Number.isFinite(quality) || quality < 1 || quality > 10) {
      result.errors.push({ row: r, reason: `Quality "${quality}" out of range 1–10` });
      continue;
    }
    if (!Number.isFinite(energy) || energy < 1 || energy > 10) {
      result.errors.push({ row: r, reason: `Morning readiness "${energy}" out of range 1–10` });
      continue;
    }

    const factors = factorsRaw
      .split(/[;|]/)
      .map((s) => s.trim())
      .filter((s) => /^[a-z_]+$/.test(s)) as SleepFactorId[];

    const durationMinutes = Number(row[idx('durationminutes')]) || calculateDurationMinutes(bedtime, wakeTime);

    result.entries.push({
      id: `import-${date}-${r}`,
      date,
      bedtime,
      wakeTime,
      durationMinutes,
      quality: Number(quality.toFixed(1)),
      energy: Number(energy.toFixed(1)),
      latencyMinutes: Math.max(0, Math.round(latency)),
      wakeups: Math.max(0, Math.round(wakeups)),
      factors,
      notes: notes.slice(0, 1000),
      createdAt: new Date().toISOString(),
    });
  }
  return result;
}

/**
 * Lightweight CSV parser supporting quoted fields with embedded commas and
 * doubled quotes (RFC 4180-ish). Sufficient for export/import round-trips.
 */
function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (inQuotes) {
      if (c === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
      continue;
    }
    if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((v) => v.length > 0)) rows.push(row);
  }
  return rows;
}
