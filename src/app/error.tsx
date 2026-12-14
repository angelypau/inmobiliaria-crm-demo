"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

// Error boundary global del App Router: si una carga falla (p. ej. la base de
// datos no responde), se muestra esto en vez del error crudo de Next.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <AlertTriangle className="h-8 w-8 text-destructive" />
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Algo ha ido mal</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          No se pudo cargar esta sección. Suele ser un fallo puntual de conexión — prueba de nuevo.
        </p>
      </div>
      <Button onClick={reset} className="gap-2">
        <RotateCcw className="h-4 w-4" />
        Reintentar
      </Button>
    </div>
  );
}
