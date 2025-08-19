'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';

export default function Layout({ children }: { children: React.ReactNode }) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await fetch('/api/auth/signout', { method: 'POST' });
    router.push('/login');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="bg-[var(--primary)] text-white p-4 sticky top-0 z-50 shadow-md">
        <div className="container mx-auto flex justify-between items-center">
          <Link href="/dashboard" className="text-2xl font-bold flex items-center space-x-2">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v3m0 12v3m9-9h-3m-12 0H3m15.364-6.364l-2.121 2.121M5.757 18.243l-2.121 2.121m12.728 0l2.121-2.121M5.757 5.757l2.121-2.121" />
            </svg>
            <span>Agrotrack</span>
          </Link>
          <button
            className="md:hidden focus:outline-none"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d={isMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
              />
            </svg>
          </button>
          <div className={`md:flex space-x-6 items-center ${isMenuOpen ? 'block' : 'hidden'} md:block absolute md:static top-16 left-0 w-full md:w-auto bg-[var(--primary)] md:bg-transparent p-6 md:p-0 rounded-b-xl md:rounded-none shadow-md md:shadow-none transition-all`}>
            {status === 'authenticated' ? (
              <>
                <Link href="/dashboard" className="block md:inline text-lg hover:text-[var(--secondary)] py-2 hover:bg-[var(--secondary)]/10 rounded-md">
                  Dashboard
                </Link>
                <Link href="/planta/nueva" className="block md:inline text-lg hover:text-[var(--secondary)] py-2 hover:bg-[var(--secondary)]/10 rounded-md">
                  Agregar Planta
                </Link>
                <button onClick={handleSignOut} className="btn-secondary block md:inline w-full md:w-auto">
                  Cerrar Sesión
                </button>
              </>
            ) : (
              <Link href="/login" className="block md:inline text-lg hover:text-[var(--secondary)] py-2 hover:bg-[var(--secondary)]/10 rounded-md">
                Iniciar Sesión
              </Link>
            )}
          </div>
        </div>
      </nav>
      <main className="flex-grow container mx-auto p-6">{children}</main>
      <footer className="bg-[var(--primary)] text-white p-6 text-center">
        <p className="text-sm">&copy; 2025 Agrotrack. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}