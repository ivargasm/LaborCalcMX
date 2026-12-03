import { describe, it, expect } from 'vitest';
import {
  parseLocalDate,
  convertirASalarioDiario,
  getDiasVacacionesPorAntiguedad,
  calcularPeriodoLaboral,
  calcularExtrasDiarios,
  calcularLiquidacion,
  construirComparativaEscenarios
} from './calculos';
import { generarReporteTxt } from './reporteTxt';

describe('parseLocalDate y calcularPeriodoLaboral', () => {
  it('parsea fechas en hora local sin desfase UTC', () => {
    const fecha = parseLocalDate('2026-11-20');
    expect(fecha.getFullYear()).toBe(2026);
    expect(fecha.getMonth()).toBe(10); // Noviembre (0-indexed)
    expect(fecha.getDate()).toBe(20);
  });

  it('retorna periodo inválido si falta fecha o la salida es anterior al ingreso', () => {
    expect(calcularPeriodoLaboral('', '2026-11-20').valido).toBe(false);
    expect(calcularPeriodoLaboral('2026-11-20', '2026-11-10').valido).toBe(false);
  });

  it('calcula correctamente días totales, años cumplidos, vacaciones del año en curso y quincena', () => {
    // Ingreso 18/09/2017, salida 20/11/2026 -> 9 años cumplidos, año 10 en curso (22 días de vacaciones)
    const periodo = calcularPeriodoLaboral('2017-09-18', '2026-11-20');
    expect(periodo.valido).toBe(true);
    expect(periodo.aniosCompletos).toBe(9);
    expect(periodo.diasVacacionesLey).toBe(22);
    expect(periodo.diasVacacionesTrabajados).toBe(63); // 18 sep -> 20 nov
    expect(periodo.diasTrabajadosAnio).toBe(323); // 1 ene -> 20 nov
    expect(periodo.diasQuincenaActual).toBe(5); // 16 al 20 de noviembre
  });

  it('calcula días pendientes de quincena como 0 en día 15 y último día del mes', () => {
    expect(calcularPeriodoLaboral('2025-01-01', '2026-06-15').diasQuincenaActual).toBe(0);
    expect(calcularPeriodoLaboral('2025-01-01', '2026-06-30').diasQuincenaActual).toBe(0);
    expect(calcularPeriodoLaboral('2025-01-01', '2026-02-28').diasQuincenaActual).toBe(0);
    expect(calcularPeriodoLaboral('2025-01-01', '2026-06-10').diasQuincenaActual).toBe(10);
  });

  it('calcula 0 días trabajados de vacaciones en fecha exacta de aniversario (sin valor negativo)', () => {
    const periodo = calcularPeriodoLaboral('2024-05-10', '2026-05-10');
    expect(periodo.aniosCompletos).toBe(2);
    expect(periodo.diasVacacionesLey).toBe(16); // Año 3 en curso
    expect(periodo.diasVacacionesTrabajados).toBe(0);
  });
});

describe('getDiasVacacionesPorAntiguedad (Art. 76 LFT - Vacaciones Dignas)', () => {
  it('devuelve los días exactos según el año de servicios en curso', () => {
    expect(getDiasVacacionesPorAntiguedad(1)).toBe(12);
    expect(getDiasVacacionesPorAntiguedad(2)).toBe(14);
    expect(getDiasVacacionesPorAntiguedad(3)).toBe(16);
    expect(getDiasVacacionesPorAntiguedad(4)).toBe(18);
    expect(getDiasVacacionesPorAntiguedad(5)).toBe(20);
    expect(getDiasVacacionesPorAntiguedad(6)).toBe(22);
    expect(getDiasVacacionesPorAntiguedad(10)).toBe(22);
    expect(getDiasVacacionesPorAntiguedad(11)).toBe(24);
    expect(getDiasVacacionesPorAntiguedad(16)).toBe(26);
    expect(getDiasVacacionesPorAntiguedad(21)).toBe(28);
    expect(getDiasVacacionesPorAntiguedad(26)).toBe(30);
    expect(getDiasVacacionesPorAntiguedad(31)).toBe(32);
  });
});

describe('convertirASalarioDiario y calcularExtrasDiarios', () => {
  it('convierte salarios mensual, quincenal, semanal y diario correctamente', () => {
    expect(convertirASalarioDiario(30000, 'mensual')).toBe(1000);
    expect(convertirASalarioDiario(15000, 'quincenal')).toBe(1000);
    expect(convertirASalarioDiario(7000, 'semanal')).toBe(1000);
    expect(convertirASalarioDiario(1300, 'diario')).toBe(1300);
  });

  it('suma extras con distintas periodicidades en cuota diaria', () => {
    const extrasDiarios = calcularExtrasDiarios([
      { concepto: 'Vales', monto: 1500, periodicidad: 'mensual' }, // 50
      { concepto: 'Bono', monto: 750, periodicidad: 'quincenal' }, // 50
      { concepto: 'Ayuda', monto: 70, periodicidad: 'semanal' }, // 10
      { concepto: 'Comida', monto: 20, periodicidad: 'diario' } // 20
    ]);
    expect(extrasDiarios).toBeCloseTo(130, 2);
  });
});

