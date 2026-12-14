#!/usr/bin/env npx tsx

/**
 * Inmobiliaria CRM Demo initialization script.
 * El esquema se gestiona con `npm run db:push` (drizzle-kit), no aquí — este
 * script solo siembra datos ficticios opcionalmente.
 *
 * Usage:
 *   npx tsx scripts/init.ts          # No-op, recuerda correr db:push
 *   npx tsx scripts/init.ts --seed   # Solo datos demo
 */

const shouldSeed = process.argv.includes("--seed");

console.log("Inmobiliaria CRM Demo — recuerda ejecutar 'npm run db:push' antes de usar la app por primera vez (o tras cambiar el schema).");

if (shouldSeed) {
  console.log("\nSeeding demo data...");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const cp = require("child_process");
  cp.execSync("npx tsx src/db/seed.ts", { stdio: "inherit", cwd: process.cwd() });
}

console.log("\nListo. Run 'npm run dev' to start the development server.");
console.log("Open http://localhost:3000 to access your CRM.");
