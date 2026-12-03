// Motor fiscal de retención de ISR y exenciones en UMAs (LISR vigente 2026)
// Fundamento:
// - Art. 93 fracc. XIII y XIV LISR (Exenciones en UMAs)
// - Art. 95 y Art. 96 párrafo sexto LISR (Retención de pagos por separación)
// - Tarifa mensual Art. 96 LISR — Anexo 8 RMF 2026 (DOF 28-12-2025)
// - Subsidio para el Empleo 2026 — Decreto DOF 31-12-2025

export const UMA_2026_DIARIA = 117.31; // INEGI, vigente a partir del 1 de febrero de 2026
export const FACTOR_UMA_MENSUAL = 30.4;

export const SUBSIDIO_EMPLEO_2026 = {
  limiteMensualGravado: 11492.66,
  porcentajeUmaMensual: 0.1502 // 15.02% de la UMA mensual ($535.65 con UMA $117.31)
};

// Tarifa mensual oficial Art. 96 LISR — Anexo 8 RMF 2026 (DOF 28-12-2025)
export const TARIFA_MENSUAL_ISR_2026 = [
  { limiteInferior: 0.01, limiteSuperior: 844.59, cuotaFija: 0.0, tasa: 0.0192 },
  { limiteInferior: 844.6, limiteSuperior: 7168.51, cuotaFija: 16.22, tasa: 0.064 },
  { limiteInferior: 7168.52, limiteSuperior: 12598.02, cuotaFija: 420.95, tasa: 0.1088 },
  { limiteInferior: 12598.03, limiteSuperior: 14644.64, cuotaFija: 1011.68, tasa: 0.16 },
  { limiteInferior: 14644.65, limiteSuperior: 17533.64, cuotaFija: 1339.14, tasa: 0.1792 },
  { limiteInferior: 17533.65, limiteSuperior: 35362.83, cuotaFija: 1856.84, tasa: 0.2136 },
  { limiteInferior: 35362.84, limiteSuperior: 55736.68, cuotaFija: 5665.16, tasa: 0.2352 },
  { limiteInferior: 55736.69, limiteSuperior: 106410.5, cuotaFija: 10457.09, tasa: 0.3 },
  { limiteInferior: 106410.51, limiteSuperior: 141880.66, cuotaFija: 25659.23, tasa: 0.32 },
  { limiteInferior: 141880.67, limiteSuperior: 425641.99, cuotaFija: 37009.69, tasa: 0.34 },
  { limiteInferior: 425642.0, limiteSuperior: Infinity, cuotaFija: 133488.54, tasa: 0.35 }
];

// Aplica la tarifa mensual del Art. 96 LISR a una base gravable mensual
export const calcularIsrTarifaMensual = (baseGravable) => {
  const base = Number(baseGravable) || 0;
  if (base <= 0) return 0;

  const renglon =
    TARIFA_MENSUAL_ISR_2026.find(
      (r) => base >= r.limiteInferior && base <= r.limiteSuperior
    ) || TARIFA_MENSUAL_ISR_2026[0];

  const excedente = Math.max(0, base - renglon.limiteInferior);
  return renglon.cuotaFija + excedente * renglon.tasa;
};

// Calcula el Subsidio para el Empleo mensual 2026 (Decreto DOF 31-12-2025)
export const calcularSubsidioEmpleoMensual = (
  baseGravableOrdinaria,
  umaDiaria = UMA_2026_DIARIA
) => {
  const base = Number(baseGravableOrdinaria) || 0;
  if (base <= 0 || base > SUBSIDIO_EMPLEO_2026.limiteMensualGravado) {
    return 0;
  }
  const umaMensual = umaDiaria * FACTOR_UMA_MENSUAL;
  return Number((umaMensual * SUBSIDIO_EMPLEO_2026.porcentajeUmaMensual).toFixed(2));
};

// Años de servicio para efectos de la exención de 90 UMAs (Art. 93 fracc. XIII LISR):
// "Toda fracción de más de seis meses se considerará un año completo"
export const calcularAniosExencionArt93 = (diasTrabajados) => {
  const dias = Math.max(0, Number(diasTrabajados) || 0);
  if (dias === 0) return 0;
  const aniosCompletos = Math.floor(dias / 365);
  const diasRestantes = dias - aniosCompletos * 365;
  // Más de 6 meses (> 182.5 días -> desde 183 días) cuenta como 1 año adicional
  return diasRestantes > 182.5 ? aniosCompletos + 1 : aniosCompletos;
};

/**
 * Calcula exenciones en UMAs, bases gravables, ISR ordinario, ISR por separación
 * y total neto estimado conforme a los Arts. 93, 95 y 96 de la LISR (2026).
 */
