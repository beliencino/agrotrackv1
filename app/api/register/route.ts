import { db } from "@/lib/firebase";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  const { email, password, name } = await request.json();
  if (!email || !password) {
    return NextResponse.json({ error: "Falta email o contraseña" }, { status: 400 });
  }

  const userSnapshot = await db.collection("users").where("email", "==", email).get();
  if (!userSnapshot.empty) {
    return NextResponse.json({ error: "El usuario ya existe" }, { status: 400 });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  const user = { email, password: hashedPassword, name };
  const result = await db.collection("users").add(user);

  return NextResponse.json({ id: result.id, email, name });
}