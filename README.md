<div align="center">

# Inmobiliaria CRM Demo

### Proyecto de portfolio — CRM inmobiliario full-stack con Next.js + Turso

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Turso](https://img.shields.io/badge/Turso-libSQL-4FF8D2)](https://turso.tech/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss)](https://tailwindcss.com/)
[![Claude Code](https://img.shields.io/badge/Claude_Code-Ready-DA7756)](https://claude.ai/code)

</div>

---

## Qué es esto

Un CRM completo para una inmobiliaria ficticia ("Inmobiliaria Horizonte"), construido como
pieza de portfolio para demostrar capacidad de diseñar un modelo de datos para un dominio
real y llevarlo a producción. No es una plantilla genérica: propiedades y propietarios con
acuerdos de comisión propios, pipeline de leads tipo kanban, agenda de visitas con
detección de solapes, cierres con calculadora de comisión y snapshot histórico, dashboard
con KPIs, y una capa de IA opcional para scoring y matching de propiedades.

**Demo en vivo:** ver [ACCESO-HECTOR.md](ACCESO-HECTOR.md) para la URL y credenciales de prueba.

## Qué demuestra

- **Modelado de un dominio real, no un CRUD genérico** — comisiones pactadas por
  propiedad (no por propietario), snapshot de comisión al cerrar para no reescribir
  histórico, `agentId` nullable como diseño preparado para multiusuario sin sobre-construirlo.
- **Migración real de base de datos** — el proyecto nació con SQLite local
  (`better-sqlite3`, síncrono) y se migró a Turso/libSQL (asíncrono en red) para poder
  desplegarse en Vercel con persistencia real. Tocó ~30 archivos de forma sistemática:
  cada `db.select()/.insert()/...` pasó a `await`, cada Server Component síncrono pasó a
  `async`. Detalle del proceso en [docs/diario-proyecto.md](docs/diario-proyecto.md).
- **Lógica de negocio testeada, no solo UI** — cálculo de comisión, scoring de leads y
  detección de solapamiento de visitas son funciones puras con tests unitarios
  (`node --test`), no lógica enterrada en un componente.
- **IA como capa opcional, nunca dependencia dura** — el matching lead↔propiedad funciona
  100% por reglas; si hay `ANTHROPIC_API_KEY`, se añade una explicación en texto encima del
  resultado ya calculado, nunca lo sustituye.
- **Servidor MCP propio** — se puede hablar con los datos del CRM desde Claude Desktop.

## Inicio rápido (local)

```bash
npm install
npm run db:push      # Aplica el schema (Drizzle) contra Turso o el archivo local
npm run seed         # Carga datos ficticios (~85 registros)
npm run dev           # http://localhost:3000
```

Sin `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN` en `.env.local`, usa un archivo SQLite local
embebido (`file:./data/crm.db`) vía el mismo cliente libSQL — no hace falta cuenta en Turso
para desarrollar.

## Funcionalidades

### Dashboard
KPIs en tiempo real: propiedades disponibles, leads calientes, visitas de la semana,
comisión del mes, tasa de conversión. Gráficos de comisión mensual y leads por etapa.

### Propiedades
Cartera de venta y alquiler, con ficha de propietario y acuerdo de comisión asociado.

### Propietarios
Gestión de dueños (sin acceso al CRM) y sus propiedades/acuerdos.

### Pipeline de leads (kanban)
Nuevo → Contactado → Visita agendada → Oferta → Cerrado/Perdido, arrastrable.
Lead scoring automático (presupuesto, contacto, engagement).

### Visitas
Agenda con chequeo automático de solapamiento por agente.

### Cierres y comisiones
Calculadora en tiempo real: precio de cierre × % pactado = comisión, con snapshot
histórico (si el % del acuerdo cambia después, los cierres ya cerrados no se recalculan).

### Matching de propiedades
Sugerencias automáticas de propiedades para un lead según presupuesto/tipo/zona,
con explicación generada por IA si hay `ANTHROPIC_API_KEY` configurada.

## Stack técnico

| Componente | Tecnología |
|-----------|-----------|
| Frontend | Next.js 16 (App Router) + React 19 + TypeScript strict |
| Estilos | Tailwind CSS v4 + shadcn/ui |
| Base de datos | Turso (libSQL) + Drizzle ORM |
| Auth | iron-session + bcryptjs |
| Drag & Drop | @dnd-kit |
| Gráficos | Recharts |
| IA | Claude API (opcional) |
| MCP | Servidor integrado (usa SQLite local, no Turso) |
| Deploy | Vercel |

## Integración con Claude Desktop (MCP)

```json
{
  "mcpServers": {
    "inmobiliaria-crm": {
      "command": "npx",
      "args": ["tsx", "/ruta/completa/a/inmobiliaria-crm-demo/mcp/crm-server.ts"]
    }
  }
}
```

## Estructura del proyecto

```
inmobiliaria-crm-demo/
├── CLAUDE.md                 # Instrucciones para Claude Code
├── ACCESO-HECTOR.md          # URL de demo + credenciales + recorrido guiado
├── docs/                     # Diario del proyecto, entrevista inicial, decisiones técnicas
├── mcp/crm-server.ts         # Servidor MCP (SQLite local)
├── src/
│   ├── app/                  # Páginas y API routes (App Router, todo async)
│   ├── components/           # Componentes por dominio + shadcn/ui
│   ├── db/                   # Schema Drizzle + cliente libSQL + seed
│   └── lib/                  # Comisión, scoring, matching, dashboard, auth
└── drizzle.config.ts          # Config de drizzle-kit (dialect: turso)
```

## Scripts

```bash
npm run dev         # Servidor de desarrollo
npm run build        # Build de producción
npm run start        # Servidor de producción
npm run local        # Build + start en un comando
npm run db:push      # Aplicar/actualizar schema en la base de datos
npm run seed          # Cargar datos ficticios
npm run mcp           # Servidor MCP para Claude Desktop
npm test              # Tests unitarios (comisión, scoring, solapes)
npm run lint           # Verificar código
```

---

<div align="center">

**Inmobiliaria CRM Demo** — Proyecto de portfolio de Pau, construido con Claude Code.

Datos ficticios.

</div>
