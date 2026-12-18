import type { Metadata } from 'next';
import { AuthProvider } from '@/lib/auth';
import { fontClass } from '@/lib/fonts';
import '../globals.css';

export const metadata: Metadata = { title: { default: 'Administration · BeCare', template: '%s · BeCare' }, robots: { index: false, follow: false } };

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return <html lang="fr" className={fontClass}><body><AuthProvider>{children}</AuthProvider></body></html>;
}
