import { NextRequest } from "next/server";
import { db } from "@/db";
import { properties, owners, leads, deals } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatDate, formatCurrency, PROPERTY_TYPE_LABELS } from "@/lib/constants";

function escapeCSV(value: string | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCSV(headers: string[], rows: string[][]): string {
  const headerLine = headers.map(escapeCSV).join(",");
  const dataLines = rows.map((row) => row.map(escapeCSV).join(","));
  return [headerLine, ...dataLines].join("\n");
}

function csvResponse(csv: string, filename: string): Response {
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "properties";
  const today = new Date().toISOString().split("T")[0];

  if (type === "properties") {
    const rows = await db
      .select({
        title: properties.title,
        operationType: properties.operationType,
        propertyType: properties.propertyType,
        city: properties.city,
        priceCents: properties.priceCents,
        status: properties.status,
        ownerName: owners.fullName,
        createdAt: properties.createdAt,
      })
      .from(properties)
      .leftJoin(owners, eq(properties.ownerId, owners.id))
      .orderBy(desc(properties.createdAt))
      .all();

    const headers = ["Título", "Operación", "Tipo", "Ciudad", "Precio", "Estado", "Propietario", "Fecha de alta"];
    const csvRows = rows.map((p) => [
      p.title,
      p.operationType,
      PROPERTY_TYPE_LABELS[p.propertyType as keyof typeof PROPERTY_TYPE_LABELS] ?? p.propertyType,
      p.city,
      formatCurrency(p.priceCents),
      p.status,
      p.ownerName || "",
      formatDate(p.createdAt),
    ]);

    return csvResponse(buildCSV(headers, csvRows), `propiedades-${today}.csv`);
  }

  if (type === "leads") {
    const allLeads = await db.select().from(leads).orderBy(desc(leads.createdAt)).all();

    const headers = ["Nombre", "Teléfono", "Email", "Operación", "Presupuesto min", "Presupuesto max", "Origen", "Temperatura", "Score", "Último contacto", "Fecha de alta"];
    const rows = allLeads.map((l) => [
      l.fullName,
      l.phone || "",
      l.email || "",
      l.operationType,
      l.budgetMinCents ? formatCurrency(l.budgetMinCents) : "",
      l.budgetMaxCents ? formatCurrency(l.budgetMaxCents) : "",
      l.source,
      l.temperature,
      l.score.toString(),
      formatDate(l.lastContactAt),
      formatDate(l.createdAt),
    ]);

    return csvResponse(buildCSV(headers, rows), `leads-${today}.csv`);
  }

  if (type === "deals") {
    const rows = await db
      .select({
        closedAt: deals.closedAt,
        operationType: deals.operationType,
        closingPriceCents: deals.closingPriceCents,
        commissionPercent: deals.commissionPercent,
        commissionAmountCents: deals.commissionAmountCents,
        propertyTitle: properties.title,
        ownerName: owners.fullName,
      })
      .from(deals)
      .leftJoin(properties, eq(deals.propertyId, properties.id))
      .leftJoin(owners, eq(deals.ownerId, owners.id))
      .orderBy(desc(deals.closedAt))
      .all();

    const headers = ["Fecha de cierre", "Propiedad", "Propietario", "Operación", "Precio de cierre", "% comisión", "Comisión"];
    const csvRows = rows.map((d) => [
      formatDate(d.closedAt),
      d.propertyTitle || "",
      d.ownerName || "",
      d.operationType,
      formatCurrency(d.closingPriceCents),
      `${d.commissionPercent}%`,
      formatCurrency(d.commissionAmountCents),
    ]);

    return csvResponse(buildCSV(headers, csvRows), `cierres-${today}.csv`);
  }

  return new Response("Tipo inválido. Use ?type=properties, ?type=leads o ?type=deals", {
    status: 400,
  });
}
