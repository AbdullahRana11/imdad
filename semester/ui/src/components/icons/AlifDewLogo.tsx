interface AlifDewLogoProps {
  variant?: 'onDark' | 'onLight';
  size?: number;
  showUrdu?: boolean;
}

/**
 * Abstract mark derived from the Urdu letter alif (one tall vertical stem)
 * with a single dew bead resting at its top. Drawn in one color (currentColor)
 * so it works on any surface and never resembles a real agency insignia.
 */
export function AlifDewMark({
  variant = 'onDark',
  size = 26,
}: {
  variant?: 'onDark' | 'onLight';
  size?: number;
}) {
  const color = variant === 'onDark' ? 'var(--on-dark)' : 'var(--green-900)';

  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="6" r="2.3" fill={color} />
      <path d="M14 10.6V23.2" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function AlifDewLogo({
  variant = 'onDark',
  size = 26,
  showUrdu = true,
}: AlifDewLogoProps) {
  const ink = variant === 'onDark' ? 'var(--on-dark)' : 'var(--ink)';
  const sub = variant === 'onDark' ? 'var(--on-dark-muted)' : 'var(--ink-muted)';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        color: ink,
      }}
    >
      <AlifDewMark variant={variant} size={size} />
      <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 8 }}>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '1.25rem',
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          Imdad
        </span>
        {showUrdu && (
          <span
            lang="ur"
            dir="rtl"
            style={{
              fontFamily: 'var(--font-urdu)',
              fontSize: '1.125rem',
              lineHeight: 1,
              color: sub,
              transform: 'translateY(-1px)',
            }}
          >
            امداد
          </span>
        )}
      </span>
    </span>
  );
}
