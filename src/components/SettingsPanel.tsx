import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Bell, Check, X } from 'lucide-react';
import { UserProfile, updateUserProfile } from '../services/sleepFirestore';
import {
  DEFAULT_REMINDER,
  ReminderSettings,
  fireBrowserNotification,
  loadReminderSettings,
  notificationPermission,
  requestNotificationPermission,
  saveReminderSettings,
  supportsNotifications,
} from '../utils/reminders';

interface SettingsPanelProps {
  user: User;
  profile: UserProfile;
  onClose: () => void;
  onUpdated: (next: UserProfile) => void;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  user,
  profile,
  onClose,
  onUpdated,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [targetHours, setTargetHours] = useState<string>(
    String(profile.targetHours)
  );
  const [targetBedtime, setTargetBedtime] = useState<string>(profile.targetBedtime);
  const [photoURL, setPhotoURL] = useState(profile.photoURL ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reminder, setReminder] = useState<ReminderSettings>(loadReminderSettings);
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);

  // Escape-to-close + focus trap so keyboard users can't tab out of the dialog.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previouslyFocused?.focus?.();
    };
  }, [onClose, saving]);

  const handleToggleReminder = async (next: boolean) => {
    setReminderMsg(null);
    if (next && supportsNotifications()) {
      const perm = await requestNotificationPermission();
      if (perm !== 'granted') {
        setReminderMsg(
          'Notification permission was not granted. Reminders are saved but your browser will block them.'
        );
      } else {
        setReminderMsg('Bedtime reminders armed.');
      }
    }
    setReminder((r) => ({ ...r, enabled: next }));
  };

  const handleReminderDayToggle = (day: number) => {
    setReminder((r) => {
      const has = r.days.includes(day);
      const days = has ? r.days.filter((d) => d !== day) : [...r.days, day].sort();
      return { ...r, days };
    });
  };

  const handleTestReminder = () => {
    if (notificationPermission() !== 'granted') {
      setReminderMsg('Allow notifications first, then try again.');
      return;
    }
    fireBrowserNotification(
      'Somnara · Test reminder',
      `This is what your ${reminder.time} bedtime alert will look like.`
    );
    setReminderMsg('Test notification sent.');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const patch: Parameters<typeof updateUserProfile>[1] = {};
      if (displayName.trim() !== profile.displayName) {
        patch.displayName = displayName.trim();
      }
      const parsedTarget = Number(targetHours);
      if (
        Number.isFinite(parsedTarget) &&
        parsedTarget >= 4 &&
        parsedTarget <= 14 &&
        parsedTarget !== profile.targetHours
      ) {
        patch.targetHours = parsedTarget;
      }
      if (/^\d{2}:\d{2}$/.test(targetBedtime) && targetBedtime !== profile.targetBedtime) {
        patch.targetBedtime = targetBedtime;
      }
      if (photoURL.trim() !== (profile.photoURL ?? '')) {
        patch.photoURL = photoURL.trim();
      }
      if (Object.keys(patch).length > 0) {
        await updateUserProfile(user.uid, patch);
        onUpdated({
          ...profile,
          displayName: patch.displayName ?? profile.displayName,
          targetHours: patch.targetHours ?? profile.targetHours,
          targetBedtime: patch.targetBedtime ?? profile.targetBedtime,
          photoURL: patch.photoURL ?? profile.photoURL,
        });
      }
      saveReminderSettings(reminder);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-heading"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="glass-panel w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-6 space-y-5 animate-in"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[color:var(--border-subtle)]">
          <div>
            <h2
              id="settings-heading"
              className="text-lg font-semibold tracking-tight text-[color:var(--text-primary)]"
            >
              Settings
            </h2>
            <p className="mt-1 text-xs text-[color:var(--text-muted)]">
              Stored privately in your Firestore profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            data-autofocus
            aria-label="Close settings"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] hover:bg-[var(--hover-medium)] disabled:opacity-50 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <label className="block">
            <span className="block text-xs font-medium text-[color:var(--text-tertiary)] mb-1.5">
              Display name
            </span>
            <input
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-default)] text-sm text-[color:var(--text-primary)] focus:outline-none focus:border-[color:var(--accent-cyan)] focus:ring-2 focus:ring-[color:var(--accent-cyan-glow)]"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[color:var(--text-tertiary)] mb-1.5">
              Sleep target (hours per night)
            </span>
            <input
              type="number"
              min={4}
              max={14}
              step={0.5}
              required
              value={targetHours}
              onChange={(e) => setTargetHours(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-default)] text-sm font-mono tabular-nums text-[color:var(--text-primary)] focus:outline-none focus:border-[color:var(--accent-cyan)] focus:ring-2 focus:ring-[color:var(--accent-cyan-glow)]"
            />
            <span className="block mt-1 text-[11px] text-[color:var(--text-subtle)]">
              Drives the trend chart's duration target line.
            </span>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[color:var(--text-tertiary)] mb-1.5">
              Target bedtime
            </span>
            <input
              type="time"
              value={targetBedtime}
              onChange={(e) => setTargetBedtime(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-default)] text-sm font-mono tabular-nums text-[color:var(--text-primary)] focus:outline-none focus:border-[color:var(--accent-cyan)] focus:ring-2 focus:ring-[color:var(--accent-cyan-glow)]"
            />
            <span className="block mt-1 text-[11px] text-[color:var(--text-subtle)]">
              Used as the default for bedtime reminders and the correlation rule.
            </span>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[color:var(--text-tertiary)] mb-1.5">
              Avatar URL <span className="text-[color:var(--text-subtle)]">(optional)</span>
            </span>
            <input
              type="url"
              maxLength={500}
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://…"
              className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-default)] text-sm text-[color:var(--text-primary)] placeholder:text-[color:var(--text-faint)] focus:outline-none focus:border-[color:var(--accent-cyan)] focus:ring-2 focus:ring-[color:var(--accent-cyan-glow)]"
            />
          </label>

          <div className="pt-4 border-t border-[color:var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="flex items-center gap-2 text-xs font-medium text-[color:var(--text-tertiary)]">
                  <Bell className="w-3.5 h-3.5 text-[color:var(--accent-cyan)]" aria-hidden="true" />
                  Bedtime reminder
                </span>
                <p className="mt-1 text-[11px] text-[color:var(--text-subtle)]">
                  {supportsNotifications()
                    ? 'Local browser notification — nothing leaves your device.'
                    : 'Your browser does not support notifications.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reminder.enabled}
                onClick={() => handleToggleReminder(!reminder.enabled)}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  reminder.enabled ? 'bg-[var(--accent-cyan)]' : 'bg-white/10'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    reminder.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {reminder.enabled && (
              <div className="space-y-3 pl-1">
                <label className="block">
                  <span className="block text-xs font-medium text-[color:var(--text-tertiary)] mb-1.5">
                    Remind me at
                  </span>
                  <input
                    type="time"
                    value={reminder.time}
                    onChange={(e) => setReminder((r) => ({ ...r, time: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[color:var(--border-default)] text-sm font-mono tabular-nums text-[color:var(--text-primary)] focus:outline-none focus:border-[color:var(--accent-cyan)] focus:ring-2 focus:ring-[color:var(--accent-cyan-glow)]"
                  />
                </label>

                <div>
                  <span className="block text-xs font-medium text-[color:var(--text-tertiary)] mb-1.5">
                    On days
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {DAY_LABELS.map((label, idx) => {
                      const active = reminder.days.length === 0 || reminder.days.includes(idx);
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => handleReminderDayToggle(idx)}
                          className={`h-9 min-w-[44px] px-2.5 rounded-lg text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[var(--accent-cyan-soft)] text-[color:var(--accent-cyan-bright)] border border-[color:var(--accent-cyan)]'
                              : 'bg-[var(--hover-soft)] text-[color:var(--text-muted)] border border-[color:var(--border-default)] hover:text-[color:var(--text-secondary)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11px] text-[color:var(--text-subtle)]">
                    {reminder.days.length === 0
                      ? 'All 7 days (deselect specific days to skip one).'
                      : `${reminder.days.length} day${reminder.days.length === 1 ? '' : 's'} selected.`}
                  </p>
                </div>

                {supportsNotifications() && notificationPermission() === 'granted' && (
                  <button
                    type="button"
                    onClick={handleTestReminder}
                    className="text-xs font-medium text-[color:var(--accent-cyan)] hover:text-[color:var(--accent-cyan-bright)] underline underline-offset-2"
                  >
                    Send a test notification
                  </button>
                )}
              </div>
            )}

            {reminderMsg && (
              <p role="status" className="text-[11px] text-[color:var(--text-muted)]">
                {reminderMsg}
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="text-xs text-[color:var(--accent-rose)]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[color:var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[color:var(--text-tertiary)] hover:text-[color:var(--text-primary)] hover:bg-[var(--hover-medium)] disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="neon-cta px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {saving ? (
                'Saving…'
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Save changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
