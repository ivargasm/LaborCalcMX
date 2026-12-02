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
    if (results.aplicaPrimaEnFiniquito) {
      lines.push(`- Prima de antigüedad (>= 15 años): $${formatMXN(results.primaAntiguedadFiniquito)}`);
    }
    lines.push(
      '',
      `*TOTAL FINIQUITO ESTIMADO: $${formatMXN(results.totalFiniquito)} MXN*`
    );
  } else {
    lines.push(
      '',
      `*Indemnizaciones de Ley:*`,
      `- Prima de antigüedad (tope 2 SM): $${formatMXN(results.primaAntiguedad)}`,
      `- Indemnización constitucional (90 días): $${formatMXN(results.indemnizacion90)}`
    );

    if (tipoAccion === 'despido_ordinario') {
      lines.push(
        `- Parámetro conciliación (45 días): $${formatMXN(results.indemnizacion45)}`,
        '',
        `*Total estimado Conciliación (45 días):* $${formatMXN(results.totalConciliacion45)} MXN`,
        `*TOTAL CONSTITUCIONAL (90 días): $${formatMXN(results.totalConstitucional90)} MXN*`
      );
    } else {
      lines.push(
        `- 20 días por año (Art. 50 fracc. II): $${formatMXN(results.indemnizacion20DiasPorAnio)}`,
        '',
        `*TOTAL LIQUIDACIÓN ESTIMADA: $${formatMXN(results.totalIndemnizacionCompleta)} MXN*`
      );
      if (tipoAccion === 'rescision_patron' && causalSeleccionadaObj) {
        lines.push(
          `*Causal:* ${causalSeleccionadaObj.titulo} (${causalSeleccionadaObj.fundamento}) - Sujeto a validación jurídica.`
        );
      }
    }
  }

  lines.push(
    '',
    `_Estimación bruta informativa conforme a la LFT vigente (antes de ISR)._`
  );

  if (appUrl) {
    const cleanUrl = includeProtocolInUrl
      ? appUrl
      : appUrl.replace(/^https?:\/\//i, '');
    lines.push(`Calcula el tuyo gratis en: ${cleanUrl}`);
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
