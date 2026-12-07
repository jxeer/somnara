import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Check, X } from 'lucide-react';
import { UserProfile, updateUserProfile } from '../services/sleepFirestore';

interface SettingsPanelProps {
  user: User;
  profile: UserProfile;
  onClose: () => void;
  onUpdated: (next: UserProfile) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  user,
  profile,
  onClose,
  onUpdated,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [targetHours, setTargetHours] = useState<string>(
    String(profile.targetHours)
  );
  const [photoURL, setPhotoURL] = useState(profile.photoURL ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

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
      if (photoURL.trim() !== (profile.photoURL ?? '')) {
        patch.photoURL = photoURL.trim();
      }
      if (Object.keys(patch).length > 0) {
        await updateUserProfile(user.uid, patch);
        onUpdated({
          ...profile,
          displayName: patch.displayName ?? profile.displayName,
          targetHours: patch.targetHours ?? profile.targetHours,
          photoURL: patch.photoURL ?? profile.photoURL,
        });
      }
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
      <div className="glass-panel w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-6 space-y-5 animate-in">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.07]">
          <div>
            <h2
              id="settings-heading"
              className="text-lg font-semibold tracking-tight text-white"
            >
              Settings
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Stored privately in your Firestore profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close settings"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.07] disabled:opacity-50 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <label className="block">
            <span className="block text-xs font-medium text-slate-300 mb-1.5">
              Display name
            </span>
            <input
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-950/60 border border-white/10 text-sm text-slate-100 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-300 mb-1.5">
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
              className="w-full h-10 px-3 rounded-xl bg-slate-950/60 border border-white/10 text-sm font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
            />
            <span className="block mt-1 text-[11px] text-slate-500">
              Drives the trend chart's duration target line.
            </span>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-300 mb-1.5">
              Avatar URL <span className="text-slate-500">(optional)</span>
            </span>
            <input
              type="url"
              maxLength={500}
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://…"
              className="w-full h-10 px-3 rounded-xl bg-slate-950/60 border border-white/10 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/20"
            />
          </label>

          {error && (
            <p role="alert" className="text-xs text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-50 transition-colors"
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
