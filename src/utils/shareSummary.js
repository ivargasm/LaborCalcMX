const formatMXN = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

export const buildShareSummaryText = ({
  activeTab,
  tipoAccion,
  fechaInicio,
  fechaFin,
  diasTrabajados,
  aniosCompletos,
  salarioDiario,
  diasVacaciones,
  diasTrabajadosNoPagados,
  results,
  causalSeleccionadaObj,
  includeProtocolInUrl = true,
  appUrl = typeof window !== 'undefined' ? window.location.origin : ''
}) => {
  const esFiniquito = activeTab === 'finiquito';
  const tituloSupuesto = esFiniquito
    ? 'Finiquito (Renuncia / Terminación Ordinaria)'
    : tipoAccion === 'despido_ordinario'
      ? 'Despido Injustificado (Art. 48 LFT)'
      : tipoAccion === 'negativa_reinstalacion'
        ? 'Negativa de Reinstalación (Arts. 49 y 50 LFT)'
        : 'Rescisión Imputable al Patrón (Arts. 51 y 52 LFT)';

  const lines = [
    `*RESUMEN LABORCALCMX (LFT 2026)*`,
    `*Escenario:* ${tituloSupuesto}`,
    ''
  ];

  if (fechaInicio && fechaFin) {
    lines.push(
      `*Periodo:* ${fechaInicio} al ${fechaFin} (${results.añosAntiguedad.toFixed(2)} años / ${diasTrabajados.toLocaleString('es-MX')} días)`
    );
  } else {
    lines.push(
      `*Antigüedad:* ${aniosCompletos} años cumplidos (${diasTrabajados.toLocaleString('es-MX')} días)`
    );
  }

  lines.push(
    `*Salario Diario Base:* $${formatMXN(salarioDiario)} MXN`,
    `*Salario Diario Integrado (SDI):* $${formatMXN(results.salarioDiarioIntegrado)} MXN`,
    '',
    `*Prestaciones devengadas:*`,
    `- Aguinaldo proporcional: $${formatMXN(results.aguinaldo)}`,
    `- Vacaciones proporcionales (${diasVacaciones} d): $${formatMXN(results.vacaciones)}`,
    `- Prima vacacional (25%): $${formatMXN(results.primaVacacional)}`
  );

  if (diasTrabajadosNoPagados > 0) {
    lines.push(
      `- Días trabajados no pagados (${diasTrabajadosNoPagados} d): $${formatMXN(results.diasNoPagados)}`
    );
  }

  if (esFiniquito) {
    const isrFin = results.isr?.finiquito;
    if (results.aplicaPrimaEnFiniquito) {
      lines.push(`- Prima de antigüedad (>= 15 años): $${formatMXN(results.primaAntiguedadFiniquito)}`);
    }
    lines.push(
      '',
      `*Total Bruto:* $${formatMXN(results.totalFiniquito)} MXN`
    );
    if (isrFin) {
      lines.push(
        `*(-) ISR estimado (LISR 2026):* -$${formatMXN(isrFin.totalIsr)} MXN`,
        `*TOTAL NETO FINIQUITO ESTIMADO: $${formatMXN(isrFin.totalNeto)} MXN*`
      );
    }
  } else {
    lines.push(
      '',
      `*Indemnizaciones de Ley:*`,
      `- Prima de antigüedad (tope 2 SM): $${formatMXN(results.primaAntiguedad)}`,
      `- Indemnización constitucional (90 días): $${formatMXN(results.indemnizacion90)}`
    );

    if (tipoAccion === 'despido_ordinario') {
      const isr45 = results.isr?.conciliacion45;
      const isr90 = results.isr?.constitucional90;
      lines.push(
        `- Parámetro conciliación (45 días): $${formatMXN(results.indemnizacion45)}`,
        '',
        `*Conciliación (45 días):* Bruto $${formatMXN(results.totalConciliacion45)}${isr45 ? ` | Neto est. $${formatMXN(isr45.totalNeto)} MXN` : ''}`,
        `*Constitucional (90 días):* Bruto $${formatMXN(results.totalConstitucional90)}${isr90 ? ` | ISR -$${formatMXN(isr90.totalIsr)}` : ''}`,
        `*TOTAL NETO CONSTITUCIONAL: $${formatMXN(isr90 ? isr90.totalNeto : results.totalConstitucional90)} MXN*`
      );
    } else {
      const isrComp = results.isr?.indemnizacionCompleta;
      lines.push(
        `- 20 días por año (Art. 50 fracc. II): $${formatMXN(results.indemnizacion20DiasPorAnio)}`,
        '',
        `*Total Bruto:* $${formatMXN(results.totalIndemnizacionCompleta)} MXN`
      );
      if (isrComp) {
        lines.push(
          `*(-) ISR estimado (LISR 2026):* -$${formatMXN(isrComp.totalIsr)} MXN`,
          `*TOTAL NETO LIQUIDACIÓN ESTIMADA: $${formatMXN(isrComp.totalNeto)} MXN*`
        );
      }
      if (tipoAccion === 'rescision_patron' && causalSeleccionadaObj) {
        lines.push(
          `*Causal:* ${causalSeleccionadaObj.titulo} (${causalSeleccionadaObj.fundamento}) - Sujeto a validación jurídica.`
        );
      }
    }
  }

  lines.push(
    '',
    `_Estimación informativa conforme a la LFT y LISR 2026 (exenciones en UMAs e ISR Art. 96)._`
  );

  if (appUrl) {
    const cleanUrl = includeProtocolInUrl
      ? appUrl
      : appUrl.replace(/^https?:\/\//i, '');
    lines.push(`Calcula el tuyo gratis en: ${cleanUrl}`);
  }

  return lines.join('\n');
};

export const buildAguinaldoShareText = ({
  resultado,
  metodoSeleccionado = 'art174',
  includeProtocolInUrl = true,
  appUrl = typeof window !== 'undefined' ? window.location.origin : ''
}) => {
  const { periodo, isr, comparativa } = resultado;
  const activo = metodoSeleccionado === 'art96' ? isr.art96 : isr.art174;
  const etiquetaMetodo =
    metodoSeleccionado === 'art96' ? 'Art. 96 LISR (Ley)' : 'Art. 174 RLISR (Reglamento)';

  const lines = [
    `*RESUMEN AGUINALDO ${periodo.anio} — LABORCALCMX*`,
    `*Periodo:* ${periodo.fechaInicioEfectiva} al ${periodo.fechaCorteEfectiva} (${periodo.diasComputables}/${periodo.diasDelAnio} días)`,
    `*Salario Diario Base:* $${formatMXN(resultado.salarioDiario)} MXN`,
    `*Días de Aguinaldo:* ${resultado.diasAguinaldo} días${periodo.esProporcional ? ` (${resultado.diasPagables.toFixed(2)} d proporcionales)` : ''}`,
    '',
    `*Aguinaldo Bruto:* $${formatMXN(resultado.aguinaldoBruto)} MXN`,
    `- Parte exenta (30 UMAs): $${formatMXN(resultado.aguinaldoExento)} MXN`,
    `- Parte gravada: $${formatMXN(resultado.aguinaldoGravado)} MXN`,
    '',
    `*Retención ISR (${etiquetaMetodo}):* -$${formatMXN(activo.isr)} MXN`,
    `*AGUINALDO NETO ESTIMADO: $${formatMXN(activo.neto)} MXN*`
  ];

  if (comparativa.ahorroInmediato >= 0.01) {
    lines.push(
      '',
      `*Comparativa fiscal:*`,
      `- Art. 174 RLISR: ISR -$${formatMXN(isr.art174.isr)} | Neto $${formatMXN(isr.art174.neto)}`,
      `- Art. 96 LISR: ISR -$${formatMXN(isr.art96.isr)} | Neto $${formatMXN(isr.art96.neto)}`
    );
  }

  lines.push(
    '',
    `_Estimación informativa conforme al Art. 87 LFT, Arts. 93 y 96 LISR y Art. 174 RLISR 2026._`
  );

  if (appUrl) {
    const cleanUrl = includeProtocolInUrl
      ? appUrl
      : appUrl.replace(/^https?:\/\//i, '');
    lines.push(`Calcula tu aguinaldo gratis en: ${cleanUrl}`);
  }

  return lines.join('\n');
};

export const copyTextToClipboard = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textArea);
  return ok;
};

export const openWhatsAppShare = (text) => {
  const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
};

export const nativeShareOrCopy = async ({ title, text }) => {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }
  await copyTextToClipboard(text);
  return 'copied';
};
