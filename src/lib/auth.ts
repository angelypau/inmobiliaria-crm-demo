import { getIronSession, IronSession, SessionOptions } from "iron-session";
import { cookies } from "next/headers";

export interface SessionData {
  role: "admin";
  loggedInAt: number;
}

function resolveSessionPassword(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;

  // En desarrollo vale un secreto de ejemplo. En producción fallamos al
  // arrancar: con un secreto conocido (y público en GitHub), cualquiera
  // podría forjarse una cookie de sesión válida.
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET no está configurada — es obligatoria en producción (Vercel)."
    );
  }
  return "dev-only-insecure-secret-change-me-0123456789";
}

export const sessionOptions: SessionOptions = {
  password: resolveSessionPassword(),
  cookieName: "inmobiliaria_crm_session",
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // 12h — suficiente para dejar la demo abierta durante una jornada
    maxAge: 60 * 60 * 12,
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export async function requireSession(): Promise<SessionData | null> {
  const session = await getSession();
  if (!session.role) return null;
  return { role: session.role, loggedInAt: session.loggedInAt };
}
