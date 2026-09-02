import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ScienceNotebookProvider } from '@/components/science-notebook-provider';
import './globals.css';
import './responsive.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://wonderlab.nsrinivasan.com'),
  title: 'Wonderlab — Science Playground',
  description:
    'Interactive science labs where young explorers can experiment with space, chemistry, ecosystems, light and the rules of our world.',
  openGraph: {
    title: 'Wonderlab — Build a Solar System',
    description:
      'Change planetary mass and orbits in a playful science lab made for young explorers.',
    type: 'website',
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: 'Wonderlab — Build a Solar System',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Wonderlab — Build a Solar System',
    description:
      'Change planetary mass and orbits in a playful science lab made for young explorers.',
    images: ['/og.png'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#080c1e',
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
        <ScienceNotebookProvider>{children}</ScienceNotebookProvider>
      </body>
    </html>
  );
}
