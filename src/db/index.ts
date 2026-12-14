import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";
import fs from "fs";

const url = process.env.TURSO_DATABASE_URL ?? "file:./data/crm.db";

// Modo embebido local: asegurar que existe la carpeta data/ (ruta estática a
// propósito — path.join/resolve dinámico hace que Turbopack rastree todo el
// proyecto como dependencia del bundle serverless).
if (url.startsWith("file:")) {
  if (!fs.existsSync("data")) {
    fs.mkdirSync("data", { recursive: true });
  }
}

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
