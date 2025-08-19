'use client';

import { useEffect, useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import './dashboard.css';

interface Planta {
  id: string;
  nombre: string;
  nombreCientifico?: string | null;
  createdAt: string;
  imagen?: string | null;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [plantas, setPlantas] = useState<Planta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      console.log('[DASHBOARD LOG 1] No autenticado, redirigiendo a /login');
      router.push('/login');
      return;
    }

    if (status === 'authenticated' && session?.user?.id) {
      console.log(`[DASHBOARD LOG 2] Iniciando fetch para /api/plantas, User ID: ${session.user.id}`);
      setLoading(true);
      fetch('/api/plantas')
        .then((res) => res.json())
        .then((data) => {
          console.log(`[DASHBOARD LOG 3] Respuesta de /api/plantas: ${JSON.stringify(data, null, 2)}`);
          if (data.error) {
            console.error(`[DASHBOARD LOG 4] Error en la respuesta: ${data.error}`);
            setError(data.error);
          } else {
            console.log(`[DASHBOARD LOG 5] Plantas actualizadas en estado: ${JSON.stringify(data, null, 2)}`);
            setPlantas(data);
          }
        })
        .catch((err) => {
          console.error(`[DASHBOARD LOG 6] Error al hacer fetch: ${err.message}`);
          setError('Error al cargar las plantas');
        })
        .finally(() => {
          console.log('[DASHBOARD LOG 7] Fetch completado, loading: false');
          setLoading(false);
        });
    }
  }, [status, session?.user?.id, router]);

  if (status === 'loading' || loading) {
    return (
      <div className="loading-spinner">
        <div></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-message">
        <div className="card">{error}</div>
      </div>
    );
  }

  const handleLogout = async () => {
    console.log('[DASHBOARD LOG 8] Iniciando cierre de sesión');
    try {
      await signOut({ redirect: true, callbackUrl: 'https://localhost:3000/login' });
      console.log('[DASHBOARD LOG 9] Cierre de sesión completado, redirigiendo a /login');
    } catch (err) {
      console.error('[DASHBOARD LOG 10] Error al cerrar sesión:', err);
      setError('Error al cerrar sesión. Intenta de nuevo.');
    }
  };

  return (
    <div className="dashboard-container">
      <div className="hero">
        <h1>Mis Plantas - Agrotrack</h1>
        <p>Gestiona tus plantas y monitorea su clima</p>
      </div>
      <div className="header-section">
        <h2>Tus Plantas</h2>
        <div className="button-group">
          <Link href="/planta/nueva" className="btn-primary">
            Agregar Planta
          </Link>
          <button onClick={handleLogout} className="btn-secondary">
            Cerrar Sesión
          </button>
        </div>
      </div>
      {plantas.length === 0 ? (
        <div className="empty-card">
          <p>No tienes plantas registradas.</p>
          <Link href="/planta/nueva" className="btn-primary">
            Agregar tu primera planta
          </Link>
        </div>
      ) : (
        <div className="plant-grid">
          {plantas.map((planta) => (
            <Link
              key={planta.id}
              href={`/planta/${planta.id}`}
              className="plant-card"
            >
              {planta.imagen && (
                <div className="image-container">
                  <Image
                    src={planta.imagen}
                    alt={planta.nombre}
                    fill
                    className="rounded-t-xl object-cover"
                    priority
                  />
                </div>
              )}
              <div className="content">
                <h2>{planta.nombre}</h2>
                <p>{planta.nombreCientifico || 'Sin nombre científico'}</p>
                <p className="date">
                  Creada: {new Date(planta.createdAt).toLocaleDateString('es-ES')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}