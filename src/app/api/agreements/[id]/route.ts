import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { ownerAgreements } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const updateAgreementSchema = z.object({
  commissionPercent: z.number().int().min(0).max(100).optional(),
  exclusive: z.boolean().optional(),
  status: z.enum(["activo", "vencido", "rescindido"]).optional(),
  endDate: z.string().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = updateAgreementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const existing = await db.select().from(ownerAgreements).where(eq(ownerAgreements.id, id)).get();
  if (!existing) {
    return NextResponse.json({ error: "Acuerdo no encontrado" }, { status: 404 });
  }

  // El % pactado solo afecta a cierres futuros: los deals ya cerrados
  // guardan su propio snapshot de commissionPercent/commissionAmountCents.
  const updated = await db
    .update(ownerAgreements)
    .set({
      ...(parsed.data.commissionPercent !== undefined && { commissionPercent: parsed.data.commissionPercent }),
      ...(parsed.data.exclusive !== undefined && { exclusive: parsed.data.exclusive }),
      ...(parsed.data.status !== undefined && { status: parsed.data.status }),
      ...(parsed.data.endDate !== undefined && {
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      }),
      ...(parsed.data.notes !== undefined && { notes: parsed.data.notes || null }),
    })
    .where(eq(ownerAgreements.id, id))
    .returning()
    .get();

  return NextResponse.json(updated);
}
