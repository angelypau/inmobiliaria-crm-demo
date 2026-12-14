import { createClient } from "@libsql/client";
import fs from "fs";

const url = process.env.TURSO_DATABASE_URL ?? "file:./data/crm.db";
if (url.startsWith("file:") && !fs.existsSync("data")) {
  fs.mkdirSync("data", { recursive: true });
}

const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

// tsx ejecuta este script en modo CJS (no soporta top-level await), así que
// todo el cuerpo va envuelto en una función async invocada al final.
async function main() {

console.log("Sembrando datos ficticios de Inmobiliaria Horizonte...");

const DAY = 86400;
const nowSeconds = () => Math.floor(Date.now() / 1000);

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ---------------------------------------------------------------------------
// Agente admin
// ---------------------------------------------------------------------------
const adminAgent = { id: crypto.randomUUID(), fullName: "Admin", email: "admin@horizonte.demo", color: "#0f766e" };

await client.execute({
  sql: `INSERT OR IGNORE INTO agents (id, full_name, email, role, color, active, created_at) VALUES (?, ?, ?, 'admin', ?, 1, ?)`,
  args: [adminAgent.id, adminAgent.fullName, adminAgent.email, adminAgent.color, nowSeconds() - 200 * DAY],
});

console.log("Creado 1 agente admin");

// ---------------------------------------------------------------------------
// Propietarios
// ---------------------------------------------------------------------------
const firstNames = ["María", "Carmen", "Lucía", "Sofía", "Elena", "Antonio", "Manuel", "José", "Javier", "Carlos", "Isabel", "Cristina", "Alejandro", "Diego", "Marta"];
const lastNames = ["García", "Martínez", "López", "Sánchez", "Pérez", "Gómez", "Fernández", "Ruiz", "Díaz", "Moreno", "Álvarez", "Romero", "Navarro", "Torres"];

const owners = Array.from({ length: 10 }, () => ({
  id: crypto.randomUUID(),
  fullName: `${pick(firstNames)} ${pick(lastNames)}`,
  phone: `6${randomInt(10000000, 99999999)}`,
  email: null as string | null,
}));

for (const o of owners) {
  const created = nowSeconds() - randomInt(30, 400) * DAY;
  await client.execute({
    sql: `INSERT OR IGNORE INTO owners (id, full_name, phone, email, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
    args: [o.id, o.fullName, o.phone, o.email, created, created],
  });
}
console.log(`Creados ${owners.length} propietarios`);

// ---------------------------------------------------------------------------
// Propiedades + acuerdos con el propietario
// ---------------------------------------------------------------------------
const cities = ["Barcelona", "Badalona", "Sabadell", "Terrassa", "Sant Cugat", "Mataró"];
const neighborhoods = ["Eixample", "Gràcia", "Sants", "Sant Antoni", "Poblenou", "Les Corts", null];
const propertyTypes = ["piso", "atico", "chalet", "duplex", "estudio", "local", "oficina", "terreno"] as const;
const operationTypes = ["venta", "alquiler"] as const;

interface SeedProperty {
  id: string;
  ownerId: string;
  title: string;
  operationType: (typeof operationTypes)[number];
  propertyType: (typeof propertyTypes)[number];
  address: string;
  city: string;
  neighborhood: string | null;
  sizeM2: number;
  rooms: number;
  bathrooms: number;
  priceCents: number;
  status: string;
}

const streets = ["Carrer de Balmes", "Carrer de Muntaner", "Avinguda Diagonal", "Carrer d'Aragó", "Carrer de Provença", "Passeig de Gràcia", "Carrer del Rec"];

const properties: SeedProperty[] = Array.from({ length: 20 }, (_, i) => {
  const operationType = pick(operationTypes);
  const propertyType = pick(propertyTypes);
  const sizeM2 = randomInt(35, 220);
  const priceCents =
    operationType === "venta"
      ? randomInt(1500, 9000) * 1000 * 100
      : randomInt(600, 2800) * 100;
  const statusPool = ["disponible", "disponible", "disponible", "reservada", "retirada"];

  return {
    id: crypto.randomUUID(),
    ownerId: pick(owners).id,
    title: `${propertyType === "piso" ? "Piso" : propertyType === "atico" ? "Ático" : propertyType === "chalet" ? "Chalet" : propertyType === "duplex" ? "Dúplex" : propertyType === "estudio" ? "Estudio" : propertyType === "local" ? "Local" : propertyType === "oficina" ? "Oficina" : "Terreno"} ${i % 2 === 0 ? "luminoso" : "reformado"} en ${pick(neighborhoods) ?? pick(cities)}`,
    operationType,
    propertyType,
    address: `${pick(streets)}, ${randomInt(1, 200)}`,
    city: pick(cities),
    neighborhood: pick(neighborhoods),
    sizeM2,
    rooms: randomInt(1, 5),
    bathrooms: randomInt(1, 3),
    priceCents,
    status: pick(statusPool),
  };
});

for (const p of properties) {
  const created = nowSeconds() - randomInt(5, 300) * DAY;
  await client.execute({
    sql: `INSERT OR IGNORE INTO properties
      (id, owner_id, agent_id, title, operation_type, property_type, address, city, neighborhood, size_m2, rooms, bathrooms, price_cents, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      p.id, p.ownerId, adminAgent.id, p.title, p.operationType, p.propertyType,
      p.address, p.city, p.neighborhood, p.sizeM2, p.rooms, p.bathrooms, p.priceCents, p.status, created, created,
    ],
  });
  await client.execute({
    sql: `INSERT OR IGNORE INTO owner_agreements (id, owner_id, property_id, commission_percent, exclusive, start_date, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'activo', ?)`,
    args: [crypto.randomUUID(), p.ownerId, p.id, randomInt(2, 5), Math.random() > 0.6 ? 1 : 0, created, created],
  });
}
console.log(`Creadas ${properties.length} propiedades con su acuerdo de propietario`);

// ---------------------------------------------------------------------------
// Pipeline de leads
// ---------------------------------------------------------------------------
const stages = [
  { id: crypto.randomUUID(), name: "Nuevo", order: 1, color: "#7c3aed", isWon: 0, isLost: 0 },
  { id: crypto.randomUUID(), name: "Contactado", order: 2, color: "#2563eb", isWon: 0, isLost: 0 },
  { id: crypto.randomUUID(), name: "Visita agendada", order: 3, color: "#0891b2", isWon: 0, isLost: 0 },
  { id: crypto.randomUUID(), name: "Oferta", order: 4, color: "#d97706", isWon: 0, isLost: 0 },
  { id: crypto.randomUUID(), name: "Cerrado", order: 5, color: "#16a34a", isWon: 1, isLost: 0 },
  { id: crypto.randomUUID(), name: "Perdido", order: 6, color: "#64748b", isWon: 0, isLost: 1 },
];

for (const s of stages) {
  await client.execute({
    sql: `INSERT OR IGNORE INTO pipeline_stages (id, name, "order", color, is_won, is_lost) VALUES (?, ?, ?, ?, ?, ?)`,
    args: [s.id, s.name, s.order, s.color, s.isWon, s.isLost],
  });
}
console.log(`Creadas ${stages.length} etapas de pipeline`);

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------
const leadSources = ["web", "portal_inmobiliario", "referido", "redes_sociales", "puerta_fria"];
const zones = ["Eixample", "Gràcia", "Sants", "Poblenou", "Sant Cugat", null];

// Distribución realista: más leads en las primeras etapas que en cerrado/perdido.
function weightedStage() {
  const r = Math.random();
  if (r < 0.3) return stages[0];
  if (r < 0.55) return stages[1];
  if (r < 0.72) return stages[2];
  if (r < 0.85) return stages[3];
  if (r < 0.93) return stages[4];
  return stages[5];
}

const leads = Array.from({ length: 30 }, () => {
  const operationType = pick(operationTypes);
  const budgetBase = operationType === "venta" ? randomInt(1500, 8000) * 1000 : randomInt(600, 2500);
  const budgetMinCents = Math.round(budgetBase * 0.85 * 100);
  const budgetMaxCents = Math.round(budgetBase * 1.15 * 100);
  const stage = weightedStage();

  return {
    id: crypto.randomUUID(),
    fullName: `${pick(firstNames)} ${pick(lastNames)}`,
    phone: Math.random() > 0.1 ? `6${randomInt(10000000, 99999999)}` : null,
    email: Math.random() > 0.2 ? `lead${randomInt(100, 999)}@example.com` : null,
    operationType,
    budgetMinCents,
    budgetMaxCents,
    propertyTypeInterest: pick(propertyTypes),
    zoneInterest: pick(zones),
    source: pick(leadSources),
    stageId: stage.id,
    stageMeta: stage,
  };
});

const eventDescriptions = [
  "Primer contacto por teléfono, interesado en ver opciones.",
  "Enviado listado de propiedades que encajan con su presupuesto.",
  "Confirmó disponibilidad para visitar esta semana.",
  "Pidió más información sobre gastos de comunidad.",
  "Sin respuesta tras dos intentos de contacto.",
];

for (const l of leads) {
  const createdAt = nowSeconds() - randomInt(2, 180) * DAY;
  const eventCount = randomInt(0, 4);
  const lastContactAt = eventCount > 0 ? createdAt + randomInt(1, 20) * DAY : null;

  // Score/temperatura coherentes con el nº de eventos y datos disponibles (misma fórmula que lib/lead-scoring.ts).
  let score = 20;
  if (l.phone) score += 15;
  if (l.email) score += 10;
  score += 15; // budget siempre presente en el seed
  score += Math.min(eventCount * 8, 30);
  if (lastContactAt) {
    const days = Math.floor((nowSeconds() - lastContactAt) / DAY);
    if (days > 30) score -= 20;
    else if (days > 14) score -= 10;
    else if (days > 7) score -= 5;
  } else {
    score -= 10;
  }
  score = Math.max(0, Math.min(100, score));
  const temperature = score >= 65 ? "caliente" : score >= 35 ? "tibio" : "frio";

  await client.execute({
    sql: `INSERT OR IGNORE INTO leads
      (id, full_name, phone, email, operation_type, budget_min_cents, budget_max_cents, property_type_interest, zone_interest, source, stage_id, agent_id, score, temperature, last_contact_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      l.id, l.fullName, l.phone, l.email, l.operationType, l.budgetMinCents, l.budgetMaxCents,
      l.propertyTypeInterest, l.zoneInterest, l.source, l.stageId, adminAgent.id, score, temperature,
      lastContactAt, createdAt, createdAt,
    ],
  });

  for (let i = 0; i < eventCount; i++) {
    await client.execute({
      sql: `INSERT OR IGNORE INTO lead_events (id, lead_id, event_type, description, created_at) VALUES (?, ?, ?, ?, ?)`,
      args: [crypto.randomUUID(), l.id, pick(["nota", "llamada", "email"]), pick(eventDescriptions), createdAt + (i + 1) * randomInt(1, 5) * DAY],
    });
  }
}
console.log(`Creados ${leads.length} leads con su historial de eventos`);

// ---------------------------------------------------------------------------
// Visitas — sin solapes para el agente admin
// ---------------------------------------------------------------------------
const availableProperties = properties.filter((p) => p.status === "disponible");
const visitSlots: Array<{ start: number; end: number }> = [];

function findFreeSlot(durationMinutes: number, dayOffset: number): number {
  const dayStart = nowSeconds() + dayOffset * DAY;
  for (let attempt = 0; attempt < 10; attempt++) {
    const hour = randomInt(9, 18);
    const start = Math.floor(dayStart / DAY) * DAY + hour * 3600;
    const end = start + durationMinutes * 60;
    const overlaps = visitSlots.some((s) => start < s.end && end > s.start);
    if (!overlaps) {
      visitSlots.push({ start, end });
      return start;
    }
  }
  // fallback: slot al final del día, no crítico para una demo
  const start = Math.floor(dayStart / DAY) * DAY + 19 * 3600;
  visitSlots.push({ start, end: start + durationMinutes * 60 });
  return start;
}

const visitCount = 15;
for (let i = 0; i < visitCount; i++) {
  const dayOffset = randomInt(-10, 10); // mezcla pasadas y futuras
  const durationMinutes = 30;
  const scheduledAt = findFreeSlot(durationMinutes, dayOffset);
  const status = dayOffset < 0 ? pick(["completada", "completada", "no_show", "cancelada"]) : "agendada";
  const lead = pick(leads);
  const property = pick(availableProperties.length > 0 ? availableProperties : properties);

  await client.execute({
    sql: `INSERT OR IGNORE INTO visits (id, lead_id, property_id, agent_id, scheduled_at, duration_minutes, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [crypto.randomUUID(), lead.id, property.id, adminAgent.id, scheduledAt, durationMinutes, status, scheduledAt - DAY, scheduledAt - DAY],
  });
}
console.log(`Creadas ${visitCount} visitas`);

// ---------------------------------------------------------------------------
// Cierres — sobre propiedades reservadas/vendidas de ejemplo
// ---------------------------------------------------------------------------
const dealCandidates = properties.filter((p) => p.status !== "retirada").slice(0, 8);

for (const p of dealCandidates) {
  const commissionPercent = randomInt(2, 5);
  const commissionAmountCents = Math.round((p.priceCents * commissionPercent) / 100);
  const closedAt = nowSeconds() - randomInt(1, 90) * DAY;
  const lead = pick(leads);

  await client.execute({
    sql: `INSERT OR IGNORE INTO deals
      (id, lead_id, property_id, owner_id, agent_id, operation_type, closing_price_cents, commission_percent, commission_amount_cents, closed_at, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cerrado', ?)`,
    args: [crypto.randomUUID(), lead.id, p.id, p.ownerId, adminAgent.id, p.operationType, p.priceCents, commissionPercent, commissionAmountCents, closedAt, closedAt],
  });
  await client.execute({
    sql: `UPDATE properties SET status = ? WHERE id = ?`,
    args: [p.operationType === "venta" ? "vendida" : "alquilada", p.id],
  });
}
console.log(`Creados ${dealCandidates.length} cierres`);

// ---------------------------------------------------------------------------
// Ajustes del CRM
// ---------------------------------------------------------------------------
await client.execute({
  sql: `INSERT OR IGNORE INTO crm_settings (key, value) VALUES (?, ?)`,
  args: ["agency_name", "Inmobiliaria Horizonte"],
});
await client.execute({
  sql: `INSERT OR IGNORE INTO crm_settings (key, value) VALUES (?, ?)`,
  args: ["business_hours", "L-V 9:00-14:00 y 16:00-19:30"],
});
await client.execute({
  sql: `INSERT OR IGNORE INTO crm_settings (key, value) VALUES (?, ?)`,
  args: ["default_commission_percent", "3"],
});

console.log("\nDatos ficticios de Inmobiliaria Horizonte listos.");
client.close();

}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
