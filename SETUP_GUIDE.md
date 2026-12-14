# Guía de Uso — Inmobiliaria CRM Demo

CRM de demostración para inmobiliarias. Corre 100% local (SQLite + Next.js).

## Primeros pasos

### 1. Instalar y arrancar

```bash
npm install
npm run dev      # http://localhost:3000
```

### 2. Datos demo

```bash
npm run init:seed    # Inicializa la DB + carga datos demo ficticios
```

Esto crea: 1 agente admin, 10 propietarios, 20 propiedades (venta y alquiler, con su
acuerdo de comisión), 30 leads repartidos en el pipeline con su historial, 15 visitas
(pasadas y futuras, sin solapes) y 8 cierres ya registrados.

### 3. Iniciar sesión

Este repo ya incluye un `.env.local` de demo con la contraseña **`demo1234`** — entra
directamente en `/login`. Para un despliegue real, genera tu propio hash y sustitúyelo:
configura `ADMIN_PASSWORD_HASH` y `SESSION_SECRET` en `.env.local` (ver `.env.example`),
o usa el endpoint `POST /api/settings/generate-password-hash` para generar el hash desde
la propia app.

### 4. Dar de alta tu primera propiedad

1. Ve a http://localhost:3000/propiedades
2. Haz clic en "Nueva propiedad"
3. Selecciona el propietario, completa los datos y el % de comisión pactado

### 5. Crear un lead y agendar una visita

1. Ve a http://localhost:3000/leads → "Nuevo lead"
2. Arrastra el lead por el pipeline a medida que avanza
3. Desde su ficha, revisa las propiedades sugeridas (matching automático)
4. Ve a http://localhost:3000/visitas → "Nueva visita" y asocia lead + propiedad

### 6. Registrar un cierre

1. Ve a http://localhost:3000/cierres → "Nuevo cierre"
2. Selecciona propiedad y lead — el precio se autocompleta desde la ficha
3. La comisión se calcula en vivo al escribir el % pactado

## Rutas del CRM

| Ruta | Descripción |
|---|---|
| `/` | Dashboard ejecutivo con KPIs |
| `/propiedades` | Cartera de propiedades |
| `/propietarios` | Gestión de propietarios y sus acuerdos |
| `/leads` | Pipeline kanban de compradores/inquilinos |
| `/visitas` | Agenda de visitas |
| `/cierres` | Cierres registrados y comisiones |
| `/equipo` | Gestión de agentes |
| `/configuracion` | Configuración general |

## Integración con Claude Desktop

El proyecto incluye un servidor MCP. Agrega esto a tu config de Claude Desktop
(`~/.claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "inmobiliaria-crm": {
      "command": "npx",
      "args": ["tsx", "/ruta/completa/a/inmobiliaria-crm-demo/mcp/crm-server.ts"],
      "env": {
        "CRM_DB_PATH": "/ruta/completa/a/inmobiliaria-crm-demo/data/crm.db"
      }
    }
  }
}
```

Ahora puedes hablar con tu CRM desde Claude: "Dame las estadísticas de la inmobiliaria",
"Lista los leads calientes", "Agenda una visita para [lead] en [propiedad]".

## Despliegue

Este proyecto se mantiene solo local en esta fase (`npm run dev` / `npm run local`).
El `docker-compose.yml` incluido sirve como base si se decide desplegar más adelante.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `ADMIN_PASSWORD_HASH` | Hash bcrypt de la contraseña admin |
| `SESSION_SECRET` | Secreto para iron-session |
| `ANTHROPIC_API_KEY` | (Opcional) Explicación por IA del matching lead-propiedad |

> Ojo: en `.env.local`, escapa `$` como `\$` — Next.js expande `$VAR`.

## Backup

Copia el archivo `data/crm.db`. Contiene toda la información. Para restaurar,
simplemente reemplázalo.

## Personalización

- **Schema**: `src/db/schema.ts` — campos de la base de datos
- **Pipeline de leads**: etapas sembradas en `src/db/seed.ts` (`stages`)
- **Comisión por defecto**: ajustable desde `/configuracion`
