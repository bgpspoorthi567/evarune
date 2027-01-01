import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, DM_Sans, Lora } from 'next/font/google';
import { VaultSessionProvider } from '../components/VaultSessionProvider';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-heading',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ui',
  display: 'swap',
});

const lora = Lora({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-diary',
  display: 'swap',
});


export const metadata: Metadata = {
  title: 'EVARUNE',
  description: 'Your quiet, local-first encrypted diary.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#3D3136',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${dmSans.variable} ${lora.variable}`}
    >
      <body className="min-h-screen bg-[var(--color-ivory)] text-[var(--color-deep-plum)] font-sans antialiased">
        <VaultSessionProvider>{children}</VaultSessionProvider>
      </body>
    </html>
  );
}
