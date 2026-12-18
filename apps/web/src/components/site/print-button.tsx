'use client';

import { Printer } from 'lucide-react';
import { buttonClass } from '@/components/ui/button';

export const PrintButton = ({ label }: { label: string }) => (
  <button type="button" onClick={() => window.print()} className={buttonClass('outline', 'no-print')}><Printer size={18} /> {label}</button>
);
