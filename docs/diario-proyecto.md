# Diario del Proyecto — Inmobiliaria CRM Demo

**Autor:** Sesión de Claude Code con Pau
**Fecha:** Julio 2026
**Objetivo:** CRM de demostración vendible para inmobiliarias, réplica del patrón ya
validado en `dental-crm-demo` y `herreroautoleads`, adaptado al dominio inmobiliario.

---

## 1. ¿Qué es este proyecto?

Un CRM completo para una inmobiliaria ficticia ("Inmobiliaria Horizonte"), construido
para demostrar y vender CRMs a medida a inmobiliarias reales. No es un producto
genérico — está diseñado específicamente para el dominio: propiedades de venta y
alquiler, propietarios con acuerdos de comisión, pipeline de leads compradores/inquilinos,
agenda de visitas sin solapes, y cierres con calculadora de comisión automática.

**Stack elegido:** Next.js 16 (App Router) + React 19 + TypeScript strict + Tailwind CSS
v4 + shadcn/ui + SQLite + Drizzle ORM + iron-session + react-hook-form + zod + Recharts +
@dnd-kit + @anthropic-ai/sdk (opcional).

---

## 2. Decisiones técnicas

### ¿Por qué SQLite y no Supabase/Postgres?

La skill `infraestructura-crm` (que documenta este tipo de servicio) describe un patrón
con Supabase + RLS como arquitectura recomendada. Al inspeccionar los dos proyectos
hermanos ya construidos (`dental-crm-demo`, `herreroautoleads`), ninguno usa Supabase —
ambos son SQLite + Drizzle + iron-session, 100% local. Se decidió mantener el patrón
**realmente probado** en vez del documentado aspiracionalmente, por tres razones:

1. Es gratis y sin dependencias externas — coherente con el propio argumento de venta
   de estos CRMs ("no pagues 100€/mes de SaaS que no necesitas").
2. Ya está validado dos veces en producción de demo.
3. El usuario pidió explícitamente "prioriza lo gratis pero que maximice el potencial del
   producto" — un backend más complejo no mejora la percepción de valor de una demo; el
   pulido de la UI y las funcionalidades del dominio sí.

### ¿Por qué `ownerAgreements` es una tabla separada, no un campo en `properties`?

Un propietario puede tener varias propiedades, cada una con una comisión pactada distinta
(exclusividad, % de comisión). Modelarlo como tabla propia (`owner_agreements`, una fila
por propiedad) permite historial de acuerdos por inmueble sin forzar un único % global
por propietario.

### ¿Por qué `agentId` es nullable en properties/leads/visits/deals?

