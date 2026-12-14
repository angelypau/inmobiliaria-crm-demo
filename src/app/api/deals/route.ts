import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { deals, properties, leads, owners, ownerAgreements } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { calculateCommission } from "@/lib/commission";

const createDealSchema = z.object({
  leadId: z.string().min(1, "Selecciona un lead"),
  propertyId: z.string().min(1, "Selecciona una propiedad"),
  agentId: z.string().optional().nullable(),
  closingPriceCents: z.number().int().min(1, "El precio de cierre es obligatorio"),
  commissionPercent: z.number().int().min(0).max(100),
  notes: z.string().trim().optional().nullable(),
});

export async function GET() {
  const rows = await db
    .select({
      id: deals.id,
      operationType: deals.operationType,
      closingPriceCents: deals.closingPriceCents,
      commissionPercent: deals.commissionPercent,
      commissionAmountCents: deals.commissionAmountCents,
      closedAt: deals.closedAt,
      status: deals.status,
      propertyTitle: properties.title,
      leadName: leads.fullName,
      ownerName: owners.fullName,
    })
    .from(deals)
    .leftJoin(properties, eq(deals.propertyId, properties.id))
    .leftJoin(leads, eq(deals.leadId, leads.id))
    .leftJoin(owners, eq(deals.ownerId, owners.id))
    .orderBy(desc(deals.closedAt))
    .all();

  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = createDealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const property = await db.select().from(properties).where(eq(properties.id, parsed.data.propertyId)).get();
  if (!property) {
    return NextResponse.json({ error: "Propiedad no encontrada" }, { status: 404 });
  }

  const existingDeal = await db.select({ id: deals.id }).from(deals).where(eq(deals.propertyId, parsed.data.propertyId)).get();
  if (existingDeal) {
    return NextResponse.json({ error: "Esta propiedad ya tiene un cierre registrado" }, { status: 409 });
  }

  const commissionAmountCents = calculateCommission(parsed.data.closingPriceCents, parsed.data.commissionPercent);
  const now = new Date();

  const created = await db
    .insert(deals)
    .values({
      leadId: parsed.data.leadId,
      propertyId: parsed.data.propertyId,
      ownerId: property.ownerId,
      agentId: parsed.data.agentId || property.agentId || null,
      operationType: property.operationType,
      closingPriceCents: parsed.data.closingPriceCents,
      commissionPercent: parsed.data.commissionPercent,
      commissionAmountCents,
      closedAt: now,
      notes: parsed.data.notes || null,
      createdAt: now,
    })
    .returning()
    .get();

  await db.update(properties)
    .set({ status: property.operationType === "venta" ? "vendida" : "alquilada", updatedAt: now })
    .where(eq(properties.id, property.id))
    .run();

  await db.update(ownerAgreements)
    .set({ status: "vencido" })
    .where(eq(ownerAgreements.propertyId, property.id))
    .run();

  return NextResponse.json(created, { status: 201 });
}
