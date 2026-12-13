// Generador profesional de Reporte de Aguinaldo en PDF (cliente, costo $0)
// Usa carga diferida (dynamic import) de jsPDF y jspdf-autotable para no inflar el bundle inicial.

const formatMXN = (value) => {
  const num = Number(value) || 0;
  return `$${num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

export const construirDatosPdfAguinaldo = ({
  fecha = new Date().toLocaleDateString('es-MX'),
  metodoSeleccionado = 'art174',
  tipoSalario = 'fijo',
  zonaSalarial = 'general',
  resultado,
  expediente = {}
}) => {
  const { periodo, isr, comparativa } = resultado;
  const activo = metodoSeleccionado === 'art96' ? isr.art96 : isr.art174;
  const tieneExpediente = Boolean(
    expediente?.trabajador || expediente?.empresa || expediente?.puesto || expediente?.folio
  );

  const subtituloLegal =
    metodoSeleccionado === 'art96'
      ? 'Art. 87 LFT | Retención Ordinaria Art. 96 LISR + Art. 93 fracc. XIV LISR'
      : 'Art. 87 LFT | Retención Opcional Art. 174 RLISR + Art. 93 fracc. XIV LISR';

  return {
    fecha,
    metodoSeleccionado,
    tipoSalario,
    zonaSalarial,
    tituloDocumento: `CÁLCULO DE AGUINALDO ${periodo.anio} — LFT Y LISR`,
    subtituloLegal,
    tieneExpediente,
    expediente: {
      trabajador: expediente?.trabajador || '',
      empresa: expediente?.empresa || '',
      puesto: expediente?.puesto || '',
      folio: expediente?.folio || ''
    },
    periodo,
    resultado,
    activo,
    isr,
    comparativa
  };
};

export const descargarReporteAguinaldoPdf = async (params) => {
  const data = construirDatosPdfAguinaldo(params);
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable')
  ]);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const NAVY = [30, 58, 138];
  const TEAL = [13, 148, 136];
  const TEAL_DARK = [15, 118, 110];
  const SLATE_DARK = [15, 23, 42];
  const SLATE_MID = [71, 85, 105];
  const LIGHT_BG = [248, 250, 252];
  const BORDER = [203, 213, 225];

  // 1. Encabezado Institucional
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('LaborCalcMX', marginX, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Calculadora Laboral Mexicana — Aguinaldo LFT / LISR / RLISR 2026', marginX, 17.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`Fecha: ${data.fecha}`, pageWidth - marginX, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `UMA ${data.periodo.anio}: ${formatMXN(data.resultado.umaDiaria)}`,
    pageWidth - marginX,
    17.5,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(data.tituloDocumento, marginX, 24);

  let y = 35;

  // Subtítulo legal
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(data.subtituloLegal, marginX, y);
  y += 5;

  // 2. Caja de Expediente (Modo Profesional / Patrones)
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
    doc.text('FOLIO / REF:', marginX + contentWidth / 2 + 2, y + 11.5);

    doc.setTextColor(...SLATE_DARK);
    doc.setFont('helvetica', 'normal');
    doc.text(data.expediente.trabajador || '—', marginX + 27, y + 5.5);
    doc.text(data.expediente.puesto || '—', marginX + 27, y + 11.5);
    doc.text(data.expediente.empresa || '—', marginX + contentWidth / 2 + 35, y + 5.5);
    doc.text(data.expediente.folio || '—', marginX + contentWidth / 2 + 35, y + 11.5);

    y += 20;
  }

  // 3. Tarjeta de Métricas Base
  doc.setFillColor(...LIGHT_BG);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, y, contentWidth, 21, 2, 2, 'FD');

  const colW = contentWidth / 4;
  const metrics = [
    {
      label: 'Periodo computado',
      val: `${data.periodo.fechaInicioEfectiva} al ${data.periodo.fechaCorteEfectiva}`
    },
    {
      label: 'Días computables',
      val: `${data.periodo.diasComputables} / ${data.periodo.diasDelAnio} días (${data.resultado.diasPagables.toFixed(2)} d pago)`
    },
    {
      label: data.tipoSalario === 'variable' ? 'SD Prom. 30d / IMO' : 'SD Base / IMO',
      val: `${formatMXN(data.resultado.salarioDiario)} / ${formatMXN(data.resultado.imo)}`
    },
    {
      label: `SM ${data.zonaSalarial === 'zlfn' ? 'ZLFN' : 'General'} / Exento`,
      val: `${formatMXN(data.resultado.salarioMinimo)} / ${formatMXN(data.resultado.topeExento)}`
    }
  ];

  metrics.forEach((m, idx) => {
    const x = marginX + idx * colW + 3.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...SLATE_MID);
    doc.text(m.label.toUpperCase(), x, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...SLATE_DARK);
    doc.text(m.val, x, y + 13.5, { maxWidth: colW - 5 });
  });

  y += 26;

  // 4. Tabla de Desglose Laboral y Exención
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Concepto', 'Fundamento Legal', 'Base / Fórmula', 'Importe (MXN)']],
    body: [
      [
        `Aguinaldo ${data.periodo.esProporcional ? 'proporcional' : 'anual'} (${data.resultado.diasAguinaldo} días/año)`,
        'Art. 87 LFT',
        `(${data.resultado.diasAguinaldo} / ${data.periodo.diasDelAnio}) × ${data.periodo.diasComputables} d × ${formatMXN(data.resultado.salarioDiario)}`,
        formatMXN(data.resultado.aguinaldoBruto)
      ],
      [
        'Parte exenta de ISR (tope 30 UMAs anuales)',
        'Art. 93 fracc. XIV LISR',
        `30 × ${formatMXN(data.resultado.umaDiaria)} = ${formatMXN(data.resultado.topeExento)}`,
        formatMXN(data.resultado.aguinaldoExento)
      ],
      [
        'Base gravada de aguinaldo para ISR',
        'Arts. 93 y 96 LISR',
        'Aguinaldo bruto − Parte exenta',
        formatMXN(data.resultado.aguinaldoGravado)
      ]
    ],
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8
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
      0: { cellWidth: 64 },
      1: { cellWidth: 36, textColor: SLATE_MID, fontSize: 7.5 },
      2: { cellWidth: 56, textColor: SLATE_MID, fontSize: 7.4 },
      3: { halign: 'right', fontStyle: 'bold' }
    }
  });

  y = doc.lastAutoTable.finalY + 7;

  // 5. Tabla Comparativa de los 2 Métodos Legales (Art. 174 RLISR vs Art. 96 LISR)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('COMPARATIVA DE RETENCIÓN DE ISR (2 OPCIONES LEGALES)', marginX, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Método Legal', 'Tasa s/ Gravado', 'ISR Retenido', 'Aguinaldo Neto', 'Estado']],
    body: [
      [
        'Art. 174 RLISR (Reglamento — Opcional)',
        `${(data.isr.art174.tasaEfectivaGravado * 100).toFixed(2)}%`,
        `-${formatMXN(data.isr.art174.isr)}`,
        formatMXN(data.isr.art174.neto),
        data.metodoSeleccionado === 'art174' ? 'Seleccionado' : 'Alternativa'
      ],
      [
        'Art. 96 LISR (Ley — Acumulado al IMO)',
        `${(data.isr.art96.tasaEfectivaGravado * 100).toFixed(2)}%`,
        `-${formatMXN(data.isr.art96.isr)}`,
        formatMXN(data.isr.art96.neto),
        data.metodoSeleccionado === 'art96' ? 'Seleccionado' : 'Alternativa'
      ]
    ],
    theme: 'grid',
    headStyles: {
      fillColor: TEAL_DARK,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8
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
      0: { cellWidth: 68, fontStyle: 'bold' },
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right', fontStyle: 'bold', textColor: TEAL_DARK },
      4: { halign: 'center' }
    }
  });

  y = doc.lastAutoTable.finalY + 7;

  // 6. Bloque Detalle Art. 174 RLISR (Izquierda) + Resumen Neto Destacado (Derecha)
  if (y > pageHeight - 75) {
    doc.addPage();
    y = 20;
  }

  const leftW = contentWidth * 0.56;
  const rightW = contentWidth - leftW - 5;
  const boxH = 42;

  doc.setFillColor(...LIGHT_BG);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, y, leftW, boxH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...NAVY);
  doc.text('DESGLOSE ART. 174 RLISR (FRACCIONES I A V)', marginX + 4, y + 6);

  const pasos174 = [
    ['Fracc. I · Mensualizado (÷365 × 30.4):', formatMXN(data.isr.art174.fraccionI_aguinaldoMensualizado)],
    ['Fracc. II · ISR (IMO + Mensualizado):', formatMXN(data.isr.art174.fraccionII_isrConjunto)],
    ['Fracc. III · Diferencia vs ISR IMO:', formatMXN(data.isr.art174.fraccionIII_diferenciaIsr)],
    ['Fracc. IV · Cociente / Tasa efectiva:', `${(data.isr.art174.tasaEfectivaGravado * 100).toFixed(2)}%`],
    ['Fracc. V · ISR Art. 174 RLISR:', formatMXN(data.isr.art174.isr)]
  ];

  let fy = y + 12.5;
  doc.setFontSize(7.8);
  pasos174.forEach(([lbl, val]) => {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE_MID);
    doc.text(lbl, marginX + 4, fy);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...SLATE_DARK);
    doc.text(val, marginX + leftW - 4, fy, { align: 'right' });
    fy += 5.4;
  });

  // Caja derecha: Total Neto
  const rightX = marginX + leftW + 5;
  doc.setFillColor(...TEAL);
  doc.roundedRect(rightX, y, rightW, boxH, 2.5, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(
    `RESUMEN NETO (${data.metodoSeleccionado === 'art96' ? 'ART. 96 LISR' : 'ART. 174 RLISR'})`,
    rightX + 4,
    y + 7
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('Aguinaldo Bruto:', rightX + 4, y + 14);
  doc.setFont('helvetica', 'bold');
  doc.text(formatMXN(data.resultado.aguinaldoBruto), rightX + rightW - 4, y + 14, {
    align: 'right'
  });

  doc.setFont('helvetica', 'normal');
  doc.text('(-) ISR Estimado:', rightX + 4, y + 20);
  doc.setFont('helvetica', 'bold');
  doc.text(`-${formatMXN(data.activo.isr)}`, rightX + rightW - 4, y + 20, { align: 'right' });

  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.3);
  doc.line(rightX + 4, y + 24.5, rightX + rightW - 4, y + 24.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('AGUINALDO NETO ESTIMADO A RECIBIR', rightX + 4, y + 30);

  doc.setFontSize(15);
  doc.text(`${formatMXN(data.activo.neto)} MXN`, rightX + 4, y + 37.5);

  y += boxH + 8;

  // 7. Aviso legal y derechos
  doc.setFillColor(...LIGHT_BG);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, y, contentWidth, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...NAVY);
  doc.text('NOTAS LEGALES Y FISCALES (LFT / LISR 2026)', marginX + 4, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(...SLATE_MID);
  const nota =
    '• Art. 87 LFT: El aguinaldo debe pagarse antes del 20 de diciembre en moneda de curso legal (Art. 101 LFT). El plazo de prescripción para reclamarlo es de 1 año (Art. 516 LFT).\n' +
    '• Retenciones provisionales: El patrón elige en su sistema de nómina entre Art. 96 LISR o Art. 174 RLISR; en el ajuste anual de sueldos y salarios ambos procedimientos convergen al mismo impuesto anual.\n' +
    '• Documento informativo generado por LaborCalcMX. No constituye dictamen fiscal ni asesoría jurídica personalizada.';
  doc.text(nota, marginX + 4, y + 10.5, { maxWidth: contentWidth - 8, lineHeightFactor: 1.35 });

  // Pie de página
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...SLATE_MID);
  doc.text(
    'Generado con LaborCalcMX — Calculadora Laboral Mexicana (LFT & LISR 2026)',
    pageWidth / 2,
    pageHeight - 8,
    { align: 'center' }
  );

  const sufijoMetodo = data.metodoSeleccionado === 'art96' ? 'Art96' : 'Art174';
  const fechaArchivo = data.fecha.replace(/\//g, '-');
  const nombreArchivo = `Aguinaldo_${data.periodo.anio}_${sufijoMetodo}_${fechaArchivo}.pdf`;
  doc.save(nombreArchivo);
  return nombreArchivo;
};
