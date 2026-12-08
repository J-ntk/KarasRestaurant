import { DM_Serif_Display, Manrope, Noto_Serif_Display } from 'next/font/google';

export const dm = DM_Serif_Display({ weight: '400', subsets: ['latin', 'latin-ext'], variable: '--font-dm', display: 'swap' });
// DM Serif Display has no Greek letters, so Greek headings fall back to Noto Serif Display.
export const noto = Noto_Serif_Display({ weight: '500', subsets: ['greek'], variable: '--font-noto', display: 'swap' });
export const manrope = Manrope({ subsets: ['latin', 'latin-ext', 'greek'], variable: '--font-manrope', display: 'swap' });
export const fontVars = `${dm.variable} ${noto.variable} ${manrope.variable}`;
