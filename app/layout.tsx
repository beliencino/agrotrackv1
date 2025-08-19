'use client';

import './globals.css';
import { SessionProvider } from 'next-auth/react';
import { Inter } from 'next/font/google';

// Configura la fuente Inter
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '700'], // Pesos 400 y 700 como en tu configuración
  display: 'swap', // Mejora la carga de la fuente
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.className}>
      <body>
        <SessionProvider>
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}