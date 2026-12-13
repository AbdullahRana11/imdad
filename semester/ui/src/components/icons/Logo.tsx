import type { SVGProps } from 'react';

interface LogoProps extends SVGProps<SVGSVGElement> {
  variant?: 'onDark' | 'onLight';
  size?: number;
}

/**
 * Abstract geometric shield-droplet mark containing a pulse line.
 * Not affiliated with or mimicking any real emergency agency insignia.
 */
export function Logo({ variant = 'onDark', size = 28, ...rest }: LogoProps) {
  const fillColor = variant === 'onDark' ? '#17AE78' : '#0C6B4A';
  const strokeColor = variant === 'onDark' ? '#86E8BE' : '#07392A';
  const pulseColor = '#FFFFFF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      {...rest}
    >
      <path
        d="M14 2.5C10.1 6.9 6.2 11.4 6.2 16.4C6.2 21.1 9.7 24.8 14 24.8C18.3 24.8 21.8 21.1 21.8 16.4C21.8 11.4 17.9 6.9 14 2.5Z"
        fill={fillColor}
        fillOpacity="0.92"
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 16.5H11.2L12.7 13.1L14.6 19.6L16.3 15.2L17.4 16.5H19.5"
        stroke={pulseColor}
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
