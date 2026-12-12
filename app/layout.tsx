import { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import LogoLoader from '@/components/LogoLoader';
import RouteLoader from '@/components/RouteLoader';
import './globals.css';

export const metadata: Metadata = {
  title: 'TechSystems AI — Admin',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#2563EB' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@500;700&display=swap"
        />
      </head>
      <body>
        {/* logo animada ao abrir e ao trocar de tela */}
        <Suspense fallback={<LogoLoader />}>
          <RouteLoader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
