import { cn } from '@/lib/cn';

/** Le « B » est tracé d'un seul trait, comme un circuit : il part d'un point orange, le déclencheur. */
export function Mark({ size = 36, inverse = false }: { size?: number; inverse?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden>
      <rect width="36" height="36" rx="9" fill={inverse ? '#F3F6F7' : '#15222B'} />
      <path d="M12 21V9h7.2a4.5 4.5 0 0 1 0 9H12m7.2 0h1a4.75 4.75 0 0 1 0 9.5h-2.4" fill="none" stroke={inverse ? '#15222B' : '#F3F6F7'} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="27.3" r="2.7" fill="#FF4A17" />
    </svg>
  );
}

export function Logo({ inverse = false, className }: { inverse?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Mark inverse={inverse} />
      <span className={cn('font-display text-[23px] font-bold tracking-[-0.04em]', inverse ? 'text-mist' : 'text-night')}>BeCare</span>
    </span>
  );
}
