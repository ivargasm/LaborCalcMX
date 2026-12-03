import { UMA_2026_DIARIA, calcularIsrEscenario } from './isr';

// Motor de cálculo puro conforme a la Ley Federal del Trabajo (LFT vigente)
// Sin dependencias de React ni del DOM para facilitar pruebas unitarias y reutilización.

const MS_POR_DIA = 1000 * 60 * 60 * 24;

export const PERIODICIDAD_DIVISORES = {
  mensual: 30,
  quincenal: 15,
  semanal: 7,
  diario: 1
};

// Parsea una fecha YYYY-MM-DD en zona horaria local para evitar desfases UTC
export const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
};

// Convierte un salario (diario, semanal, quincenal o mensual) a cuota diaria (Art. 82 LFT)
export const convertirASalarioDiario = (monto, periodicidad = 'diario') => {
  const divisor = PERIODICIDAD_DIVISORES[periodicidad] ?? 1;
  const valor = (Number(monto) || 0) / divisor;
  return Number(valor.toFixed(4));
};

// Tabla de Vacaciones Dignas vigente (Art. 76 LFT)
// Recibe el año de servicio en curso (ej. 0 años cumplidos = año 1 en curso -> 12 días)
export const getDiasVacacionesPorAntiguedad = (anioServicio) => {
  const anio = Math.max(1, anioServicio);
  if (anio >= 31) return 32;
  if (anio >= 26) return 30;
  if (anio >= 21) return 28;
  if (anio >= 16) return 26;
  if (anio >= 11) return 24;
  if (anio >= 6) return 22;
  if (anio === 5) return 20;
  if (anio === 4) return 18;
  if (anio === 3) return 16;
  if (anio === 2) return 14;
  return 12;
};

// Calcula métricas de periodo laboral, aguinaldo, vacaciones y días pendientes de la quincena en curso
export const calcularPeriodoLaboral = (fechaInicio, fechaFin) => {
  const entrada = parseLocalDate(fechaInicio);
  const salida = parseLocalDate(fechaFin);

  if (!entrada || !salida || salida < entrada) {
    return {
      valido: false,
      diasTrabajados: 0,
      aniosCompletos: 0,
      mesesAdicionales: 0,
      diasVacacionesLey: 12,
      diasVacacionesTrabajados: 0,
      diasTrabajadosAnio: 0,
      diasQuincenaActual: 0
    };
  }

  const diasTrabajados = Math.round((salida - entrada) / MS_POR_DIA);

  let aniosCompletos = salida.getFullYear() - entrada.getFullYear();
  const mesActual = salida.getMonth();
  const diaActual = salida.getDate();
  const mesEntrada = entrada.getMonth();
  const diaEntrada = entrada.getDate();

  if (mesActual < mesEntrada || (mesActual === mesEntrada && diaActual < diaEntrada)) {
    aniosCompletos -= 1;
  }
  aniosCompletos = Math.max(0, aniosCompletos);

  // Vacaciones proporcionales del año de servicios EN CURSO (aniosCompletos + 1) - Arts. 76 y 79 LFT
  const diasVacacionesLey = getDiasVacacionesPorAntiguedad(aniosCompletos + 1);

  // Último aniversario laboral para vacaciones proporcionales
  const ultimoAniversario = new Date(
    salida.getFullYear(),
    entrada.getMonth(),
    entrada.getDate()
  );
  if (ultimoAniversario > salida) {
    ultimoAniversario.setFullYear(ultimoAniversario.getFullYear() - 1);
  }

  const diasVacacionesTrabajados = Math.max(
    0,
    Math.round((salida - ultimoAniversario) / MS_POR_DIA)
  );
  const mesesAdicionales = Math.floor(diasVacacionesTrabajados / 30);

  // Días trabajados en el año calendario en curso para aguinaldo (Art. 87 LFT)
  const inicioAnio = new Date(salida.getFullYear(), 0, 1);
  const fechaBaseAguinaldo = entrada > inicioAnio ? entrada : inicioAnio;
  const diasTrabajadosAnio = Math.max(
    0,
    Math.round((salida - fechaBaseAguinaldo) / MS_POR_DIA)
  );

  // Días trabajados pendientes de pago asumiendo pago quincenal (cortes día 15 y fin de mes)
  const diaSalida = salida.getDate();
  const ultimoDiaMes = new Date(salida.getFullYear(), salida.getMonth() + 1, 0).getDate();
  let diasQuincenaActual = 0;

  if (diaSalida !== 15 && diaSalida !== ultimoDiaMes) {
    const inicioQuincena =
      diaSalida < 15
        ? new Date(salida.getFullYear(), salida.getMonth(), 1)
        : new Date(salida.getFullYear(), salida.getMonth(), 16);
    const fechaBaseQuincena = entrada > inicioQuincena ? entrada : inicioQuincena;
    diasQuincenaActual = Math.max(
      0,
      Math.round((salida - fechaBaseQuincena) / MS_POR_DIA) + 1
    );
  }

  return {
    valido: true,
    diasTrabajados,
    aniosCompletos,
    mesesAdicionales,
    diasVacacionesLey,
    diasVacacionesTrabajados,
    diasTrabajadosAnio,
    diasQuincenaActual
  };
};

