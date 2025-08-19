'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    console.log('[HOME LOG 1] Redirigiendo al /login');
    router.push('/login');
  }, [router]);

  // Optionally render nothing or a loading state while redirecting
  return (
    <div className="font-sans grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
      <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
        <p>Redirigiendo al Inicio de Sesion :)...</p>
      </main>
    </div>
  );
}