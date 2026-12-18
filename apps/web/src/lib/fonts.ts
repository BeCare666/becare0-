import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';

const title = Bricolage_Grotesque({ subsets: ['latin', 'latin-ext'], variable: '--font-title', display: 'swap' });
const text = Instrument_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-text', display: 'swap' });
export const fontClass = `${title.variable} ${text.variable}`;
