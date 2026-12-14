"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/constants";

interface MatchRow {
  property: { id: string; title: string; city: string; priceCents: number };
  affinity: number;
  reason: string | null;
}

export function LeadMatches({ leadId }: { leadId: string }) {
  const [matches, setMatches] = useState<MatchRow[] | null>(null);
  const [mode, setMode] = useState<"ai" | "rules" | null>(null);

  useEffect(() => {
    fetch(`/api/leads/${leadId}/matches`)
      .then((r) => r.json())
      .then((data) => {
        setMatches(data.matches ?? []);
        setMode(data.mode ?? null);
      })
      .catch(() => setMatches([]));
  }, [leadId]);

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Propiedades sugeridas</p>
        {mode && <span className="text-xs text-muted-foreground">{mode === "ai" ? "sugerido por IA" : "por reglas"}</span>}
      </div>

      {matches === null ? (
        <div className="h-16 animate-pulse bg-muted rounded" />
      ) : matches.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay propiedades disponibles que encajen todavía.</p>
      ) : (
        <div className="space-y-2">
          {matches.map((m) => (
            <Link
              key={m.property.id}
              href={`/propiedades/${m.property.id}`}
              className="flex items-center justify-between text-sm rounded-lg border p-3 hover:bg-accent transition-colors"
            >
              <div>
                <p className="font-medium">{m.property.title}</p>
                <p className="text-muted-foreground">
                  {m.property.city} · {formatCurrency(m.property.priceCents)}
                  {m.reason ? ` — ${m.reason}` : ""}
                </p>
              </div>
              <span className="text-xs text-muted-foreground shrink-0 ml-2">{m.affinity}% afinidad</span>
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
}