describe('calcularLiquidacion (Arts. 48, 49, 50, 51, 52, 76-89, 162, 485 y 486 LFT)', () => {
  it('calcula SDI integrando cuota diaria de aguinaldo, prima vacacional y extras (Arts. 84 y 89 LFT)', () => {
    const res = calcularLiquidacion({
      salarioDiario: 1000,
      diasAguinaldo: 15,
      diasVacaciones: 12,
      extras: [{ concepto: 'Vales', monto: 1500, periodicidad: 'mensual' }], // 50/día
      diasTrabajados: 365,
      diasTrabajadosAnio: 365,
      diasVacacionesTrabajados: 365,
      salarioMinimo: 315.04
    });

    // Cuota aguinaldo: (15/365)*1000 = 41.0959
    // Cuota prima vacacional: ((12*0.25)/365)*1000 = 8.2192
    // Extras: 50
    // SDI = 1000 + 50 + 41.0959 + 8.2192 = 1099.3151
    expect(res.cuotaDiariaAguinaldo).toBeCloseTo(41.0959, 4);
    expect(res.cuotaDiariaPrimaVacacional).toBeCloseTo(8.2192, 4);
    expect(res.salarioDiarioIntegrado).toBeCloseTo(1099.3151, 4);

    // En finiquito usa SD + extras (1050), sin duplicar cuotas de aguinaldo ni prima vacacional
    expect(res.aguinaldo).toBeCloseTo(15 * 1050, 2);
    expect(res.vacaciones).toBeCloseTo(12 * 1050, 2);
    expect(res.primaVacacional).toBeCloseTo(12 * 1050 * 0.25, 2);
  });

  it('aplica piso de 1 SM y tope de 2 SM en Prima de Antigüedad (Arts. 162, 485 y 486 LFT)', () => {
    const sm = 315.04;

    // 1. Salario debajo de 1 SM -> piso 1 SM
    const bajo = calcularLiquidacion({ salarioDiario: 200, diasTrabajados: 365, salarioMinimo: sm });
    expect(bajo.salarioBasePrimaAntiguedad).toBeCloseTo(sm, 2);
    expect(bajo.primaAntiguedad).toBeCloseTo(12 * sm, 2);

    // 2. Salario entre 1 SM y 2 SM -> salario real sin topar
    const medio = calcularLiquidacion({ salarioDiario: 500, diasTrabajados: 365, salarioMinimo: sm });
    expect(medio.salarioBasePrimaAntiguedad).toBeCloseTo(500, 2);
    expect(medio.primaAntiguedad).toBeCloseTo(12 * 500, 2);

    // 3. Salario arriba de 2 SM -> tope 2 SM ($630.08)
    const alto = calcularLiquidacion({ salarioDiario: 1300, diasTrabajados: 365, salarioMinimo: sm });
    expect(alto.salarioBasePrimaAntiguedad).toBeCloseTo(sm * 2, 2);
    expect(alto.primaAntiguedad).toBeCloseTo(12 * sm * 2, 2);
  });

  it('paga Prima de Antigüedad en finiquito por renuncia solo con 15 años o más (Art. 162 fracc. III)', () => {
    const menos15 = calcularLiquidacion({
      salarioDiario: 800,
      diasTrabajados: 365 * 10,
      salarioMinimo: 315.04
    });
    expect(menos15.aplicaPrimaEnFiniquito).toBe(false);
    expect(menos15.primaAntiguedadFiniquito).toBe(0);
    expect(menos15.primaAntiguedad).toBeGreaterThan(0); // Sí aplica en despido

    const mas15 = calcularLiquidacion({
      salarioDiario: 800,
      diasTrabajados: 365 * 15,
      salarioMinimo: 315.04
    });
    expect(mas15.aplicaPrimaEnFiniquito).toBe(true);
    expect(mas15.primaAntiguedadFiniquito).toBeCloseTo(mas15.primaAntiguedad, 2);
  });

  it('calcula correctamente Despido Ordinario (45 vs 90 días) y Rescisión/Reinstalación (90 + 20 días/año)', () => {
    const res = calcularLiquidacion({
      salarioDiario: 1000,
      diasAguinaldo: 15,
      diasVacaciones: 14,
      diasTrabajados: 730, // 2 años exactos
      diasTrabajadosAnio: 100,
      diasVacacionesTrabajados: 50,
      diasTrabajadosNoPagados: 5,
      salarioMinimo: 315.04,
      tipoAccion: 'rescision_patron'
    });

    expect(res.indemnizacion45).toBeCloseTo(res.salarioDiarioIntegrado * 45, 2);
    expect(res.indemnizacion90).toBeCloseTo(res.salarioDiarioIntegrado * 90, 2);
    expect(res.indemnizacion20DiasPorAnio).toBeCloseTo(res.salarioDiarioIntegrado * 40, 2);

    expect(res.totalConciliacion45).toBeCloseTo(
      res.subtotalDevengado + res.primaAntiguedad + res.indemnizacion45,
      2
    );
    expect(res.totalConstitucional90).toBeCloseTo(
      res.subtotalDevengado + res.primaAntiguedad + res.indemnizacion90,
      2
    );
    expect(res.totalIndemnizacionCompleta).toBeCloseTo(
      res.subtotalDevengado +
        res.primaAntiguedad +
        res.indemnizacion90 +
        res.indemnizacion20DiasPorAnio,
      2
    );
  });
});

