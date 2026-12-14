import { db } from "@/db";
import { properties, owners } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { PropertiesTable } from "@/components/properties/PropertiesTable";

export const dynamic = "force-dynamic";

export default async function PropertiesPage() {
  const rows = await db
    .select({
      id: properties.id,
      ownerId: properties.ownerId,
      agentId: properties.agentId,
      title: properties.title,
      operationType: properties.operationType,
      propertyType: properties.propertyType,
      address: properties.address,
      city: properties.city,
      neighborhood: properties.neighborhood,
      sizeM2: properties.sizeM2,
      rooms: properties.rooms,
      bathrooms: properties.bathrooms,
      priceCents: properties.priceCents,
      status: properties.status,
      description: properties.description,
      features: properties.features,
      createdAt: properties.createdAt,
      updatedAt: properties.updatedAt,
      ownerName: owners.fullName,
    })
    .from(properties)
    .leftJoin(owners, eq(properties.ownerId, owners.id))
    .orderBy(desc(properties.createdAt))
    .all();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Propiedades</h1>
        <p className="text-muted-foreground">{rows.length} propiedades en cartera</p>
      </div>

      <PropertiesTable properties={rows} />
    </div>
  );
}
