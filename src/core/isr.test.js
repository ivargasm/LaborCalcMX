import { describe, it, expect } from 'vitest';
import {
  UMA_2026_DIARIA,
  TARIFA_MENSUAL_ISR_2026,
  calcularIsrTarifaMensual,
  calcularSubsidioEmpleoMensual,
  calcularAniosExencionArt93,
  calcularIsrEscenario
} from './isr';

describe('Tarifa Mensual ISR 2026 (Art. 96 LISR - Anexo 8 RMF 2026)', () => {
  it('contiene los 11 tramos oficiales de 2026 ordenados y continuos', () => {
    expect(TARIFA_MENSUAL_ISR_2026).toHaveLength(11);
    expect(TARIFA_MENSUAL_ISR_2026[0].tasa).toBe(0.0192);
    expect(TARIFA_MENSUAL_ISR_2026[10].tasa).toBe(0.35);
  });

  it('calcula ISR mensual exacto en distintos tramos', () => {
    expect(calcularIsrTarifaMensual(0)).toBe(0);
    // Tramo 1: $500 -> (500 - 0.01) * 0.0192 = 9.5998
    expect(calcularIsrTarifaMensual(500)).toBeCloseTo(9.6, 2);
    // Tramo 6 ($17,533.65 - $35,362.83): $30,000 -> 1856.84 + (30000 - 17533.65) * 0.2136 = 4519.6524
    expect(calcularIsrTarifaMensual(30000)).toBeCloseTo(4519.65, 2);
    // Tramo 7 ($35,362.84 - $55,736.68): $39,000 -> 5665.16 + (39000 - 35362.84) * 0.2352 = 6520.62
    expect(calcularIsrTarifaMensual(39000)).toBeCloseTo(6520.62, 2);
  });
});

describe('Subsidio para el Empleo 2026 (Decreto DOF 31-12-2025)', () => {
  it('aplica 15.02% de la UMA mensual ($535.65) hasta $11,492.66 y $0 si excede el límite', () => {
    expect(calcularSubsidioEmpleoMensual(10000, UMA_2026_DIARIA)).toBeCloseTo(535.65, 2);
    expect(calcularSubsidioEmpleoMensual(11492.66, UMA_2026_DIARIA)).toBeCloseTo(535.65, 2);
    expect(calcularSubsidioEmpleoMensual(11492.67, UMA_2026_DIARIA)).toBe(0);
    expect(calcularSubsidioEmpleoMensual(0, UMA_2026_DIARIA)).toBe(0);
  });
});

describe('calcularAniosExencionArt93 (Art. 93 fracc. XIII LISR)', () => {
  it('considera fracción mayor a 6 meses (> 182.5 días) como año completo', () => {
    expect(calcularAniosExencionArt93(0)).toBe(0);
    expect(calcularAniosExencionArt93(180)).toBe(0); // 6 meses exactos o menos
    expect(calcularAniosExencionArt93(183)).toBe(1); // Más de 6 meses -> 1 año
    expect(calcularAniosExencionArt93(365 * 2 + 100)).toBe(2); // 2 años 3 meses -> 2 años
    expect(calcularAniosExencionArt93(365 * 2 + 200)).toBe(3); // 2 años 6.5 meses -> 3 años
  });
});

describe('calcularIsrEscenario (Exenciones Art. 93 y Retención Art. 96 / 95 LISR)', () => {
  it('aplica topes exentos de 30 UMAs en aguinaldo y 15 UMAs en prima vacacional', () => {
    const res = calcularIsrEscenario({
      salarioDiario: 1000,
      salarioMinimo: 315.04,
      diasTrabajados: 365,
      umaDiaria: 117.31,
      aguinaldo: 15000,
      vacaciones: 12000,
      primaVacacional: 3000,
      diasNoPagados: 5000,
      primaAntiguedad: 0,
      indemnizacion: 0
    });

    expect(res.conceptos.aguinaldo.exento).toBeCloseTo(30 * 117.31, 2); // 3519.30
    expect(res.conceptos.aguinaldo.gravado).toBeCloseTo(15000 - 30 * 117.31, 2);
    expect(res.conceptos.primaVacacional.exento).toBeCloseTo(15 * 117.31, 2); // 1759.65
    expect(res.conceptos.primaVacacional.gravado).toBeCloseTo(3000 - 15 * 117.31, 2);
    expect(res.conceptos.vacaciones.exento).toBe(0);
    expect(res.conceptos.diasNoPagados.exento).toBe(0);
    expect(res.isrSeparacion).toBe(0);
    expect(res.totalNeto).toBeCloseTo(res.totalBruto - res.totalIsr, 2);
  });

  it('no retiene ISR ordinario cuando el trabajador percibe salario mínimo general (Art. 96 párrafo 1)', () => {
    const res = calcularIsrEscenario({
      salarioDiario: 315.04,
      salarioMinimo: 315.04,
      diasTrabajados: 365,
      umaDiaria: 117.31,
      aguinaldo: 4725.6,
      vacaciones: 3780.48,
      primaVacacional: 945.12,
      diasNoPagados: 1575.2
    });

    expect(res.esSalarioMinimoPuro).toBe(true);
    expect(res.isrOrdinario).toBe(0);
    expect(res.totalNeto).toBeCloseTo(res.totalBruto, 2);
  });

  it('aplica tasa efectiva del USMO (Art. 96 párrafo 6) cuando pagos por separación superan el USMO', () => {
    // Salario $1,300/día -> USMO = $39,000 -> ISR(39,000) = 6,520.62 -> Tasa ≈ 16.7195%
    // 9 años + 63 días -> 9 años para exención (9 * 90 * 117.31 = $95,021.10 exentos)
    const res = calcularIsrEscenario({
      salarioDiario: 1300,
      salarioMinimo: 315.04,
      diasTrabajados: 3350,
      umaDiaria: 117.31,
      aguinaldo: 17256.16,
      vacaciones: 4936.44,
      primaVacacional: 1234.11,
      diasNoPagados: 6500,
      primaAntiguedad: 69395.11,
      indemnizacion: 393515.58
    });

    expect(res.aniosExencion).toBe(9);
    expect(res.exentoSeparacion).toBeCloseTo(9 * 90 * 117.31, 2);
    expect(res.metodoSeparacion).toBe('tasa_usmo_art96_p6');
    expect(res.tasaEfectivaPorcentaje).toBeCloseTo((6520.62 / 39000) * 100, 2);
    expect(res.isrSeparacion).toBeCloseTo(res.gravadoSeparacion * res.tasaEfectivaSeparacion, 2);
    expect(res.totalNeto).toBeCloseTo(res.totalBruto - res.totalIsr, 2);
  });

  it('aplica tarifa ordinaria del Art. 96 si pagos por separación son menores o iguales al USMO', () => {
    const res = calcularIsrEscenario({
      salarioDiario: 2000, // USMO = $60,000
      salarioMinimo: 315.04,
      diasTrabajados: 100, // < 6 meses -> 0 años de exención (tope 0)
      umaDiaria: 117.31,
      primaAntiguedad: 2000,
      indemnizacion: 20000 // Total separación $22,000 <= USMO $60,000
    });

    expect(res.aniosExencion).toBe(0);
    expect(res.metodoSeparacion).toBe('tarifa_ordinaria_art96');
    expect(res.isrSeparacion).toBeCloseTo(calcularIsrTarifaMensual(22000), 2);
  });
});
