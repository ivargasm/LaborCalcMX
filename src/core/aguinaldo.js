import { parseLocalDate } from './calculos';
import {
  UMA_2026_DIARIA,
  FACTOR_UMA_MENSUAL,
  calcularIsrTarifaMensual,
  calcularSubsidioEmpleoMensual
} from './isr';

// Motor puro de cálculo de Aguinaldo conforme a la LFT (Art. 87), LISR (Arts. 93 fracc. XIV y 96)
// y Reglamento de la LISR (Art. 174 fracciones I a V) vigente 2026.
// Sin dependencias de React ni del DOM para facilitar pruebas unitarias y reutilización.

const MS_POR_DIA = 1000 * 60 * 60 * 24;
export const DIAS_AGUINALDO_LEY = 15;
export const UMAS_EXENTAS_AGUINALDO = 30;
export const FACTOR_ANUAL_RLISR_174 = 365;
export const FACTOR_MENSUAL_RLISR_174 = FACTOR_UMA_MENSUAL; // 30.4

export const esAnioBisiesto = (anio) => {
  const y = Number(anio);
  if (!Number.isInteger(y)) return false;
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
};

export const getDiasDelAnio = (anio) => (esAnioBisiesto(anio) ? 366 : 365);

/**
 * Calcula los días laborados en el año calendario y los días computables para el aguinaldo.
 * - Si trabajoAnioCompleto es true: considera del 1 de enero al 31 de diciembre (365 o 366 días).
 * - Si es proporcional: cuenta días inclusivos desde max(1 ene, fechaIngreso) hasta min(31 dic, fechaCorte).
 * - Descuenta únicamente incidencias descontables (faltas injustificadas, permisos sin goce, incapacidad por enfermedad general).
 */
export const calcularDiasAguinaldo = ({
  anio = 2026,
  trabajoAnioCompleto = true,
  fechaIngreso = '',
  fechaCorte = '',
  diasDescontables = 0
} = {}) => {
  const anioNum = Number(anio) || 2026;
  const diasDelAnio = getDiasDelAnio(anioNum);
  const descontablesInput = Math.max(0, Math.floor(Number(diasDescontables) || 0));

  if (trabajoAnioCompleto) {
    const diasDescontablesAplicados = Math.min(diasDelAnio, descontablesInput);
    const diasComputables = Math.max(0, diasDelAnio - diasDescontablesAplicados);
    return {
      valido: true,
      anio: anioNum,
      esBisiesto: esAnioBisiesto(anioNum),
      diasDelAnio,
      diasPeriodo: diasDelAnio,
      diasDescontablesAplicados,
      diasComputables,
      esProporcional: diasComputables < diasDelAnio,
      fechaInicioEfectiva: `${anioNum}-01-01`,
      fechaCorteEfectiva: `${anioNum}-12-31`
    };
  }

  const inicioAnio = new Date(anioNum, 0, 1);
  const finAnio = new Date(anioNum, 11, 31);
  const entrada = parseLocalDate(fechaIngreso);
  const corteParsed = fechaCorte ? parseLocalDate(fechaCorte) : finAnio;

  if (!entrada || !corteParsed) {
    return {
      valido: false,
      anio: anioNum,
      esBisiesto: esAnioBisiesto(anioNum),
      diasDelAnio,
      diasPeriodo: 0,
      diasDescontablesAplicados: 0,
      diasComputables: 0,
      esProporcional: true,
      fechaInicioEfectiva: '',
      fechaCorteEfectiva: ''
    };
  }

  const corteEfectivo = corteParsed > finAnio ? finAnio : corteParsed;
  const inicioEfectivo = entrada > inicioAnio ? entrada : inicioAnio;

  if (corteEfectivo < inicioAnio || corteEfectivo < inicioEfectivo) {
    return {
      valido: false,
      anio: anioNum,
      esBisiesto: esAnioBisiesto(anioNum),
      diasDelAnio,
      diasPeriodo: 0,
      diasDescontablesAplicados: 0,
      diasComputables: 0,
      esProporcional: true,
      fechaInicioEfectiva: '',
      fechaCorteEfectiva: ''
    };
  }

  const diasPeriodo = Math.min(
    diasDelAnio,
    Math.round((corteEfectivo - inicioEfectivo) / MS_POR_DIA) + 1
  );
  const diasDescontablesAplicados = Math.min(diasPeriodo, descontablesInput);
  const diasComputables = Math.max(0, diasPeriodo - diasDescontablesAplicados);

  const formatIso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return {
    valido: true,
    anio: anioNum,
    esBisiesto: esAnioBisiesto(anioNum),
    diasDelAnio,
    diasPeriodo,
    diasDescontablesAplicados,
    diasComputables,
    esProporcional: diasComputables < diasDelAnio,
    fechaInicioEfectiva: formatIso(inicioEfectivo),
    fechaCorteEfectiva: formatIso(corteEfectivo)
  };
};

