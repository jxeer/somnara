import React from 'react';

interface SomnaraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const SomnaraLogo: React.FC<SomnaraLogoProps> = ({
  size = 'md',
  showWordmark = true,
}) => {
  const dim = size === 'sm' ? 26 : size === 'lg' ? 40 : 32;
  const textClass =
    size === 'sm'
      ? 'text-lg'
      : size === 'lg'
        ? 'text-2xl'
        : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
        style={{ filter: 'drop-shadow(0 0 8px var(--accent-cyan-glow))' }}
      >
        <defs>
          <linearGradient id="somnara-mark-grad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--accent-cyan)" />
            <stop offset="55%" stopColor="var(--accent-cyan-bright)" />
            <stop offset="100%" stopColor="var(--accent-indigo)" />
          </linearGradient>
          <linearGradient id="somnara-wave-grad" x1="8" y1="22" x2="28" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--accent-emerald)" />
            <stop offset="50%" stopColor="var(--accent-cyan)" />
            <stop offset="100%" stopColor="var(--accent-indigo)" />
          </linearGradient>
        </defs>
        {/* Glass bezel */}
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="10"
          fill="var(--bg-elevated)"
          stroke="url(#somnara-mark-grad)"
          strokeOpacity="0.55"
          strokeWidth="1.25"
        />
        {/* Crescent arc */}
        <path
          d="M21.5 9.2C16.1 9.8 12 14.3 12 19.8C12 22.9 13.3 25.7 15.5 27.6C11.4 26.6 8.5 22.9 8.5 18.5C8.5 13.1 12.9 8.8 18.3 8.8C19.4 8.8 20.5 9 21.5 9.2Z"
          fill="url(#somnara-mark-grad)"
          fillOpacity="0.92"
        />
        {/* Wave pulse */}
        <path
          d="M11 21.5C13.5 21.5 14.8 16.5 17.5 16.5C20.2 16.5 21.4 23.2 24.2 23.2C26.1 23.2 27.2 19.6 28.5 18.5"
          stroke="url(#somnara-wave-grad)"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Starlight node */}
        <circle cx="25.2" cy="11.8" r="1.6" fill="var(--accent-cyan)" />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-[color:var(--text-primary)] ${textClass}`}>
          Somnara
        </span>
      )}
    </span>
  );
};
