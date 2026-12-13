import { describe, it, expect } from 'vitest';
import {
  esAnioBisiesto,
  getDiasDelAnio,
  calcularDiasAguinaldo,
  calcularIsrAguinaldoArt96,
  calcularIsrAguinaldoArt174,
  calcularAguinaldoCompleto
} from './aguinaldo';
import { UMA_2026_DIARIA, calcularIsrTarifaMensual } from './isr';

describe('Motor de Aguinaldo — Días y Proporcionalidad (Art. 87 LFT)', () => {
  it('detecta correctamente años bisiestos y días del ejercicio', () => {
    expect(esAnioBisiesto(2026)).toBe(false);
    expect(getDiasDelAnio(2026)).toBe(365);
    expect(esAnioBisiesto(2028)).toBe(true);
    expect(getDiasDelAnio(2028)).toBe(366);
    expect(esAnioBisiesto(2000)).toBe(true);
    expect(esAnioBisiesto(1900)).toBe(false);
  });

  it('calcula año completo 2026 sin descuentos (365 días)', () => {
    const periodo = calcularDiasAguinaldo({
      anio: 2026,
      trabajoAnioCompleto: true
    });

    expect(periodo.valido).toBe(true);
    expect(periodo.diasDelAnio).toBe(365);
    expect(periodo.diasPeriodo).toBe(365);
    expect(periodo.diasComputables).toBe(365);
    expect(periodo.esProporcional).toBe(false);
  });

  it('calcula días inclusivos para ingreso a mitad de año (1 de julio al 31 de diciembre = 184 días)', () => {
    const periodo = calcularDiasAguinaldo({
      anio: 2026,
      trabajoAnioCompleto: false,
      fechaIngreso: '2026-07-01',
      fechaCorte: '2026-12-31'
    });

    expect(periodo.valido).toBe(true);
    // Jul (31) + Ago (31) + Sep (30) + Oct (31) + Nov (30) + Dic (31) = 184 días
    expect(periodo.diasPeriodo).toBe(184);
    expect(periodo.diasComputables).toBe(184);
    expect(periodo.esProporcional).toBe(true);
  });

  it('si ingresó en un año anterior pero calcula hasta el 31 de diciembre, toma todo el año calendario', () => {
    const periodo = calcularDiasAguinaldo({
      anio: 2026,
      trabajoAnioCompleto: false,
      fechaIngreso: '2023-03-15',
      fechaCorte: '2026-12-31'
    });

    expect(periodo.valido).toBe(true);
    expect(periodo.diasPeriodo).toBe(365);
    expect(periodo.fechaInicioEfectiva).toBe('2026-01-01');
  });

  it('descuenta faltas / incapacidades por enfermedad general sin caer en negativos', () => {
    const periodo = calcularDiasAguinaldo({
      anio: 2026,
      trabajoAnioCompleto: true,
      diasDescontables: 10
    });
    expect(periodo.diasComputables).toBe(355);
    expect(periodo.esProporcional).toBe(true);

    const extremo = calcularDiasAguinaldo({
      anio: 2026,
      trabajoAnioCompleto: true,
      diasDescontables: 999
    });
    expect(extremo.diasComputables).toBe(0);
    expect(extremo.diasDescontablesAplicados).toBe(365);
  });
});