/**
 * Opción 1 — Método Ordinario de Ley (Art. 96 LISR + Subsidio para el Empleo 2026)
 * Acumula el aguinaldo gravado al Ingreso Mensual Ordinario (IMO) del mes de pago
 * y determina la retención adicional por diferencia de ISR neto.
 */
export const calcularIsrAguinaldoArt96 = ({
  imo = 0,
  aguinaldoBruto = 0,
  aguinaldoGravado = 0,
  umaDiaria = UMA_2026_DIARIA,
  esSalarioMinimoPuro = false
} = {}) => {
  const imoNum = Math.max(0, Number(imo) || 0);
  const brutoNum = Math.max(0, Number(aguinaldoBruto) || 0);
  const gravadoNum = Math.max(0, Number(aguinaldoGravado) || 0);
  const uma = Number(umaDiaria) > 0 ? Number(umaDiaria) : UMA_2026_DIARIA;

  const isrImoAntesSubsidio = esSalarioMinimoPuro ? 0 : calcularIsrTarifaMensual(imoNum);
  const subsidioImo =
    esSalarioMinimoPuro || isrImoAntesSubsidio <= 0
      ? 0
      : Math.min(isrImoAntesSubsidio, calcularSubsidioEmpleoMensual(imoNum, uma));
  const isrImoNeto = Math.max(0, isrImoAntesSubsidio - subsidioImo);

  const baseAcumulada = imoNum + gravadoNum;

  if (gravadoNum <= 0 || esSalarioMinimoPuro) {
    return {
      metodo: 'art96',
      imo: imoNum,
      baseAcumulada,
      isrImoAntesSubsidio,
      subsidioImo,
      isrImoNeto,
      isrAcumuladoAntesSubsidio: isrImoAntesSubsidio,
      subsidioAcumulado: subsidioImo,
      isrAcumuladoNeto: isrImoNeto,
      perdioSubsidio: false,
      isr: 0,
      neto: brutoNum,
      tasaEfectivaGravado: 0,
      tasaEfectivaBruto: 0
    };
  }

  const isrAcumuladoAntesSubsidio = calcularIsrTarifaMensual(baseAcumulada);
  const subsidioAcumulado =
    isrAcumuladoAntesSubsidio <= 0
      ? 0
      : Math.min(isrAcumuladoAntesSubsidio, calcularSubsidioEmpleoMensual(baseAcumulada, uma));
  const isrAcumuladoNeto = Math.max(0, isrAcumuladoAntesSubsidio - subsidioAcumulado);

  const isr = Math.max(0, isrAcumuladoNeto - isrImoNeto);
  const perdioSubsidio = subsidioImo > 0 && subsidioAcumulado === 0;
  const neto = Math.max(0, brutoNum - isr);

  return {
    metodo: 'art96',
    imo: imoNum,
    baseAcumulada,
    isrImoAntesSubsidio,
    subsidioImo,
    isrImoNeto,
    isrAcumuladoAntesSubsidio,
    subsidioAcumulado,
    isrAcumuladoNeto,
    perdioSubsidio,
    isr,
    neto,
    tasaEfectivaGravado: gravadoNum > 0 ? isr / gravadoNum : 0,
    tasaEfectivaBruto: brutoNum > 0 ? isr / brutoNum : 0
  };
};

