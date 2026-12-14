/**
 * Comisión = % pactado (entero, ej. 3 = 3%) sobre el precio de cierre.
 * El resultado se redondea al céntimo y se guarda como snapshot en el deal:
 * si el % del acuerdo cambia después, los cierres ya registrados no se
 * recalculan retroactivamente.
 */
export function calculateCommission(closingPriceCents: number, commissionPercent: number): number {
  return Math.round((closingPriceCents * commissionPercent) / 100);
}
