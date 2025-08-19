'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Session } from 'next-auth';
import { useRouter } from 'next/navigation';
import './nueva.css';

interface CustomSession extends Session {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
  };
}

export default function NuevaPlantaPage() {
  const { data: session, status } = useSession() as { data: CustomSession | null; status: string };
  const router = useRouter();
  const [formData, setFormData] = useState({
    nombre: '',
    nombreCientifico: '',
    lat: '',
    lon: '',
    frecuenciaRiego: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true); // Estado de carga inicial

  // Opciones de días para regar
  const opcionesDias = [1, 3, 5, 7, 10, 14];

  // Verifica la sesión al montar el componente y redirige si no está autenticado
  useEffect(() => {
    if (status === 'loading') return; // Espera a que se resuelva el estado
    if (status === 'unauthenticated') {
      console.log('[NUEVA LOG 1] No autenticado, redirigiendo a /login');
      router.push('/login');
    } else {
      setLoading(false); // Solo desactiva loading si está autenticado
    }
  }, [status, router]);

  // Fetch user location después de verificar autenticación
  useEffect(() => {
    if (status === 'authenticated' && !loading) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setFormData((prev) => ({
              ...prev,
              lat: position.coords.latitude.toString(),
              lon: position.coords.longitude.toString(),
            }));
          },
          (err) => {
            console.error('[GEOLOCATION ERROR]', err.message);
            setError('No se pudo obtener la ubicación. Ingrese las coordenadas manualmente.');
          }
        );
      } else {
        setError('La geolocalización no está soportada por este navegador.');
      }
    }
  }, [status, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== 'authenticated') {
      router.push('/login');
      return;
    }

    const latNum = parseFloat(formData.lat);
    const lonNum = parseFloat(formData.lon);
    if (isNaN(latNum) || isNaN(lonNum)) {
      setError('Latitud y Longitud deben ser números válidos');
      return;
    }

    if (!formData.frecuenciaRiego) {
      setError('Por favor, seleccione cada cuántos días regar.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/plantas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: formData.nombre,
          nombreCientifico: formData.nombreCientifico,
          lat: formData.lat,
          lon: formData.lon,
          frecuenciaRiego: formData.frecuenciaRiego,
          fechaUltimoRiego: new Date().toISOString(),
          userId: session?.user?.id || '',
        }),
      });
      const data = await response.json();
      if (data.error) {
        setError(data.error);
      } else {
        router.push('/dashboard');
      }
    } catch {
      setError('Error al guardar la planta');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Renderizado condicional
  if (loading || status === 'loading') {
    return (
      <div className="loading-spinner">
        <div></div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return null; // O un mensaje como <div>No autenticado</div> si prefieres
  }

  return (
    <div className="nueva-planta-container">
      <div className="hero">
        <h1>Agregar Nueva Planta</h1>
        <p>Registra una planta en Agrotrack</p>
      </div>
      <div className="form-card">
        <form onSubmit={handleSubmit} className="nueva-planta-form">
          <div className="input-group">
            <label htmlFor="nombre" className="label">
              Nombre
            </label>
            <input
              id="nombre"
              name="nombre"
              type="text"
              value={formData.nombre}
              onChange={handleChange}
              className="input"
              required
              aria-describedby={error ? 'form-error' : undefined}
            />
          </div>
          <div className="input-group">
            <label htmlFor="nombreCientifico" className="label">
              Nombre Científico
            </label>
            <input
              id="nombreCientifico"
              name="nombreCientifico"
              type="text"
              value={formData.nombreCientifico}
              onChange={handleChange}
              className="input"
              aria-describedby={error ? 'form-error' : undefined}
            />
          </div>
          <div className="coordinates-grid">
            <div className="input-group">
              <label htmlFor="lat" className="label">
                Latitud
              </label>
              <input
                id="lat"
                name="lat"
                type="text"
                value={formData.lat}
                onChange={handleChange}
                className="input"
                placeholder="e.g., 17.9798016"
                aria-describedby={error ? 'form-error' : undefined}
              />
            </div>
            <div className="input-group">
              <label htmlFor="lon" className="label">
                Longitud
              </label>
              <input
                id="lon"
                name="lon"
                type="text"
                value={formData.lon}
                onChange={handleChange}
                className="input"
                placeholder="e.g., -92.8186368"
                aria-describedby={error ? 'form-error' : undefined}
              />
            </div>
          </div>
          <div className="input-group">
            <label className="label">Regar cada</label>
            <div className="radio-group">
              {opcionesDias.map((dia) => (
                <label key={dia} className="radio-button-label">
                  <input
                    type="radio"
                    name="frecuenciaRiego"
                    value={dia.toString()}
                    checked={formData.frecuenciaRiego === dia.toString()}
                    onChange={handleChange}
                    className="radio-input"
                  />
                  <span className="radio-button">{dia} días</span>
                </label>
              ))}
            </div>
          </div>
          {error && (
            <p id="form-error" className="error-message">
              {error}
            </p>
          )}
          <div className="button-group">
            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar Planta'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="cancel-button"
              disabled={loading}
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}