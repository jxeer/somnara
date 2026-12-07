import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

const DISMISS_KEY = 'somnara_install_dismissed_v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function markDismissed(): void {
  try {
    localStorage.setItem(DISMISS_KEY, '1');
  } catch {
    // Ignore.
  }
}

export const PwaInstallBanner: React.FC = () => {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(() => wasDismissed());

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed || dismissed || !deferred) return null;

  const handleInstall = async () => {
    try {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      if (outcome === 'accepted') setInstalled(true);
    } catch {
      // Browser refused; just dismiss locally.
    }
    setDeferred(null);
  };

  return (
    <div
      role="status"
      className="glass-panel rounded-2xl px-4 py-3 flex items-center gap-3 text-sm"
    >
      <Download className="w-4 h-4 text-[color:var(--accent-cyan)] shrink-0" aria-hidden="true" />
      <span className="flex-1 text-[color:var(--text-secondary)]">
        Install Somnara for one-tap logging from your home screen.
      </span>
      <button
        type="button"
        onClick={handleInstall}
        className="neon-cta px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap"
      >
        Install
      </button>
      <button
        type="button"
        onClick={() => {
          markDismissed();
          setDismissed(true);
        }}
        aria-label="Dismiss install prompt"
        className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] hover:bg-[var(--hover-medium)] transition-colors"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
};
