# Log de premium-audit — Inmobiliaria CRM Demo

> Bucle de auditoría de calidad previo al deploy (fase 2.5 de all-deploy).
> Una entrada por ronda; el bucle solo cierra con 0 hallazgos Alto/Medio nuevos
> y confirmación humana explícita.

## Ronda 1 — 2026-12-14
Nota: 7.5/10 al inicio de la ronda (~9 tras aplicar fixes)
Dimensiones cubiertas: seguridad, rendimiento, deuda técnica, UX premium,
valor-precio (saltado: proyecto de portfolio sin precio de venta),
extra: export CSV + búsqueda global + kanban en móvil.

Hallazgos:
- 🟠 Rate limiting ausente en `/api/auth/login` (URL pública → fuerza bruta).
- 🟠 Sin `loading.tsx`/`error.tsx` → pantallas en blanco al navegar y errores crudos.
- 🟠 `getCommissionByMonth`: 12 queries secuenciales (N+1) contra BD remota.
- 🟠 Fallback conocido de `SESSION_SECRET` en producción (código público en GitHub).
- 🟡 Sin índices secundarios (visits.scheduled_at, leads.stage_id, deals.closed_at).
- 🟡 `getAttentionItems`: 3 queries en secuencia.
- 🟡 `/api/search`: 3 queries en secuencia (se dispara por tecla).
- 🟡 (anotado, no aplicado) `middleware.ts` deprecado en Next 16.2 → convención `proxy.ts`.

Aplicado: los 7 primeros (rate limit en memoria solo-fallos en producción,
loading/error globales, query única con agregación por mes local, fail-fast de
SESSION_SECRET en producción, 3 índices + db:push, Promise.all en atención y
búsqueda). Verificado: build limpio, 16/16 tests, smoke test de runtime
(307/401, 5×401 → 429 en el 6º intento).

Pendiente: renombrar `middleware.ts` → `proxy.ts` (warning de deprecación,
no bloqueante; se hará en una ronda futura o al subir versión de Next).

## Ronda 2 — 2026-12-14 (regresión)
Nota: 9/10
Dimensiones cubiertas: regresión de lo tocado en ronda 1 (build, tests, smoke
runtime) + repaso rápido del resto. Sin hallazgos nuevos Alto/Medio.
Pendiente: solo el ítem 🟡 del middleware→proxy.
