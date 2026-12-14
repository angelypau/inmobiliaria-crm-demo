export type OperationType = "venta" | "alquiler";
export type PropertyType =
  | "piso"
  | "atico"
  | "chalet"
  | "duplex"
  | "estudio"
  | "local"
  | "oficina"
  | "terreno";
export type PropertyStatus = "disponible" | "reservada" | "vendida" | "alquilada" | "retirada";
export type AgreementStatus = "activo" | "vencido" | "rescindido";
export type LeadTemperature = "frio" | "tibio" | "caliente";
export type LeadEventType = "nota" | "llamada" | "email" | "cambio_etapa" | "visita";
export type VisitStatus = "agendada" | "completada" | "cancelada" | "no_show";
export type DealStatus = "borrador" | "cerrado";
export type AgentRole = "admin" | "agent";

export interface Agent {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: AgentRole;
  color: string;
  active: boolean;
  createdAt: Date;
}

export interface Owner {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  taxId: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Property {
  id: string;
  ownerId: string;
  agentId: string | null;
  title: string;
  operationType: OperationType;
  propertyType: PropertyType;
  address: string;
  city: string;
  neighborhood: string | null;
  sizeM2: number;
  rooms: number;
  bathrooms: number;
  priceCents: number;
  status: PropertyStatus;
  description: string | null;
  features: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OwnerAgreement {
  id: string;
  ownerId: string;
  propertyId: string;
  commissionPercent: number;
  exclusive: boolean;
  startDate: Date;
  endDate: Date | null;
  status: AgreementStatus;
  notes: string | null;
  createdAt: Date;
}

export interface PipelineStage {
  id: string;
  name: string;
  order: number;
  color: string;
  isWon: boolean;
  isLost: boolean;
}

export interface Lead {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  operationType: OperationType;
  budgetMinCents: number | null;
  budgetMaxCents: number | null;
  propertyTypeInterest: PropertyType | null;
  zoneInterest: string | null;
  source: string;
  stageId: string;
  agentId: string | null;
  score: number;
  temperature: LeadTemperature;
  notes: string | null;
  lastContactAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LeadEvent {
  id: string;
  leadId: string;
  eventType: LeadEventType;
  description: string;
  createdAt: Date;
}

export interface Visit {
  id: string;
  leadId: string;
  propertyId: string;
  agentId: string | null;
  scheduledAt: Date;
  durationMinutes: number;
  status: VisitStatus;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Deal {
  id: string;
  leadId: string;
  propertyId: string;
  ownerId: string;
  agentId: string | null;
  operationType: OperationType;
  closingPriceCents: number;
  commissionPercent: number;
  commissionAmountCents: number;
  closedAt: Date;
  status: DealStatus;
  notes: string | null;
  createdAt: Date;
}

export interface DashboardSummary {
  totalProperties: number;
  availableProperties: number;
  totalLeads: number;
  hotLeads: number;
  visitsThisWeek: number;
  commissionThisMonthCents: number;
  conversionRate: number;
}

export interface PipelineColumn extends PipelineStage {
  leads: Array<
    Pick<Lead, "id" | "fullName" | "temperature" | "score" | "budgetMinCents" | "budgetMaxCents" | "operationType">
  >;
}
