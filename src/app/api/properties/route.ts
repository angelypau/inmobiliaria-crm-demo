import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { properties, ownerAgreements } from "@/db/schema";
import { desc, eq, and } from "drizzle-orm";
import { z } from "zod";

const createPropertySchema = z.object({
  ownerId: z.string().min(1, "Selecciona un propietario"),
  agentId: z.string().optional().nullable(),
  title: z.string().trim().min(1, "El título es obligatorio"),
  operationType: z.enum(["venta", "alquiler"]),
  propertyType: z.enum(["piso", "atico", "chalet", "duplex", "estudio", "local", "oficina", "terreno"]),
  address: z.string().trim().min(1, "La dirección es obligatoria"),
  city: z.string().trim().min(1, "La ciudad es obligatoria"),
  neighborhood: z.string().trim().optional().nullable(),
  sizeM2: z.number().int().min(0).default(0),
  rooms: z.number().int().min(0).default(0),
  bathrooms: z.number().int().min(0).default(0),
  priceCents: z.number().int().min(0),
  description: z.string().trim().optional().nullable(),
  features: z.string().trim().optional().nullable(),
  // Acuerdo con el propietario, creado junto con la propiedad
  commissionPercent: z.number().int().min(0).max(100).default(3),
  exclusive: z.boolean().default(false),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const operationType = searchParams.get("operationType");
  const status = searchParams.get("status");

  const conditions = [
    operationType ? eq(properties.operationType, operationType as "venta" | "alquiler") : undefined,
    status ? eq(properties.status, status as never) : undefined,
  ].filter((c): c is NonNullable<typeof c> => c !== undefined);

  const rows = await db
    .select()
    .from(properties)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(properties.createdAt))
    .all();

  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createPropertySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const now = new Date();
  const created = await db
    .insert(properties)
    .values({
      ownerId: parsed.data.ownerId,
      agentId: parsed.data.agentId || null,
      title: parsed.data.title,
      operationType: parsed.data.operationType,
      propertyType: parsed.data.propertyType,
      address: parsed.data.address,
      city: parsed.data.city,
      neighborhood: parsed.data.neighborhood || null,
      sizeM2: parsed.data.sizeM2,
      rooms: parsed.data.rooms,
      bathrooms: parsed.data.bathrooms,
      priceCents: parsed.data.priceCents,
      description: parsed.data.description || null,
      features: parsed.data.features || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();

  await db.insert(ownerAgreements)
    .values({
      ownerId: parsed.data.ownerId,
      propertyId: created.id,
      commissionPercent: parsed.data.commissionPercent,
      exclusive: parsed.data.exclusive,
      startDate: now,
      createdAt: now,
    })
    .run();

  return NextResponse.json(created, { status: 201 });
}
