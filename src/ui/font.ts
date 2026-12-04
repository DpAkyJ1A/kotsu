import { Caveat, Manrope } from 'next/font/google';

// Kotsu's font. The root layout and Storybook's preview put `manrope.variable` on <html>, where theme.css
// reads it as --font-sans.
export const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
});

export const caveat = Caveat({
  subsets: ['latin', 'cyrillic'],
  weight: '600',
  variable: '--font-caveat',
});
