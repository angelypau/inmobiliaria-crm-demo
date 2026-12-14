import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({ password: z.string().min(4, "Mínimo 4 caracteres") });

// Utilidad para la pantalla de Ajustes: genera el hash que hay que pegar en
// ADMIN_PASSWORD_HASH — no hay tabla de usuarios que actualizar en esta demo.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const hash = await bcrypt.hash(parsed.data.password, 10);
  return NextResponse.json({ hash });
}
