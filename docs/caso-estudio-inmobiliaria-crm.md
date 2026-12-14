# Decisiones técnicas — Inmobiliaria CRM Demo

Material de referencia para hablar del proyecto en una entrevista técnica: qué se decidió,
qué alternativas se descartaron y por qué. Complementa a
[docs/diario-proyecto.md](diario-proyecto.md) (más cronológico) con una vista por tema.

---

## Modelo de datos: diseñado para el dominio, no un CRUD genérico

**Comisión por propiedad, no por propietario.** `owner_agreements` es una tabla propia
(una fila por propiedad), porque un mismo propietario puede pactar comisiones distintas en
cada inmueble que gestiona. Modelarlo como campo en `owners` habría sido más simple, pero
no reflejaría el negocio real.

**Snapshot de comisión al cerrar.** `deals.commissionPercent`/`commissionAmountCents` se
copian del acuerdo vigente en el momento del cierre. Si el % pactado con el propietario
cambia después, los cierres históricos no se recalculan — igual que un histórico de ventas
no debería moverse porque cambies un precio de catálogo hoy. Es el mismo patrón que el
snapshot de precio en `dental-crm-demo/appointments`, aplicado aquí a comisiones.

**`agentId` nullable en properties/leads/visits/deals.** Hoy solo hay un usuario admin con
login. En vez de forzar multiusuario real desde el día uno (que nadie pidió todavía), el
schema ya tiene la columna lista — activar login por agente no requerirá tocar el modelo de
datos, solo la capa de auth.

## Lógica de negocio: reglas primero, IA como capa opcional

`src/lib/property-matching.ts` calcula qué propiedades encajan con un lead por reglas
explícitas (presupuesto, tipo de operación, zona) — cero dependencia de ninguna API externa.
Si hay `ANTHROPIC_API_KEY` configurada, `src/lib/claude.ts` añade una frase explicando el
resultado ya calculado. La IA nunca decide el matching, solo lo explica en lenguaje natural.
Mismo principio en el lead scoring: puntuación por reglas (presupuesto, engagement,
contacto reciente), sin caja negra.

Consecuencia práctica: la lógica que importa (comisión, scoring, solapamiento de visitas)
vive en funciones puras, testeadas con `node --test` (`commission.test.ts`,
`scoring.test.ts`, `visits.test.ts`), no enterrada dentro de un componente de React.

## Base de datos: por qué SQLite primero y Turso después

El proyecto arrancó con `better-sqlite3` (síncrono, archivo local) porque es gratis, cero
configuración, y es el patrón ya validado en los proyectos hermanos de esta misma sesión de
trabajo (`dental-crm-demo`, `herreroautoleads`). Funcionaba perfecto en local — el problema
apareció al querer desplegar en Vercel para que un tercero (mi mentor) pudiera probarlo de
verdad: **el filesystem de una función serverless en Vercel no es persistente entre
invocaciones**, así que un dato escrito por un usuario podía simplemente desaparecer en la
siguiente petición.

La solución no era reescribir la lógica SQL — Drizzle usa el mismo dialecto SQLite tanto
con `better-sqlite3` como con `@libsql/client` (Turso). El cambio real fue de
**síncrono a asíncrono**: el driver local devuelve los datos directamente, el driver de red
devuelve una `Promise`. Eso obligó a añadir `await` en cada consulta y convertir a `async`
cada Server Component que antes no lo necesitaba (~30 archivos entre rutas API, páginas y
utilidades de `src/lib/`). El detalle completo del proceso, incluidos los bugs que introdujo
la migración automática (`sed`) y cómo se detectaron con `npm run build` como red de
seguridad, está en [docs/diario-proyecto.md](diario-proyecto.md).

**Por qué Turso y no Postgres/Supabase directamente:** mantener el mismo dialecto SQL
(SQLite) minimizó el riesgo de la migración a un solo eje de cambio (sync→async) en vez de
dos (dialecto + async). Turso además ofrece modo de archivo local (`file:./data/crm.db`)
con la misma API de cliente que el modo remoto, así que se pudo seguir desarrollando sin
esperar credenciales de una cuenta real.

## Autenticación: una sesión, sin sobre-ingeniería

`iron-session` + `bcryptjs`, una sola contraseña de administrador. No hay registro de
usuarios, roles, ni recuperación de contraseña — porque nadie los necesita en una demo con
un único acceso de administrador. Añadir eso ahora sería construir para un caso de uso que
no existe todavía (el schema ya deja espacio para ello vía `agentId`, sin comprometerse a
construirlo).

## Stack técnico

- Next.js 16 (App Router) + React 19 + TypeScript strict
- Tailwind CSS v4 + shadcn/ui
- Turso (libSQL) + Drizzle ORM
- iron-session + bcryptjs
- Recharts + @dnd-kit + react-hook-form + zod
- @anthropic-ai/sdk (opcional) + servidor MCP para Claude Desktop
- Vercel (deploy)
