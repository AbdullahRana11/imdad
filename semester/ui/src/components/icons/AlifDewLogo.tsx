interface AlifDewLogoProps {
  variant?: 'onDark' | 'onLight';
  size?: number;
  showUrdu?: boolean;
}

/**
 * Abstract mark built from the Urdu letter alif (single vertical stem),
 * one dew bead resting at its top, and a faint pulse line crossing its foot.
 * Simple geometric 1-color-capable form, paired with bilingual Imdad / امداد lockup.
 */
export function AlifDewMark({
  variant = 'onDark',
  size = 26,
}: {
  variant?: 'onDark' | 'onLight';
  size?: number;
}) {
  const stemColor = variant === 'onDark' ? '#FFFFFF' : '#0B2A21';
  const dewColor = variant === 'onDark' ? '#C6F26A' : '#19B26B';
  const pulseColor = variant === 'onDark' ? '#6FE3D2' : '#117C49';

  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="5.5" r="2.2" fill={dewColor} />
      <path d="M14 9V22.5" stroke={stemColor} strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M5.5 20.5H10.2L11.8 17.3L14 23L15.9 19.2L17.2 20.5H22.5"
        stroke={pulseColor}
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AlifDewLogo({
  variant = 'onDark',
  size = 26,
  showUrdu = true,
}: AlifDewLogoProps) {
  const ink = variant === 'onDark' ? '#FFFFFF' : 'var(--ink)';
  const sub = variant === 'onDark' ? 'rgba(255,255,255,0.82)' : 'var(--ink-muted)';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 9,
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
