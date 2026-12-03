import { PERIODICIDAD_DIVISORES } from './calculos';

export const generarReporteTxt = ({
  fecha = new Date().toLocaleDateString('es-MX'),
  activeTab,
  tipoAccion,
  fechaInicio,
  fechaFin,
  diasTrabajados,
  aniosCompletos,
  salarioDiario,
  salarioMinimo,
  diasAguinaldo,
  diasTrabajadosAnio,
  diasVacaciones,
  diasVacacionesTrabajados,
  diasTrabajadosNoPagados,
  extras = [],
  results,
  causalSeleccionadaObj,
  descripcionOtros = '',
  diasDesdeFalta = 0,
  esFaltaContinua = false,
  plazoExcedidoArt52 = false
}) => {
  const añosDeAntigüedad = results.añosAntiguedad.toFixed(2);

  const nombreSupuesto =
    tipoAccion === 'despido_ordinario'
      ? 'DESPIDO INJUSTIFICADO ORDINARIO (ART. 48 LFT)'
      : tipoAccion === 'negativa_reinstalacion'
        ? 'NEGATIVA DE REINSTALACIÓN (ARTS. 49, 50 Y 947 LFT)'
        : 'RESCISIÓN POR CAUSA IMPUTABLE AL PATRÓN (ARTS. 51, 52 Y 50 LFT)';

  const formatearExtras = () =>
    extras
      .map((extra) => {
        const divisor = PERIODICIDAD_DIVISORES[extra.periodicidad] ?? 1;
        const montoDiario = (Number(extra.monto) || 0) / divisor;
        return `  - ${extra.concepto || 'Extra'}: $${(Number(extra.monto) || 0).toFixed(2)} (${extra.periodicidad}) = $${montoDiario.toFixed(2)} diario`;
      })
      .join('\n');

  if (activeTab === 'finiquito') {
    const isrFin = results.isr?.finiquito;
    return `REPORTE DE FINIQUITO (RENUNCIA VOLUNTARIA / TERMINACIÓN ORDINARIA)
${'='.repeat(65)}

Fecha de elaboración: ${fecha}
Marco legal: Ley Federal del Trabajo (LFT vigente)

DATOS DEL TRABAJADOR:
${'-'.repeat(30)}
Fecha de ingreso: ${fechaInicio || 'No especificada'}
Fecha de salida: ${fechaFin || 'No especificada'}
Días trabajados totales: ${diasTrabajados}
Años de antigüedad: ${añosDeAntigüedad} (${aniosCompletos} años cumplidos)

SALARIOS E INTEGRACIÓN (ARTS. 82 Y 84 LFT):
${'-'.repeat(30)}
Salario diario base (Art. 82 LFT): $${salarioDiario.toFixed(2)}
${
  extras.length > 0
    ? `Percepciones extras diarias (+ $${results.totalExtrasDiarios.toFixed(2)}):
${formatearExtras()}
Salario diario con percepciones extras: $${results.salarioDiarioConExtras.toFixed(2)}
`
    : ''
}Cuota diaria de aguinaldo (${diasAguinaldo} días / 365): $${results.cuotaDiariaAguinaldo.toFixed(2)}
Cuota diaria de prima vacacional (25% de ${diasVacaciones} días / 365): $${results.cuotaDiariaPrimaVacacional.toFixed(2)}
Salario Diario Integrado (SDI - Art. 84 LFT): $${results.salarioDiarioIntegrado.toFixed(2)}
Salario mínimo general vigente: $${salarioMinimo.toFixed(2)}

CONCEPTOS DEVENGADOS A PAGAR:
${'-'.repeat(30)}
1. Aguinaldo proporcional (Art. 87 LFT):
   - Días de aguinaldo anual: ${diasAguinaldo}
   - Días trabajados en el año en curso: ${diasTrabajadosAnio}
   - Cálculo: (${diasAguinaldo} / 365) × ${diasTrabajadosAnio} × $${results.salarioDiarioConExtras.toFixed(2)}
   - Importe: $${results.aguinaldo.toFixed(2)}

2. Vacaciones proporcionales (Arts. 76 y 79 LFT):
   - Año de servicio en curso: Año ${aniosCompletos + 1} (${diasVacaciones} días)
   - Días trabajados desde último aniversario: ${diasVacacionesTrabajados}
   - Cálculo: (${diasVacaciones} / 365) × ${diasVacacionesTrabajados} × $${results.salarioDiarioConExtras.toFixed(2)}
   - Importe: $${results.vacaciones.toFixed(2)}

3. Prima vacacional (25% - Art. 80 LFT):
   - Base vacaciones: $${results.vacaciones.toFixed(2)}
   - Cálculo: $${results.vacaciones.toFixed(2)} × 0.25
   - Importe: $${results.primaVacacional.toFixed(2)}
${
  diasTrabajadosNoPagados > 0
    ? `
4. Días trabajados pendientes de pago (Art. 82 LFT):
   - Días: ${diasTrabajadosNoPagados}
   - Cálculo: ${diasTrabajadosNoPagados} × $${results.salarioDiarioConExtras.toFixed(2)}
   - Importe: $${results.diasNoPagados.toFixed(2)}
`
    : ''
}${
  results.aplicaPrimaEnFiniquito
    ? `
${diasTrabajadosNoPagados > 0 ? '5' : '4'}. Prima de antigüedad (Arts. 162 fracc. III, 485 y 486 LFT):
   - 12 días por año trabajado (obligatoria en renuncia con ≥ 15 años de antigüedad)
   - Salario base con tope legal (máx. 2 SM): $${results.salarioBasePrimaAntiguedad.toFixed(2)}
   - Cálculo: (12 / 365) × ${diasTrabajados} × $${results.salarioBasePrimaAntiguedad.toFixed(2)}
   - Importe: $${results.primaAntiguedadFiniquito.toFixed(2)}
`
    : `
Nota sobre Prima de Antigüedad (Art. 162 fracc. III LFT):
   - En renuncia voluntaria solo se genera al cumplir 15 años o más de servicios.
`
}
RESUMEN TOTAL DE FINIQUITO:
${'='.repeat(30)}
TOTAL BRUTO: $${results.totalFiniquito.toFixed(2)}
${
  isrFin
    ? `(-) ISR ESTIMADO (Arts. 93 y 96 LISR, UMA $${isrFin.umaDiaria.toFixed(2)}): -$${isrFin.totalIsr.toFixed(2)}
    - Exento (UMAs): $${isrFin.totalExento.toFixed(2)} | Gravado: $${isrFin.totalGravado.toFixed(2)}
TOTAL NETO ESTIMADO A RECIBIR: $${isrFin.totalNeto.toFixed(2)}`
    : `TOTAL A RECIBIR: $${results.totalFiniquito.toFixed(2)}`
}

NOTAS LEGALES:
${'-'.repeat(30)}
- Cálculo laboral apegado a los artículos 76, 79, 80, 82, 87, 162, 485 y 486 de la LFT.
- Retención de ISR estimada con la Tarifa Mensual Art. 96 (Anexo 8 RMF 2026) y exenciones Art. 93 LISR.
- Este documento es informativo y no sustituye la asesoría legal o contable personalizada.
`;
  }

  const isr45 = results.isr?.conciliacion45;
  const isr90 = results.isr?.constitucional90;
  const isrCompleta = results.isr?.indemnizacionCompleta;
  const isrPrincipal = tipoAccion === 'despido_ordinario' ? isr90 : isrCompleta;

  return `PROPUESTA ECONÓMICA - INDEMNIZACIÓN Y LIQUIDACIÓN LABORAL
${'='.repeat(65)}

Fecha de elaboración: ${fecha}
Supuesto legal seleccionado: ${nombreSupuesto}

DATOS DEL TRABAJADOR:
${'-'.repeat(30)}
Fecha de ingreso: ${fechaInicio || 'No especificada'}
Fecha de salida: ${fechaFin || 'No especificada'}
Días trabajados totales: ${diasTrabajados}
Años de antigüedad: ${añosDeAntigüedad} (${aniosCompletos} años cumplidos)

INTEGRACIÓN SALARIAL (ARTS. 82, 84 Y 89 LFT):
${'-'.repeat(30)}
Salario diario base (SD): $${salarioDiario.toFixed(2)}
+ Cuota diaria de aguinaldo (${diasAguinaldo} días / 365): $${results.cuotaDiariaAguinaldo.toFixed(2)}
+ Cuota diaria de prima vacacional (25% de ${diasVacaciones} días / 365): $${results.cuotaDiariaPrimaVacacional.toFixed(2)}
${
  extras.length > 0
    ? `Percepciones extras integradas:
${formatearExtras()}
+ Total extras diarios: $${results.totalExtrasDiarios.toFixed(2)}
`
    : ''
}= Salario Diario Integrado (SDI): $${results.salarioDiarioIntegrado.toFixed(2)}
Salario mínimo vigente: $${salarioMinimo.toFixed(2)}
Salario base para Prima de Antigüedad (tope 2 SM = $${results.topePrimaAntiguedad.toFixed(2)}): $${results.salarioBasePrimaAntiguedad.toFixed(2)}
${
  tipoAccion === 'rescision_patron' && causalSeleccionadaObj
    ? `
DATOS DE LA RESCISIÓN IMPUTABLE AL PATRÓN (ARTS. 51 Y 52 LFT):
${'-'.repeat(30)}
Causal seleccionada: ${causalSeleccionadaObj.titulo}
Fundamento: ${causalSeleccionadaObj.fundamento}
${
  descripcionOtros.trim()
    ? `Descripción del caso proporcionada por el usuario: "${descripcionOtros.trim()}"\n`
    : ''
}Plazo reportado desde la falta (Art. 52 LFT): ${
        esFaltaContinua
          ? 'Falta de tracto sucesivo / continua (vigente mientras persista la conducta)'
          : `${diasDesdeFalta} días naturales (${plazoExcedidoArt52 ? 'ADVERTENCIA: Excede los 30 días del Art. 52 LFT' : 'Dentro del plazo legal de 30 días'})`
      }
`
    : ''
}
DESGLOSE DE CONCEPTOS:
${'-'.repeat(30)}
A) PRESTACIONES DEVENGADAS (FINIQUITO):
1. Aguinaldo proporcional (Art. 87 LFT):
   - (${diasAguinaldo} / 365) × ${diasTrabajadosAnio} días × $${results.salarioDiarioConExtras.toFixed(2)} = $${results.aguinaldo.toFixed(2)}
2. Vacaciones proporcionales (Arts. 76 y 79 LFT):
   - (${diasVacaciones} / 365) × ${diasVacacionesTrabajados} días × $${results.salarioDiarioConExtras.toFixed(2)} = $${results.vacaciones.toFixed(2)}
3. Prima vacacional (25% - Art. 80 LFT):
   - $${results.vacaciones.toFixed(2)} × 0.25 = $${results.primaVacacional.toFixed(2)}
${
  diasTrabajadosNoPagados > 0
    ? `4. Días trabajados no pagados (Art. 82 LFT):
   - ${diasTrabajadosNoPagados} días × $${results.salarioDiarioConExtras.toFixed(2)} = $${results.diasNoPagados.toFixed(2)}
`
    : ''
}
B) PRIMA DE ANTIGÜEDAD (Arts. 162 fracc. III, 485 y 486 LFT):
   - (12 / 365) × ${diasTrabajados} días × $${results.salarioBasePrimaAntiguedad.toFixed(2)} = $${results.primaAntiguedad.toFixed(2)}

C) INDEMNIZACIÓN LEGAL (Calculada con Salario Diario Integrado = $${results.salarioDiarioIntegrado.toFixed(2)}):
${
  tipoAccion === 'despido_ordinario'
    ? `   - Escenario Conciliación (45 días × $${results.salarioDiarioIntegrado.toFixed(2)}): $${results.indemnizacion45.toFixed(2)}
   - Indemnización Constitucional (90 días × $${results.salarioDiarioIntegrado.toFixed(2)} - Art. 48 LFT): $${results.indemnizacion90.toFixed(2)}
   * Nota legal: En despido injustificado ordinario no se incluyen los 20 días por año (reservados por los Arts. 49, 50, 51 y 947 LFT para negativa de reinstalación o rescisión imputable al patrón).`
    : `   - Indemnización Constitucional (90 días × $${results.salarioDiarioIntegrado.toFixed(2)} - Art. 50 fracc. III LFT): $${results.indemnizacion90.toFixed(2)}
   - Indemnización de 20 días por año ((20 / 365) × ${diasTrabajados} días × $${results.salarioDiarioIntegrado.toFixed(2)} - Art. 50 fracc. II LFT): $${results.indemnizacion20DiasPorAnio.toFixed(2)}`
}

RESUMEN TOTAL:
${'='.repeat(30)}
${
  tipoAccion === 'despido_ordinario'
    ? `CONCILIACIÓN (45 días + finiquito + prima antigüedad):
  - Total Bruto: $${results.totalConciliacion45.toFixed(2)}${
    isr45
      ? `\n  - (-) ISR estimado: -$${isr45.totalIsr.toFixed(2)}\n  - TOTAL NETO ESTIMADO: $${isr45.totalNeto.toFixed(2)}`
      : ''
  }
CONSTITUCIONAL DE LEY (90 días + finiquito + prima antigüedad):
  - Total Bruto: $${results.totalConstitucional90.toFixed(2)}${
    isr90
      ? `\n  - (-) ISR estimado: -$${isr90.totalIsr.toFixed(2)}\n  - TOTAL NETO ESTIMADO: $${isr90.totalNeto.toFixed(2)}`
      : ''
  }`
    : `INDEMNIZACIÓN COMPLETA (90 días + 20 días/año + prima antigüedad + finiquito):
  - Total Bruto: $${results.totalIndemnizacionCompleta.toFixed(2)}${
    isrCompleta
      ? `\n  - (-) ISR estimado (Arts. 93 y 96 LISR): -$${isrCompleta.totalIsr.toFixed(2)}\n  - TOTAL NETO ESTIMADO: $${isrCompleta.totalNeto.toFixed(2)}`
      : ''
  }`
}
${
  isrPrincipal
    ? `
DETALLE FISCAL ESTIMADO (ARTS. 93, 95 Y 96 LISR 2026 - UMA $${isrPrincipal.umaDiaria.toFixed(2)}):
${'-'.repeat(30)}
- Total Exento (UMAs): $${isrPrincipal.totalExento.toFixed(2)} (Separación: ${isrPrincipal.aniosExencion} años × 90 UMAs = $${isrPrincipal.exentoSeparacion.toFixed(2)})
- Total Gravado: $${isrPrincipal.totalGravado.toFixed(2)}
- ISR Ordinario (Art. 96 LISR): $${isrPrincipal.isrOrdinario.toFixed(2)}
- ISR por Separación (Art. 96 párrafo 6° / Art. 95 LISR): $${isrPrincipal.isrSeparacion.toFixed(2)} (Tasa USMO: ${isrPrincipal.tasaEfectivaPorcentaje.toFixed(2)}%)
`
    : ''
}

NOTAS Y ADVERTENCIAS LEGALES:
${'-'.repeat(30)}
- Cálculo elaborado conforme a la Ley Federal del Trabajo vigente (Arts. 48, 49, 50, 51, 52, 76, 79, 80, 82, 84, 87, 89, 162, 485, 486 y 947).
${
  tipoAccion === 'rescision_patron'
    ? `- IMPORTANTE: En rescisión por causa imputable al patrón (Arts. 51 y 52 LFT), la procedencia de estos montos está sujeta a validación jurídica y a la acreditación de la causal dentro del plazo legal de 30 días naturales. Se recomienda acudir a la PROFEDET o consultar a un abogado laboralista antes de separarse del empleo.`
    : ''
}
- En caso de juicio laboral (Art. 48 LFT), pueden generarse adicionalmente salarios vencidos (hasta por 12 meses) e intereses (2% mensual sobre 15 meses), no incluidos en este cálculo base.
- Los montos están sujetos a las exenciones y retenciones de ISR aplicables.
`;
};
