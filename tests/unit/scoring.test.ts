import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateLeadScore, suggestTemperature } from "../../src/lib/lead-scoring";

describe("calculateLeadScore", () => {
  it("lead sin datos ni contacto tiene score bajo", () => {
    const score = calculateLeadScore({
      hasPhone: false,
      hasEmail: false,
      hasBudget: false,
      eventCount: 0,
      daysSinceLastContact: null,
    });
    assert.equal(score, 10); // 20 base - 10 por no tener contacto
  });

  it("lead completo y contactado hoy tiene score alto", () => {
    const score = calculateLeadScore({
      hasPhone: true,
      hasEmail: true,
      hasBudget: true,
      eventCount: 3,
      daysSinceLastContact: 0,
    });
    assert.ok(score >= 65, `esperaba score alto, obtuvo ${score}`);
  });

  it("score nunca baja de 0 ni sube de 100", () => {
    const low = calculateLeadScore({ hasPhone: false, hasEmail: false, hasBudget: false, eventCount: 0, daysSinceLastContact: 999 });
    const high = calculateLeadScore({ hasPhone: true, hasEmail: true, hasBudget: true, eventCount: 20, daysSinceLastContact: 0 });
    assert.ok(low >= 0);
    assert.ok(high <= 100);
  });

  it("muchos días sin contacto penaliza el score", () => {
    const recent = calculateLeadScore({ hasPhone: true, hasEmail: true, hasBudget: true, eventCount: 1, daysSinceLastContact: 1 });
    const stale = calculateLeadScore({ hasPhone: true, hasEmail: true, hasBudget: true, eventCount: 1, daysSinceLastContact: 40 });
    assert.ok(stale < recent);
  });
});

describe("suggestTemperature", () => {
  it("score >= 65 es caliente", () => {
    assert.equal(suggestTemperature(65), "caliente");
    assert.equal(suggestTemperature(100), "caliente");
  });

  it("score entre 35 y 64 es tibio", () => {
    assert.equal(suggestTemperature(35), "tibio");
    assert.equal(suggestTemperature(64), "tibio");
  });

  it("score < 35 es frio", () => {
    assert.equal(suggestTemperature(0), "frio");
    assert.equal(suggestTemperature(34), "frio");
  });
});
