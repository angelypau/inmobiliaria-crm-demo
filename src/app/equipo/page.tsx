import { db } from "@/db";
import { agents } from "@/db/schema";
import { asc } from "drizzle-orm";
import { AgentsTable } from "@/components/agents/AgentsTable";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const allAgents = await db.select().from(agents).orderBy(asc(agents.fullName)).all();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Equipo</h1>
        <p className="text-muted-foreground">Hoy solo el admin inicia sesión — el resto del equipo queda listo para asignarles trabajo cuando se active el acceso multiusuario.</p>
      </div>
      <AgentsTable agents={allAgents} />
    </div>
  );
}
