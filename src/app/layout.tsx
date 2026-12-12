import type { Metadata, Viewport } from 'next';
import { Caveat, Gabarito } from 'next/font/google';
import './globals.css';

const gabarito = Gabarito({ subsets: ['latin'], variable: '--font-gabarito', display: 'swap' });
const caveat = Caveat({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-caveat', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.BETTER_AUTH_URL || 'https://lacakkarirku.vercel.app'),
  title: { default: 'LacakKarirku', template: '%s · LacakKarirku' },
  description: 'Every new job worth your time, in one inbox: collected from job boards, scored against your CV, tracked to the offer.',
  applicationName: 'LacakKarirku',
  appleWebApp: { capable: true, title: 'LacakKarirku', statusBarStyle: 'default' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${gabarito.variable} ${caveat.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