export const calcularIsrEscenario = ({
  salarioDiario = 0,
  salarioMinimo = 315.04,
  diasTrabajados = 0,
  umaDiaria = UMA_2026_DIARIA,
  aguinaldo = 0,
  vacaciones = 0,
  primaVacacional = 0,
  diasNoPagados = 0,
  primaAntiguedad = 0,
  indemnizacion = 0
}) => {
  const uma = Number(umaDiaria) > 0 ? Number(umaDiaria) : UMA_2026_DIARIA;

  // 1. Exenciones de prestaciones ordinarias (Art. 93 fracc. XIV LISR)
  const topeExentoAguinaldo = 30 * uma;
  const exentoAguinaldo = Math.min(Math.max(0, aguinaldo), topeExentoAguinaldo);
  const gravadoAguinaldo = Math.max(0, aguinaldo - exentoAguinaldo);

  const topeExentoPrimaVacacional = 15 * uma;
  const exentoPrimaVacacional = Math.min(Math.max(0, primaVacacional), topeExentoPrimaVacacional);
  const gravadoPrimaVacacional = Math.max(0, primaVacacional - exentoPrimaVacacional);

  // Vacaciones y días trabajados no pagados son 100% gravados
  const gravadoVacaciones = Math.max(0, vacaciones);
  const gravadoDiasNoPagados = Math.max(0, diasNoPagados);

  const totalOrdinarioBruto = aguinaldo + vacaciones + primaVacacional + diasNoPagados;
  const totalOrdinarioExento = exentoAguinaldo + exentoPrimaVacacional;
  const totalOrdinarioGravado =
    gravadoAguinaldo + gravadoPrimaVacacional + gravadoVacaciones + gravadoDiasNoPagados;

  // 2. ISR Ordinario (Art. 96 LISR + Subsidio para el Empleo 2026)
  // Art. 96 párrafo 1: No se efectúa retención a personas que solo perciban un salario mínimo general
  const esSalarioMinimoPuro = salarioDiario > 0 && salarioDiario <= salarioMinimo + 0.001;
  const isrOrdinarioAntesSubsidio = esSalarioMinimoPuro
    ? 0
    : calcularIsrTarifaMensual(totalOrdinarioGravado);
  const subsidioAplicado =
    esSalarioMinimoPuro || isrOrdinarioAntesSubsidio <= 0
      ? 0
      : Math.min(
          isrOrdinarioAntesSubsidio,
          calcularSubsidioEmpleoMensual(totalOrdinarioGravado, uma)
        );
  const isrOrdinario = Math.max(0, isrOrdinarioAntesSubsidio - subsidioAplicado);

  // 3. Exención de pagos por separación (Indemnización + Prima de Antigüedad — Art. 93 fracc. XIII LISR)
  const totalSeparacionBruto = Math.max(0, primaAntiguedad) + Math.max(0, indemnizacion);
  const aniosExencion = calcularAniosExencionArt93(diasTrabajados);
  const topeExentoSeparacion = 90 * uma * aniosExencion;
  const exentoSeparacion = Math.min(totalSeparacionBruto, topeExentoSeparacion);
  const gravadoSeparacion = Math.max(0, totalSeparacionBruto - exentoSeparacion);

  // 4. ISR por Separación (Art. 96 párrafo sexto y Art. 95 LISR)
  const usmo = Math.max(0, salarioDiario) * 30;
  const isrUsmo = calcularIsrTarifaMensual(usmo);
  const tasaEfectivaSeparacion = usmo > 0 ? isrUsmo / usmo : 0;

  let isrSeparacion = 0;
  let metodoSeparacion = 'no_aplica';

  if (gravadoSeparacion > 0) {
    if (totalSeparacionBruto > usmo && usmo > 0) {
      // Art. 96 párrafo sexto: tasa efectiva del USMO aplicada al ingreso gravado por separación
      isrSeparacion = gravadoSeparacion * tasaEfectivaSeparacion;
      metodoSeparacion = 'tasa_usmo_art96_p6';
    } else {
      // Cuando los pagos por separación son menores o iguales al USMO, se aplica la tarifa ordinaria
      isrSeparacion = calcularIsrTarifaMensual(gravadoSeparacion);
      metodoSeparacion = 'tarifa_ordinaria_art96';
    }
  }

  // 5. Resumen consolidado
  const totalBruto = totalOrdinarioBruto + totalSeparacionBruto;
  const totalExento = totalOrdinarioExento + exentoSeparacion;
  const totalGravado = totalOrdinarioGravado + gravadoSeparacion;
  const totalIsr = isrOrdinario + isrSeparacion;
  const totalNeto = Math.max(0, totalBruto - totalIsr);

  return {
    umaDiaria: uma,
    aniosExencion,
    usmo,
    isrUsmo,
    tasaEfectivaSeparacion,
    tasaEfectivaPorcentaje: tasaEfectivaSeparacion * 100,
    metodoSeparacion,
    esSalarioMinimoPuro,
    subsidioAplicado,
    conceptos: {
      aguinaldo: {
        bruto: aguinaldo,
        topeExento: topeExentoAguinaldo,
        exento: exentoAguinaldo,
        gravado: gravadoAguinaldo
      },
      vacaciones: {
        bruto: vacaciones,
        topeExento: 0,
        exento: 0,
        gravado: gravadoVacaciones
      },
      primaVacacional: {
        bruto: primaVacacional,
        topeExento: topeExentoPrimaVacacional,
        exento: exentoPrimaVacacional,
        gravado: gravadoPrimaVacacional
      },
      diasNoPagados: {
        bruto: diasNoPagados,
        topeExento: 0,
        exento: 0,
        gravado: gravadoDiasNoPagados
      },
      separacion: {
        bruto: totalSeparacionBruto,
        topeExento: topeExentoSeparacion,
        exento: exentoSeparacion,
        gravado: gravadoSeparacion
      }
    },
    totalOrdinarioBruto,
    totalOrdinarioExento,
    totalOrdinarioGravado,
    isrOrdinario,
    totalSeparacionBruto,
    exentoSeparacion,
    gravadoSeparacion,
    isrSeparacion,
    totalBruto,
    totalExento,
    totalGravado,
    totalIsr,
    totalNeto
  };
};
