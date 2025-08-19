'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import * as React from 'react';
import './planta.css';

interface Planta {
  id: string;
  nombre: string;
  lat?: string | null;
  lon?: string | null;
  nombreCientifico?: string | null;
  frecuenciaRiego?: number | null;
  fechaUltimoRiego?: string | null; // Added to store last watering timestamp
  diasFaltantesParaRiego?: number | null;
  createdAt: string;
  datosClima?: {
    temperature: number;
    humidity: number;
    precipitation: number;
  } | null;
  imagen?: string | null;
}

interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export default function PlantaPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params);
  const { id } = resolvedParams;
  const { data: session, status } = useSession();
  const router = useRouter();
  const [planta, setPlanta] = useState<Planta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<Countdown | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      console.log('[FRONTEND LOG 1] No autenticado, redirigiendo a /login');
      router.push('/login');
      return;
    }

    if (status === 'authenticated' && session?.user?.id) {
      console.log(`[FRONTEND LOG 2] Iniciando fetch para /api/planta/${id}, User ID: ${session.user.id}`);
      setLoading(true);
      fetch(`/api/planta/${id}`)
        .then((res) => res.json())
        .then((data) => {
          console.log(`[FRONTEND LOG 3] Respuesta de /api/planta/${id}: ${JSON.stringify(data, null, 2)}`);
          if (data.error) {
            console.error(`[FRONTEND LOG 4] Error en la respuesta: ${data.error}`);
            setError(data.error);
          } else {
            console.log(`[FRONTEND LOG 5] Planta actualizada en estado: ${JSON.stringify(data, null, 2)}`);
            setPlanta(data);
          }
        })
        .catch((err) => {
          console.error(`[FRONTEND LOG 6] Error al hacer fetch: ${err.message}`);
          setError('Error al cargar los datos');
        })
        .finally(() => {
          console.log('[FRONTEND LOG 7] Fetch completado, loading: false');
          setLoading(false);
        });
    }
  }, [status, session?.user?.id, id, router]);

  // Countdown timer logic
  useEffect(() => {
    if (!planta || !planta.fechaUltimoRiego || !planta.frecuenciaRiego) {
      console.log('[FRONTEND LOG 10] Faltan datos para el contador: fechaUltimoRiego o frecuenciaRiego');
      setCountdown(null);
      return;
    }

    const calculateCountdown = () => {
      const lastWatering = new Date(planta.fechaUltimoRiego!);
      const nextWatering = new Date(lastWatering.getTime() + planta.frecuenciaRiego! * 24 * 60 * 60 * 1000);
      const now = new Date();
      const timeDiff = nextWatering.getTime() - now.getTime();

      if (timeDiff <= 0) {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);

      setCountdown({ days, hours, minutes, seconds });
    };

    calculateCountdown(); // Initial calculation
    const interval = setInterval(calculateCountdown, 1000); // Update every second

    return () => clearInterval(interval); // Cleanup on unmount
  }, [planta]);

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

  if (!planta) {
    return (
      <div className="not-found-message">
        <div className="card">Planta no encontrada</div>
      </div>
    );
  }

  console.log('[FRONTEND LOG 8] Planta renderizada:', JSON.stringify(planta, null, 2));
  console.log('[FRONTEND LOG 9] Condición datosClima:', !!planta.datosClima);

  return (
    <div className="planta-detail-container">
      <div className="hero">
        <h1>{planta.nombre}</h1>
        <p>Detalles de tu planta en Agrotrack</p>
      </div>
      <div className="planta-card">
        {planta.imagen && (
          <div className="planta-content">
            <div className="image-container custom-size">
              <Image
                src={planta.imagen}
                alt={planta.nombre}
                fill
                className="rounded-xl object-fill"
                priority
              />
            </div>
            <div className="info-grid">
              <div className="info-section">
                <p>
                  <strong>Nombre científico:</strong> {planta.nombreCientifico || 'No disponible'}
                </p>
                <p>
                  <strong>Frecuencia de riego:</strong>{' '}
                  {planta.frecuenciaRiego ? `Cada ${planta.frecuenciaRiego} días` : 'No disponible'}
                </p>
                <p>
                  <strong>Tiempo hasta próximo riego:</strong>{' '}
                  {countdown ? (
                    countdown.days === 0 &&
                    countdown.hours === 0 &&
                    countdown.minutes === 0 &&
                    countdown.seconds === 0 ? (
                      'Regar ahora'
                    ) : (
                      `${countdown.days} días, ${countdown.hours} horas, ${countdown.minutes} minutos, ${countdown.seconds} segundos`
                    )
                  ) : (
                    'No disponible'
                  )}
                </p>
                <p>
                  <strong>Coordenadas:</strong> Lat: {planta.lat || 'No disponible'}, Lon: {planta.lon || 'No disponible'}
                </p>
                <p>
                  <strong>Fecha de creación:</strong> {new Date(planta.createdAt).toLocaleDateString('es-ES')}
                </p>
              </div>
              {planta.datosClima ? (
                <div className="climate-card">
                  <h2>Datos Climáticos</h2>
                  <div className="space-y-3">
                    <p>
                      <strong>Temperatura:</strong> {planta.datosClima.temperature} °C
                    </p>
                    <p>
                      <strong>Humedad:</strong> {planta.datosClima.humidity} %
                    </p>
                  </div>
                </div>
              ) : (
                <p className="no-climate-data">No hay datos climáticos disponibles</p>
              )}
            </div>
          </div>
        )}
        <div className="button-group">
          <button
            onClick={() => router.push('/dashboard')}
            className="back-button"
          >
            Volver al Dashboard
          </button>
          <button
            onClick={() => router.push(`/planta/nueva`)}
            className="add-plant-button"
          >
            Agregar Otra Planta
          </button>
        </div>
      </div>
    </div>
  );
}