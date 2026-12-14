# Entrevista inicial — Inmobiliaria CRM Demo

Registro de la entrevista realizada con la skill `spec-developer` antes de construir el
proyecto (4 rondas de preguntas vía `AskUserQuestion`), tal como pide el flujo de trabajo
del usuario (CLAUDE.md raíz, sección "Antes de construir nada"). Petición original:
*"Replica el proyecto del CRM dental pero ahora para una inmobiliaria (vamos a hacerlo
tipo demo)"*, con dos requisitos transversales: documentar todo el proceso, y apuntar
siempre al máximo potencial y precio de venta más alto posible.

---

## Ronda 1 — Objetivo y alcance

**P1. ¿Para qué sirve este demo exactamente?**
→ Respuesta: **Portfolio de servicios** — caso de estudio para vender CRMs a medida a
inmobiliarias reales (no un SaaS multi-tenant).

**P2. ¿Qué debe gestionar el CRM como núcleo?** (multiselección)
→ Respuesta: Leads compradores/inquilinos, Propiedades/listados, Comisiones y cierres,
Visitas/agenda, y **"Toda la organización del negocio: clientes, visitas, ventas, equipo,
propiedades, notas sobre clientes, etc."**

**P3. ¿Qué nivel de fidelidad deben tener los datos de ejemplo?**
→ Respuesta: **Ficticios genéricos** (no atado a ningún negocio real).

**P4. ¿Mismo stack técnico que el CRM dental o abierto a evaluar otro?**
→ Respuesta: **Abierto a evaluar.**

*Resumen tras ronda 1: portfolio de venta de servicios, alcance de "toda la
organización", datos ficticios, stack por decidir.*

---

## Ronda 2 — Stack, roles, IA, propietarios

**P1. Stack BD/auth** — SQLite (patrón probado, gratis) vs Supabase (Postgres+RLS, más
"SaaS real").
→ Respuesta: **"Prioriza lo gratis pero intenta que el stack sea el que maximice el
potencial del producto."** → decisión adoptada: mantener SQLite+Drizzle+iron-session
(documentado en `docs/diario-proyecto.md`, sección de decisiones técnicas).

**P2. Roles/equipo** — ¿un solo admin o varios agentes con roles?
→ Respuesta: **"De momento 1 admin pero guárdate la opción de añadir más gente."** →
tabla `agents` existente desde el día 1, `agentId` nullable en entidades operativas.

**P3. IA opcional** — ¿incluir funciones de IA tipo lead-scoring/sugerencias?
→ Respuesta: **"Si es gratis, puedes incluir APIs de IA."** → IA opcional vía
`ANTHROPIC_API_KEY`, con fallback 100% funcional por reglas si no hay clave.

**P4. Propietarios** — ¿incluir gestión de propietarios y contratos/documentos?
→ Respuesta: **Sí, pero "los propietarios no tienen acceso al CRM, simplemente son los
gestores... deben tener un control de los propietarios y los acuerdos que tienen con
ellos."** → entidad `owners` sin login + tabla `owner_agreements`.

---

## Ronda 3 — Documentación, nombre del proyecto, material comercial, deploy

**P1. Formato de documentación** — ¿diario-proyecto.md + log de entrevista aparte?
→ Respuesta: **Sí, mismo patrón + log de entrevista** (este documento).

**P2. Nombre de la carpeta del proyecto**
→ Respuesta: **"Lo que te vaya bien a ti"** → `Proyectos/inmobiliaria-crm-demo`.

**P3. ¿Incluir caso de estudio comercial con precios orientativos?**
→ Respuesta: **Sí, incluir caso de estudio + precios** →
`docs/caso-estudio-inmobiliaria-crm.md`.

**P4. ¿Deploy con URL pública o solo local por ahora?**
→ Respuesta: **Solo local por ahora.**

---

## Ronda 4 — Detalles de dominio

**P1. Tipo de propiedad** — ¿venta, alquiler, o ambos?
→ Respuesta: **Ambos** (`operationType` en properties).

**P2. Pipeline de leads** — ¿etapas Nuevo→Contactado→Visita agendada→Oferta→Cerrado/Perdido?
→ Respuesta: **Sí, ese flujo está bien** (reutilizado del patrón de herreroautoleads).

**P3. Cálculo de comisiones**
→ Respuesta: **"Podrías meter una especie de calculadora en automático... que se pueda
introducir en la máquina el porcentaje y el sistema te lo calcule en automático."** →
`DealForm.tsx` calcula la comisión en tiempo real con `react-hook-form` `watch()`,
respaldado por `src/lib/commission.ts`.

**P4. Nombre ficticio de la inmobiliaria**
→ Respuesta: **"Elige tú uno genérico"** → **Inmobiliaria Horizonte**.

---

## Decisiones cerradas antes de escribir el plan

Todas las respuestas de las 4 rondas se consolidaron en el plan de implementación
(`C:\Users\USUARIO\.claude\plans\replica-el-proyecto-del-jazzy-quail.md`), aprobado antes
de empezar a construir. Ver `docs/diario-proyecto.md` para el razonamiento técnico
detallado de cada decisión.