Hoy solo existe un usuario admin con login (decisión explícita del usuario: "de momento 1
admin pero guárdate la opción de añadir más gente"). En vez de remodelar el schema cuando
se active multiusuario real, se dejó `agents` como tabla ya existente y `agentId` opcional
en las entidades operativas — añadir agentes de verdad solo requerirá exponer login
multiusuario, no tocar el modelo de datos.

### Snapshot de comisión en `deals`

Igual que el patrón `priceCents`/`durationMinutes` en `appointments` de dental-crm-demo:
`commissionPercent` y `commissionAmountCents` se copian del acuerdo vigente en el momento
del cierre. Si después se edita el % pactado con el propietario, los cierres históricos no
se recalculan — la comisión de una venta ya cerrada no cambia retroactivamente.

### Matching de propiedades: reglas primero, IA como capa opcional

`src/lib/property-matching.ts` calcula afinidad lead↔propiedad por reglas (presupuesto,
tipo, zona) sin depender de ninguna API. Si hay `ANTHROPIC_API_KEY` configurada,
`src/lib/claude.ts` añade una frase explicativa por encima del resultado ya calculado —
la IA nunca sustituye la lógica, solo la explica. Mismo principio que
`herreroautoleads/src/lib/claude.ts` (clasificación de leads con fallback por reglas).

---

## 3. Arquitectura de datos

### Tablas principales

| Tabla | Propósito |
|---|---|
| `agents` | Equipo — hoy solo 1 admin usa el login, resto preparado |
| `owners` | Propietarios — sin acceso al CRM, solo gestionados |
| `properties` | Cartera: venta/alquiler, tipo, precio, estado |
| `owner_agreements` | Acuerdo de comisión por propiedad (% pactado, exclusividad) |
| `pipeline_stages` | Etapas del pipeline de leads |
| `leads` | Compradores/inquilinos, con score y temperatura |
| `lead_events` | Historial de interacciones por lead |
| `visits` | Visitas lead↔propiedad, con chequeo de solapamiento |
| `deals` | Cierres, con snapshot de comisión |
| `crm_settings` | Configuración key-value (nombre de la agencia, etc.) |

### Rutas principales

| Ruta | Qué hace |
|---|---|
| `/` | Dashboard: KPIs, comisión mensual, leads por etapa |
| `/propiedades` | CRUD de propiedades + acuerdo de comisión al crear |
| `/propietarios` | Gestión de propietarios |
| `/leads` | Kanban de pipeline (drag & drop) |
| `/leads/[id]` | Detalle: eventos, matching de propiedades sugeridas |
| `/visitas` | Agenda con chequeo de solapes |
| `/cierres` | Registro de cierres con calculadora de comisión en vivo |
| `/equipo` | Gestión de agentes |
| `/configuracion` | Ajustes generales |

---

## 4. Adaptación dental-crm-demo/herreroautoleads → Inmobiliaria CRM

| Capa | Hermanos | Inmobiliaria CRM |
|---|---|---|
| Modelo | patients/appointments/treatments · contacts/deals | properties/owners/leads/visits/deals |
| Pipeline | contacts (herrero) | leads con stageId (mismo patrón kanban) |
| Cálculo económico | price-snapshot en appointments | commission-snapshot en deals |
| MCP server | dental_list_patients / crm_list_contacts | crm_list_properties, crm_get_pipeline... |
| IA opcional | classifyLead (herrero) | property-matching + explainMatches |

---

## 5. Lecciones aprendidas

1. **No confiar en la documentación de una skill sobre el código real** — la skill
   `infraestructura-crm` describía Supabase; el código real de los dos proyectos
   hermanos usa SQLite. Verificar por inspección directa antes de replicar un patrón.
2. **Snapshot en el momento de la transacción es un patrón transversal** — no es
   específico del dominio dental, aplica a cualquier CRM donde un precio/comisión
   pactado pueda cambiar después de que ya haya operaciones cerradas con el valor viejo.
3. **Dejar el schema preparado para "lo que viene" sin construirlo todavía** — `agentId`
   nullable en vez de forzar un rediseño futuro es más barato que sobre-construir
   multiusuario que hoy no se necesita.
4. **Documentar desde el día 0** — este diario se escribió durante la construcción, fase
   por fase, no como un resumen al final.
5. **`zod` v4 + `zodResolver` + campos con `z.coerce.number()` rompen el build** — el
   tipo de entrada (`unknown`) y el de salida (`number`) de un campo `.coerce` no
   coinciden con lo que espera `useForm<T>` si `T` es el tipo de salida (`z.infer`).
   Arreglado tipando cada formulario como
   `useForm<z.input<typeof schema>, unknown, z.infer<typeof schema>>` — patrón a
   repetir en cualquier formulario nuevo que use `z.coerce`.
6. **`pick<T>(arr: T[])` con arrays `as const` pierde el tipo literal** — un array de
   solo lectura no es asignable a `T[]` (mutable), así que la inferencia de tipos cae en
   silencio a `unknown` en vez de dar error. Arreglado con `pick<T>(arr: readonly T[])`.
7. **El `Toaster` de shadcn ya llamaba a `useTheme()` de `next-themes` sin que existiera
   ningún `<ThemeProvider>`** — bug heredado de la plantilla que nunca se manifestaba
   porque nadie llegó a activar el modo oscuro. `ThemeToggle.tsx` además implementaba su
   propio mecanismo manual (localStorage + toggle de clase) que no hablaba con
   `next-themes` en absoluto — dos sistemas de tema conviviendo sin conectarse. Se
   corrigió añadiendo `<ThemeProvider>` en `layout.tsx` y reescribiendo `ThemeToggle` para
   usar `useTheme()`, lo que de paso resolvió un error de lint real
   (`react-hooks/set-state-in-effect`) en vez de solo silenciarlo.
8. **Verificación end-to-end real, no solo "compila"** — `npm run build` pasó varias
   rondas de errores de tipos antes de quedar limpio, y el flujo manual completo
   (propietario → propiedad → lead → matching → visita con solape bloqueado → cierre con
   comisión calculada → pipeline kanban) se probó con peticiones HTTP reales contra el
   servidor en producción local, no solo leyendo el código.

---

## 6. Pendiente (estado julio 2026, ver sección 7 para lo resuelto después)

- Deploy a un hosting real (fuera de alcance de esta fase, decisión explícita del usuario).
- Login multiusuario real para agentes (el schema ya lo soporta, falta la capa de auth).
- `/cyber-neo` obligatorio si este CRM llega a manejar datos reales de un cliente.

---

## 7. Migración a portfolio + Turso (septiembre 2026)

**Cambio de objetivo.** El proyecto pasó de "propuesta de venta a inmobiliaria real" a
pieza de portfolio personal para el currículum de Pau, con un requisito concreto: su
mentor (Héctor) tiene que poder entrar en una URL real y usar el CRM de verdad — crear
propiedades, mover leads, cerrar ventas — no solo mirar capturas.

### El problema que forzó la migración de base de datos

El proyecto corría con `better-sqlite3`: síncrono, archivo local, cero configuración.
Perfecto en `localhost`, pero Vercel ejecuta cada request en una función serverless con
**filesystem efímero** — no hay garantía de que el archivo `.db` escrito en una invocación
siga ahí en la siguiente. Desplegar tal cual habría significado que los datos que Héctor
creara podían desaparecer sin aviso.

**Opciones evaluadas con el usuario:** deploy en Railway (mantiene el filesystem, cero
cambios de código) vs. migrar a Turso (SQLite compatible en red, cambio de código pero
sigue siendo gratis y sigue en Vercel). Se eligió **Turso**.

### Cómo se hizo la migración (sync → async)

Drizzle usa el mismo dialecto SQL con `drizzle-orm/better-sqlite3` y con
`drizzle-orm/libsql` — no hubo que tocar ni una query SQL. La diferencia real es que el
driver local devuelve los datos directamente (`db.select().all()` → array) y el driver de
red devuelve una `Promise` (`await db.select().all()` → array). Eso significó:

1. Reemplazar dependencias (`better-sqlite3` → `@libsql/client`) y reescribir
   `src/db/index.ts` para usar `createClient({ url, authToken })` + `drizzle(client, { schema })`.
   Con `url = "file:./data/crm.db"` por defecto, el modo local sigue funcionando sin
   necesitar cuenta de Turso — solo cambia la URL cuando llegan credenciales reales.
2. Migrar 4 archivos de `src/lib/` (settings, visits, property-matching, dashboard-queries)
   a funciones `async`.
3. Añadir `await` a cada consulta en ~16 rutas API y convertir a `async` ~10 páginas
   Server Component que antes eran síncronas.
4. Reescribir `src/db/seed.ts` con `@libsql/client` directamente (no con el query builder
   de Drizzle, para no tocar ~330 líneas de generación de datos de golpe).

**`npm run build` como red de seguridad.** TypeScript strict marca como error cualquier
`Promise<T>` sin resolver — cada `await` que faltaba aparecía como error de compilación.
Se usó una migración por capas (dependencias → `db/index.ts` → `lib/` → rutas API →
páginas → seed) verificando el build en cada tanda, hasta 0 errores.

**Bugs reales que introdujo el `sed` de la primera pasada:**
- `sed` solo capturó `db.method(` en la misma línea, no el patrón multilínea
  (`const x = db\n  .select(...)`) — quedaron decenas de sitios sin `await`, encontrados
  uno a uno vía los errores de `npm run build`.
- `await db.select({...}).all().length` — el `await` aplica a toda la expresión
  `.all().length`, y `.length` sobre una `Promise` es `undefined`. Bug real, no solo de
  tipos: había que separar en dos statements (`const rows = await ...all(); rows.length`).
- Cadenas `.all().map(...)` no se pueden `await` a mitad — hubo que envolver en paréntesis:
  `(await db.select()...all()).map(...)`.
- Ternarios donde el `sed` solo añadió `await` a una rama.

### Verificación

Build limpio (0 errores TS), 16/16 tests unitarios verdes (no se vieron afectados — son
funciones puras), smoke test end-to-end contra el servidor local (login, CRUD completo,
recarga de página y confirmación de que los datos persisten — la prueba directa de que el
problema original con SQLite en Vercel queda resuelto), y capturas visuales del dashboard y
el kanban sin errores de consola.

### Lección añadida

Una migración de driver de base de datos que "no cambia el SQL" puede seguir siendo un
cambio grande si cambia el modelo de concurrencia (síncrono → asíncrono). El compilador
estricto de TypeScript convierte ese riesgo en una checklist mecánica en vez de un ejercicio
de memoria — pero solo si de verdad se corre el build después de cada cambio, no solo al
final.

### Pendiente actualizado

- Credenciales reales de Turso (esperando que el usuario las cree en turso.tech).
- Reseed contra la base de datos de Turso remota una vez lleguen las credenciales.
- Deploy a Vercel con `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN`/`ADMIN_PASSWORD_HASH`/`SESSION_SECRET`.
- Login multiusuario real para agentes (el schema ya lo soporta, falta la capa de auth).
