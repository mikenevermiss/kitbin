import type { Metadata, Viewport } from 'next';
import { Fraunces, IBM_Plex_Mono, Outfit } from 'next/font/google';
import { SiteShell } from '@/components/site-shell';
import { SITE_DESCRIPTION, SITE_URL } from '@/lib/site';
import './globals.css';

const display = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  weight: ['500', '600', '700'],
  display: 'swap',
  variable: '--font-display',
});

const sans = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-sans',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-mono',
});

const themeScript = `(function(){try{var t=localStorage.getItem('kitbin-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;else if(window.matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark';else document.documentElement.dataset.theme='light';}catch(e){document.documentElement.dataset.theme='light';}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Kitbin — free tools that stay in your browser',
    template: '%s · Kitbin',
  },
  description: SITE_DESCRIPTION,
  applicationName: 'Kitbin',
  openGraph: {
    type: 'website',
    siteName: 'Kitbin',
    title: 'Kitbin — free tools that stay in your browser',
    description: SITE_DESCRIPTION,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Kitbin — free tools that stay in your browser' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kitbin — free tools that stay in your browser',
    description: SITE_DESCRIPTION,
    images: ['/og.png'],
  },
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3efe6' },
    { media: '(prefers-color-scheme: dark)', color: '#121411' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <SiteShell>{children}</SiteShell>
        <noscript>Kitbin tools need JavaScript. Processing stays in your browser and files are not uploaded.</noscript>
      </body>
    </html>
  );
}
