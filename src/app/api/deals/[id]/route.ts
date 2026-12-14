import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { deals, properties } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const existing = await db.select().from(deals).where(eq(deals.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Cierre no encontrado" }, { status: 404 });
  }

  // Revertir el cierre libera la propiedad de nuevo (ej. una venta se cae).
  await db.update(properties).set({ status: "disponible", updatedAt: new Date() }).where(eq(properties.id, existing.propertyId));
  await db.delete(deals).where(eq(deals.id, id));
  return NextResponse.json({ ok: true });
}
