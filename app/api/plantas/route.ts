import { db } from "@/lib/firebase";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "../auth/[...nextauth]/route";
import axios from "axios";

// Configuración de la API de Unsplash
const UNSPLASH_API_KEY = process.env.UNSPLASH_ACCESS_KEY || "JQAo04XN-5Sl8aMK9yVbGZSzRNtLzHdkYrgl8X7uUKE"; // Usa variables de entorno
const UNSPLASH_BASE_URL = "https://api.unsplash.com/";

// Función para buscar imagen en Unsplash
async function searchPlantImage(query: string) {
  console.log(`[PLANTAS LOG 15] Buscando imagen en Unsplash para: ${query}`);
  try {
    const response = await axios.get(`${UNSPLASH_BASE_URL}search/photos`, {
      params: {
        client_id: UNSPLASH_API_KEY,
        query: query,
        per_page: 1, // Obtener solo una imagen
      },
    });

    const photos = response.data.results;
    if (photos.length > 0) {
      console.log(`[PLANTAS LOG 16] Imagen encontrada: ${photos[0].urls.regular}`);
      return photos[0].urls.regular; // Devolver la URL de la imagen regular
    } else {
      console.log(`[PLANTAS LOG 17] No se encontraron imágenes para: ${query}`);
      return null;
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    console.error(`[PLANTAS LOG 18] Error al buscar imagen en Unsplash: ${errorMessage}`);
    return null;
  }
}

export async function GET() {
  console.log('[PLANTAS LOG 1] Iniciando GET /api/plantas');
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    console.log('[PLANTAS LOG 2] Error de autenticación: No hay sesión o usuario');
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  console.log(`[PLANTAS LOG 3] Sesión válida - User ID: ${session.user.id}`);

  try {
    const plantasSnapshot = await db
      .collection("plantas")
      .where("userId", "==", session.user.id)
      .get();
    console.log(`[PLANTAS LOG 4] Plantas obtenidas: ${plantasSnapshot.size} documentos`);

    const plantas = plantasSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    console.log(`[PLANTAS LOG 5] Respuesta final: ${JSON.stringify(plantas, null, 2)}`);
    return NextResponse.json(plantas);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    console.error(`[PLANTAS LOG 6] Error al obtener plantas: ${errorMessage}`);
    return NextResponse.json({ error: "Error al obtener las plantas" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  console.log('[PLANTAS LOG 7] Iniciando POST /api/plantas');
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    console.log('[PLANTAS LOG 8] Error de autenticación: No hay sesión o usuario');
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  console.log(`[PLANTAS LOG 9] Sesión válida - User ID: ${session.user.id}`);

  try {
    const body = await request.json();
    const { nombre, nombreCientifico, lat, lon, frecuenciaRiego, fechaUltimoRiego, userId } = body;

    // Validar datos
    if (!nombre || !frecuenciaRiego || !fechaUltimoRiego || !userId) {
      console.log('[PLANTAS LOG 10] Datos faltantes en la solicitud');
      return NextResponse.json({ error: "Faltan datos requeridos (nombre, frecuenciaRiego, fechaUltimoRiego, userId)" }, { status: 400 });
    }

    if (userId !== session.user.id) {
      console.log('[PLANTAS LOG 11] userId no coincide con la sesión');
      return NextResponse.json({ error: "No autorizado: userId no coincide" }, { status: 403 });
    }

    const latNum = parseFloat(lat);
    const lonNum = parseFloat(lon);
    const freqNum = parseInt(frecuenciaRiego, 10);

    if ((lat && (isNaN(latNum) || latNum < -90 || latNum > 90)) || (lon && (isNaN(lonNum) || lonNum < -180 || lonNum > 180))) {
      console.log(`[PLANTAS LOG 12] Coordenadas inválidas: lat=${lat}, lon=${lon}`);
      return NextResponse.json({ error: "Coordenadas inválidas" }, { status: 400 });
    }

    if (isNaN(freqNum) || freqNum <= 0) {
      console.log(`[PLANTAS LOG 13] Frecuencia de riego inválida: ${frecuenciaRiego}`);
      return NextResponse.json({ error: "Frecuencia de riego debe ser un número positivo" }, { status: 400 });
    }

    // Validar fechaUltimoRiego como ISO string válida
    const fechaDate = new Date(fechaUltimoRiego);
    if (isNaN(fechaDate.getTime())) {
      console.log(`[PLANTAS LOG 14] Fecha de último riego inválida: ${fechaUltimoRiego}`);
      return NextResponse.json({ error: "Fecha de último riego inválida" }, { status: 400 });
    }

    // Buscar imagen en Unsplash
    const imageUrl = await searchPlantImage(nombre);

    // Preparar datos de la planta
    const plantaData = {
      nombre,
      nombreCientifico: nombreCientifico || null,
      lat: lat || null,
      lon: lon || null,
      frecuenciaRiego: freqNum,
      fechaUltimoRiego,
      imagen: imageUrl || null, // Incluir la URL de la imagen o null si no se encontró
      userId,
      createdAt: new Date().toISOString(),
    };

    console.log(`[PLANTAS LOG 19] Guardando planta: ${JSON.stringify(plantaData, null, 2)}`);

    // Guardar en Firebase
    const docRef = await db.collection("plantas").add(plantaData);
    console.log(`[PLANTAS LOG 20] Planta guardada con ID: ${docRef.id}`);

    return NextResponse.json({ id: docRef.id, ...plantaData }, { status: 201 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    console.error(`[PLANTAS LOG 21] Error al guardar planta: ${errorMessage}`);
    return NextResponse.json({ error: "Error al guardar la planta" }, { status: 500 });
  }
}