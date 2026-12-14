#!/usr/bin/env npx tsx

/**
 * Inmobiliaria CRM MCP Server
 *
 * Exposes CRM data as MCP tools so Claude (Desktop, Web, or Code)
 * can read and write CRM data directly — no API key needed.
 *
 * Add to your Claude Desktop config (claude_desktop_config.json):
 * {
 *   "mcpServers": {
 *     "inmobiliaria-crm": {
 *       "command": "npx",
 *       "args": ["tsx", "/path/to/inmobiliaria-crm-demo/mcp/crm-server.ts"],
 *       "env": {
 *         "CRM_DB_PATH": "/path/to/inmobiliaria-crm-demo/data/crm.db"
 *       }
 *     }
 *   }
 * }
 */

import crypto from "crypto";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = process.env.CRM_DB_PATH || path.join(process.cwd(), "data", "crm.db");

if (!fs.existsSync(DB_PATH)) {
  process.stderr.write(`Database not found at ${DB_PATH}. Run 'npm run init' first.\n`);
  process.exit(1);
}

const db = new Database(DB_PATH, { readonly: false, timeout: 5000 });
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

interface MCPMessage {
  jsonrpc: "2.0";
  id?: number | string;
  method?: string;
  params?: Record<string, unknown>;
  result?: unknown;
  error?: { code: number; message: string };
}