describe('generarReporteTxt', () => {
  it('genera reporte de finiquito e indemnización con totales formateados a 2 decimales', () => {
    const results = calcularLiquidacion({
      salarioDiario: 1000,
      diasTrabajados: 365,
      diasTrabajadosAnio: 180,
      diasVacacionesTrabajados: 180,
      diasTrabajadosNoPagados: 5,
      salarioMinimo: 315.04,
      tipoAccion: 'rescision_patron'
    });

    const txtFiniquito = generarReporteTxt({
      fecha: '01/12/2026',
      activeTab: 'finiquito',
      tipoAccion: 'despido_ordinario',
      fechaInicio: '2025-12-01',
      fechaFin: '2026-12-01',
      diasTrabajados: 365,
      aniosCompletos: 1,
      salarioDiario: 1000,
      salarioMinimo: 315.04,
      diasAguinaldo: 15,
      diasTrabajadosAnio: 180,
      diasVacaciones: 14,
      diasVacacionesTrabajados: 180,
      diasTrabajadosNoPagados: 5,
      results
    });

    expect(txtFiniquito).toContain('REPORTE DE FINIQUITO');
    expect(txtFiniquito).toContain(`TOTAL BRUTO: $${results.totalFiniquito.toFixed(2)}`);
    expect(txtFiniquito).toContain(
      `TOTAL NETO ESTIMADO A RECIBIR: $${results.isr.finiquito.totalNeto.toFixed(2)}`
    );

    const txtRescision = generarReporteTxt({
      fecha: '01/12/2026',
      activeTab: 'indemnizacion',
      tipoAccion: 'rescision_patron',
      fechaInicio: '2025-12-01',
      fechaFin: '2026-12-01',
      diasTrabajados: 365,
      aniosCompletos: 1,
      salarioDiario: 1000,
      salarioMinimo: 315.04,
      diasAguinaldo: 15,
      diasTrabajadosAnio: 180,
      diasVacaciones: 14,
      diasVacacionesTrabajados: 180,
      diasTrabajadosNoPagados: 5,
      results,
      causalSeleccionadaObj: {
        titulo: 'Cambio unilateral de puesto',
        fundamento: 'Art. 51 fracc. X LFT'
      },
      descripcionOtros: 'Me cambiaron de área sin aviso'
    });

    expect(txtRescision).toContain('RESCISIÓN POR CAUSA IMPUTABLE AL PATRÓN');
    expect(txtRescision).toContain('Me cambiaron de área sin aviso');
    expect(txtRescision).toContain(results.totalIndemnizacionCompleta.toFixed(2));
  });
});

describe('construirComparativaEscenarios', () => {
  it('genera los 4 escenarios ordenados de menor a mayor monto neto con diferencia vs finiquito', () => {
    const results = calcularLiquidacion({
      salarioDiario: 1000,
      diasTrabajados: 365 * 5,
      diasTrabajadosAnio: 180,
      diasVacacionesTrabajados: 180,
      diasTrabajadosNoPagados: 5,
      salarioMinimo: 315.04,
      umaDiaria: 117.31
    });

    const comparativa = construirComparativaEscenarios(results);
    expect(comparativa).toHaveLength(4);
    expect(comparativa[0].id).toBe('finiquito');
    expect(comparativa[0].diferenciaNetaVsFiniquito).toBe(0);
    expect(comparativa[1].neto).toBeGreaterThan(comparativa[0].neto);
    expect(comparativa[2].neto).toBeGreaterThan(comparativa[1].neto);
    expect(comparativa[3].neto).toBeGreaterThan(comparativa[2].neto);
    expect(comparativa[3].diferenciaNetaVsFiniquito).toBeCloseTo(
      comparativa[3].neto - comparativa[0].neto,
      2
    );
  });
});
