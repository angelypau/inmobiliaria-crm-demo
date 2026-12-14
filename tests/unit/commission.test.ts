import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateCommission } from "../../src/lib/commission";

describe("calculateCommission", () => {
  it("calcula el 3% de 300.000€ correctamente", () => {
    assert.equal(calculateCommission(300_000_00, 3), 9_000_00);
  });

  it("redondea al céntimo más cercano", () => {
    // 100.000,01€ * 3% = 3000,0003€ -> redondeado a 300000 céntimos
    assert.equal(calculateCommission(10_000_001, 3), 300000);
  });

  it("comisión 0% da 0", () => {
    assert.equal(calculateCommission(500_000_00, 0), 0);
  });

  it("precio 0 da comisión 0 sea cual sea el %", () => {
    assert.equal(calculateCommission(0, 5), 0);
  });
});
