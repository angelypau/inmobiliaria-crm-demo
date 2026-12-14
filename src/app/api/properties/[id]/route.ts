import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { properties, owners, agents, ownerAgreements, visits, deals } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";

const updatePropertySchema = z.object({
  agentId: z.string().optional().nullable(),
  title: z.string().trim().min(1).optional(),
  address: z.string().trim().min(1).optional(),
  city: z.string().trim().min(1).optional(),
  neighborhood: z.string().trim().optional().nullable(),
  sizeM2: z.number().int().min(0).optional(),
  rooms: z.number().int().min(0).optional(),
  bathrooms: z.number().int().min(0).optional(),
  priceCents: z.number().int().min(0).optional(),
  status: z.enum(["disponible", "reservada", "vendida", "alquilada", "retirada"]).optional(),
  description: z.string().trim().optional().nullable(),
  features: z.string().trim().optional().nullable(),
});

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const property = await db.select().from(properties).where(eq(properties.id, id)).get();
  if (!property) {
    return NextResponse.json({ error: "Propiedad no encontrada" }, { status: 404 });
  }

  const owner = await db.select().from(owners).where(eq(owners.id, property.ownerId)).get();
  const agent = property.agentId ? await db.select().from(agents).where(eq(agents.id, property.agentId)).get() : null;
  const agreement = await db
    .select()
    .from(ownerAgreements)
    .where(eq(ownerAgreements.propertyId, id))
    .orderBy(desc(ownerAgreements.createdAt))
    .get();

  const propertyVisits = await db
    .select()
    .from(visits)
    .where(eq(visits.propertyId, id))
    .orderBy(desc(visits.scheduledAt))
    .all();

  const propertyDeal = await db.select().from(deals).where(eq(deals.propertyId, id)).get();

  return NextResponse.json({ ...property, owner, agent, agreement, visits: propertyVisits, deal: propertyDeal });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updatePropertySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const existing = await db.select().from(properties).where(eq(properties.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Propiedad no encontrada" }, { status: 404 });
  }

  const updated = await db
    .update(properties)
    .set({
      ...(parsed.data.agentId !== undefined && { agentId: parsed.data.agentId || null }),
      ...(parsed.data.title !== undefined && { title: parsed.data.title }),
      ...(parsed.data.address !== undefined && { address: parsed.data.address }),
      ...(parsed.data.city !== undefined && { city: parsed.data.city }),
      ...(parsed.data.neighborhood !== undefined && { neighborhood: parsed.data.neighborhood || null }),
      ...(parsed.data.sizeM2 !== undefined && { sizeM2: parsed.data.sizeM2 }),
      ...(parsed.data.rooms !== undefined && { rooms: parsed.data.rooms }),
      ...(parsed.data.bathrooms !== undefined && { bathrooms: parsed.data.bathrooms }),
      ...(parsed.data.priceCents !== undefined && { priceCents: parsed.data.priceCents }),
      ...(parsed.data.status !== undefined && { status: parsed.data.status }),
      ...(parsed.data.description !== undefined && { description: parsed.data.description || null }),
      ...(parsed.data.features !== undefined && { features: parsed.data.features || null }),
      updatedAt: new Date(),
    })
    .where(eq(properties.id, id))
    .returning()
    .get();

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const existing = await db.select().from(properties).where(eq(properties.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Propiedad no encontrada" }, { status: 404 });
  }

  const hasDeal = await db.select({ id: deals.id }).from(deals).where(eq(deals.propertyId, id)).get();
  if (hasDeal) {
    return NextResponse.json({ error: "No se puede eliminar una propiedad con un cierre registrado" }, { status: 409 });
  }

  await db.delete(visits).where(eq(visits.propertyId, id)).run();
  await db.delete(ownerAgreements).where(eq(ownerAgreements.propertyId, id)).run();
  await db.delete(properties).where(eq(properties.id, id)).run();
  return NextResponse.json({ ok: true });
}
