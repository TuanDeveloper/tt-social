import { Be_Vietnam_Pro, Quicksand } from 'next/font/google';

const text = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const display = Quicksand({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-display',
  display: 'swap',
});

export const beVietnamPro = {
  className: `${text.className} ${display.variable}`,
};
