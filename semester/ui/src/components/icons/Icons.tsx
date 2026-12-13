import type { SVGProps } from 'react';

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

const baseProps = (size: number, props: IconProps) => ({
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

export function SirenIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M7 18V12a5 5 0 0 1 10 0v6" fill="currentColor" fillOpacity="0.14" />
      <path d="M5 18h14v2H5z" />
      <path d="M12 3v2M4.5 7.5l1.5 1.5M19.5 7.5L18 9" />
    </svg>
  );
}

export function AmbulanceIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M3 7h11v9H3z" fill="currentColor" fillOpacity="0.12" />
      <path d="M14 10h4.2l2.8 3.2V16h-7v-6z" />
      <circle cx="7.5" cy="17.5" r="1.75" fill="currentColor" fillOpacity="0.2" />
      <circle cx="17" cy="17.5" r="1.75" fill="currentColor" fillOpacity="0.2" />
      <path d="M8.5 9.5v4M6.5 11.5h4" />
    </svg>
  );
}

export function FireTruckIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M3 9h12v7H3z" fill="currentColor" fillOpacity="0.12" />
      <path d="M15 10h3.5l2.5 3v3h-6v-6z" />
      <path d="M5 6.5h9M6.5 6.5V9M10 6.5V9M13.5 6.5V9" />
      <circle cx="7" cy="17.5" r="1.75" />
      <circle cx="17.5" cy="17.5" r="1.75" />
    </svg>
  );
}

export function RescueRingIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.12" />
      <circle cx="12" cy="12" r="3.5" fill="none" />
      <path d="M8.5 4.2l2 4.3M15.5 4.2l-2 4.3M19.8 15.5l-4.3-2M8.5 19.8l2-4.3" />
    </svg>
  );
}

export function PinIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M12 21s-6-5.7-6-10.5a6 6 0 1 1 12 0C18 15.3 12 21 12 21Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <circle cx="12" cy="10.5" r="2.2" />
    </svg>
  );
}

export function ClockIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.1" />
      <path d="M12 7.5v4.8l3.2 1.9" />
    </svg>
  );
}

export function ShieldIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M12 3.2L4.8 6.1v5.6c0 4.6 3.1 8 7.2 9.3 4.1-1.3 7.2-4.7 7.2-9.3V6.1L12 3.2Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path d="M9.4 12.2l1.8 1.8 3.6-3.8" />
    </svg>
  );
}

export function JournalIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="5" y="3.5" width="14" height="17" rx="2" fill="currentColor" fillOpacity="0.1" />
      <path d="M9 8h6M9 12h6M9 16h4M3.5 7.5h2M3.5 12h2M3.5 16.5h2" />
    </svg>
  );
}

export function PlayIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M7.5 5.5v13l10-6.5-10-6.5Z" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}

export function PauseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="6.5" y="5.5" width="3.5" height="13" rx="1" fill="currentColor" fillOpacity="0.2" />
      <rect x="14" y="5.5" width="3.5" height="13" rx="1" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}

export function RewindIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M4.5 11.5a7.5 7.5 0 1 1 2 5.4" />
      <path d="M4.5 6.5v5h5" />
    </svg>
  );
}

export function FlagIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M6 4v16" />
      <path d="M6 4.5h11.5l-2 3.8 2 3.7H6" fill="currentColor" fillOpacity="0.16" />
    </svg>
  );
}

export function AlertIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M12 3.8 3.4 19h17.2L12 3.8Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path d="M12 9.5v4.2M12 16.5h.01" />
    </svg>
  );
}

export function CheckIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.12" />
      <path d="M8.5 12.2l2.4 2.4 4.8-4.9" />
    </svg>
  );
}

export function CopyIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="9" y="9" width="10" height="11" rx="2" fill="currentColor" fillOpacity="0.1" />
      <path d="M15 9V6.5A1.5 1.5 0 0 0 13.5 5H6.5A1.5 1.5 0 0 0 5 6.5v8A1.5 1.5 0 0 0 6.5 16H9" />
    </svg>
  );
}

export function SearchIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="11" cy="11" r="6.5" fill="currentColor" fillOpacity="0.08" />
      <path d="M16 16l4 4" />
    </svg>
  );
}

export function SettingsIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.14" />
      <path d="M12 3.5v2M12 18.5v2M5.9 5.9l1.4 1.4M16.7 16.7l1.4 1.4M3.5 12h2M18.5 12h2M5.9 18.1l1.4-1.4M16.7 7.3l1.4-1.4" />
    </svg>
  );
}

export function HelpIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.1" />
      <path d="M9.6 9.5a2.5 2.5 0 0 1 4.7 1c0 1.6-2.3 2-2.3 3.5M12 17h.01" />
    </svg>
  );
}

export function CloseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}

export function ChevronIcon({
  size = 16,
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
    <svg {...baseProps(size, props)}>
      <path d="M6.5 9.5L12 15l5.5-5.5" transform={rot} />
    </svg>
  );
}

export function DownloadIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M12 4.5v10M8.2 11l3.8 3.8L15.8 11" />
      <path d="M5 17.5h14" />
    </svg>
  );
}

export function SunIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.16" />
      <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6" />
    </svg>
  );
}

export function MoonIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path
        d="M19 14.2A7 7 0 0 1 9.8 5a7 7 0 1 0 9.2 9.2Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
    </svg>
  );
}

export function CommandIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M7.5 14.5h9a2 2 0 1 1-2 2v-9a2 2 0 1 1 2 2h-9a2 2 0 1 1 2-2v9a2 2 0 1 1-2-2Z" />
    </svg>
  );
}

export function CodeFileIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M7 3.5h6.5L18.5 8.5v12H7a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 7 3.5Z" fill="currentColor" fillOpacity="0.1" />
      <path d="M13.5 3.5v5h5M9.5 13l-1.8 1.8 1.8 1.8M14.5 13l1.8 1.8-1.8 1.8" />
    </svg>
  );
}
