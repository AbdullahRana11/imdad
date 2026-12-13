import type { SVGProps } from 'react';

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

const p = (size: number, props: IconProps) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
  ...props,
});

/* Seven domain capability & instrument glyphs */
export function AmbulanceIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <path d="M3 7h11v9H3zM14 10h4.2l2.8 3.2V16h-7v-6z" />
      <circle cx="7.5" cy="17.5" r="1.75" />
      <circle cx="17" cy="17.5" r="1.75" />
      <path d="M8.5 9.5v4M6.5 11.5h4" />
    </svg>
  );
}

export function FireTruckIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <path d="M3 9h12v7H3zM15 10h3.5l2.5 3v3h-6v-6z" />
      <path d="M5 6.5h9M7 6.5V9M11.5 6.5V9" />
      <circle cx="7" cy="17.5" r="1.75" />
      <circle cx="17.5" cy="17.5" r="1.75" />
    </svg>
  );
}

export function RescueRingIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M8.5 4.2l2 4.3M15.5 4.2l-2 4.3M19.8 15.5l-4.3-2M8.5 19.8l2-4.3" />
    </svg>
  );
}

export function PinIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <path d="M12 21s-6-5.7-6-10.5a6 6 0 1 1 12 0C18 15.3 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.2" />
    </svg>
  );
}

export function ClockIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v4.8l3.2 1.9" />
    </svg>
  );
}

export function JournalIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h4M3.5 7.5h2M3.5 12h2M3.5 16.5h2" />
    </svg>
  );
}

export function ShieldIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <path d="M12 3.2L4.8 6.1v5.6c0 4.6 3.1 8 7.2 9.3 4.1-1.3 7.2-4.7 7.2-9.3V6.1L12 3.2Z" />
      <path d="M9.4 12.2l1.8 1.8 3.6-3.8" />
    </svg>
  );
}

/* Structural chrome primitives only */
export function CloseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}

export function ChevronIcon({
  size = 15,
  direction = 'down',
  ...props
}: IconProps & { direction?: 'up' | 'down' | 'left' | 'right' }) {
  const rot =
    direction === 'up'
      ? 'rotate(180 12 12)'
      : direction === 'left'
        ? 'rotate(90 12 12)'
        : direction === 'right'
          ? 'rotate(-90 12 12)'
          : undefined;
  return (
    <svg {...p(size, props)}>
      <path d="M6.5 9.5L12 15l5.5-5.5" transform={rot} />
    </svg>
  );
}

export function CopyIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <rect x="9" y="9" width="10" height="11" rx="2" />
      <path d="M15 9V6.5A1.5 1.5 0 0 0 13.5 5H6.5A1.5 1.5 0 0 0 5 6.5v8A1.5 1.5 0 0 0 6.5 16H9" />
    </svg>
  );
}

export function SearchIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...p(size, props)}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </svg>
  );
}