// Suma las percepciones extras periódicas expresadas en cuota diaria (Art. 84 LFT)
export const calcularExtrasDiarios = (extras = []) =>
  extras.reduce((sum, extra) => {
    const divisor = PERIODICIDAD_DIVISORES[extra?.periodicidad] ?? 1;
    return sum + (Number(extra?.monto) || 0) / divisor;
  }, 0);

// Motor principal de Finiquito e Indemnización / Liquidación conforme a la LFT
export const calcularLiquidacion = (datos = {}) => {
  const {
    salarioDiario = 0,
    extras = [],
    diasTrabajados = 0,
    diasAguinaldo = 15,
    diasTrabajadosAnio = 0,
    diasVacaciones = 12,
    diasVacacionesTrabajados = 0,
    salarioMinimo = 315.04,
    umaDiaria = UMA_2026_DIARIA,
    diasTrabajadosNoPagados = 0,
    tipoAccion = 'despido_ordinario'
  } = datos;

  // 1. Percepciones extras diarias
  const totalExtrasDiarios = calcularExtrasDiarios(extras);

  // Salario diario ordinario + percepciones extras periódicas (sin duplicar aguinaldo ni prima vacacional)
  const salarioDiarioConExtras = salarioDiario + totalExtrasDiarios;

  // 2. Cuotas diarias para el Salario Diario Integrado (Arts. 84 y 89 LFT)
  const cuotaDiariaAguinaldo = (diasAguinaldo / 365) * salarioDiario;
  const cuotaDiariaPrimaVacacional = ((diasVacaciones * 0.25) / 365) * salarioDiario;
  const salarioDiarioIntegrado =
    salarioDiarioConExtras + cuotaDiariaAguinaldo + cuotaDiariaPrimaVacacional;

  // 3. Antigüedad
  const añosDeAntiguedad = Math.floor(diasTrabajados / 365);
  const añosAntiguedad = diasTrabajados / 365;

  // 4. Prestaciones devengadas / Finiquito (Arts. 79, 80, 82 y 87 LFT)
  const aguinaldo = (diasAguinaldo / 365) * diasTrabajadosAnio * salarioDiarioConExtras;
  const vacaciones = (diasVacaciones / 365) * diasVacacionesTrabajados * salarioDiarioConExtras;
  const primaVacacional = vacaciones * 0.25;
  const diasNoPagados = (Number(diasTrabajadosNoPagados) || 0) * salarioDiarioConExtras;
  const subtotalDevengado = aguinaldo + vacaciones + primaVacacional + diasNoPagados;

  // 5. Prima de Antigüedad (Arts. 162, 485 y 486 LFT)
  // Piso legal: 1 salario mínimo | Tope legal: 2 veces el salario mínimo vigente
  const topePrimaAntiguedad = salarioMinimo * 2;
  const salarioBasePrimaAntiguedad =
    salarioDiario > 0
      ? Math.min(Math.max(salarioDiario, salarioMinimo), topePrimaAntiguedad)
      : 0;
  const primaAntiguedadCompleta = (12 / 365) * diasTrabajados * salarioBasePrimaAntiguedad;

  // En renuncia voluntaria solo aplica a partir de 15 años cumplidos (Art. 162 fracc. III LFT)
  const aplicaPrimaEnFiniquito = añosAntiguedad >= 15;
  const primaAntiguedadFiniquito = aplicaPrimaEnFiniquito ? primaAntiguedadCompleta : 0;
  // En despido injustificado o rescisión imputable al patrón siempre aplica (Art. 162 fracc. III LFT)
  const primaAntiguedad = primaAntiguedadCompleta;

  // 6. Indemnizaciones (calculadas con SDI - Arts. 48, 49, 50, 51, 52, 84 y 89 LFT)
  const indemnizacion45 = salarioDiarioIntegrado * 45;
  const indemnizacion90 = salarioDiarioIntegrado * 90;
  const indemnizacion20DiasPorAnio = (20 / 365) * diasTrabajados * salarioDiarioIntegrado;

  // 7. Totales Brutos
  const totalFiniquito = subtotalDevengado + primaAntiguedadFiniquito;
  const totalConciliacion45 = subtotalDevengado + primaAntiguedad + indemnizacion45;
  const totalConstitucional90 = subtotalDevengado + primaAntiguedad + indemnizacion90;
  const totalIndemnizacionCompleta =
    subtotalDevengado + primaAntiguedad + indemnizacion90 + indemnizacion20DiasPorAnio;

  // 8. Estimación Fiscal: Exenciones en UMAs e ISR (Arts. 93, 95 y 96 LISR 2026)
  const baseFiscalComun = {
    salarioDiario,
    salarioMinimo,
    diasTrabajados,
    umaDiaria,
    aguinaldo,
    vacaciones,
    primaVacacional,
    diasNoPagados
  };

  const isrFiniquito = calcularIsrEscenario({
    ...baseFiscalComun,
    primaAntiguedad: primaAntiguedadFiniquito,
    indemnizacion: 0
  });

  const isrConciliacion45 = calcularIsrEscenario({
    ...baseFiscalComun,
    primaAntiguedad,
    indemnizacion: indemnizacion45
  });

  const isrConstitucional90 = calcularIsrEscenario({
    ...baseFiscalComun,
    primaAntiguedad,
    indemnizacion: indemnizacion90
  });

  const isrIndemnizacionCompleta = calcularIsrEscenario({
    ...baseFiscalComun,
    primaAntiguedad,
    indemnizacion: indemnizacion90 + indemnizacion20DiasPorAnio
  });

  return {
    salarioDiario,
    salarioDiarioConExtras,
    salarioDiarioIntegrado,
    cuotaDiariaAguinaldo,
    cuotaDiariaPrimaVacacional,
    totalExtrasDiarios,
    añosDeAntiguedad,
    añosAntiguedad,
    aguinaldo,
    vacaciones,
    primaVacacional,
    diasNoPagados,
    subtotalDevengado,
    topePrimaAntiguedad,
    salarioBasePrimaAntiguedad,
    aplicaPrimaEnFiniquito,
    primaAntiguedadFiniquito,
    primaAntiguedad,
    indemnizacion45,
    indemnizacion90,
    indemnizacion20DiasPorAnio,
    reinstalacion: indemnizacion20DiasPorAnio,
    totalFiniquito,
    totalConciliacion45,
    totalConstitucional90,
    totalIndemnizacionCompleta,
    totalFiniquito45: totalConciliacion45,
    totalFiniquito90:
      tipoAccion === 'despido_ordinario' ? totalConstitucional90 : totalIndemnizacionCompleta,
    umaDiaria,
    isr: {
      finiquito: isrFiniquito,
      conciliacion45: isrConciliacion45,
      constitucional90: isrConstitucional90,
      indemnizacionCompleta: isrIndemnizacionCompleta
    }
  };
};

