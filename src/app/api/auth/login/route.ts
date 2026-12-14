import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getSession } from "@/lib/auth";

const loginSchema = z.object({
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  if (!passwordHash) {
    return NextResponse.json(
      { error: "El servidor no tiene configurada la contraseña de admin (ADMIN_PASSWORD_HASH)." },
      { status: 500 }
    );
  }

  const isValid = await bcrypt.compare(parsed.data.password, passwordHash);
  if (!isValid) {
    return NextResponse.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }

  const session = await getSession();
  session.role = "admin";
  session.loggedInAt = Date.now();
  await session.save();

  return NextResponse.json({ ok: true });
}
