import { describe, it, expect } from 'vitest';
import { calcularAguinaldoCompleto } from './aguinaldo';
import { construirDatosPdfAguinaldo } from './reporteAguinaldoPdf';
import { generarReporteAguinaldoTxt } from './reporteAguinaldoTxt';

describe('Reportes de Aguinaldo (PDF y TXT)', () => {
  const resultadoBase = calcularAguinaldoCompleto({
    salarioDiario: 1000,
    diasAguinaldo: 15,
    anio: 2026,
    trabajoAnioCompleto: true,
    salarioMinimo: 315.04
  });

  it('construye los datos estructurados del PDF con expediente y método activo', () => {
    const dataPdf = construirDatosPdfAguinaldo({
      fecha: '13/12/2026',
      metodoSeleccionado: 'art174',
      resultado: resultadoBase,
      expediente: {
        trabajador: 'Ana Torres',
        empresa: 'Empresa Demo S.A. de C.V.',
        puesto: 'Analista',
        folio: 'AG-2026-01'
      }
    });

    expect(dataPdf.tieneExpediente).toBe(true);
    expect(dataPdf.tituloDocumento).toContain('2026');
    expect(dataPdf.activo.metodo).toBe('art174');
    expect(dataPdf.isr.art96.isr).toBeGreaterThan(0);
    expect(dataPdf.isr.art174.isr).toBeGreaterThan(0);
  });

  it('genera el reporte TXT incluyendo ambos métodos legales (Art. 96 y Art. 174 RLISR)', () => {
    const txt = generarReporteAguinaldoTxt({
      fecha: '13/12/2026',
      metodoSeleccionado: 'art96',
      resultado: resultadoBase,
      expediente: { trabajador: 'Carlos Ruiz' }
    });

    expect(txt).toContain('REPORTE DE CÁLCULO DE AGUINALDO');
    expect(txt).toContain('ART. 174 RLISR');
    expect(txt).toContain('ART. 96 LISR');
    expect(txt).toContain('Carlos Ruiz');
    expect(txt).toContain('antes del 20 de diciembre');
  });
});
