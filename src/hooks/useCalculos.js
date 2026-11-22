// Parsea una fecha YYYY-MM-DD en zona horaria local para evitar desfases UTC
export const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
};

// Tabla de vacaciones dignas vigente (Art. 76 LFT - Reforma DOF 27-12-2022 / LFT 2026)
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

export const useCalculos = (datos) => {
  const {
    salarioDiario = 0,
    extras = [],
    diasTrabajados = 0,
    diasAguinaldo = 15,
    diasTrabajadosAnio = 0,
    diasVacaciones = 12,
    diasVacacionesTrabajados = 0,
    salarioMinimo = 315.04,
    diasTrabajadosNoPagados = 0,
    tipoAccion = 'despido_ordinario'
  } = datos;

  // 1. Cálculo de prestaciones/percepciones extras diarias
  const totalExtrasDiarios = extras.reduce((sum, extra) => {
    const divisor = extra.periodicidad === 'mensual' ? 30 :
      extra.periodicidad === 'quincenal' ? 15 :
        extra.periodicidad === 'semanal' ? 7 : 1;
    return sum + ((Number(extra.monto) || 0) / divisor);
  }, 0);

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
  // Si el usuario agrega percepciones extras periódicas, se integran a la base diaria sin duplicar cuotas de aguinaldo/prima vacacional
  const aguinaldo = (diasAguinaldo / 365) * diasTrabajadosAnio * salarioDiarioConExtras;
  const vacaciones = (diasVacaciones / 365) * diasVacacionesTrabajados * salarioDiarioConExtras;
  const primaVacacional = vacaciones * 0.25;
  const diasNoPagados = (Number(diasTrabajadosNoPagados) || 0) * salarioDiarioConExtras;
  const subtotalDevengado = aguinaldo + vacaciones + primaVacacional + diasNoPagados;

  // 5. Prima de Antigüedad (Arts. 162, 485 y 486 LFT)
  // Tope legal: mínimo 1 salario mínimo, máximo 2 veces el salario mínimo vigente
  const topePrimaAntiguedad = salarioMinimo * 2;
  const salarioBasePrimaAntiguedad = salarioDiario > 0
    ? Math.min(Math.max(salarioDiario, salarioMinimo), topePrimaAntiguedad)
    : 0;
  const primaAntiguedadCompleta = (12 / 365) * diasTrabajados * salarioBasePrimaAntiguedad;

  // En renuncia voluntaria (finiquito) solo aplica si tiene 15 años o más (Art. 162 fracc. III LFT)
  const aplicaPrimaEnFiniquito = añosAntiguedad >= 15;
  const primaAntiguedadFiniquito = aplicaPrimaEnFiniquito ? primaAntiguedadCompleta : 0;
  // En despido injustificado o rescisión por causa imputable al patrón siempre aplica (Art. 162 fracc. III LFT)
  const primaAntiguedad = primaAntiguedadCompleta;

  // 6. Indemnizaciones (calculadas con Salario Diario Integrado - Arts. 48, 49, 50, 51, 52, 84 y 89 LFT)
  const indemnizacion45 = salarioDiarioIntegrado * 45;
  const indemnizacion90 = salarioDiarioIntegrado * 90;
  // 20 días de salario integrado por cada año de servicios (proporcional a los días trabajados - Art. 50 fracc. II LFT)
  const indemnizacion20DiasPorAnio = (20 / 365) * diasTrabajados * salarioDiarioIntegrado;

  // 7. Totales
  // A) Total Finiquito (renuncia voluntaria / mutuo consentimiento)
  const totalFiniquito = subtotalDevengado + primaAntiguedadFiniquito;

  // B) Totales en Indemnización según supuesto legal:
  // - Despido Injustificado Ordinario (Art. 48 LFT): Conciliación (45 días) vs Constitucional (90 días)
  const totalConciliacion45 = subtotalDevengado + primaAntiguedad + indemnizacion45;
  const totalConstitucional90 = subtotalDevengado + primaAntiguedad + indemnizacion90;

  // - Negativa de Reinstalación (Arts. 49, 50 y 947 LFT) o Rescisión Imputable al Patrón (Arts. 51, 52 y 50 LFT):
  //   90 días + 20 días por año + Prima de Antigüedad + Prestaciones devengadas
  const totalIndemnizacionCompleta =
    subtotalDevengado + primaAntiguedad + indemnizacion90 + indemnizacion20DiasPorAnio;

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
    totalFiniquito90: tipoAccion === 'despido_ordinario' ? totalConstitucional90 : totalIndemnizacionCompleta
  };
};
