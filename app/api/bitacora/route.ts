import { db } from "@/lib/firebase";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { descripcion } = await request.json();
  if (!descripcion) return NextResponse.json({ error: "Falta descripción" }, { status: 400 });

  const bitacora = {
    userId: session.user.id,
    fecha: new Date(),
    descripcion,
  };
  const result = await db.collection("bitacoras").add(bitacora);
  return NextResponse.json({ id: result.id, ...bitacora });
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const snapshot = await db.collection("bitacoras").where("userId", "==", session.user.id).get();
  const bitacoras = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  return NextResponse.json(bitacoras);
}