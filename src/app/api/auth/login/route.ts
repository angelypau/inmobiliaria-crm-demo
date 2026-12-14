import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { isRateLimited, recordFailure } from "@/lib/rate-limit";

const loginSchema = z.object({
  password: z.string().min(1, "La contraseña es obligatoria"),
});

// 5 fallos por IP cada 15 minutos. Solo en producción: en local no queremos
// autobloquearnos mientras probamos la contraseña.
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function clientKey(request: NextRequest): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `login:${ip ?? "unknown"}`;
}

export async function POST(request: NextRequest) {
  const key = clientKey(request);

  if (process.env.NODE_ENV === "production" && isRateLimited(key, MAX_ATTEMPTS, WINDOW_MS)) {
    return NextResponse.json(
      { error: "Demasiados intentos fallidos. Espera 15 minutos y vuelve a probar." },
      { status: 429 }
    );
  }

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
    if (process.env.NODE_ENV === "production") {
      recordFailure(key, WINDOW_MS);
    }
    return NextResponse.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }

  const session = await getSession();
  session.role = "admin";
  session.loggedInAt = Date.now();
  await session.save();

  return NextResponse.json({ ok: true });
}
