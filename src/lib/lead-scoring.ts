import type { LeadTemperature } from "@/types";

interface ScoringInput {
  hasPhone: boolean;
  hasEmail: boolean;
  hasBudget: boolean;
  eventCount: number;
  daysSinceLastContact: number | null;
}

/** 0-100: qué tan caliente está un lead ahora mismo. */
export function calculateLeadScore(input: ScoringInput): number {
  let score = 20; // base: existe y está en el pipeline

  if (input.hasPhone) score += 15;
  if (input.hasEmail) score += 10;
  if (input.hasBudget) score += 15; // presupuesto declarado = intención real

  // Engagement: cuántas interacciones registradas (llamadas, visitas, notas...)
  score += Math.min(input.eventCount * 8, 30);

  // Recencia: cuanto más tiempo sin contacto, más frío
  if (input.daysSinceLastContact === null) score -= 10;
  else if (input.daysSinceLastContact > 30) score -= 20;
  else if (input.daysSinceLastContact > 14) score -= 10;
  else if (input.daysSinceLastContact > 7) score -= 5;

  return Math.max(0, Math.min(100, score));
}

export function suggestTemperature(score: number): LeadTemperature {
  if (score >= 65) return "caliente";
  if (score >= 35) return "tibio";
  return "frio";
}
