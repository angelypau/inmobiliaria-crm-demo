import { Loader2 } from "lucide-react";

// Loading global del App Router: mientras el Server Component espera datos de
// la base de datos (remota en producción), se muestra esto en vez de una
// pantalla en blanco.
export default function Loading() {
  return (
    <div className="flex h-[60vh] items-center justify-center" role="status" aria-label="Cargando">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}
