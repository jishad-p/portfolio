import type { Metadata, Viewport } from 'next';
import { Geologica, Martian_Mono } from 'next/font/google';
import { person } from '@/data/resume';
import './globals.css';

// Geologica's "sharpness" axis cuts its terminals at an angle, like facets. Used for all reading text.
const geologica = Geologica({ subsets: ['latin'], axes: ['SHRP'], variable: '--font-geologica' });
// A narrow monospace for the instrument readouts, where digits must not jump about.
const martianMono = Martian_Mono({ subsets: ['latin'], axes: ['wdth'], variable: '--font-martian-mono' });

export const metadata: Metadata = {
  title: `${person.name}, ${person.role.toLowerCase()}`,
  description: person.summary,
};

export const viewport: Viewport = {
  themeColor: '#05070A',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geologica.variable} ${martianMono.variable} antialiased`}>
      <body>
        {children}
        {/* Without scripts nothing switches zones, so lay the panels out as an ordinary page. */}
        <noscript>
          <style>
            {'.zone-panel{position:static!important;opacity:1!important}.scroll-window{opacity:1!important}main>section{height:auto!important}'}
          </style>
        </noscript>
      </body>
    </html>
  );
}
