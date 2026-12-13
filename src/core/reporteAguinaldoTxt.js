const formatMXN = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

export const generarReporteAguinaldoTxt = ({
  fecha = new Date().toLocaleDateString('es-MX'),
  metodoSeleccionado = 'art174',
  tipoSalario = 'fijo',
  zonaSalarial = 'general',
  resultado,
  expediente = {}
}) => {
  const { periodo, isr, comparativa } = resultado;
  const activo = metodoSeleccionado === 'art96' ? isr.art96 : isr.art174;
  const nombreMetodoActivo =
    metodoSeleccionado === 'art96'
      ? 'Opción 1: Método Ordinario de Ley (Art. 96 LISR)'
      : 'Opción 2: Método Opcional del Reglamento (Art. 174 RLISR)';

  const tieneExpediente = Boolean(
    expediente?.trabajador || expediente?.empresa || expediente?.puesto || expediente?.folio
  );

  const bloqueExpediente = tieneExpediente
    ? `DATOS DE EXPEDIENTE / NÓMINA:
${'-'.repeat(35)}
${expediente.trabajador ? `Trabajador: ${expediente.trabajador}\n` : ''}${expediente.empresa ? `Empresa / Patrón: ${expediente.empresa}\n` : ''}${expediente.puesto ? `Puesto: ${expediente.puesto}\n` : ''}${expediente.folio ? `Folio / Referencia: ${expediente.folio}\n` : ''}
`
    : '';

  return `REPORTE DE CÁLCULO DE AGUINALDO (LFT + LISR / RLISR ${periodo.anio})
${'='.repeat(68)}

Fecha de elaboración: ${fecha}
Marco legal: Art. 87 LFT | Arts. 93 fracc. XIV y 96 LISR | Art. 174 RLISR
Método fiscal seleccionado: ${nombreMetodoActivo}

${bloqueExpediente}DATOS LABORALES Y PERIODO:
${'-'.repeat(35)}
Ejercicio fiscal: ${periodo.anio} (${periodo.diasDelAnio} días${periodo.esBisiesto ? ' — año bisiesto' : ''})
Periodo considerado: ${periodo.fechaInicioEfectiva} al ${periodo.fechaCorteEfectiva}
Días laborados en el periodo: ${periodo.diasPeriodo} días
Días descontables (faltas/permisos sin goce/enf. general): ${periodo.diasDescontablesAplicados} días
Días computables para aguinaldo: ${periodo.diasComputables} de ${periodo.diasDelAnio} días (${periodo.esProporcional ? 'Proporcional' : 'Año completo'})
Tipo de salario base: ${tipoSalario === 'variable' ? 'Variable / Mixto (promedio últimos 30 días — Art. 89 LFT)' : 'Fijo (cuota diaria vigente — Art. 82 LFT)'}
Salario diario base: $${formatMXN(resultado.salarioDiario)} MXN
Ingreso Mensual Ordinario (IMO × ${resultado.factorMensualImo} d): $${formatMXN(resultado.imo)} MXN
Salario mínimo vigente (${zonaSalarial === 'zlfn' ? 'ZLFN' : 'General'}): $${formatMXN(resultado.salarioMinimo)} MXN
UMA diaria vigente: $${formatMXN(resultado.umaDiaria)} MXN

CÁLCULO LABORAL DEL AGUINALDO (ART. 87 LFT):
${'-'.repeat(35)}
Días de aguinaldo anual: ${resultado.diasAguinaldo} días
Días pagables proporcionales: ${resultado.diasPagables.toFixed(4)} días
Fórmula: (${resultado.diasAguinaldo} / ${periodo.diasDelAnio}) × ${periodo.diasComputables} × $${formatMXN(resultado.salarioDiario)}
AGUINALDO BRUTO: $${formatMXN(resultado.aguinaldoBruto)} MXN

TRATAMIENTO FISCAL Y EXENCIÓN EN UMAS (ART. 93 FRACC. XIV LISR):
${'-'.repeat(35)}
Tope exento anual (30 UMAs sin prorratear): $${formatMXN(resultado.topeExento)} MXN
Aguinaldo EXENTO de ISR: $${formatMXN(resultado.aguinaldoExento)} MXN
Aguinaldo GRAVADO para ISR: $${formatMXN(resultado.aguinaldoGravado)} MXN
${resultado.esSalarioMinimoPuro ? 'Nota: Aplica protección al Salario Mínimo (Art. 96 párr. 1 LISR — sin retención de ISR).\n' : ''}
COMPARATIVA DE LOS 2 MÉTODOS LEGALES DE RETENCIÓN DE ISR:
${'-'.repeat(55)}
1) ART. 174 RLISR (Reglamento — Procedimiento Opcional):
   - Fracc. I (Mensualizado = Gravado ÷ 365 × 30.4): $${formatMXN(isr.art174.fraccionI_aguinaldoMensualizado)}
   - Fracc. II (ISR de IMO + Mensualizado): $${formatMXN(isr.art174.fraccionII_isrConjunto)}
   - Fracc. III (Diferencia vs ISR del IMO): $${formatMXN(isr.art174.fraccionIII_diferenciaIsr)}
   - Fracc. IV (Tasa efectiva sobre gravado): ${(isr.art174.tasaEfectivaGravado * 100).toFixed(2)}%
   - Fracc. V (ISR a retener Art. 174): -$${formatMXN(isr.art174.isr)} MXN
   - NETO A RECIBIR (Art. 174 RLISR): $${formatMXN(isr.art174.neto)} MXN

2) ART. 96 LISR (Ley — Acumulación al Ingreso Mensual):
   - Base acumulada (IMO + Aguinaldo gravado): $${formatMXN(isr.art96.baseAcumulada)}
   - ISR neto del IMO solo (c/ Subsidio $${formatMXN(isr.art96.subsidioImo)}): $${formatMXN(isr.art96.isrImoNeto)}
   - ISR neto acumulado (c/ Subsidio $${formatMXN(isr.art96.subsidioAcumulado)}): $${formatMXN(isr.art96.isrAcumuladoNeto)}
   - ISR a retener Art. 96: -$${formatMXN(isr.art96.isr)} MXN
   - NETO A RECIBIR (Art. 96 LISR): $${formatMXN(isr.art96.neto)} MXN

Diferencia de retención inmediata entre métodos: $${formatMXN(comparativa.ahorroInmediato)} MXN ${
    comparativa.metodoMasFavorable === 'art174'
      ? '(menor retención con Art. 174 RLISR)'
      : comparativa.metodoMasFavorable === 'art96'
        ? '(menor retención con Art. 96 LISR)'
        : '(retención equivalente)'
  }

RESUMEN FINAL (${metodoSeleccionado === 'art96' ? 'ART. 96 LISR' : 'ART. 174 RLISR'}):
${'='.repeat(40)}
AGUINALDO BRUTO:    $${formatMXN(resultado.aguinaldoBruto)} MXN
(-) ISR ESTIMADO:  -$${formatMXN(activo.isr)} MXN
AGUINALDO NETO:     $${formatMXN(activo.neto)} MXN

RECORDATORIO LEGAL (LFT):
- Fecha límite de pago: antes del 20 de diciembre (Art. 87 LFT).
- Prohibido pagar en especie, vales o mercancía (Art. 101 LFT).
- Plazo para reclamar el pago: 1 año a partir del 20 de diciembre (Art. 516 LFT).
- Las retenciones de ISR son pagos provisionales; el impuesto anual definitivo se
  iguala en el ajuste anual de sueldos y salarios o en la declaración anual.

Aviso: Estimación informativa generada por LaborCalcMX. No constituye asesoría
legal ni fiscal personalizada.
`;
};
