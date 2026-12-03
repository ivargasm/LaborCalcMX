// Generador profesional de Propuesta Económica / Finiquito en PDF (cliente, costo $0)
// Carga jsPDF y jspdf-autotable de forma diferida (dynamic import) para mantener ligero el bundle inicial.

const formatMXN = (value) => {
  const num = Number(value) || 0;
  return `$${num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

export const construirDatosPdf = ({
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
  results,
  causalSeleccionadaObj,
  descripcionOtros = '',
  diasDesdeFalta = 0,
  esFaltaContinua = false,
  plazoExcedidoArt52 = false,
  expediente = {}
}) => {
  const esFiniquito = activeTab === 'finiquito';
  const isrActivo = esFiniquito
    ? results.isr.finiquito
    : tipoAccion === 'despido_ordinario'
      ? results.isr.constitucional90
      : results.isr.indemnizacionCompleta;

  const tituloDocumento = esFiniquito
    ? 'ESTIMACIÓN DE FINIQUITO LABORAL'
    : 'PROPUESTA ECONÓMICA — INDEMNIZACIÓN Y LIQUIDACIÓN';

  const subtituloLegal = esFiniquito
    ? 'Renuncia Voluntaria / Terminación Ordinaria (Arts. 76–87 y 162 LFT)'
    : tipoAccion === 'despido_ordinario'
      ? 'Despido Injustificado Ordinario (Art. 48 LFT)'
      : tipoAccion === 'negativa_reinstalacion'
        ? 'Negativa de Reinstalación (Arts. 49, 50 y 947 LFT)'
        : 'Rescisión por Causa Imputable al Patrón (Arts. 51, 52 y 50 LFT)';

  const filasConceptos = [
    {
      concepto: `Aguinaldo proporcional (${diasTrabajadosAnio} d de ${diasAguinaldo} d/año)`,
      fundamento: 'Art. 87 LFT / Art. 93 XIV LISR',
      bruto: results.aguinaldo,
      exento: isrActivo.conceptos.aguinaldo.exento,
      gravado: isrActivo.conceptos.aguinaldo.gravado
    },
    {
      concepto: `Vacaciones proporcionales (${diasVacacionesTrabajados} d — Año ${aniosCompletos + 1}: ${diasVacaciones} d)`,
      fundamento: 'Arts. 76 y 79 LFT',
      bruto: results.vacaciones,
      exento: 0,
      gravado: isrActivo.conceptos.vacaciones.gravado
    },
    {
      concepto: 'Prima vacacional legal (25%)',
      fundamento: 'Art. 80 LFT / Art. 93 XIV LISR',
      bruto: results.primaVacacional,
      exento: isrActivo.conceptos.primaVacacional.exento,
      gravado: isrActivo.conceptos.primaVacacional.gravado
    }
  ];

  if (diasTrabajadosNoPagados > 0) {
    filasConceptos.push({
      concepto: `Días trabajados pendientes de pago (${diasTrabajadosNoPagados} días)`,
      fundamento: 'Arts. 82 y 99 LFT',
      bruto: results.diasNoPagados,
      exento: 0,
      gravado: isrActivo.conceptos.diasNoPagados.gravado
    });
  }

  if (esFiniquito) {
    if (results.aplicaPrimaEnFiniquito) {
      filasConceptos.push({
        concepto: `Prima de antigüedad (12 d/año, base $${results.salarioBasePrimaAntiguedad.toFixed(2)})`,
        fundamento: 'Arts. 162 III, 485–486 LFT',
        bruto: results.primaAntiguedadFiniquito,
        exento: isrActivo.exentoSeparacion,
        gravado: isrActivo.gravadoSeparacion
      });
    }
  } else {
    // Separación: exención global de 90 UMAs por año aplica al conjunto (Art. 93 fracc. XIII LISR)
    filasConceptos.push({
      concepto: `Prima de antigüedad (12 d/año, tope 2 SM: $${results.salarioBasePrimaAntiguedad.toFixed(2)})`,
      fundamento: 'Arts. 162 III, 485–486 LFT',
      bruto: results.primaAntiguedad,
      exento: null,
      gravado: null,
      notaFiscal: 'Ver total separación'
    });

    filasConceptos.push({
      concepto: `Indemnización Constitucional (90 días × SDI $${results.salarioDiarioIntegrado.toFixed(2)})`,
      fundamento: tipoAccion === 'despido_ordinario' ? 'Art. 48 LFT' : 'Art. 50 fracc. III LFT',
      bruto: results.indemnizacion90,
      exento: null,
      gravado: null,
      notaFiscal: 'Ver total separación'
    });

    if (tipoAccion !== 'despido_ordinario') {
      filasConceptos.push({
        concepto: `Indemnización 20 días por año (${results.añosAntiguedad.toFixed(2)} años × SDI)`,
        fundamento: 'Art. 50 fracc. II LFT',
        bruto: results.indemnizacion20DiasPorAnio,
        exento: null,
        gravado: null,
        notaFiscal: 'Ver total separación'
      });
    }

    filasConceptos.push({
      concepto: `Resumen Fiscal Separación (Exención Art. 93 XIII: ${isrActivo.aniosExencion} años × 90 UMAs)`,
      fundamento: 'Art. 93 XIII / Art. 96 p.6° LISR',
      bruto: isrActivo.totalSeparacionBruto,
      exento: isrActivo.exentoSeparacion,
      gravado: isrActivo.gravadoSeparacion,
      esSubtotalSeparacion: true
    });
  }

  const expedienteLimpio = {
    trabajador: (expediente?.trabajador || '').trim(),
    empresa: (expediente?.empresa || '').trim(),
    puesto: (expediente?.puesto || '').trim(),
    folio: (expediente?.folio || '').trim()
  };
  const tieneExpediente = Object.values(expedienteLimpio).some(Boolean);

  const sufijoArchivo = expedienteLimpio.trabajador
    ? expedienteLimpio.trabajador
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 32)
    : esFiniquito
      ? 'Finiquito'
      : tipoAccion.toUpperCase();

  const nombreArchivo = `LaborCalcMX_${sufijoArchivo}_${fecha.replace(/\//g, '-')}.pdf`;

  return {
    fecha,
    esFiniquito,
    tipoAccion,
    tituloDocumento,
    subtituloLegal,
    fechaInicio: fechaInicio || 'No especificada',
    fechaFin: fechaFin || 'No especificada',
    diasTrabajados,
    aniosCompletos,
    aniosDecimal: results.añosAntiguedad.toFixed(2),
    salarioDiario,
    salarioDiarioIntegrado: results.salarioDiarioIntegrado,
    salarioMinimo,
    umaDiaria: isrActivo.umaDiaria,
    filasConceptos,
    isrActivo,
    conciliacion45:
      !esFiniquito && tipoAccion === 'despido_ordinario'
        ? {
            bruto: results.totalConciliacion45,
            isr: results.isr.conciliacion45.totalIsr,
            neto: results.isr.conciliacion45.totalNeto
          }
        : null,
    rescision:
      !esFiniquito && tipoAccion === 'rescision_patron' && causalSeleccionadaObj
        ? {
            titulo: causalSeleccionadaObj.titulo,
            fundamento: causalSeleccionadaObj.fundamento,
            descripcion: descripcionOtros.trim(),
            plazoTexto: esFaltaContinua
              ? 'Falta continua / de tracto sucesivo (vigente mientras persista).'
              : `${diasDesdeFalta} días naturales (${plazoExcedidoArt52 ? 'ADVERTENCIA: Excede los 30 días del Art. 52 LFT' : 'Dentro del plazo legal de 30 días del Art. 52 LFT'}).`
          }
        : null,
    expediente: expedienteLimpio,
    tieneExpediente,
    nombreArchivo
  };
};

export const descargarReportePdf = async (params) => {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable')
  ]);

  const data = construirDatosPdf(params);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 15;
  const contentWidth = pageWidth - marginX * 2;

  // Paleta institucional Stitch (Navy #1E3A8A, Teal #0D9488, Slate #0F172A)
  const NAVY = [30, 58, 138];
  const TEAL = [13, 148, 136];
  const TEAL_DARK = [15, 118, 110];
  const TEAL_BG = [240, 253, 244];
  const SLATE_DARK = [15, 23, 42];
  const SLATE_MID = [71, 85, 105];
  const LIGHT_BG = [248, 250, 252];
  const BORDER = [203, 213, 225];
  const AMBER_BG = [255, 251, 235];
  const AMBER_TEXT = [180, 83, 9];

  // 1. Barra superior institucional
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('LaborCalcMX', marginX, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Calculadora Laboral y Fiscal — LFT & LISR 2026', marginX, 16.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`Fecha de emisión: ${data.fecha}`, pageWidth - marginX, 11, { align: 'right' });
  if (data.expediente.folio) {
    doc.setFont('helvetica', 'normal');
    doc.text(`Folio / Ref.: ${data.expediente.folio}`, pageWidth - marginX, 16.5, {
      align: 'right'
    });
  }

  // Sub-barra del título del documento
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(data.tituloDocumento, marginX, 23.5);

  let y = 35;

  // Subtítulo legal
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(data.subtituloLegal, marginX, y);
  y += 5;

  // 2. Caja de Datos del Expediente (si fueron capturados)
  if (data.tieneExpediente) {
    doc.setFillColor(...LIGHT_BG);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(marginX, y, contentWidth, 16, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setTextColor(...SLATE_MID);
    doc.setFont('helvetica', 'bold');
    doc.text('TRABAJADOR:', marginX + 4, y + 5.5);
    doc.text('PUESTO:', marginX + 4, y + 11.5);
    doc.text('EMPRESA / PATRÓN:', marginX + contentWidth / 2 + 2, y + 5.5);
    doc.text('FOLIO / EXPEDIENTE:', marginX + contentWidth / 2 + 2, y + 11.5);

    doc.setTextColor(...SLATE_DARK);
    doc.setFont('helvetica', 'normal');
    doc.text(data.expediente.trabajador || '—', marginX + 27, y + 5.5);
    doc.text(data.expediente.puesto || '—', marginX + 27, y + 11.5);
    doc.text(data.expediente.empresa || '—', marginX + contentWidth / 2 + 35, y + 5.5);
    doc.text(data.expediente.folio || '—', marginX + contentWidth / 2 + 35, y + 11.5);

    y += 20;
  }

  // 3. Resumen de Relación Laboral y Salarios
  doc.setFillColor(...LIGHT_BG);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, y, contentWidth, 20, 2, 2, 'FD');

  const colW = contentWidth / 4;
  const metricItems = [
    { label: 'Ingreso / Salida', val: `${data.fechaInicio} al ${data.fechaFin}` },
    { label: 'Antigüedad', val: `${data.aniosDecimal} años (${data.diasTrabajados} días)` },
    { label: 'SD Base / SDI Integrado', val: `${formatMXN(data.salarioDiario)} / ${formatMXN(data.salarioDiarioIntegrado)}` },
    { label: 'SMG / UMA 2026', val: `${formatMXN(data.salarioMinimo)} / ${formatMXN(data.umaDiaria)}` }
  ];

  metricItems.forEach((item, idx) => {
    const x = marginX + idx * colW + 3.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...SLATE_MID);
    doc.text(item.label.toUpperCase(), x, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...SLATE_DARK);
    doc.text(item.val, x, y + 13.5, { maxWidth: colW - 5 });
  });

  y += 25;

  // 4. Tabla principal de Conceptos (LFT + Exento UMA + Gravado)
  const tableBody = data.filasConceptos.map((f) => [
    f.concepto,
    f.fundamento,
    formatMXN(f.bruto),
    f.exento !== null ? formatMXN(f.exento) : f.notaFiscal || '—',
    f.gravado !== null ? formatMXN(f.gravado) : f.notaFiscal || '—'
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Concepto', 'Fundamento', 'Bruto (MXN)', 'Exento (UMA)', 'Gravado (MXN)']],
    body: tableBody,
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left'
    },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.8,
      textColor: SLATE_DARK,
      lineColor: BORDER,
      lineWidth: 0.2
    },
    columnStyles: {
      0: { cellWidth: 68 },
      1: { cellWidth: 38, textColor: SLATE_MID, fontSize: 7.4 },
      2: { halign: 'right', fontStyle: 'bold' },
      3: { halign: 'right', textColor: TEAL_DARK },
      4: { halign: 'right' }
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body') {
        const rowMeta = data.filasConceptos[hookData.row.index];
        if (rowMeta?.esSubtotalSeparacion) {
          hookData.cell.styles.fillColor = [239, 246, 255];
          hookData.cell.styles.fontStyle = 'bold';
        }
      }
    }
  });

  y = doc.lastAutoTable.finalY + 6;

  // Verificar salto de página antes del bloque de totales
  if (y > pageHeight - 85) {
    doc.addPage();
    y = 20;
  }

  // 5. Bloque Fiscal (Izquierda) + Gran Total Neto (Derecha)
  const leftW = contentWidth * 0.52;
  const rightW = contentWidth - leftW - 5;
  const boxH = data.conciliacion45 ? 42 : 34;

  // Caja izquierda: Detalle de retención de ISR
  doc.setFillColor(...LIGHT_BG);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, y, leftW, boxH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY);
  doc.text('RESUMEN FISCAL ESTIMADO (LISR 2026)', marginX + 4, y + 6);

  doc.setFontSize(8);
  const fiscalRows = [
    ['Total Exento (Art. 93 LISR):', formatMXN(data.isrActivo.totalExento)],
    ['Total Base Gravada:', formatMXN(data.isrActivo.totalGravado)],
    ['ISR Ordinario (Art. 96 LISR):', formatMXN(data.isrActivo.isrOrdinario)]
  ];

  if (data.isrActivo.subsidioAplicado > 0) {
    fiscalRows.push([
      'Subsidio al Empleo 2026 acreditado:',
      `-${formatMXN(data.isrActivo.subsidioAplicado)}`
    ]);
  }
  if (data.isrActivo.totalSeparacionBruto > 0) {
    const labelSep =
      data.isrActivo.metodoSeparacion === 'tasa_usmo_art96_p6'
        ? `ISR Separación (Tasa USMO ${data.isrActivo.tasaEfectivaPorcentaje.toFixed(2)}%):`
        : 'ISR Separación (Tarifa Art. 96):';
    fiscalRows.push([labelSep, formatMXN(data.isrActivo.isrSeparacion)]);
  }

  let fy = y + 12;
  fiscalRows.forEach(([lbl, val]) => {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE_MID);
    doc.text(lbl, marginX + 4, fy);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...SLATE_DARK);
    doc.text(val, marginX + leftW - 4, fy, { align: 'right' });
    fy += 5;
  });

  // Caja derecha: Total Bruto, ISR y Gran Total Neto (Emerald Teal)
  const rightX = marginX + leftW + 5;
  doc.setFillColor(...TEAL_BG);
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(0.5);
  doc.roundedRect(rightX, y, rightW, boxH, 2.5, 2.5, 'FD');
  doc.setLineWidth(0.2);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE_MID);
  doc.text('Total Bruto:', rightX + 4, y + 6.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...SLATE_DARK);
  doc.text(formatMXN(data.isrActivo.totalBruto), rightX + rightW - 4, y + 6.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE_MID);
  doc.text('(-) ISR estimado:', rightX + 4, y + 12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(185, 28, 28);
  doc.text(`-${formatMXN(data.isrActivo.totalIsr)}`, rightX + rightW - 4, y + 12, {
    align: 'right'
  });

  doc.setDrawColor(...TEAL);
  doc.line(rightX + 4, y + 15, rightX + rightW - 4, y + 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...TEAL_DARK);
  doc.text('GRAN TOTAL NETO ESTIMADO', rightX + 4, y + 20.5);

  doc.setFontSize(15);
  doc.text(`${formatMXN(data.isrActivo.totalNeto)} MXN`, rightX + 4, y + 28.5);

  if (data.conciliacion45) {
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...SLATE_DARK);
    doc.text(
      `Conciliación 45 días: Bruto ${formatMXN(data.conciliacion45.bruto)} | Neto ${formatMXN(data.conciliacion45.neto)}`,
      rightX + 4,
      y + 36.5,
      { maxWidth: rightW - 8 }
    );
  }

  y += boxH + 6;

  // 6. Sección especial si es Rescisión Art. 51 y 52 LFT
  if (data.rescision) {
    const descLines = data.rescision.descripcion
      ? doc.splitTextToSize(`Descripción del caso: "${data.rescision.descripcion}"`, contentWidth - 8)
      : [];
    const causalLines = doc.splitTextToSize(
      `Causal: ${data.rescision.titulo} (${data.rescision.fundamento})`,
      contentWidth - 8
    );
    const rescHeight = 14 + causalLines.length * 4 + descLines.length * 4;

    if (y + rescHeight > pageHeight - 35) {
      doc.addPage();
      y = 20;
    }

    doc.setFillColor(...AMBER_BG);
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(marginX, y, contentWidth, rescHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...AMBER_TEXT);
    doc.text('RESCISIÓN POR CAUSA IMPUTABLE AL PATRÓN (ARTS. 51 Y 52 LFT)', marginX + 4, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...SLATE_DARK);
    let ry = y + 10.5;
    doc.text(causalLines, marginX + 4, ry);
    ry += causalLines.length * 4;
    if (descLines.length > 0) {
      doc.text(descLines, marginX + 4, ry);
      ry += descLines.length * 4;
    }
    doc.setFont('helvetica', 'bold');
    doc.text(`Plazo Art. 52 LFT: ${data.rescision.plazoTexto}`, marginX + 4, ry);

    y += rescHeight + 6;
  }

  // 7. Aviso Legal
  const disclaimerText =
    'AVISO LEGAL: Esta propuesta económica es una estimación matemática basada en los datos proporcionados, la Ley Federal del Trabajo vigente (LFT 2026) y la Ley del Impuesto sobre la Renta (Anexo 8 RMF 2026 y UMA INEGI). Tiene carácter estrictamente informativo y orientador; no constituye asesoría jurídica ni dictamen fiscal vinculante. En caso de juicio laboral (Art. 48 LFT) pueden generarse salarios vencidos e intereses adicionales.';
  const disclaimerLines = doc.splitTextToSize(disclaimerText, contentWidth - 8);
  const discHeight = 6 + disclaimerLines.length * 3.6;

  if (y + discHeight > pageHeight - (data.tieneExpediente ? 38 : 18)) {
    doc.addPage();
    y = 20;
  }

  doc.setFillColor(...LIGHT_BG);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, y, contentWidth, discHeight, 2, 2, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...SLATE_MID);
  doc.text(disclaimerLines, marginX + 4, y + 5);
  y += discHeight + 12;

  // 8. Bloque de firmas (solo cuando se incluyeron datos del expediente)
  if (data.tieneExpediente) {
    if (y > pageHeight - 25) {
      doc.addPage();
      y = 30;
    }
    const sigWidth = 65;
    const leftSigX = marginX + 12;
    const rightSigX = pageWidth - marginX - sigWidth - 12;

    doc.setDrawColor(...SLATE_MID);
    doc.line(leftSigX, y + 8, leftSigX + sigWidth, y + 8);
    doc.line(rightSigX, y + 8, rightSigX + sigWidth, y + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_DARK);
    doc.text(
      data.expediente.trabajador || 'Firma del Trabajador',
      leftSigX + sigWidth / 2,
      y + 13,
      { align: 'center' }
    );
    doc.text(
      data.expediente.empresa || 'Patrón o Representante Legal',
      rightSigX + sigWidth / 2,
      y + 13,
      { align: 'center' }
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...SLATE_MID);
    doc.text('Recibí de conformidad / Revisión', leftSigX + sigWidth / 2, y + 17, {
      align: 'center'
    });
    doc.text('Elaboró / Representación Patronal', rightSigX + sigWidth / 2, y + 17, {
      align: 'center'
    });
  }

  // Pie de página en todas las hojas
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Generado por LaborCalcMX — ${data.fecha}`,
      marginX,
      pageHeight - 8
    );
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: 'right'
    });
  }

  doc.save(data.nombreArchivo);
  return data.nombreArchivo;
};
