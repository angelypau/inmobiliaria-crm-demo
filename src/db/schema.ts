import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import type {
  OperationType,
  PropertyType,
  PropertyStatus,
  AgreementStatus,
  LeadTemperature,
  VisitStatus,
  DealStatus,
  AgentRole,
} from "@/types";

export const agents = sqliteTable("agents", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  fullName: text("full_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  role: text("role").notNull().default("admin").$type<AgentRole>(),
  color: text("color").notNull().default("#0f766e"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const owners = sqliteTable("owners", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  email: text("email"),
  taxId: text("tax_id"),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const properties = sqliteTable("properties", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  ownerId: text("owner_id")
    .notNull()
    .references(() => owners.id),
  agentId: text("agent_id").references(() => agents.id),
  title: text("title").notNull(),
  operationType: text("operation_type").notNull().$type<OperationType>(),
  propertyType: text("property_type").notNull().$type<PropertyType>(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  neighborhood: text("neighborhood"),
  sizeM2: integer("size_m2").notNull().default(0),
  rooms: integer("rooms").notNull().default(0),
  bathrooms: integer("bathrooms").notNull().default(0),
  priceCents: integer("price_cents").notNull().default(0),
  status: text("status").notNull().default("disponible").$type<PropertyStatus>(),
  description: text("description"),
  features: text("features"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Un acuerdo por propiedad (no por propietario): un dueño con varios
// inmuebles puede pactar comisiones distintas por cada uno.
export const ownerAgreements = sqliteTable("owner_agreements", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  ownerId: text("owner_id")
    .notNull()
    .references(() => owners.id),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id),
  commissionPercent: integer("commission_percent").notNull().default(3),
  exclusive: integer("exclusive", { mode: "boolean" }).notNull().default(false),
  startDate: integer("start_date", { mode: "timestamp" }).notNull(),
  endDate: integer("end_date", { mode: "timestamp" }),
  status: text("status").notNull().default("activo").$type<AgreementStatus>(),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const pipelineStages = sqliteTable("pipeline_stages", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  order: integer("order").notNull(),
  color: text("color").notNull().default("#64748b"),
  isWon: integer("is_won", { mode: "boolean" }).notNull().default(false),
  isLost: integer("is_lost", { mode: "boolean" }).notNull().default(false),
});

export const leads = sqliteTable("leads", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  email: text("email"),
  operationType: text("operation_type").notNull().$type<OperationType>(),
  budgetMinCents: integer("budget_min_cents"),
  budgetMaxCents: integer("budget_max_cents"),
  propertyTypeInterest: text("property_type_interest").$type<PropertyType>(),
  zoneInterest: text("zone_interest"),
  source: text("source").notNull().default("web"),
  stageId: text("stage_id")
    .notNull()
    .references(() => pipelineStages.id),
  agentId: text("agent_id").references(() => agents.id),
  score: integer("score").notNull().default(0),
  temperature: text("temperature").notNull().default("frio").$type<LeadTemperature>(),
  notes: text("notes"),
  lastContactAt: integer("last_contact_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
}, (t) => [index("leads_stage_id_idx").on(t.stageId)]);

export const leadEvents = sqliteTable("lead_events", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  leadId: text("lead_id")
    .notNull()
    .references(() => leads.id),
  eventType: text("event_type").notNull(),
  description: text("description").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const visits = sqliteTable("visits", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  leadId: text("lead_id")
    .notNull()
    .references(() => leads.id),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id),
  agentId: text("agent_id").references(() => agents.id),
  scheduledAt: integer("scheduled_at", { mode: "timestamp" }).notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(30),
  status: text("status").notNull().default("agendada").$type<VisitStatus>(),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
}, (t) => [index("visits_scheduled_at_idx").on(t.scheduledAt)]);

// Snapshot de comisión: si el % pactado con el propietario cambia después,
// los cierres históricos no se recalculan (igual que el snapshot de precio
// de las citas en el CRM dental).
export const deals = sqliteTable("deals", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  leadId: text("lead_id")
    .notNull()
    .references(() => leads.id),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id),
  ownerId: text("owner_id")
    .notNull()
    .references(() => owners.id),
  agentId: text("agent_id").references(() => agents.id),
  operationType: text("operation_type").notNull().$type<OperationType>(),
  closingPriceCents: integer("closing_price_cents").notNull(),
  commissionPercent: integer("commission_percent").notNull(),
  commissionAmountCents: integer("commission_amount_cents").notNull(),
  closedAt: integer("closed_at", { mode: "timestamp" }).notNull(),
  status: text("status").notNull().default("cerrado").$type<DealStatus>(),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
}, (t) => [index("deals_closed_at_idx").on(t.closedAt)]);

export const crmSettings = sqliteTable("crm_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