/**
 * Opción 2 — Método Opcional del Reglamento (Art. 174 RLISR, Fracciones I a V)
 * Determina una tasa efectiva promediando el aguinaldo gravado en el año (÷ 365 × 30.4)
 * para evitar brincos bruscos de tarifa en el mes de diciembre.
 */
export const calcularIsrAguinaldoArt174 = ({
  imo = 0,
  aguinaldoBruto = 0,
  aguinaldoGravado = 0,
  esSalarioMinimoPuro = false
} = {}) => {
  const imoNum = Math.max(0, Number(imo) || 0);
  const brutoNum = Math.max(0, Number(aguinaldoBruto) || 0);
  const gravadoNum = Math.max(0, Number(aguinaldoGravado) || 0);

  if (gravadoNum <= 0 || esSalarioMinimoPuro) {
    const isrImoTarifa = esSalarioMinimoPuro ? 0 : calcularIsrTarifaMensual(imoNum);
    return {
      metodo: 'art174',
      imo: imoNum,
      // Desglose Fracciones I a V del Art. 174 RLISR
      fraccionI_aguinaldoMensualizado: 0,
      fraccionII_baseConjunta: imoNum,
      fraccionII_isrConjunto: isrImoTarifa,
      fraccionIII_isrImoTarifa: isrImoTarifa,
      fraccionIII_diferenciaIsr: 0,
      fraccionIV_tasaEfectiva: 0,
      fraccionIV_tasaPorcentaje: 0,
      fraccionV_isr: 0,
      isr: 0,
      neto: brutoNum,
      tasaEfectivaGravado: 0,
      tasaEfectivaBruto: 0
    };
  }

  // Fracción I: Aguinaldo gravado ÷ 365 × 30.4
  const aguinaldoMensualizado =
    (gravadoNum / FACTOR_ANUAL_RLISR_174) * FACTOR_MENSUAL_RLISR_174;

  // Fracción II: Aplicar tarifa Art. 96 LISR a (IMO + aguinaldo mensualizado)
  const baseConjunta = imoNum + aguinaldoMensualizado;
  const isrConjunto = calcularIsrTarifaMensual(baseConjunta);

  // Fracción III: Restar el ISR correspondiente al último sueldo mensual ordinario (tarifa Art. 96)
  const isrImoTarifa = calcularIsrTarifaMensual(imoNum);
  const diferenciaIsr = Math.max(0, isrConjunto - isrImoTarifa);

  // Fracción IV: Dividir la diferencia entre el aguinaldo mensualizado (cociente / tasa efectiva)
  const tasaEfectiva = aguinaldoMensualizado > 0 ? diferenciaIsr / aguinaldoMensualizado : 0;

  // Fracción V: Multiplicar el aguinaldo gravado por la tasa efectiva
  const isr = gravadoNum * tasaEfectiva;
  const neto = Math.max(0, brutoNum - isr);

  return {
    metodo: 'art174',
    imo: imoNum,
    fraccionI_aguinaldoMensualizado: aguinaldoMensualizado,
    fraccionII_baseConjunta: baseConjunta,
    fraccionII_isrConjunto: isrConjunto,
    fraccionIII_isrImoTarifa: isrImoTarifa,
    fraccionIII_diferenciaIsr: diferenciaIsr,
    fraccionIV_tasaEfectiva: tasaEfectiva,
    fraccionIV_tasaPorcentaje: tasaEfectiva * 100,
    fraccionV_isr: isr,
    isr,
    neto,
    tasaEfectivaGravado: tasaEfectiva,
    tasaEfectivaBruto: brutoNum > 0 ? isr / brutoNum : 0
  };
};

/**
 * Motor integral de Aguinaldo (LFT Art. 87 + LISR Arts. 93 fracc. XIV y 96 + RLISR Art. 174).
 */
