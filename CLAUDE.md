# CLAUDE.md — Inmobiliaria CRM Demo

> CRM de demostración para una inmobiliaria ficticia ("Inmobiliaria Horizonte") — proyecto
> de portfolio personal de Pau. Next.js + Turso (libSQL), datos ficticios realistas.
> Construido reutilizando la infraestructura de dental-crm-demo/herreroautoleads con un
> modelo de datos nuevo para el dominio inmobiliario. Tercer proyecto de una familia de
> demos por vertical — cambia vocabulario/campos para el siguiente, no la arquitectura.

## Qué demuestra este proyecto

Modelo de datos completo para un dominio real (propiedades, propietarios, acuerdos de
comisión, pipeline de leads, visitas, cierres), lógica de negocio no trivial con reglas
explícitas y testeadas (cálculo de comisión, scoring de leads, detección de solapes de
agenda), una migración real de base de datos síncrona-local a asíncrona-en-red (SQLite →
Turso/libSQL) tocando ~30 archivos de forma sistemática, e IA opcional sin dependencia dura.

## Comandos
```bash
npm run dev / build / start / local   # build+init+start
npm run db:push                       # aplicar schema (Drizzle) — correr tras clonar o tras cambiar schema.ts
npm run init:seed / seed
npm run lint · npm test
npm run mcp                            # servidor MCP para Claude Desktop/Web (usa SQLite local, no Turso)
```

## Stack
Next.js 16 (App Router) + React 19 + TypeScript strict + Tailwind v4 + shadcn/ui +
Turso (libSQL) + Drizzle ORM + iron-session (auth) + bcryptjs + react-hook-form + zod +
Recharts + @dnd-kit (kanban) + @anthropic-ai/sdk (IA opcional, sin uso obligatorio).

## Arquitectura
- `src/app/` — páginas y rutas API (App Router), todas async (ver migración más abajo)
- `src/components/` — por dominio: properties/, owners/, leads/, visits/, deals/, agents/, dashboard/, settings/, layout/, shared/, ui/
- `src/db/` — schema.ts (Drizzle), index.ts (cliente libSQL vía `@libsql/client`), seed.ts
- `src/lib/` — auth.ts (sesión), visits.ts (chequeo de solapamiento), commission.ts (calculadora), lead-scoring.ts, property-matching.ts, claude.ts (IA opcional), dashboard-queries.ts, settings.ts, constants.ts
- `src/middleware.ts` — protege todo salvo `/login` y `POST /api/auth/login`

### Patrones clave
- **Snapshot de comisión**: cada `deal` guarda `commissionPercent`/`commissionAmountCents` copiados del acuerdo vigente al cerrar — si el % pactado cambia después, los cierres históricos no se recalculan. Mismo patrón que el snapshot de precio en `dental-crm-demo/appointments`.
- **`agentId` nullable en properties/leads/visits/deals**: hoy solo hay 1 admin con login, pero el schema ya soporta asignar a un agente concreto sin remodelar cuando se active multiusuario real.
- **`ownerAgreements` por propiedad, no por propietario**: un dueño con varios inmuebles puede pactar comisiones distintas por cada uno.
- **Matching lead↔propiedad** (`src/lib/property-matching.ts`) es 100% por reglas (presupuesto, tipo, zona); si hay `ANTHROPIC_API_KEY`, `src/lib/claude.ts` añade una explicación en texto encima del resultado, nunca lo sustituye.
- Chequeo de solapamiento de visitas vive en `src/lib/visits.ts` (`hasOverlap`, con `rangesOverlap` extraída como función pura y testeada en `tests/unit/visits.test.ts`).
- **SQLite local → Turso/libSQL (async)**: el driver original (`better-sqlite3`) era síncrono; `drizzle-orm/libsql` es asíncrono. La migración significó añadir `await` a cada consulta y convertir a `async` cada Server Component que antes no lo necesitaba — ver `docs/diario-proyecto.md` para el razonamiento completo (por qué Turso y no Postgres, por qué se hizo por capas verificando con `npm run build` como red de seguridad).

## Reglas de código
- Idioma UI: español. Máx. ~300 líneas por componente.
- Sin emojis como iconos — Lucide React. Dinero en centavos (integer), usar `formatCurrency()`.
- Formularios: react-hook-form + zod, validado también en servidor.
- Una sola sesión de admin (iron-session).

## Variables de entorno
`ADMIN_PASSWORD_HASH` (bcrypt — escapar cada `$` como `\$` en `.env.local`) ·
`SESSION_SECRET` · `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` (opcionales en local — sin
ellas usa `file:./data/crm.db`; obligatorias en producción/Vercel) ·
`ANTHROPIC_API_KEY` (opcional, matching de propiedades con explicación).

## Reglas no negociables
1. Nunca una API key directo desde el frontend — siempre vía backend.
2. Todo dato enviado por un usuario se valida y sanea en servidor (zod).
3. Rate limiting en endpoints públicos — pendiente si este proyecto escala más allá de demo.
4. Los datos de esta demo son ficticios y deben quedar etiquetados como tal.
5. Código simple y legible sobre abstracciones "por si acaso" — ver Ponytail.

## Documentación del proyecto
- `docs/diario-proyecto.md` — decisiones técnicas y lecciones, actualizado por fase.
- `docs/entrevista-inicial.md` — log de la entrevista de arranque (preguntas/respuestas).
- `docs/caso-estudio-inmobiliaria-crm.md` — qué decisiones técnicas se tomaron y por qué (material de portfolio/entrevista).
- `ACCESO-HECTOR.md` — cómo entrar a la demo desplegada y qué probar.