// Construye la tabla comparativa de los 4 escenarios legales a partir del resultado de calcularLiquidacion
export const construirComparativaEscenarios = (results) => {
  if (!results || !results.isr) return [];

  const netoBaseFiniquito = results.isr.finiquito.totalNeto;

  return [
    {
      id: 'finiquito',
      tab: 'finiquito',
      tipoAccion: 'despido_ordinario',
      titulo: 'Renuncia Voluntaria',
      subtitulo: 'Finiquito (Arts. 76–87 LFT)',
      devengado: results.subtotalDevengado,
      primaAntiguedad: results.primaAntiguedadFiniquito,
      indemnizacion: 0,
      bruto: results.totalFiniquito,
      exento: results.isr.finiquito.totalExento,
      isr: results.isr.finiquito.totalIsr,
      neto: netoBaseFiniquito,
      diferenciaNetaVsFiniquito: 0
    },
    {
      id: 'conciliacion_45',
      tab: 'indemnizacion',
      tipoAccion: 'despido_ordinario',
      titulo: 'Conciliación (45 días)',
      subtitulo: 'Parámetro habitual CFCRL',
      devengado: results.subtotalDevengado,
      primaAntiguedad: results.primaAntiguedad,
      indemnizacion: results.indemnizacion45,
      bruto: results.totalConciliacion45,
      exento: results.isr.conciliacion45.totalExento,
      isr: results.isr.conciliacion45.totalIsr,
      neto: results.isr.conciliacion45.totalNeto,
      diferenciaNetaVsFiniquito: results.isr.conciliacion45.totalNeto - netoBaseFiniquito
    },
    {
      id: 'despido_ordinario',
      tab: 'indemnizacion',
      tipoAccion: 'despido_ordinario',
      titulo: 'Despido Art. 48 (90 d)',
      subtitulo: 'Indemnización Constitucional',
      devengado: results.subtotalDevengado,
      primaAntiguedad: results.primaAntiguedad,
      indemnizacion: results.indemnizacion90,
      bruto: results.totalConstitucional90,
      exento: results.isr.constitucional90.totalExento,
      isr: results.isr.constitucional90.totalIsr,
      neto: results.isr.constitucional90.totalNeto,
      diferenciaNetaVsFiniquito: results.isr.constitucional90.totalNeto - netoBaseFiniquito
    },
    {
      id: 'rescision_patron',
      tab: 'indemnizacion',
      tipoAccion: 'rescision_patron',
      titulo: 'Rescisión / Reinst. Art. 50',
      subtitulo: '90 días + 20 días por año',
      devengado: results.subtotalDevengado,
      primaAntiguedad: results.primaAntiguedad,
      indemnizacion: results.indemnizacion90 + results.indemnizacion20DiasPorAnio,
      bruto: results.totalIndemnizacionCompleta,
      exento: results.isr.indemnizacionCompleta.totalExento,
      isr: results.isr.indemnizacionCompleta.totalIsr,
      neto: results.isr.indemnizacionCompleta.totalNeto,
      diferenciaNetaVsFiniquito:
        results.isr.indemnizacionCompleta.totalNeto - netoBaseFiniquito
    }
  ];
};

