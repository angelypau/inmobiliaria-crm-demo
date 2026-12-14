import Anthropic from "@anthropic-ai/sdk";

const apiKey = process.env.ANTHROPIC_API_KEY;

let client: Anthropic | null = null;

function getClient(): Anthropic | null {
  if (!apiKey) return null;
  if (!client) {
    client = new Anthropic({ apiKey });
  }
  return client;
}

export function isAIEnabled(): boolean {
  return !!apiKey;
}

interface MatchExplainInput {
  leadName: string;
  operationType: string;
  budgetMinCents: number | null;
  budgetMaxCents: number | null;
  zoneInterest: string | null;
  candidates: Array<{ id: string; title: string; city: string; priceCents: number }>;
}

/**
 * Pide a Claude una explicación en una frase de por qué cada propiedad
 * candidata encaja con el lead. Si no hay API key, el caller usa el
 * matching por reglas de property-matching.ts sin pasar por aquí.
 */
export async function explainMatches(
  input: MatchExplainInput
): Promise<Record<string, string> | null> {
  const anthropic = getClient();
  if (!anthropic) return null;

  const candidatesText = input.candidates
    .map((c) => `- [${c.id}] ${c.title} (${c.city}, ${(c.priceCents / 100).toFixed(0)}€)`)
    .join("\n");

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6-20250514",
    max_tokens: 500,
    messages: [
      {
        role: "user",
        content: `Eres un agente inmobiliario. Un lead llamado ${input.leadName} busca ${input.operationType} con presupuesto ${input.budgetMinCents ? (input.budgetMinCents / 100).toFixed(0) : "?"}-${input.budgetMaxCents ? (input.budgetMaxCents / 100).toFixed(0) : "?"}€ en la zona "${input.zoneInterest ?? "sin preferencia"}".

Candidatas:
${candidatesText}

Responde SOLO con JSON: un objeto {"<id>": "razón en una frase corta en español"} para cada propiedad.`,
      },
    ],
  });

  try {
    const text = response.content[0].type === "text" ? response.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]) as Record<string, string>;
  } catch {
    // Fall through
  }
  return null;
}
