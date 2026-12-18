import Link from 'next/link';
import { cn } from '@/lib/cn';

const variants = {
  primary: 'bg-flame text-night hover:bg-flame-2',
  dark: 'bg-night text-mist hover:bg-night-2',
  outline: 'border border-night/25 text-night hover:border-night hover:bg-white',
  outlineInverse: 'border border-haze/40 text-mist hover:border-mist hover:bg-night-2',
};
export type ButtonVariant = keyof typeof variants;

export const buttonClass = (variant: ButtonVariant = 'primary', className?: string) =>
  cn('inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-semibold transition-colors disabled:opacity-60', variants[variant], className);

export function ButtonLink({ href, variant, className, children }: { href: string; variant?: ButtonVariant; className?: string; children: React.ReactNode }) {
  return <Link href={href} className={buttonClass(variant, className)}>{children}</Link>;
}