describe('Motor de Aguinaldo — Exenciones y Reglas Fiscales 2026 (LISR y RLISR)', () => {
  it('Salario Mínimo General 2026 ($315.04): 15 días de aguinaldo y $0 de ISR en ambos métodos (Art. 96 párr. 1 LISR)', () => {
    const res = calcularAguinaldoCompleto({
      salarioDiario: 315.04,
      diasAguinaldo: 15,
      anio: 2026,
      trabajoAnioCompleto: true,
      salarioMinimo: 315.04,
      umaDiaria: UMA_2026_DIARIA
    });

    expect(res.aguinaldoBruto).toBeCloseTo(4725.6, 2);
    expect(res.topeExento).toBeCloseTo(3519.3, 2);
    expect(res.aguinaldoExento).toBeCloseTo(3519.3, 2);
    expect(res.aguinaldoGravado).toBeCloseTo(1206.3, 2);
    expect(res.esSalarioMinimoPuro).toBe(true);
    expect(res.isr.art96.isr).toBe(0);
    expect(res.isr.art174.isr).toBe(0);
    expect(res.isr.art96.neto).toBeCloseTo(4725.6, 2);
    expect(res.isr.art174.neto).toBeCloseTo(4725.6, 2);
    expect(res.alertas.exentoPorSalarioMinimo).toBe(true);
  });

  it('Aguinaldo proporcional menor a 30 UMAs ($3,519.30): exento al 100% sin prorratear la exención', () => {
    // Salario $500/día, 15 días/año, trabajó 90 días -> (15/365)*90*500 = $1,849.32 < $3,519.30
    const res = calcularAguinaldoCompleto({
      salarioDiario: 500,
      diasAguinaldo: 15,
      anio: 2026,
      trabajoAnioCompleto: false,
      fechaIngreso: '2026-10-03', // Oct(29) + Nov(30) + Dic(31) = 90 días
      fechaCorte: '2026-12-31',
      salarioMinimo: 315.04,
      umaDiaria: UMA_2026_DIARIA
    });

    expect(res.periodo.diasComputables).toBe(90);
    expect(res.aguinaldoBruto).toBeCloseTo((15 / 365) * 90 * 500, 2);
    expect(res.aguinaldoExento).toBeCloseTo(res.aguinaldoBruto, 2);
    expect(res.aguinaldoGravado).toBe(0);
    expect(res.isr.art96.isr).toBe(0);
    expect(res.isr.art174.isr).toBe(0);
    expect(res.alertas.totalmenteExento).toBe(true);
  });

  it('Verifica centavo a centavo Art. 96 LISR vs Art. 174 RLISR para salario medio ($15,000/mes, 15 días)', () => {
    // Salario diario = 500, IMO = 15,000, aguinaldo bruto = 7,500
    // Exento = 30 * 117.31 = 3,519.30 -> Gravado = 3,980.70
    const res = calcularAguinaldoCompleto({
      salarioDiario: 500,
      diasAguinaldo: 15,
      anio: 2026,
      trabajoAnioCompleto: true,
      salarioMinimo: 315.04,
      umaDiaria: UMA_2026_DIARIA,
      factorMensualImo: 30
    });

    expect(res.aguinaldoBruto).toBeCloseTo(7500, 2);
    expect(res.aguinaldoExento).toBeCloseTo(3519.3, 2);
    expect(res.aguinaldoGravado).toBeCloseTo(3980.7, 2);

    // Verificación manual Art. 96 LISR:
    // IMO 15,000 -> sin subsidio (> 11,492.66)
    const isrImo = calcularIsrTarifaMensual(15000);
    const isrAcum = calcularIsrTarifaMensual(15000 + 3980.7);
    const esperadoArt96 = isrAcum - isrImo;
    expect(res.isr.art96.isr).toBeCloseTo(esperadoArt96, 2);

    // Verificación manual Art. 174 RLISR:
    // Fracc I: (3980.70 / 365) * 30.4 = 331.54323...
    const mens = (3980.7 / 365) * 30.4;
    const dif174 = calcularIsrTarifaMensual(15000 + mens) - isrImo;
    const tasa174 = dif174 / mens;
    const esperadoArt174 = 3980.7 * tasa174;
    expect(res.isr.art174.fraccionI_aguinaldoMensualizado).toBeCloseTo(mens, 4);
    expect(res.isr.art174.fraccionIV_tasaEfectiva).toBeCloseTo(tasa174, 6);
    expect(res.isr.art174.isr).toBeCloseTo(esperadoArt174, 2);

    // En este caso 15,000 + 3,980.70 = 18,980.70 salta al tramo de 21.36%,
    // mientras 15,000 + 331.54 se mantiene en 17.92%, por lo que Art. 174 retiene menos ISR.
    expect(res.isr.art174.isr).toBeLessThan(res.isr.art96.isr);
    expect(res.comparativa.metodoMasFavorable).toBe('art174');
    expect(res.comparativa.ahorroInmediato).toBeCloseTo(esperadoArt96 - esperadoArt174, 2);
  });

  it('Contempla pérdida de Subsidio para el Empleo 2026 en Art. 96 LISR ($10,500/mes, 15 días)', () => {
    // Salario diario = 350 -> IMO = 10,500 (<= 11,492.66, tiene subsidio $535.65)
    // Aguinaldo bruto = 5,250 -> Gravado = 5,250 - 3,519.30 = 1,730.70
    // Base acumulada = 12,230.70 (> 11,492.66, pierde subsidio en diciembre bajo Art. 96)
    const res = calcularAguinaldoCompleto({
      salarioDiario: 350,
      diasAguinaldo: 15,
      anio: 2026,
      trabajoAnioCompleto: true,
      salarioMinimo: 315.04,
      umaDiaria: UMA_2026_DIARIA
    });

    expect(res.isr.art96.subsidioImo).toBeGreaterThan(0);
    expect(res.isr.art96.subsidioAcumulado).toBe(0);
    expect(res.isr.art96.perdioSubsidio).toBe(true);
    expect(res.isr.art174.isr).toBeLessThan(res.isr.art96.isr);
  });

  it('Salario alto ($60,000/mes, 30 días de aguinaldo): Art. 174 RLISR evita salto de tramo', () => {
    const res = calcularAguinaldoCompleto({
      salarioDiario: 2000,
      diasAguinaldo: 30,
      anio: 2026,
      trabajoAnioCompleto: true,
      salarioMinimo: 315.04,
      umaDiaria: UMA_2026_DIARIA
    });

    expect(res.aguinaldoBruto).toBeCloseTo(60000, 2);
    expect(res.aguinaldoGravado).toBeCloseTo(60000 - 3519.3, 2);
    expect(res.isr.art174.isr).toBeLessThan(res.isr.art96.isr);
    expect(res.isr.art174.neto).toBeGreaterThan(res.isr.art96.neto);
  });

  it('Soporta factor mensual de IMO de 30.4 días en Modo Profesional', () => {
    const res30 = calcularAguinaldoCompleto({
      salarioDiario: 1000,
      diasAguinaldo: 30,
      factorMensualImo: 30
    });
    const res304 = calcularAguinaldoCompleto({
      salarioDiario: 1000,
      diasAguinaldo: 30,
      factorMensualImo: 30.4
    });

    expect(res30.imo).toBe(30000);
    expect(res304.imo).toBe(30400);
  });

  it('Genera alertas de cumplimiento legal cuando días < 15 o salario < SMG', () => {
    const res = calcularAguinaldoCompleto({
      salarioDiario: 250,
      diasAguinaldo: 10,
      salarioMinimo: 315.04
    });

    expect(res.alertas.diasMenoresALey).toBe(true);
    expect(res.alertas.salarioMenorAMinimo).toBe(true);
  });

  it('Helpers individuales Art. 96 y Art. 174 manejan gravado 0 limpiamente', () => {
    const a96 = calcularIsrAguinaldoArt96({ imo: 20000, aguinaldoBruto: 3000, aguinaldoGravado: 0 });
    const a174 = calcularIsrAguinaldoArt174({ imo: 20000, aguinaldoBruto: 3000, aguinaldoGravado: 0 });
    expect(a96.isr).toBe(0);
    expect(a96.neto).toBe(3000);
    expect(a174.isr).toBe(0);
    expect(a174.neto).toBe(3000);
  });
});
