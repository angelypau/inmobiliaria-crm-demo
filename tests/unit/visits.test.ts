import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { rangesOverlap } from "../../src/lib/visits";

function at(hour: number, minute = 0): Date {
  return new Date(2026, 0, 1, hour, minute);
}

describe("rangesOverlap", () => {
  it("dos visitas en el mismo horario exacto se solapan", () => {
    assert.equal(rangesOverlap(at(10), at(10, 30), at(10), at(10, 30)), true);
  });

  it("una visita empieza justo cuando la otra termina no se solapan", () => {
    assert.equal(rangesOverlap(at(10), at(10, 30), at(10, 30), at(11)), false);
  });

  it("solape parcial se detecta", () => {
    assert.equal(rangesOverlap(at(10), at(11), at(10, 30), at(11, 30)), true);
  });

  it("visitas separadas por una hora no se solapan", () => {
    assert.equal(rangesOverlap(at(9), at(9, 30), at(11), at(11, 30)), false);
  });

  it("una visita contenida completamente dentro de otra se solapa", () => {
    assert.equal(rangesOverlap(at(9), at(12), at(10), at(10, 30)), true);
  });
});
