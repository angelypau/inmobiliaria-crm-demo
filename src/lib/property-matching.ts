import { db } from "@/db";
import { properties } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import type { Lead, Property } from "@/types";

export interface PropertyMatch {
  property: Property;
  affinity: number;
}

/**
 * Matching por reglas entre un lead y las propiedades disponibles: coincide
 * tipo de operación, presupuesto, tipo de inmueble y zona. Sin dependencia de
 * IA — si `explainMatches` (claude.ts) está disponible, el caller la usa
 * encima de este resultado solo para añadir una razón en texto.
 */
export async function matchPropertiesForLead(lead: Lead, limit = 5): Promise<PropertyMatch[]> {
  const available = (await db
    .select()
    .from(properties)
    .where(and(eq(properties.operationType, lead.operationType), eq(properties.status, "disponible")))
    .all()) as Property[];

  const scored = available.map((property) => {
    let affinity = 0;

    if (lead.budgetMinCents != null && lead.budgetMaxCents != null) {
      if (property.priceCents >= lead.budgetMinCents && property.priceCents <= lead.budgetMaxCents) {
        affinity += 50;
      } else {
        const budgetMid = (lead.budgetMinCents + lead.budgetMaxCents) / 2;
        const deviation = Math.abs(property.priceCents - budgetMid) / budgetMid;
        affinity += Math.max(0, 30 - deviation * 30);
      }
    } else {
      affinity += 20;
    }

    if (lead.propertyTypeInterest && property.propertyType === lead.propertyTypeInterest) {
      affinity += 30;
    }

    if (lead.zoneInterest) {
      const zone = lead.zoneInterest.toLowerCase();
      if (
        property.city.toLowerCase().includes(zone) ||
        property.neighborhood?.toLowerCase().includes(zone)
      ) {
        affinity += 20;
      }
    }

    return { property, affinity: Math.round(affinity) };
  });

  return scored
    .sort((a, b) => b.affinity - a.affinity)
    .slice(0, limit);
}
