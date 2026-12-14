import { NextRequest } from "next/server";
import { db } from "@/db";
import { properties, leads, owners } from "@/db/schema";
import { or, like, desc } from "drizzle-orm";
import { formatCurrency } from "@/lib/constants";

const MAX_RESULTS = 5;

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 2) {
    return Response.json({ properties: [], leads: [], owners: [] });
  }

  const pattern = `%${q}%`;

  // Las 3 búsquedas son independientes: en paralelo. Esta ruta se dispara por
  // cada tecla (comando de búsqueda), así que cada viaje de red en secuencia
  // se nota directamente en la latencia.
  const [propertyRows, leadRows, ownerRows] = await Promise.all([
    db
      .select({ id: properties.id, title: properties.title, city: properties.city, priceCents: properties.priceCents })
      .from(properties)
      .where(or(like(properties.title, pattern), like(properties.city, pattern), like(properties.address, pattern)))
      .orderBy(desc(properties.createdAt))
      .limit(MAX_RESULTS)
      .all(),
    db
      .select({ id: leads.id, name: leads.fullName, phone: leads.phone, email: leads.email })
      .from(leads)
      .where(or(like(leads.fullName, pattern), like(leads.phone, pattern), like(leads.email, pattern)))
      .orderBy(desc(leads.createdAt))
      .limit(MAX_RESULTS)
      .all(),
    db
      .select({ id: owners.id, name: owners.fullName, phone: owners.phone, email: owners.email })
      .from(owners)
      .where(or(like(owners.fullName, pattern), like(owners.phone, pattern), like(owners.email, pattern)))
      .orderBy(desc(owners.createdAt))
      .limit(MAX_RESULTS)
      .all(),
  ]);

  const propertyResults = propertyRows.map((r) => ({
    id: r.id,
    name: r.title,
    sub: `${r.city} · ${formatCurrency(r.priceCents)}`,
    type: "property" as const,
    href: `/propiedades/${r.id}`,
  }));

  const leadResults = leadRows.map((r) => ({
    id: r.id,
    name: r.name,
    sub: r.phone || r.email || "",
    type: "lead" as const,
    href: `/leads/${r.id}`,
  }));

  const ownerResults = ownerRows.map((r) => ({
    id: r.id,
    name: r.name,
    sub: r.phone || r.email || "",
    type: "owner" as const,
    href: `/propietarios/${r.id}`,
  }));

  return Response.json({
    properties: propertyResults,
    leads: leadResults,
    owners: ownerResults,
  });
}
