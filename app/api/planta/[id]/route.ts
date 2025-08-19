import { db } from "@/lib/firebase";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "../../auth/[...nextauth]/route";

interface Planta {
  id: string;
  userId: string;
  nombre: string;
  lat?: string | null;
  lon?: string | null;
  nombreCientifico?: string | null;
  frecuenciaRiego: number;
  fechaUltimoRiego: string;
  createdAt: string;
  diasFaltantesParaRiego?: number;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; // Await params to resolve id
  console.log(`[LOG 1] Iniciando GET /api/planta/${id} - Usuario solicitando datos.`);

  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    console.log(`[LOG 2] Error de autenticación: No hay sesión o usuario.`);
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  console.log(`[LOG 3] Sesión válida - User ID: ${session.user.id}`);

  const plantaDoc = await db.collection("plantas").doc(id).get();
  if (!plantaDoc.exists || plantaDoc.data()?.userId !== session.user.id) {
    console.log(`[LOG 4] Planta no encontrada o no pertenece al usuario - ID: ${id}`);
    return NextResponse.json({ error: "Planta no encontrada" }, { status: 404 });
  }

  const plantaData = plantaDoc.data();
  const planta: Planta = { id: plantaDoc.id, ...plantaData } as Planta;
  console.log(`[LOG 5] Planta obtenida de Firestore: ${JSON.stringify(planta, null, 2)}`);

  // Calcular días faltantes para riego
  let diasFaltantesParaRiego = null;
  if (planta.fechaUltimoRiego && planta.frecuenciaRiego) {
    const fechaUltimo = new Date(planta.fechaUltimoRiego);
    const fechaActual = new Date();
    const diffTiempo = fechaActual.getTime() - fechaUltimo.getTime();
    const diffDias = Math.floor(diffTiempo / (1000 * 3600 * 24));
    diasFaltantesParaRiego = planta.frecuenciaRiego - diffDias;

    // Si es negativo, significa que está atrasado
    if (diasFaltantesParaRiego < 0) {
      diasFaltantesParaRiego = 0; // O manejar como overdue, pero por simplicidad lo ponemos en 0
    }

    console.log(`[LOG 6] Cálculo de días faltantes: Último riego=${planta.fechaUltimoRiego}, Frecuencia=${planta.frecuenciaRiego}, Días transcurridos=${diffDias}, Días faltantes=${diasFaltantesParaRiego}`);
  } else {
    console.warn(`[LOG 7] No se puede calcular días faltantes: fechaUltimoRiego=${planta.fechaUltimoRiego}, frecuenciaRiego=${planta.frecuenciaRiego}`);
  }

  // Consultar Open-Meteo para datos de clima
  let datosClima = null;
  if (planta.lat && planta.lon) {
    console.log(`[LOG 8] Coordenadas disponibles - lat: ${planta.lat}, lon: ${planta.lon}. Iniciando consulta a Open-Meteo.`);

    try {
      // Validar coordenadas
      const latNum = parseFloat(planta.lat);
      const lonNum = parseFloat(planta.lon);
      if (isNaN(latNum) || isNaN(lonNum) || latNum < -90 || latNum > 90 || lonNum < -180 || lonNum > 180) {
        console.error(`[LOG 9] Coordenadas inválidas: lat=${planta.lat}, lon=${planta.lon}`);
        return NextResponse.json({ ...planta, diasFaltantesParaRiego, datosClima, imagen: null, error: "Coordenadas inválidas" }, { status: 400 });
      }

      console.log(`[LOG 10] Coordenadas válidas - Construyendo URL: https://api.open-meteo.com/v1/forecast?latitude=${latNum}&longitude=${lonNum}&current=temperature_2m,relative_humidity_2m,precipitation`);

      const weatherResponse = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latNum}&longitude=${lonNum}&current=temperature_2m,relative_humidity_2m,precipitation`,
        { cache: 'no-store' }
      );

      console.log(`[LOG 11] Respuesta de Open-Meteo recibida - Status: ${weatherResponse.status}`);

      if (!weatherResponse.ok) {
        console.error(`[LOG 12] Error en Open-Meteo API: Status ${weatherResponse.status} - ${weatherResponse.statusText}`);
        return NextResponse.json({ ...planta, diasFaltantesParaRiego, datosClima, imagen: null, error: "Error al obtener datos climáticos" }, { status: 500 });
      }

      const weatherData = await weatherResponse.json();
      console.log(`[LOG 13] Datos de Open-Meteo parseados: ${JSON.stringify(weatherData, null, 2)}`);

      if (!weatherData.current) {
        console.error(`[LOG 14] Respuesta de Open-Meteo no contiene 'current': ${JSON.stringify(weatherData)}`);
        return NextResponse.json({ ...planta, diasFaltantesParaRiego, datosClima, imagen: null, error: "Datos climáticos no disponibles" }, { status: 500 });
      }

      datosClima = {
        temperature: weatherData.current.temperature_2m,
        humidity: weatherData.current.relative_humidity_2m,
        precipitation: weatherData.current.precipitation,
      };
      console.log(`[LOG 15] Datos climáticos procesados: ${JSON.stringify(datosClima, null, 2)}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[LOG 16] Error general al consultar Open-Meteo para planta ${planta.id}: ${errorMessage}`);
      return NextResponse.json({ ...planta, diasFaltantesParaRiego, datosClima, imagen: null, error: "Error al obtener datos climáticos" }, { status: 500 });
    }
  } else {
    console.warn(`[LOG 17] Planta ${planta.id} no tiene coordenadas: lat=${planta.lat}, lon=${planta.lon}. No se consulta clima.`);
  }

  // Consultar Unsplash para una imagen (opcional)
  let imagen = null;
  if (planta.nombre) {
    console.log(`[LOG 18] Iniciando consulta a Unsplash para: ${planta.nombre}`);

    try {
      const unsplashResponse = await fetch(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(planta.nombre)}&client_id=${process.env.UNSPLASH_ACCESS_KEY}`
      );
      console.log(`[LOG 19] Respuesta de Unsplash recibida - Status: ${unsplashResponse.status}`);

      const unsplashData = await unsplashResponse.json();
      console.log(`[LOG 20] Datos de Unsplash parseados: ${JSON.stringify(unsplashData, null, 2)}`);

      imagen = unsplashData.results[0]?.urls?.small || null;
      console.log(`[LOG 21] Imagen obtenida: ${imagen}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      console.error(`[LOG 22] Error al consultar Unsplash para planta ${planta.id}: ${errorMessage}`);
    }
  }

  console.log(`[LOG 23] Respuesta final enviada: ${JSON.stringify({ ...planta, diasFaltantesParaRiego, datosClima, imagen }, null, 2)}`);

  return NextResponse.json({ ...planta, diasFaltantesParaRiego, datosClima, imagen });
}