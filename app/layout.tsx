import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Wonderlab — Build a Solar System',
  description:
    'A playful science lab where young explorers can change planetary mass and orbits to discover how solar systems work.',
  openGraph: {
    title: 'Wonderlab — Build a Solar System',
    description:
      'Change planetary mass and orbits in a playful science lab made for young explorers.',
    type: 'website',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Wonderlab — Build a Solar System' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Wonderlab — Build a Solar System',
    description:
      'Change planetary mass and orbits in a playful science lab made for young explorers.',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
