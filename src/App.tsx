import { useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { Flame, LogOut, Moon, Settings, Sun, UserCheck } from 'lucide-react';
import { CalendarHeatmap } from './components/CalendarHeatmap';
import { CorrelationHighlights } from './components/CorrelationHighlights';
import { LandingPage } from './components/LandingPage';
import { NightlyEntryForm } from './components/NightlyEntryForm';
import { OnboardingOverlay, markOnboardingComplete, shouldShowOnboarding } from './components/OnboardingOverlay';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { SettingsPanel } from './components/SettingsPanel';
import { SleepLogTable } from './components/SleepLogTable';
import { SleepTrendChart } from './components/SleepTrendChart';
import { SomnaraLogo } from './components/SomnaraLogo';
import { WeeklySummarySection } from './components/WeeklySummarySection';
import { ThemeToggle } from './components/ThemeToggle';
import { useTheme } from './lib/theme';
import { createSeedSleepEntries } from './data/seedSleepData';
import { auth, googleProvider } from './lib/firebase';
import {
  UserProfile,
  clearAllUserEntries,
  deleteUserSleepEntry,
  ensureUserProfile,
  saveUserSleepEntry,
  seedSampleEntriesForUser,
  subscribeUserSleepEntries,
  updateExistingSleepEntryById,
} from './services/sleepFirestore';
import { CorrelationInsight, SleepEntry } from './types/sleep';
import {
  computeCorrelations,
  computeWeeklySummaries,
  formatDuration,
} from './utils/sleepAnalytics';
import { fireBrowserNotification, loadReminderSettings, scheduleNextReminder } from './utils/reminders';
import { computeStreak } from './utils/streaks';
import { downloadJsonBackup, parseBackupJson } from './utils/backup';

const DEMO_STORAGE_KEY = 'somnara_sleep_entries_v1';

// App version is mirrored from package.json at build time. Surfaced in the
// portal footer; useful for support and diagnostics.
const APP_VERSION = '1.1.0';

type SurfaceView = 'landing' | 'portal';

function loadDemoEntries(): SleepEntry[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SleepEntry[];
      if (Array.isArray(parsed)) {
        return parsed.sort((a, b) => b.date.localeCompare(a.date));
      }
    }
  } catch {
    // Fallback to seeded journal entries if localStorage is unavailable
  }
  return createSeedSleepEntries();
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [surfaceView, setSurfaceView] = useState<SurfaceView>('landing');
  const [demoEntries, setDemoEntries] = useState<SleepEntry[]>(loadDemoEntries);
  const [cloudEntries, setCloudEntries] = useState<SleepEntry[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [editingEntry, setEditingEntry] = useState<SleepEntry | null>(null);
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number>(0);
  const [activeCorrelation, setActiveCorrelation] = useState<CorrelationInsight | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Persist local demo entries when in demo mode
  useEffect(() => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoEntries));
    } catch {
      // Ignore storage errors
    }
  }, [demoEntries]);

  // Handle PWA shortcut deep-links (e.g. ?action=log, ?view=weekly).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const view = params.get('view');
    if (action === 'log' || view === 'weekly') {
      setSurfaceView('portal');
    }
    if (action === 'log') {
      // Wait one tick so the portal mounts before scrolling.
      requestAnimationFrame(() => {
        document.getElementById('entry-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else if (view === 'weekly') {
      requestAnimationFrame(() => {
        document.getElementById('weekly-summary')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, []);

  // Listen for Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setSurfaceView('portal');
        setCloudLoading(true);
        setCloudError(null);
        try {
          const nextProfile = await ensureUserProfile(nextUser);
          setProfile(nextProfile);
          if (shouldShowOnboarding()) {
            setShowOnboarding(true);
          }
        } catch (err) {
          setCloudError(err instanceof Error ? err.message : 'Could not initialize user profile.');
        }
      } else {
        setCloudEntries([]);
        setProfile(null);
        setCloudLoading(false);
      }
    });
    return unsub;
  }, []);

  // Subscribe to user's private Firestore entries when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    setCloudLoading(true);
    const unsub = subscribeUserSleepEntries(
      user.uid,
      (list) => {
        setCloudEntries(list);
        setCloudLoading(false);
        setCloudError(null);
      },
      (err) => {
        setCloudLoading(false);
        setCloudError(err.message);
      }
    );
    return unsub;
  }, [authReady, user]);

  const isAuthenticated = Boolean(user);
  const entries = isAuthenticated ? cloudEntries : demoEntries;

  const weeklySummaries = useMemo(() => computeWeeklySummaries(entries), [entries]);
  const correlations = useMemo(() => computeCorrelations(entries), [entries]);

  useEffect(() => {
    if (selectedWeekIndex >= weeklySummaries.length && weeklySummaries.length > 0) {
      setSelectedWeekIndex(0);
    }
  }, [weeklySummaries.length, selectedWeekIndex]);

  useEffect(() => {
    if (
      activeCorrelation &&
      !correlations.some((c) => c.id === activeCorrelation.id)
    ) {
      setActiveCorrelation(null);
    }
  }, [correlations, activeCorrelation]);

  // Arm bedtime reminder schedule whenever the entry list or settings change.
  useEffect(() => {
    const settings = loadReminderSettings();
    if (!settings.enabled) return;
    return scheduleNextReminder(settings, entries, (copy) => {
      fireBrowserNotification(copy.title, copy.body);
    });
  }, [entries]);

  const overallStats = useMemo(() => {
    if (entries.length === 0) {
      return {
        count: 0,
        avgQuality: 0,
        avgDurationMinutes: 0,
        currentStreak: 0,
        longestStreak: 0,
      };
    }
    const avgQuality =
      entries.reduce((sum, e) => sum + e.quality, 0) / entries.length;
    const avgDurationMinutes =
      entries.reduce((sum, e) => sum + e.durationMinutes, 0) / entries.length;
    const streak = computeStreak(entries);
    return {
      count: entries.length,
      avgQuality,
      avgDurationMinutes,
      currentStreak: streak.current,
      longestStreak: streak.longest,
    };
  }, [entries]);

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportCsvFile = async (file: File) => {
    const text = await file.text();
    const { parseImportedCsv } = await import('./utils/csvImport');
    const result = parseImportedCsv(text);
    let saved = 0;
    for (const entry of result.entries) {
      await handleSaveEntry({
        date: entry.date,
        bedtime: entry.bedtime,
        wakeTime: entry.wakeTime,
        durationMinutes: entry.durationMinutes,
        quality: entry.quality,
        energy: entry.energy,
        latencyMinutes: entry.latencyMinutes,
        wakeups: entry.wakeups,
        factors: entry.factors,
        notes: entry.notes,
      });
      saved++;
    }
    if (saved > 0) setSelectedWeekIndex(0);
    window.alert(
      `Imported ${saved} entr${saved === 1 ? 'y' : 'ies'}.` +
        (result.errors.length > 0
          ? ` ${result.errors.length} row${result.errors.length === 1 ? '' : 's'} skipped.`
          : '')
    );
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        await ensureUserProfile(cred.user);
        setSurfaceView('portal');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setAuthError(msg.includes('popup-closed') ? 'Sign-in window closed before completion.' : msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setEditingEntry(null);
    setActiveCorrelation(null);
    await signOut(auth);
    setSurfaceView('landing');
  };

  const handleProfileUpdated = (next: UserProfile) => {
    setProfile(next);
  };

  const scrollToEntryForm = () => {
    const el = document.getElementById('entry-form');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSaveEntry = async (
    entryData: Omit<SleepEntry, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (user) {
      const existingByDate = !existingId
        ? cloudEntries.find((item) => item.date === entryData.date)
        : undefined;

      if (existingId) {
        await updateExistingSleepEntryById(user.uid, existingId, entryData);
      } else if (existingByDate) {
        await updateExistingSleepEntryById(user.uid, existingByDate.id, entryData);
      } else {
        await saveUserSleepEntry(user.uid, entryData);
      }
    } else {
      setDemoEntries((prev) => {
        let next: SleepEntry[];
        if (existingId) {
          next = prev.map((item) =>
            item.id === existingId ? { ...item, ...entryData } : item
          );
        } else {
          const sameDateIndex = prev.findIndex((item) => item.date === entryData.date);
          if (sameDateIndex !== -1) {
            next = prev.map((item, idx) =>
              idx === sameDateIndex ? { ...item, ...entryData } : item
            );
          } else {
            const created: SleepEntry = {
              ...entryData,
              id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              createdAt: new Date().toISOString(),
            };
            next = [created, ...prev];
          }
        }
        return next.sort((a, b) => b.date.localeCompare(a.date));
      });
    }
    setEditingEntry(null);
    setSelectedWeekIndex(0);
  };

  const handleEditEntry = (entry: SleepEntry) => {
    setEditingEntry(entry);
    scrollToEntryForm();
  };

  const handleDeleteEntry = async (id: string) => {
    if (user) {
      await deleteUserSleepEntry(user.uid, id);
    } else {
      setDemoEntries((prev) => prev.filter((item) => item.id !== id));
    }
    if (editingEntry?.id === id) {
      setEditingEntry(null);
    }
  };

  const handleToggleCorrelation = (insight: CorrelationInsight) => {
    setActiveCorrelation((prev) => (prev?.id === insight.id ? null : insight));
  };

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Bedtime',
      'WakeTime',
      'DurationMinutes',
      'Quality',
      'MorningReadiness',
      'OnsetLatencyMinutes',
      'Wakeups',
      'Factors',
      'Notes',
    ];
    const rows = entries.map((e) => [
      e.date,
      e.bedtime,
      e.wakeTime,
      String(e.durationMinutes),
      e.quality.toFixed(1),
      e.energy.toFixed(1),
      String(e.latencyMinutes),
      String(e.wakeups),
      `"${e.factors.join('; ')}"`,
      `"${e.notes.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `somnara-sleep-journal-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleResetSampleData = async () => {
    if (user) {
      await seedSampleEntriesForUser(user.uid);
    } else {
      setDemoEntries(createSeedSleepEntries());
    }
    setEditingEntry(null);
    setActiveCorrelation(null);
    setSelectedWeekIndex(0);
  };

  const handleExportBackup = () => {
    downloadJsonBackup(entries, APP_VERSION);
  };

  const handleImportBackup = async (file: File) => {
    const text = await file.text();
    const result = parseBackupJson(text);
    let saved = 0;
    for (const entry of result.entries) {
      await handleSaveEntry({
        date: entry.date,
        bedtime: entry.bedtime,
        wakeTime: entry.wakeTime,
        durationMinutes: entry.durationMinutes,
        quality: entry.quality,
        energy: entry.energy,
        latencyMinutes: entry.latencyMinutes,
        wakeups: entry.wakeups,
        factors: entry.factors,
        notes: entry.notes,
      });
      saved++;
    }
    if (saved > 0) setSelectedWeekIndex(0);
    window.alert(
      `Restored ${saved} entr${saved === 1 ? 'y' : 'ies'}.` +
        (result.errors.length > 0
          ? ` ${result.errors.length} row${result.errors.length === 1 ? '' : 's'} skipped.`
          : '')
    );
  };

  const handleClearAll = async () => {
    if (user) {
      await clearAllUserEntries(
        user.uid,
        cloudEntries.map((e) => e.id)
      );
    } else {
      setDemoEntries([]);
    }
    setEditingEntry(null);
    setActiveCorrelation(null);
    setSelectedWeekIndex(0);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen ambient-mesh flex items-center justify-center p-6">
        <div className="glass-panel rounded-2xl px-7 py-5 flex items-center gap-3">
          <SomnaraLogo size="sm" />
          <span className="text-sm text-[color:var(--text-muted)]">Initializing workspace...</span>
        </div>
      </div>
    );
  }

  if (surfaceView === 'landing') {
    return (
      <LandingPage
        onSignIn={user ? () => setSurfaceView('portal') : handleSignIn}
        onEnterDemo={() => setSurfaceView('portal')}
        authBusy={authBusy}
        authError={authError}
      />
    );
  }

  return (
    <div className="min-h-screen ambient-mesh text-[color:var(--text-primary)] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[color:var(--accent-cyan)] focus:text-[color:var(--neon-cta-text)] focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Top Bar — Clean 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-[color:var(--border-subtle)] bg-[#060914]/75 backdrop-blur-xl">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setSurfaceView('landing')}
            title="View Somnara landing page"
            className="shrink-0 text-left"
          >
            <SomnaraLogo size="md" />
          </button>

          <nav
            aria-label="Portal navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[color:var(--text-muted)]"
          >
            <a
              href="#weekly-summary"
              className="hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              Weekly
            </a>
            <a
              href="#trends"
              className="hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              Trends
            </a>
            <a
              href="#correlations"
              className="hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              Correlations
            </a>
            <a
              href="#journal"
              className="hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap shrink-0"
            >
              Journal
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            {user && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
                title="Settings"
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-[var(--hover-soft)] border border-[var(--border-default)] text-[color:var(--text-tertiary)] hover:bg-[var(--hover-medium)] hover:text-[color:var(--text-primary)] transition-colors"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingEntry(null);
                scrollToEntryForm();
              }}
              className="neon-cta px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Log Sleep
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
        {/* Portal Account & Session Toolbar (keeps Top Bar strictly 3-zone) */}
        <div className="glass-panel rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 text-[color:var(--text-tertiary)]">
            <UserCheck
              className={`w-4 h-4 ${user ? 'text-[color:var(--accent-emerald)]' : 'text-[color:var(--accent-cyan)]'}`}
              aria-hidden="true"
            />
            {user ? (
              <>
                <span className="font-medium text-[color:var(--text-primary)]">
                  {user.displayName || user.email}
                </span>
                <span aria-hidden="true" className="text-[color:var(--text-faint)]">·</span>
                <span className="text-[color:var(--text-muted)]">{user.email}</span>
                <span aria-hidden="true" className="text-[color:var(--text-faint)]">·</span>
                <span className="text-[color:var(--accent-emerald)] font-medium">Cloud Synced</span>
              </>
            ) : (
              <>
                <span className="font-medium text-[color:var(--text-primary)]">Demo Portal</span>
                <span aria-hidden="true" className="text-[color:var(--text-faint)]">·</span>
                <span className="text-[color:var(--text-muted)]">
                  Saved locally in browser. Sign in with Google to create a cloud account.
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSurfaceView('landing')}
              className="text-[color:var(--text-muted)] hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap"
            >
              Landing Page
            </button>
            <span aria-hidden="true" className="text-[color:var(--text-divider)]">·</span>
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 text-[color:var(--text-tertiary)] hover:text-[color:var(--accent-rose)] transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignIn}
                className="font-semibold text-[color:var(--accent-cyan)] hover:text-[color:var(--accent-cyan-bright)] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {authBusy ? 'Signing In...' : 'Create Account / Sign In'}
              </button>
            )}
          </div>
        </div>

        {(authError || cloudError) && (
          <div role="alert" className="glass-panel rounded-xl px-5 py-3 text-sm text-[color:var(--accent-rose)] border-rose-400/30">
            {authError || cloudError}
          </div>
        )}

        {/* Hero Headline & Quiet Inline Summary */}
        <section className="flex flex-col gap-4">
          <PwaInstallBanner />
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1
              className="font-display font-semibold tracking-tight text-[color:var(--text-primary)] leading-[1.12]"
              style={{
                fontSize: 'clamp(2rem, 3.6vw, 3.1rem)',
                textWrap: 'balance',
              }}
            >
              {user ? 'Your Sleep Quality Portal' : 'Decode your nights, sharpen your mornings.'}
            </h1>
            <p className="mt-3 text-base text-[color:var(--text-muted)] leading-relaxed max-w-xl">
              Track sleep architecture, surface weekly circadian patterns, and isolate the evening habits driving your restorative rest.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[color:var(--text-muted)] pb-1">
            <span>
              <strong className="font-mono tabular-nums font-semibold text-[color:var(--text-primary)]">
                {cloudLoading ? '...' : overallStats.count}
              </strong>{' '}
              nights logged
            </span>
            <span aria-hidden="true" className="text-[color:var(--text-divider)]">·</span>
            <span>
              <strong className="font-mono tabular-nums font-semibold text-[color:var(--accent-cyan)]">
                {overallStats.count > 0 ? overallStats.avgQuality.toFixed(1) : '—'}
              </strong>{' '}
              avg quality
            </span>
            <span aria-hidden="true" className="text-[color:var(--text-divider)]">·</span>
            <span>
              <strong className="font-mono tabular-nums font-semibold text-[color:var(--accent-indigo)]">
                {overallStats.count > 0 ? formatDuration(overallStats.avgDurationMinutes) : '—'}
              </strong>{' '}
              avg duration
            </span>
            {overallStats.currentStreak > 0 && (
              <>
                <span aria-hidden="true" className="text-[color:var(--text-divider)]">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Flame
                    className="w-3.5 h-3.5 text-[color:var(--accent-amber)]"
                    aria-hidden="true"
                  />
                  <strong className="font-mono tabular-nums font-semibold text-[color:var(--accent-amber)]">
                    {overallStats.currentStreak}
                  </strong>{' '}
                  night{overallStats.currentStreak === 1 ? '' : 's'} streak
                  <span className="text-[color:var(--text-subtle)] text-xs ml-1">
                    (best {overallStats.longestStreak})
                  </span>
                </span>
              </>
            )}
          </div>
          </div>
        </section>

        {/* Cloud Empty State Quick Prompt when authenticated with 0 entries */}
        {user && !cloudLoading && entries.length === 0 && (
          <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[color:var(--text-primary)]">
                Welcome to your Somnara cloud journal
              </h2>
              <p className="mt-1 text-sm text-[color:var(--text-muted)]">
                Log your first night below, or load 7 sample nights to test weekly summaries and correlation highlights right away.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetSampleData}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[color:var(--accent-cyan-bright)] bg-[var(--accent-cyan-soft)] hover:bg-[var(--accent-cyan-soft)] border border-[color:var(--accent-cyan)] transition-colors whitespace-nowrap shrink-0"
            >
              Load 7 Sample Nights
            </button>
          </div>
        )}

        {/* Workspace Split: Nightly Entry Form + Weekly Summaries */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 flex flex-col">
            <NightlyEntryForm
              editingEntry={editingEntry}
              existingDates={entries.map((e) => e.date)}
              onSave={handleSaveEntry}
              onCancelEdit={() => setEditingEntry(null)}
            />
          </div>
          <div className="lg:col-span-7 flex flex-col">
            <WeeklySummarySection
              summaries={weeklySummaries}
              selectedWeekIndex={selectedWeekIndex}
              onSelectWeekIndex={setSelectedWeekIndex}
              onEditEntry={handleEditEntry}
              onQuickLog={scrollToEntryForm}
            />
          </div>
        </div>

        {/* Trend Chart */}
        <SleepTrendChart
          entries={entries}
          activeCorrelation={activeCorrelation}
          targetHours={profile?.targetHours ?? 8}
          onClearCorrelation={() => setActiveCorrelation(null)}
          onSelectEntry={handleEditEntry}
        />

        {/* Calendar Heatmap */}
        <CalendarHeatmap entries={entries} onSelectEntry={handleEditEntry} />

        {/* Correlation Highlights */}
        <CorrelationHighlights
          correlations={correlations}
          activeCorrelationId={activeCorrelation?.id ?? null}
          onToggleCorrelation={handleToggleCorrelation}
        />

        {/* Full Journal History */}
        <SleepLogTable
          entries={entries}
          activeCorrelation={activeCorrelation}
          onClearCorrelation={() => setActiveCorrelation(null)}
          onEdit={handleEditEntry}
          onDelete={handleDeleteEntry}
          onExportCsv={handleExportCsv}
          onResetSampleData={handleResetSampleData}
          onClearAll={handleClearAll}
          onImportCsv={handleImportCsvFile}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
        />
      </main>

      <footer className="border-t border-[color:var(--border-subtle)] py-6 mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[color:var(--text-subtle)]">
          <SomnaraLogo size="sm" />
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center">
            <span>
              {user
                ? 'Synced privately to your Google account via Cloud Firestore.'
                : 'Demo mode active · Sign in to sync across devices.'}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[color:var(--text-divider)]">·</span>
            <span className="font-mono tabular-nums text-[color:var(--text-faint)]">
              Somnara v{APP_VERSION}
            </span>
          </div>
        </div>
      </footer>

      {settingsOpen && profile && user && (
        <SettingsPanel
          user={user}
          profile={profile}
          onClose={() => setSettingsOpen(false)}
          onUpdated={handleProfileUpdated}
        />
      )}

      {showOnboarding && (
        <OnboardingOverlay
          onComplete={() => {
            markOnboardingComplete();
            setShowOnboarding(false);
          }}
        />
      )}
    </div>
  );
}
