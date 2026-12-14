import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { owners, properties, ownerAgreements } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";

const updateOwnerSchema = z.object({
  fullName: z.string().trim().min(1, "El nombre es obligatorio").optional(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().email("Email inválido").optional().nullable().or(z.literal("")),
  taxId: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const owner = await db.select().from(owners).where(eq(owners.id, id)).get();
  if (!owner) {
    return NextResponse.json({ error: "Propietario no encontrado" }, { status: 404 });
  }

  const ownerProperties = await db
    .select({
      id: properties.id,
      title: properties.title,
      operationType: properties.operationType,
      status: properties.status,
      priceCents: properties.priceCents,
      commissionPercent: ownerAgreements.commissionPercent,
      exclusive: ownerAgreements.exclusive,
      agreementStatus: ownerAgreements.status,
    })
    .from(properties)
    .leftJoin(ownerAgreements, eq(ownerAgreements.propertyId, properties.id))
    .where(eq(properties.ownerId, id))
    .orderBy(desc(properties.createdAt))
    .all();

  return NextResponse.json({ ...owner, properties: ownerProperties });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateOwnerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const existing = await db.select().from(owners).where(eq(owners.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Propietario no encontrado" }, { status: 404 });
  }

  const updated = await db
    .update(owners)
    .set({
      ...(parsed.data.fullName !== undefined && { fullName: parsed.data.fullName }),
      ...(parsed.data.phone !== undefined && { phone: parsed.data.phone || null }),
      ...(parsed.data.email !== undefined && { email: parsed.data.email || null }),
      ...(parsed.data.taxId !== undefined && { taxId: parsed.data.taxId || null }),
      ...(parsed.data.notes !== undefined && { notes: parsed.data.notes || null }),
      updatedAt: new Date(),
    })
    .where(eq(owners.id, id))
    .returning()
    .get();

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const existing = await db.select().from(owners).where(eq(owners.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Propietario no encontrado" }, { status: 404 });
  }

  const hasProperties = await db.select({ id: properties.id }).from(properties).where(eq(properties.ownerId, id)).get();
  if (hasProperties) {
    return NextResponse.json(
      { error: "No se puede eliminar un propietario con propiedades registradas" },
      { status: 409 }
    );
  }

  await db.delete(owners).where(eq(owners.id, id)).run();
  return NextResponse.json({ ok: true });
}
