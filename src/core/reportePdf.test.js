import { describe, it, expect } from 'vitest';
import { calcularLiquidacion } from './calculos';
import { construirDatosPdf } from './reportePdf';

describe('construirDatosPdf', () => {
  it('estructura correctamente los datos de Finiquito sin expediente', () => {
    const results = calcularLiquidacion({
      salarioDiario: 1000,
      diasTrabajados: 365,
      diasTrabajadosAnio: 180,
      diasVacacionesTrabajados: 180,
      diasTrabajadosNoPagados: 5,
      salarioMinimo: 315.04,
      umaDiaria: 117.31
    });

    const data = construirDatosPdf({
      fecha: '03/12/2026',
      activeTab: 'finiquito',
      tipoAccion: 'despido_ordinario',
      fechaInicio: '2025-12-03',
      fechaFin: '2026-12-03',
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

    expect(data.esFiniquito).toBe(true);
    expect(data.tituloDocumento).toContain('FINIQUITO');
    expect(data.tieneExpediente).toBe(false);
    expect(data.nombreArchivo).toBe('LaborCalcMX_Finiquito_03-12-2026.pdf');
    expect(data.filasConceptos).toHaveLength(4);
    expect(data.isrActivo.totalNeto).toBeCloseTo(results.isr.finiquito.totalNeto, 2);
  });

  it('incluye datos del expediente, nombre saneado y sección de rescisión Art. 51', () => {
    const results = calcularLiquidacion({
      salarioDiario: 1300,
      diasTrabajados: 3350,
      diasTrabajadosAnio: 323,
      diasVacacionesTrabajados: 63,
      diasTrabajadosNoPagados: 5,
      salarioMinimo: 315.04,
      umaDiaria: 117.31,
      tipoAccion: 'rescision_patron'
    });

    const data = construirDatosPdf({
      fecha: '03/12/2026',
      activeTab: 'indemnizacion',
      tipoAccion: 'rescision_patron',
      fechaInicio: '2017-09-18',
      fechaFin: '2026-11-20',
      diasTrabajados: 3350,
      aniosCompletos: 9,
      salarioDiario: 1300,
      salarioMinimo: 315.04,
      diasAguinaldo: 15,
      diasTrabajadosAnio: 323,
      diasVacaciones: 22,
      diasVacacionesTrabajados: 63,
      diasTrabajadosNoPagados: 5,
      results,
      causalSeleccionadaObj: {
        titulo: 'Cambio unilateral de puesto',
        fundamento: 'Art. 51 fracc. X LFT'
      },
      descripcionOtros: 'Cambio de área sin consentimiento',
      diasDesdeFalta: 10,
      esFaltaContinua: false,
      plazoExcedidoArt52: false,
      expediente: {
        trabajador: 'José Pérez López',
        empresa: 'Empresa Ejemplo S.A.',
        puesto: 'Analista',
        folio: 'EXP-2026-01'
      }
    });

    expect(data.tieneExpediente).toBe(true);
    expect(data.nombreArchivo).toBe('LaborCalcMX_Jose_Perez_Lopez_03-12-2026.pdf');
    expect(data.rescision).not.toBeNull();
    expect(data.rescision.descripcion).toBe('Cambio de área sin consentimiento');
    expect(data.filasConceptos.some((f) => f.esSubtotalSeparacion)).toBe(true);
  });
});