export const calcularAguinaldoCompleto = (datos = {}) => {
  const {
    salarioDiario = 0,
    diasAguinaldo = DIAS_AGUINALDO_LEY,
    anio = 2026,
    trabajoAnioCompleto = true,
    fechaIngreso = '',
    fechaCorte = '',
    diasDescontables = 0,
    salarioMinimo = 315.04,
    umaDiaria = UMA_2026_DIARIA,
    factorMensualImo = 30
  } = datos;

  const salarioDiarioNum = Math.max(0, Number(salarioDiario) || 0);
  const diasAguinaldoNum = Math.max(0, Number(diasAguinaldo) || 0);
  const salarioMinimoNum = Number(salarioMinimo) > 0 ? Number(salarioMinimo) : 315.04;
  const uma = Number(umaDiaria) > 0 ? Number(umaDiaria) : UMA_2026_DIARIA;
  const factorImo = Number(factorMensualImo) === 30.4 ? 30.4 : 30;

  // 1. Días laborados y computables en el ejercicio
  const periodo = calcularDiasAguinaldo({
    anio,
    trabajoAnioCompleto,
    fechaIngreso,
    fechaCorte,
    diasDescontables
  });

  // 2. Aguinaldo bruto (Art. 87 LFT)
  const proporcionAnual =
    periodo.valido && periodo.diasDelAnio > 0 ? periodo.diasComputables / periodo.diasDelAnio : 0;
  const diasPagables = diasAguinaldoNum * proporcionAnual;
  const aguinaldoBruto = diasPagables * salarioDiarioNum;

  // 3. Exención en UMAs (Art. 93 fracc. XIV LISR) — 30 UMAs anuales sin prorratear
  const topeExento = UMAS_EXENTAS_AGUINALDO * uma;
  const aguinaldoExento = Math.min(aguinaldoBruto, topeExento);
  const aguinaldoGravado = Math.max(0, aguinaldoBruto - aguinaldoExento);

  // 4. Ingreso Mensual Ordinario (IMO) y protección al salario mínimo (Art. 96 párr. 1 LISR)
  const imo = salarioDiarioNum * factorImo;
  const esSalarioMinimoPuro =
    salarioDiarioNum > 0 && salarioDiarioNum <= salarioMinimoNum + 0.001;

  // 5. Cálculo fiscal dual: Art. 96 LISR vs Art. 174 RLISR
  const art96 = calcularIsrAguinaldoArt96({
    imo,
    aguinaldoBruto,
    aguinaldoGravado,
    umaDiaria: uma,
    esSalarioMinimoPuro
  });

  const art174 = calcularIsrAguinaldoArt174({
    imo,
    aguinaldoBruto,
    aguinaldoGravado,
    esSalarioMinimoPuro
  });

  // 6. Comparativa entre ambos métodos legales
  const diferenciaIsr = art96.isr - art174.isr; // > 0 significa que Art. 174 retiene menos
  let metodoMasFavorable = 'empate';
  if (diferenciaIsr > 0.005) {
    metodoMasFavorable = 'art174';
  } else if (diferenciaIsr < -0.005) {
    metodoMasFavorable = 'art96';
  }

  return {
    valido: periodo.valido && salarioDiarioNum > 0,
    periodo,
    salarioDiario: salarioDiarioNum,
    salarioMinimo: salarioMinimoNum,
    umaDiaria: uma,
    factorMensualImo: factorImo,
    imo,
    diasAguinaldo: diasAguinaldoNum,
    proporcionAnual,
    diasPagables,
    aguinaldoBruto,
    topeExento,
    aguinaldoExento,
    aguinaldoGravado,
    esSalarioMinimoPuro,
    isr: {
      art96,
      art174
    },
    comparativa: {
      diferenciaIsr,
      ahorroInmediato: Math.abs(diferenciaIsr),
      metodoMasFavorable
    },
    alertas: {
      diasMenoresALey: diasAguinaldoNum > 0 && diasAguinaldoNum < DIAS_AGUINALDO_LEY,
      salarioMenorAMinimo: salarioDiarioNum > 0 && salarioDiarioNum < salarioMinimoNum - 0.001,
      totalmenteExento: aguinaldoBruto > 0 && aguinaldoGravado === 0,
      exentoPorSalarioMinimo: aguinaldoBruto > 0 && esSalarioMinimoPuro
    }
  };
};