const tools = [
  {
    name: "crm_list_properties",
    description: "Lista propiedades de la cartera. Filtra por operación (venta/alquiler), estado, o busca por título/ciudad.",
    inputSchema: {
      type: "object" as const,
      properties: {
        search: { type: "string", description: "Buscar por título, ciudad o dirección" },
        operationType: { type: "string", enum: ["venta", "alquiler"] },
        status: { type: "string", enum: ["disponible", "reservada", "vendida", "alquilada", "retirada"] },
        limit: { type: "number", description: "Límite de resultados (default 50)" },
      },
    },
  },
  {
    name: "crm_get_property",
    description: "Obtiene el detalle de una propiedad: propietario, acuerdo de comisión, visitas y cierre si existe.",
    inputSchema: {
      type: "object" as const,
      properties: { id: { type: "string", description: "ID de la propiedad" } },
      required: ["id"],
    },
  },
  {
    name: "crm_create_property",
    description: "Da de alta una propiedad nueva, con su acuerdo de comisión con el propietario.",
    inputSchema: {
      type: "object" as const,
      properties: {
        ownerId: { type: "string", description: "ID del propietario" },
        title: { type: "string" },
        operationType: { type: "string", enum: ["venta", "alquiler"] },
        propertyType: { type: "string", enum: ["piso", "atico", "chalet", "duplex", "estudio", "local", "oficina", "terreno"] },
        address: { type: "string" },
        city: { type: "string" },
        priceCents: { type: "number", description: "Precio en céntimos" },
        commissionPercent: { type: "number", description: "% de comisión pactado, default 3" },
      },
      required: ["ownerId", "title", "operationType", "propertyType", "address", "city", "priceCents"],
    },
  },
  {
    name: "crm_list_leads",
    description: "Lista leads (compradores/inquilinos). Filtra por temperatura o busca por nombre.",
    inputSchema: {
      type: "object" as const,
      properties: {
        search: { type: "string" },
        temperature: { type: "string", enum: ["frio", "tibio", "caliente"] },
        limit: { type: "number" },
      },
    },
  },
  {
    name: "crm_get_lead",
    description: "Obtiene el detalle de un lead: eventos registrados y visitas agendadas.",
    inputSchema: {
      type: "object" as const,
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    name: "crm_create_lead",
    description: "Crea un lead nuevo en la primera etapa del pipeline.",
    inputSchema: {
      type: "object" as const,
      properties: {
        fullName: { type: "string" },
        phone: { type: "string" },
        email: { type: "string" },
        operationType: { type: "string", enum: ["venta", "alquiler"] },
        budgetMinCents: { type: "number" },
        budgetMaxCents: { type: "number" },
        zoneInterest: { type: "string" },
        source: { type: "string" },
      },
      required: ["fullName", "operationType"],
    },
  },
  {
    name: "crm_move_lead",
    description: "Mueve un lead a otra etapa del pipeline.",
    inputSchema: {
      type: "object" as const,
      properties: {
        leadId: { type: "string" },
        stageId: { type: "string" },
      },
      required: ["leadId", "stageId"],
    },
  },
  {
    name: "crm_log_lead_event",
    description: "Registra una interacción (nota, llamada, email) con un lead. Actualiza su último contacto.",
    inputSchema: {
      type: "object" as const,
      properties: {
        leadId: { type: "string" },
        eventType: { type: "string", enum: ["nota", "llamada", "email", "cambio_etapa", "visita"] },
        description: { type: "string" },
      },
      required: ["leadId", "eventType", "description"],
    },
  },
  {
    name: "crm_create_visit",
    description: "Agenda una visita entre un lead y una propiedad.",
    inputSchema: {
      type: "object" as const,
      properties: {
        leadId: { type: "string" },
        propertyId: { type: "string" },
        scheduledAt: { type: "string", description: "Fecha/hora ISO 8601" },
        durationMinutes: { type: "number" },
      },
      required: ["leadId", "propertyId", "scheduledAt"],
    },
  },
  {
    name: "crm_get_pipeline",
    description: "Obtiene el pipeline completo: todas las etapas con sus leads. Ideal para análisis.",
    inputSchema: { type: "object" as const, properties: {} },
  },
  {
    name: "crm_get_stats",
    description: "Estadísticas del CRM: propiedades, leads calientes, comisión del mes, tasa de conversión.",
    inputSchema: { type: "object" as const, properties: {} },
  },
];

function handleTool(name: string, args: Record<string, unknown>): unknown {
  switch (name) {
    case "crm_list_properties": {
      let sql = "SELECT * FROM properties";
      const params: unknown[] = [];
      const conditions: string[] = [];

      if (args.search) {
        conditions.push("(title LIKE ? OR city LIKE ? OR address LIKE ?)");
        const search = `%${args.search}%`;
        params.push(search, search, search);
      }
      if (args.operationType) {
        conditions.push("operation_type = ?");
        params.push(args.operationType);
      }
      if (args.status) {
        conditions.push("status = ?");
        params.push(args.status);
      }
      if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");
      sql += ` ORDER BY created_at DESC LIMIT ${Number(args.limit) || 50}`;

      return db.prepare(sql).all(...params);
    }

    case "crm_get_property": {
      const property = db.prepare("SELECT * FROM properties WHERE id = ?").get(args.id);
      if (!property) return { error: "Propiedad no encontrada" };

      const owner = db
        .prepare("SELECT * FROM owners WHERE id = (SELECT owner_id FROM properties WHERE id = ?)")
        .get(args.id);
      const agreement = db
        .prepare("SELECT * FROM owner_agreements WHERE property_id = ? ORDER BY created_at DESC LIMIT 1")
        .get(args.id);
      const visits = db.prepare("SELECT * FROM visits WHERE property_id = ? ORDER BY scheduled_at DESC").all(args.id);
      const deal = db.prepare("SELECT * FROM deals WHERE property_id = ?").get(args.id);

      return { ...(property as object), owner, agreement, visits, deal };
    }

    case "crm_create_property": {
      const now = Math.floor(Date.now() / 1000);
      const id = crypto.randomUUID();

      db.prepare(
        `INSERT INTO properties (id, owner_id, title, operation_type, property_type, address, city, price_cents, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'disponible', ?, ?)`
      ).run(id, args.ownerId, args.title, args.operationType, args.propertyType, args.address, args.city, Number(args.priceCents), now, now);

      db.prepare(
        `INSERT INTO owner_agreements (id, owner_id, property_id, commission_percent, exclusive, start_date, status, created_at)
         VALUES (?, ?, ?, ?, 0, ?, 'activo', ?)`
      ).run(crypto.randomUUID(), args.ownerId, id, Number(args.commissionPercent) || 3, now, now);

      return { id, message: `Propiedad "${args.title}" creada exitosamente` };
    }

    case "crm_list_leads": {
      let sql = "SELECT * FROM leads";
      const params: unknown[] = [];
      const conditions: string[] = [];

      if (args.search) {
        conditions.push("(full_name LIKE ? OR phone LIKE ? OR email LIKE ?)");
        const search = `%${args.search}%`;
        params.push(search, search, search);
      }
      if (args.temperature) {
        conditions.push("temperature = ?");
        params.push(args.temperature);
      }
      if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");
      sql += ` ORDER BY created_at DESC LIMIT ${Number(args.limit) || 50}`;

      return db.prepare(sql).all(...params);
    }

    case "crm_get_lead": {
      const lead = db.prepare("SELECT * FROM leads WHERE id = ?").get(args.id);
      if (!lead) return { error: "Lead no encontrado" };

      const events = db.prepare("SELECT * FROM lead_events WHERE lead_id = ? ORDER BY created_at DESC").all(args.id);
      const visits = db
        .prepare(
          `SELECT v.*, p.title as property_title FROM visits v
           LEFT JOIN properties p ON p.id = v.property_id
           WHERE v.lead_id = ? ORDER BY v.scheduled_at DESC`
        )
        .all(args.id);

      return { ...(lead as object), events, visits };
    }

    case "crm_create_lead": {
      const now = Math.floor(Date.now() / 1000);
      const id = crypto.randomUUID();

      const firstStage = db.prepare('SELECT id FROM pipeline_stages ORDER BY "order" LIMIT 1').get() as
        | { id: string }
        | undefined;
      if (!firstStage) return { error: "No hay etapas de pipeline configuradas" };

      db.prepare(
        `INSERT INTO leads (id, full_name, phone, email, operation_type, budget_min_cents, budget_max_cents, zone_interest, source, stage_id, score, temperature, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 20, 'frio', ?, ?)`
      ).run(
        id,
        args.fullName,
        args.phone || null,
        args.email || null,
        args.operationType,
        args.budgetMinCents ? Number(args.budgetMinCents) : null,
        args.budgetMaxCents ? Number(args.budgetMaxCents) : null,
        args.zoneInterest || null,
        args.source || "web",
        firstStage.id,
        now,
        now
      );

      return { id, message: `Lead "${args.fullName}" creado exitosamente` };
    }

    case "crm_move_lead": {
      const now = Math.floor(Date.now() / 1000);
      db.prepare("UPDATE leads SET stage_id = ?, updated_at = ? WHERE id = ?").run(args.stageId, now, args.leadId);
      return { message: "Lead movido exitosamente" };
    }

    case "crm_log_lead_event": {
      const now = Math.floor(Date.now() / 1000);
      const id = crypto.randomUUID();

      db.prepare(
        `INSERT INTO lead_events (id, lead_id, event_type, description, created_at) VALUES (?, ?, ?, ?, ?)`
      ).run(id, args.leadId, args.eventType, args.description, now);
      db.prepare("UPDATE leads SET last_contact_at = ?, updated_at = ? WHERE id = ?").run(now, now, args.leadId);

      return { id, message: "Interacción registrada exitosamente" };
    }

    case "crm_create_visit": {
      const now = Math.floor(Date.now() / 1000);
      const id = crypto.randomUUID();
      const scheduledAt = Math.floor(new Date(args.scheduledAt as string).getTime() / 1000);

      db.prepare(
        `INSERT INTO visits (id, lead_id, property_id, scheduled_at, duration_minutes, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'agendada', ?, ?)`
      ).run(id, args.leadId, args.propertyId, scheduledAt, Number(args.durationMinutes) || 30, now, now);

      return { id, message: "Visita agendada exitosamente" };
    }

    case "crm_get_pipeline": {
      const stages = db.prepare('SELECT * FROM pipeline_stages ORDER BY "order"').all() as Array<Record<string, unknown>>;
      const leads = db.prepare("SELECT * FROM leads").all() as Array<Record<string, unknown>>;

      return stages.map((stage) => ({
        ...stage,
        leads: leads.filter((l) => l.stage_id === stage.id),
      }));
    }

    case "crm_get_stats": {
      const totalProperties = (db.prepare("SELECT COUNT(*) as count FROM properties").get() as { count: number }).count;
      const availableProperties = (
        db.prepare("SELECT COUNT(*) as count FROM properties WHERE status = 'disponible'").get() as { count: number }
      ).count;
      const totalLeads = (db.prepare("SELECT COUNT(*) as count FROM leads").get() as { count: number }).count;
      const hotLeads = (
        db.prepare("SELECT COUNT(*) as count FROM leads WHERE temperature = 'caliente'").get() as { count: number }
      ).count;

      const stages = db.prepare("SELECT * FROM pipeline_stages").all() as Array<Record<string, unknown>>;
      const wonStageIds = stages.filter((s) => s.is_won).map((s) => s.id);
      const wonCount = (
        db.prepare(`SELECT COUNT(*) as count FROM leads WHERE stage_id IN (${wonStageIds.map(() => "?").join(",") || "''"})`).get(
          ...wonStageIds
        ) as { count: number }
      ).count;

      const now = Math.floor(Date.now() / 1000);
      const monthStart = Math.floor(new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime() / 1000);
      const commissionThisMonth = (
        db
          .prepare("SELECT SUM(commission_amount_cents) as total FROM deals WHERE closed_at >= ? AND closed_at <= ?")
          .get(monthStart, now) as { total: number | null }
      ).total;

      return {
        totalProperties,
        availableProperties,
        totalLeads,
        hotLeads,
        conversionRate: totalLeads > 0 ? Math.round((wonCount / totalLeads) * 100) : 0,
        commissionThisMonthCents: commissionThisMonth ?? 0,
      };
    }

    default:
      return { error: `Tool ${name} not found` };
  }
}

let buffer = "";

process.stdin.setEncoding("utf-8");
process.stdin.on("data", (chunk: string) => {
  buffer += chunk;

  const lines = buffer.split("\n");
  buffer = lines.pop() || "";

  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const msg: MCPMessage = JSON.parse(line);
      const response = handleMessage(msg);
      if (response) {
        process.stdout.write(JSON.stringify(response) + "\n");
      }
    } catch (e) {
      process.stderr.write(`Error parsing message: ${e}\n`);
    }
  }
});

function handleMessage(msg: MCPMessage): MCPMessage | null {
  if (!msg.method) return null;

  switch (msg.method) {
    case "initialize":
      return {
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "inmobiliaria-crm", version: "1.0.0" },
        },
      };

    case "notifications/initialized":
      return null;

    case "tools/list":
      return { jsonrpc: "2.0", id: msg.id, result: { tools } };

    case "tools/call": {
      const params = msg.params as { name: string; arguments?: Record<string, unknown> };
      try {
        const result = handleTool(params.name, params.arguments || {});
        return {
          jsonrpc: "2.0",
          id: msg.id,
          result: { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] },
        };
      } catch (e) {
        return {
          jsonrpc: "2.0",
          id: msg.id,
          result: {
            content: [{ type: "text", text: `Error: ${e instanceof Error ? e.message : String(e)}` }],
            isError: true,
          },
        };
      }
    }

    default:
      return { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: `Method not found: ${msg.method}` } };
  }
}

process.stderr.write("Inmobiliaria CRM MCP Server running\n");
