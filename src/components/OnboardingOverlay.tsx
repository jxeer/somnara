import { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, CalendarRange, MoonStar, Sparkles, X } from 'lucide-react';

const ONBOARDING_KEY = 'somnara_onboarding_complete_v1';

interface OnboardingStep {
  id: 'welcome' | 'log' | 'summary' | 'correlations';
  title: string;
  body: string;
  icon: React.ReactNode;
  targetId?: string;
}

const STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Somnara',
    body: 'Your private sleep journal. Three quick steps to start surfacing patterns from your nights.',
    icon: <MoonStar className="w-5 h-5 text-[color:var(--accent-cyan)]" aria-hidden="true" />,
  },
  {
    id: 'log',
    title: '1. Log a night',
    body: 'Use the Nightly Entry form. Bedtime, wake, quality, readiness, and 8 pre-sleep habits. It takes about 20 seconds.',
    icon: <Sparkles className="w-5 h-5 text-[color:var(--accent-cyan)]" aria-hidden="true" />,
    targetId: 'entry-form',
  },
  {
    id: 'summary',
    title: '2. See your weekly summary',
    body: 'After a few nights, the weekly panel calculates quality, bedtime drift, weekday vs. weekend, and your best/toughest night.',
    icon: <CalendarRange className="w-5 h-5 text-[color:var(--accent-indigo)]" aria-hidden="true" />,
    targetId: 'weekly-summary',
  },
  {
    id: 'correlations',
    title: '3. Discover correlations',
    body: 'Click any card to highlight matching nights on the trend chart. The signal gets sharper as you log more.',
    icon: <BarChart3 className="w-5 h-5 text-[color:var(--accent-emerald)]" aria-hidden="true" />,
    targetId: 'correlations',
  },
];

export function shouldShowOnboarding(): boolean {
  try {
    return !localStorage.getItem(ONBOARDING_KEY);
  } catch {
    return false;
  }
}

export function markOnboardingComplete(): void {
  try {
    localStorage.setItem(ONBOARDING_KEY, '1');
  } catch {
    // Ignore quota errors.
  }
}

export function resetOnboarding(): void {
  try {
    localStorage.removeItem(ONBOARDING_KEY);
  } catch {
    // Ignore.
  }
}

interface OnboardingOverlayProps {
  onComplete: () => void;
}

export const OnboardingOverlay: React.FC<OnboardingOverlayProps> = ({ onComplete }) => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onComplete();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onComplete]);

  const step = STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === STEPS.length - 1;

  useEffect(() => {
    if (step.targetId) {
      const el = document.getElementById(step.targetId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-heading"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-sm"
    >
      <div className="glass-panel w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {step.icon}
            <span className="text-[11px] uppercase tracking-wider text-[color:var(--accent-cyan)] font-semibold">
              Step {stepIndex + 1} of {STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onComplete}
            aria-label="Dismiss onboarding"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] hover:bg-[var(--hover-medium)] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div>
          <h2
            id="onboarding-heading"
            className="text-lg font-semibold tracking-tight text-[color:var(--text-primary)]"
          >
            {step.title}
          </h2>
          <p className="mt-2 text-sm text-[color:var(--text-tertiary)] leading-relaxed">{step.body}</p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[color:var(--border-subtle)]">
          <div className="flex items-center gap-1.5">
            {STEPS.map((s, i) => (
              <span
                key={s.id}
                aria-hidden="true"
                className={`block h-1.5 rounded-full transition-all ${
                  i === stepIndex ? 'w-6 bg-[color:var(--accent-cyan)]' : 'w-1.5 bg-white/15'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => i - 1)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-[color:var(--text-tertiary)] hover:text-[color:var(--text-primary)] hover:bg-[var(--hover-medium)] transition-colors"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) onComplete();
                else setStepIndex((i) => i + 1);
              }}
              className="neon-cta px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {isLast ? (
                'Start logging'
              ) : (
                <>
                  Next
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
