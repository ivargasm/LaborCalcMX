import { useState, useEffect } from 'react';
import { ArrowLeft, Download, AlertTriangle, CheckCircle2, Info, Scale } from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  useCalculos,
  parseLocalDate,
  getDiasVacacionesPorAntiguedad
} from '../hooks/useCalculos';
import ThemeButton from './ThemeButton';

const CAUSALES_ART_51 = [
  {
    id: 'cambio_unilateral',
    titulo: 'Cambio unilateral de área, puesto, funciones o condiciones para presionarte a renunciar',
    fundamento: 'Art. 51 fracc. II, IX y X, en relación con Arts. 25, 31, 56 y 134 fracc. IV LFT',
    resumen:
      'El patrón modifica sin tu acuerdo tu puesto, área, categoría, funciones contratadas, horario o lugar de trabajo afectando tus condiciones laborales o tu dignidad.'
  },
  {
    id: 'reduccion_salario',
    titulo: 'Reducción de salario o falta de pago en la fecha o lugar convenidos',
    fundamento: 'Art. 51 fracciones IV y V LFT',
    resumen:
      'Te bajaron el sueldo base, te retuvieron pagos devengados o no te pagan en las fechas y formas pactadas.'
  },
  {
    id: 'violencia_acoso',
    titulo: 'Hostigamiento, acoso laboral/sexual, malos tratos, amenazas o violencia',
    fundamento: 'Art. 51 fracciones II y III, y Art. 3° Bis LFT',
    resumen:
      'El patrón, sus familiares o representantes incurren en faltas de probidad, violencia, amenazas, injurias, hostigamiento o malos tratamientos hacia ti o tu familia.'
  },
  {
    id: 'engano_condiciones',
    titulo: 'Engaño del patrón al contratarte respecto a las condiciones del empleo (primeros 30 días)',
    fundamento: 'Art. 51 fracción I LFT',
    resumen:
      'Las condiciones reales del puesto, salario o actividades son distintas a las prometidas al contratarte (esta causal deja de tener efecto después de 30 días de prestar servicios).'
  },
  {
    id: 'peligro_seguridad',
    titulo: 'Peligro grave para tu seguridad o salud en el centro de trabajo',
    fundamento: 'Art. 51 fracciones VII y VIII LFT',
    resumen:
      'El lugar de trabajo carece de condiciones de seguridad e higiene conforme a la ley o el patrón compromete por imprudencia inexcusable la seguridad de las personas.'
  },
  {
    id: 'perjuicio_herramientas',
    titulo: 'Daño intencional del patrón a tus herramientas o útiles de trabajo',
    fundamento: 'Art. 51 fracción VI LFT',
    resumen:
      'El patrón causa maliciosamente un perjuicio en tus herramientas o instrumentos de trabajo.'
  },
  {
    id: 'exigencia_voto',
    titulo: 'Presión para votar, afiliarte a un sindicato o realizar actos políticos/religiosos',
    fundamento: 'Art. 51 fracción IX y Art. 133 fracciones IV, V y VII LFT',
    resumen:
      'Se te exige o coacciona para intervenir en actos sindicales, políticos o religiosos en contra de tu libertad.'
  },
  {
    id: 'otros_fracc_x',
    titulo: 'Otros / Otra situación o falta grave del patrón no listada arriba',
    fundamento: 'Art. 51 fracción X LFT (Causas análogas de igual gravedad)',
    resumen:
      'Cualquier otra conducta grave del patrón que tenga consecuencias semejantes en lo que al trabajo se refiere (sujeta a validación jurídica).'
  }
];

const SUPUESTOS_ART_49 = [
  'I. Trabajadores con antigüedad menor de un año.',
  'II. Si por el contacto directo y permanente con el patrón no es posible el desarrollo normal de la relación de trabajo.',
  'III. En los casos de trabajadores de confianza.',
  'IV. En el trabajo del hogar.',
  'V. Cuando se trate de trabajadores eventuales.',
  'VI. Personas trabajadoras en plataformas digitales (salvo violación a derechos colectivos).'
];

const UnifiedCalculator = () => {
  const { setCurrentStep } = useStore();
  const [activeTab, setActiveTab] = useState('finiquito');
  const [salarioDiario, setSalarioDiario] = useState(0);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [diasAguinaldo, setDiasAguinaldo] = useState(15);
  const [diasVacaciones, setDiasVacaciones] = useState(12);
  const [salarioMinimo, setSalarioMinimo] = useState(315.04);
  const [diasTrabajadosNoPagados, setDiasTrabajadosNoPagados] = useState(0);

  // Supuesto en la pestaña Indemnización:
  // 'despido_ordinario' | 'negativa_reinstalacion' | 'rescision_patron'
  const [tipoAccion, setTipoAccion] = useState('despido_ordinario');

  // Estados para Rescisión Imputable al Patrón (Arts. 51 y 52 LFT)
  const [causalArt51, setCausalArt51] = useState('cambio_unilateral');
  const [descripcionOtros, setDescripcionOtros] = useState('');
  const [diasDesdeFalta, setDiasDesdeFalta] = useState(0);
  const [esFaltaContinua, setEsFaltaContinua] = useState(false);

  const [extras, setExtras] = useState([]);
  const [showDetails, setShowDetails] = useState(false);

  // Cálculos automáticos de días
  const [diasTrabajados, setDiasTrabajados] = useState(0);
  const [diasTrabajadosAnio, setDiasTrabajadosAnio] = useState(0);
  const [diasVacacionesTrabajados, setDiasVacacionesTrabajados] = useState(0);
  const [aniosCompletos, setAniosCompletos] = useState(0);

  useEffect(() => {
    const entrada = parseLocalDate(fechaInicio);
    const salida = parseLocalDate(fechaFin);

    if (!entrada || !salida || salida < entrada) {
      setDiasTrabajados(0);
      setDiasTrabajadosAnio(0);
      setDiasVacacionesTrabajados(0);
      setAniosCompletos(0);
      return;
    }

    const msPorDia = 1000 * 60 * 60 * 24;
    const totalDias = Math.round((salida - entrada) / msPorDia);
    setDiasTrabajados(totalDias);

    // Calcular años completos de antigüedad
    let aniosTrabajados = salida.getFullYear() - entrada.getFullYear();
    const mesActual = salida.getMonth();
    const diaActual = salida.getDate();
    const mesEntrada = entrada.getMonth();
    const diaEntrada = entrada.getDate();

    if (mesActual < mesEntrada || (mesActual === mesEntrada && diaActual < diaEntrada)) {
      aniosTrabajados -= 1;
    }
    aniosTrabajados = Math.max(0, aniosTrabajados);
    setAniosCompletos(aniosTrabajados);

    // Vacaciones proporcionales del año de servicios EN CURSO (aniosCompletos + 1) - Arts. 76 y 79 LFT
    const diasVac = getDiasVacacionesPorAntiguedad(aniosTrabajados + 1);
    setDiasVacaciones(diasVac);

    // Último aniversario laboral para vacaciones proporcionales
    const ultimoAniversario = new Date(
      salida.getFullYear(),
      entrada.getMonth(),
      entrada.getDate()
    );
    if (ultimoAniversario > salida) {
      ultimoAniversario.setFullYear(ultimoAniversario.getFullYear() - 1);
    }

    const diasEnAnioServicio = Math.max(0, Math.round((salida - ultimoAniversario) / msPorDia));
    setDiasVacacionesTrabajados(diasEnAnioServicio);

    // Días trabajados en el año calendario en curso para aguinaldo (Art. 87 LFT)
    const inicioAnio = new Date(salida.getFullYear(), 0, 1);
    const fechaBaseAguinaldo = entrada > inicioAnio ? entrada : inicioAnio;
    const diasAnioCalendario = Math.max(0, Math.round((salida - fechaBaseAguinaldo) / msPorDia));
    setDiasTrabajadosAnio(diasAnioCalendario);

    // Días trabajados pendientes de pago asumiendo pago quincenal (cortes días 15 y fin de mes)
    const diaSalida = salida.getDate();
    const ultimoDiaMes = new Date(salida.getFullYear(), salida.getMonth() + 1, 0).getDate();
    let diasQuincenaActual = 0;

    if (diaSalida !== 15 && diaSalida !== ultimoDiaMes) {
      const inicioQuincena =
        diaSalida < 15
          ? new Date(salida.getFullYear(), salida.getMonth(), 1)
          : new Date(salida.getFullYear(), salida.getMonth(), 16);
      const fechaBaseQuincena = entrada > inicioQuincena ? entrada : inicioQuincena;
      diasQuincenaActual = Math.max(0, Math.round((salida - fechaBaseQuincena) / msPorDia) + 1);
    }
    setDiasTrabajadosNoPagados(diasQuincenaActual);
  }, [fechaInicio, fechaFin]);

  const results = useCalculos({
    salarioDiario,
    extras,
    diasTrabajados,
    diasAguinaldo,
    diasTrabajadosAnio,
    diasVacaciones,
    diasVacacionesTrabajados,
    salarioMinimo,
    diasTrabajadosNoPagados,
    tipoAccion
  });

  const causalSeleccionadaObj =
    CAUSALES_ART_51.find((c) => c.id === causalArt51) || CAUSALES_ART_51[0];

  const plazoExcedidoArt52 = diasDesdeFalta > 30 && !esFaltaContinua;

  const descargarReporte = () => {
    const fecha = new Date().toLocaleDateString('es-MX');
    const añosDeAntigüedad = results.añosAntiguedad.toFixed(2);

    const nombreSupuesto =
      tipoAccion === 'despido_ordinario'
        ? 'DESPIDO INJUSTIFICADO ORDINARIO (ART. 48 LFT)'
        : tipoAccion === 'negativa_reinstalacion'
          ? 'NEGATIVA DE REINSTALACIÓN (ARTS. 49, 50 Y 947 LFT)'
          : 'RESCISIÓN POR CAUSA IMPUTABLE AL PATRÓN (ARTS. 51, 52 Y 50 LFT)';

    const contenido =
      activeTab === 'finiquito'
        ? `REPORTE DE FINIQUITO (RENUNCIA VOLUNTARIA / TERMINACIÓN ORDINARIA)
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
${extras
  .map((extra) => {
    const divisor =
      extra.periodicidad === 'mensual'
        ? 30
        : extra.periodicidad === 'quincenal'
          ? 15
          : extra.periodicidad === 'semanal'
            ? 7
            : 1;
    const montoDiario = (Number(extra.monto) || 0) / divisor;
    return `  - ${extra.concepto || 'Extra'}: $${(Number(extra.monto) || 0).toFixed(2)} (${extra.periodicidad}) = $${montoDiario.toFixed(2)} diario`;
  })
  .join('\n')}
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
TOTAL A RECIBIR: $${results.totalFiniquito.toFixed(2)}

NOTAS LEGALES:
${'-'.repeat(30)}
- Cálculo apegado a los artículos 76, 79, 80, 82, 87, 162, 485 y 486 de la LFT.
- Los montos son brutos y pueden estar sujetos a retenciones de ISR conforme a la LISR.
- Este documento es informativo y no sustituye la asesoría legal personalizada.
`
        : `PROPUESTA ECONÓMICA - INDEMNIZACIÓN Y LIQUIDACIÓN LABORAL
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
${extras
  .map((extra) => {
    const divisor =
      extra.periodicidad === 'mensual'
        ? 30
        : extra.periodicidad === 'quincenal'
          ? 15
          : extra.periodicidad === 'semanal'
            ? 7
            : 1;
    const montoDiario = (Number(extra.monto) || 0) / divisor;
    return `  - ${extra.concepto || 'Extra'}: $${(Number(extra.monto) || 0).toFixed(2)} (${extra.periodicidad}) = $${montoDiario.toFixed(2)} diario`;
  })
  .join('\n')}
+ Total extras diarios: $${results.totalExtrasDiarios.toFixed(2)}
`
    : ''
}= Salario Diario Integrado (SDI): $${results.salarioDiarioIntegrado.toFixed(2)}
Salario mínimo general vigente: $${salarioMinimo.toFixed(2)}
Salario base para Prima de Antigüedad (tope 2 SM = $${results.topePrimaAntiguedad.toFixed(2)}): $${results.salarioBasePrimaAntiguedad.toFixed(2)}
${
  tipoAccion === 'rescision_patron'
    ? `
DATOS DE LA RESCISIÓN IMPUTABLE AL PATRÓN (ARTS. 51 Y 52 LFT):
${'-'.repeat(30)}
Causal seleccionada: ${causalSeleccionadaObj.titulo}
Fundamento: ${causalSeleccionadaObj.fundamento}
${
  causalArt51 === 'otros_fracc_x' && descripcionOtros.trim()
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
    ? `TOTAL ESTIMADO EN CONCILIACIÓN (45 días + finiquito + prima antigüedad): $${results.totalConciliacion45.toFixed(2)}
TOTAL CONSTITUCIONAL DE LEY (90 días + finiquito + prima antigüedad): $${results.totalConstitucional90.toFixed(2)}`
    : `TOTAL INDEMNIZACIÓN COMPLETA (90 días + 20 días/año + prima antigüedad + finiquito): $${results.totalIndemnizacionCompleta.toFixed(2)}`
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

    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Reporte_${activeTab === 'finiquito' ? 'Finiquito' : tipoAccion.toUpperCase()}_${fecha.replace(/\//g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div style={{ backgroundColor: 'var(--main-bg)' }}>
      {/* Header */}
      <div className="border-b" style={{ borderColor: 'var(--brackets)' }}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setCurrentStep('welcome')}
                className="flex items-center gap-2 px-4 py-2 rounded-md transition-colors hover:opacity-90"
                style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
              >
                <ArrowLeft className="h-4 w-4" />
                Inicio
              </button>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded" style={{ backgroundColor: 'var(--details)' }}></div>
                <span className="text-lg font-semibold" style={{ color: 'var(--main-title)' }}>
                  Calculadora de Finiquito e Indemnización (LFT)
                </span>
              </div>
            </div>
            <ThemeButton />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Title */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--main-title)' }}>
            Calculadora Laboral Unificada
          </h1>
          <p style={{ color: 'var(--gray)' }}>
            Cálculos apegados a la Ley Federal del Trabajo vigente (Arts. 48–52, 76–89, 162, 485 y 486).
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Panel - Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Datos Iniciales */}
            <div
              className="p-6 rounded-lg border"
              style={{ backgroundColor: 'var(--section-light-90)', borderColor: 'var(--brackets)' }}
            >
              <h2 className="text-xl font-semibold mb-6" style={{ color: 'var(--main-text)' }}>
                Datos Iniciales del Trabajador
              </h2>

              {/* Primera fila */}
              <div className="grid md:grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--labels)' }}>
                    Salario diario base (MXN)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={salarioDiario === 0 ? '' : salarioDiario}
                    onChange={(e) => setSalarioDiario(parseFloat(e.target.value) || 0)}
                    placeholder="Ej: 500.00"
                    className="w-full p-3 border rounded-md"
                    style={{
                      backgroundColor: 'var(--main-bg-90)',
                      borderColor: 'var(--brackets)',
                      color: 'var(--main-text)'
                    }}
                  />
                  <p className="text-xs mt-1" style={{ color: 'var(--labels)' }}>
                    Cuota diaria sin integrar (Art. 82 LFT)
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--labels)' }}>
                    Fecha de ingreso
                  </label>
                  <input
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                    className="w-full p-3 border rounded-md"
                    style={{
                      backgroundColor: 'var(--main-bg-90)',
                      borderColor: 'var(--brackets)',
                      color: 'var(--main-text)'
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--labels)' }}>
                    Fecha de salida / baja
                  </label>
                  <input
                    type="date"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                    className="w-full p-3 border rounded-md"
                    style={{
                      backgroundColor: 'var(--main-bg-90)',
                      borderColor: 'var(--brackets)',
                      color: 'var(--main-text)'
                    }}
                  />
                </div>
              </div>

              {/* Segunda fila */}
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--labels)' }}>
                    Días de aguinaldo (Art. 87)
                  </label>
                  <input
                    type="number"
                    min="15"
                    value={diasAguinaldo}
                    onChange={(e) => setDiasAguinaldo(parseInt(e.target.value, 10) || 15)}
                    className="w-full p-3 border rounded-md"
                    style={{
                      backgroundColor: 'var(--main-bg-90)',
                      borderColor: 'var(--brackets)',
                      color: 'var(--main-text)'
                    }}
                  />
                  <p className="text-xs mt-1" style={{ color: 'var(--labels)' }}>
                    Mínimo legal: 15 días por año
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--labels)' }}>
                    Días de vacaciones (Art. 76)
                  </label>
                  <input
                    type="number"
                    min="12"
                    value={diasVacaciones}
                    onChange={(e) => setDiasVacaciones(parseInt(e.target.value, 10) || 12)}
                    className="w-full p-3 border rounded-md"
                    style={{
                      backgroundColor: 'var(--main-bg-90)',
                      borderColor: 'var(--brackets)',
                      color: 'var(--main-text)'
                    }}
                  />
                  <p className="text-xs mt-1" style={{ color: 'var(--labels)' }}>
                    Año {aniosCompletos + 1} de servicios (editable si tienes prestación superior)
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--labels)' }}>
                    Salario mínimo vigente (2026)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={salarioMinimo}
                    onChange={(e) => setSalarioMinimo(parseFloat(e.target.value) || 315.04)}
                    className="w-full p-3 border rounded-md"
                    style={{
                      backgroundColor: 'var(--main-bg-90)',
                      borderColor: 'var(--brackets)',
                      color: 'var(--main-text)'
                    }}
                  />
                  <p className="text-xs mt-1" style={{ color: 'var(--labels)' }}>
                    General: $315.04 | ZLFN: $472.83
                  </p>
                </div>
              </div>
            </div>

            {/* Sección de Extras - Integración al SDI (Art. 84 LFT) */}
            <div
              className="p-6 rounded-lg border"
              style={{ backgroundColor: 'var(--section-light-90)', borderColor: 'var(--brackets)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold" style={{ color: 'var(--main-text)' }}>
                  Percepciones Extras (Integración al SDI - Art. 84 LFT)
                </h3>
                <button
                  onClick={() =>
                    setExtras([
                      ...extras,
                      { id: Date.now(), concepto: '', monto: 0, periodicidad: 'mensual' }
                    ])
                  }
                  className="flex items-center gap-2 px-4 py-2 rounded-lg transition-colors hover:opacity-90"
                  style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                >
                  <span className="text-sm">+</span>
                  Agregar Extra
                </button>
              </div>

              <p className="text-sm mb-4" style={{ color: 'var(--gray)' }}>
                El Salario Diario Integrado (SDI) ya incluye automáticamente tus cuotas diarias de aguinaldo y prima vacacional. Aquí puedes agregar bonos periódicos, comisiones, habitación o prestaciones adicionales que percibas de forma ordinaria.
              </p>

              {extras.length > 0 ? (
                <div className="space-y-3">
                  {extras.map((extra) => (
                    <div key={extra.id} className="flex flex-wrap sm:flex-nowrap gap-3 items-center">
                      <input
                        type="text"
                        placeholder="Concepto (ej: Bono de productividad)"
                        value={extra.concepto}
                        onChange={(e) =>
                          setExtras(
                            extras.map((ex) =>
                              ex.id === extra.id ? { ...ex, concepto: e.target.value } : ex
                            )
                          )
                        }
                        className="flex-1 p-2 border rounded-md"
                        style={{
                          backgroundColor: 'var(--main-bg-90)',
                          borderColor: 'var(--brackets)',
                          color: 'var(--main-text)'
                        }}
                      />
                      <select
                        value={extra.periodicidad}
                        onChange={(e) =>
                          setExtras(
                            extras.map((ex) =>
                              ex.id === extra.id ? { ...ex, periodicidad: e.target.value } : ex
                            )
                          )
                        }
                        className="w-32 p-2 border rounded-md"
                        style={{
                          backgroundColor: 'var(--main-bg-90)',
                          borderColor: 'var(--brackets)',
                          color: 'var(--main-text)'
                        }}
                      >
                        <option value="mensual">Mensual</option>
                        <option value="quincenal">Quincenal</option>
                        <option value="semanal">Semanal</option>
                        <option value="diario">Diario</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Monto"
                        value={extra.monto === 0 ? '' : extra.monto}
                        onChange={(e) =>
                          setExtras(
                            extras.map((ex) =>
                              ex.id === extra.id ? { ...ex, monto: Number(e.target.value) || 0 } : ex
                            )
                          )
                        }
                        className="w-28 p-2 border rounded-md"
                        style={{
                          backgroundColor: 'var(--main-bg-90)',
                          borderColor: 'var(--brackets)',
                          color: 'var(--main-text)'
                        }}
                      />
                      <button
                        onClick={() => setExtras(extras.filter((ex) => ex.id !== extra.id))}
                        className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors font-bold"
                        title="Eliminar concepto"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <div className="mt-3 p-3 rounded-lg" style={{ backgroundColor: 'var(--card-code)' }}>
                    <p className="text-sm font-medium" style={{ color: 'var(--main-text)' }}>
                      Total extras diarios:{' '}
                      <span style={{ color: 'var(--details)' }}>
                        ${results.totalExtrasDiarios.toFixed(2)}
                      </span>
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm" style={{ color: 'var(--gray)' }}>
                  No hay percepciones extras agregadas.
                </p>
              )}
            </div>

            {/* Tabs */}
            <div className="border-b" style={{ borderColor: 'var(--brackets)' }}>
              <div className="flex">
                <button
                  onClick={() => setActiveTab('finiquito')}
                  className="px-6 py-3 font-medium border-b-2 transition-colors"
                  style={{
                    borderBottomColor: activeTab === 'finiquito' ? 'var(--details)' : 'transparent',
                    color: activeTab === 'finiquito' ? 'var(--details)' : 'var(--gray)'
                  }}
                >
                  Finiquito (Renuncia / Mutuo Acuerdo)
                </button>
                <button
                  onClick={() => setActiveTab('indemnizacion')}
                  className="px-6 py-3 font-medium border-b-2 transition-colors"
                  style={{
                    borderBottomColor:
                      activeTab === 'indemnizacion' ? 'var(--details)' : 'transparent',
                    color: activeTab === 'indemnizacion' ? 'var(--details)' : 'var(--gray)'
                  }}
                >
                  Indemnización / Liquidación (Despido o Rescisión)
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div
              className="p-6 rounded-lg border space-y-6"
              style={{ backgroundColor: 'var(--section-light-90)', borderColor: 'var(--brackets)' }}
            >
              {/* Campo común de días trabajados no pagados */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--labels)' }}>
                  Días trabajados pendientes de pago (Art. 82 y 99 LFT)
                </label>
                <input
                  type="number"
                  min="0"
                  value={diasTrabajadosNoPagados}
                  onChange={(e) => setDiasTrabajadosNoPagados(parseFloat(e.target.value) || 0)}
                  placeholder="Ej: 5"
                  className="w-full p-3 border rounded-md"
                  style={{
                    backgroundColor: 'var(--main-bg-90)',
                    borderColor: 'var(--brackets)',
                    color: 'var(--main-text)'
                  }}
                />
                <p className="text-xs mt-1" style={{ color: 'var(--labels)' }}>
                  Se calcula automáticamente asumiendo pago quincenal (días transcurridos de la quincena en curso según tu fecha de salida). Puedes modificarlo o poner 0 si ya te fueron pagados.
                </p>
              </div>

              {activeTab === 'finiquito' ? (
                <div
                  className="p-4 rounded-lg border flex items-start gap-3"
                  style={{ backgroundColor: 'var(--card-code)', borderColor: 'var(--details)' }}
                >
                  <Info className="h-5 w-5 mt-0.5 shrink-0" style={{ color: 'var(--main-title)' }} />
                  <div className="text-sm space-y-1" style={{ color: 'var(--main-text)' }}>
                    <p className="font-semibold" style={{ color: 'var(--main-title)' }}>
                      ¿Qué incluye el Finiquito por Renuncia Voluntaria?
                    </p>
                    <p>
                      Incluye tus prestaciones devengadas no cobradas: <strong>aguinaldo proporcional</strong> (Art. 87),{' '}
                      <strong>vacaciones proporcionales</strong> del año de servicios en curso (Arts. 76 y 79),{' '}
                      <strong>prima vacacional del 25%</strong> (Art. 80) y los <strong>días laborados pendientes de pago</strong>.
                    </p>
                    <p>
                      La <strong>Prima de Antigüedad (12 días por año)</strong> en caso de renuncia voluntaria solo es obligatoria si cuentas con{' '}
                      <strong>15 años o más de servicios</strong> (Art. 162 fracc. III LFT).
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Selector de Supuesto Legal */}
                  <div>
                    <label
                      className="block text-sm font-medium mb-2"
                      style={{ color: 'var(--labels)' }}
                    >
                      Selecciona el supuesto legal de tu caso:
                    </label>
                    <select
                      value={tipoAccion}
                      onChange={(e) => setTipoAccion(e.target.value)}
                      className="w-full p-3 border rounded-md font-medium"
                      style={{
                        backgroundColor: 'var(--main-bg-90)',
                        borderColor: 'var(--brackets)',
                        color: 'var(--main-text)'
                      }}
                    >
                      <option value="despido_ordinario">
                        1. Despido Injustificado Ordinario (Art. 48 LFT)
                      </option>
                      <option value="negativa_reinstalacion">
                        2. Negativa del Patrón a Reinstalar (Arts. 49, 50 y 947 LFT)
                      </option>
                      <option value="rescision_patron">
                        3. Rescisión por Causa Imputable al Patrón (Arts. 51 y 52 LFT)
                      </option>
                    </select>
                  </div>

                  {/* SUPUESTO 1: Despido Injustificado Ordinario */}
                  {tipoAccion === 'despido_ordinario' && (
                    <div
                      className="p-4 rounded-lg border space-y-2"
                      style={{ backgroundColor: 'var(--card-code)', borderColor: 'var(--details)' }}
                    >
                      <div className="flex items-center gap-2">
                        <Scale className="h-5 w-5" style={{ color: 'var(--main-title)' }} />
                        <h4 className="font-semibold" style={{ color: 'var(--main-title)' }}>
                          Despido Injustificado Ordinario (Art. 48 LFT)
                        </h4>
                      </div>
                      <p className="text-sm" style={{ color: 'var(--main-text)' }}>
                        Ante un despido injustificado tienes derecho a exigir la{' '}
                        <strong>Indemnización Constitucional de 3 meses (90 días de SDI)</strong> más tu{' '}
                        <strong>Prima de Antigüedad (12 días por año)</strong> y tu <strong>Finiquito devengado</strong>.
                        En la etapa prejudicial ante el Centro de Conciliación es común negociar un convenio rápido que suele partir de{' '}
                        <strong>45 días de SDI</strong>; aquí te mostramos ambos parámetros.
                      </p>
                      <p className="text-xs pt-1" style={{ color: 'var(--subtitle)' }}>
                        <strong>¿Por qué aquí no se suman 20 días por año?</strong> Conforme a los artículos 48, 49, 50 y 51 de la LFT, la indemnización de 20 días por año solo procede cuando demandas reinstalación y el patrón se niega a reinstalarte (Supuesto 2), o cuando tú rescindes la relación por una falta grave del patrón (Supuesto 3).
                      </p>
                    </div>
                  )}

                  {/* SUPUESTO 2: Negativa de Reinstalación */}
                  {tipoAccion === 'negativa_reinstalacion' && (
                    <div
                      className="p-4 rounded-lg border space-y-3"
                      style={{ backgroundColor: 'var(--card-code)', borderColor: 'var(--details)' }}
                    >
                      <div className="flex items-center gap-2">
                        <Scale className="h-5 w-5" style={{ color: 'var(--main-title)' }} />
                        <h4 className="font-semibold" style={{ color: 'var(--main-title)' }}>
                          Negativa de Reinstalación (Arts. 49, 50 y 947 LFT)
                        </h4>
                      </div>
                      <p className="text-sm" style={{ color: 'var(--main-text)' }}>
                        Aplica cuando el trabajador despedido demanda la <strong>reinstalación en su puesto</strong> y el patrón se exime de reinstalarlo (o se niega a acatar la sentencia). En este caso el patrón debe pagar{' '}
                        <strong>90 días de SDI + 20 días de SDI por cada año de servicios + Prima de Antigüedad + Finiquito</strong>.
                      </p>
                      <div className="text-xs space-y-1" style={{ color: 'var(--main-text)' }}>
                        <p className="font-semibold" style={{ color: 'var(--main-title)' }}>
                          Casos en que el patrón puede eximirse de reinstalar pagando los 20 días por año (Art. 49 LFT):
                        </p>
                        <ul className="list-disc pl-5 space-y-1">
                          {SUPUESTOS_ART_49.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* SUPUESTO 3: Rescisión por Causa Imputable al Patrón */}
                  {tipoAccion === 'rescision_patron' && (
                    <div className="space-y-4">
                      <div
                        className="p-4 rounded-lg border space-y-4"
                        style={{ backgroundColor: 'var(--card-code)', borderColor: 'var(--details)' }}
                      >
                        <div className="flex items-center gap-2">
                          <Scale className="h-5 w-5" style={{ color: 'var(--main-title)' }} />
                          <h4 className="font-semibold" style={{ color: 'var(--main-title)' }}>
                            Validador de Rescisión por Causa Imputable al Patrón (Arts. 51 y 52 LFT)
                          </h4>
                        </div>

                        <p className="text-sm" style={{ color: 'var(--main-text)' }}>
                          Cuando el patrón incurre en una falta grave, el trabajador puede rescindir la relación laboral dentro de los{' '}
                          <strong>30 días siguientes</strong> y exigir la indemnización completa del Art. 50 LFT (
                          <strong>90 días + 20 días por año + Prima de Antigüedad + Finiquito</strong>).
                        </p>

                        {/* Selector de Causal del Art. 51 */}
                        <div>
                          <label
                            className="block text-sm font-medium mb-2"
                            style={{ color: 'var(--main-text)' }}
                          >
                            1. ¿Cuál situación describe mejor lo que está ocurriendo en tu trabajo?
                          </label>
                          <select
                            value={causalArt51}
                            onChange={(e) => setCausalArt51(e.target.value)}
                            className="w-full p-3 border rounded-md text-sm"
                            style={{
                              backgroundColor: 'var(--main-bg-90)',
                              borderColor: 'var(--brackets)',
                              color: 'var(--main-text)'
                            }}
                          >
                            {CAUSALES_ART_51.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.titulo} ({c.fundamento})
                              </option>
                            ))}
                          </select>
                          <p className="text-xs mt-2" style={{ color: 'var(--main-text)' }}>
                            <strong>Fundamento:</strong> {causalSeleccionadaObj.fundamento} —{' '}
                            {causalSeleccionadaObj.resumen}
                          </p>
                        </div>

                        {/* Guía especial para Cambio Unilateral de Área / Puesto */}
                        {causalArt51 === 'cambio_unilateral' && (
                          <div
                            className="p-4 rounded-md border space-y-2"
                            style={{
                              backgroundColor: 'var(--main-bg-90)',
                              borderColor: 'var(--details)'
                            }}
                          >
                            <div className="flex items-center gap-2">
                              <CheckCircle2
                                className="h-5 w-5 shrink-0"
                                style={{ color: 'var(--subtitle)' }}
                              />
                              <span
                                className="text-sm font-semibold"
                                style={{ color: 'var(--main-title)' }}
                              >
                                Criterios para validar la rescisión por cambio unilateral de área o puesto:
                              </span>
                            </div>
                            <ul
                              className="text-xs list-disc pl-5 space-y-1.5"
                              style={{ color: 'var(--main-text)' }}
                            >
                              <li>
                                <strong>Contrato individual (Arts. 25 fracc. III, 31 y 134 fracc. IV LFT):</strong>{' '}
                                El trabajador solo está obligado a desempeñar el servicio contratado. Revisa si tu contrato especifica tu puesto/área o si contiene una cláusula de movilidad o polivalencia.
                              </li>
                              <li>
                                <strong>Afectación o perjuicio (Jurisprudencia SCJN):</strong> Aun existiendo cláusula de rotación, el cambio es ilegal si reduce tu salario, rebaja tu categoría, altera tu jornada o atenta contra tu dignidad para forzarte a renunciar.
                              </li>
                              <li>
                                <strong>Falta de justificación operativa:</strong> Si el movimiento se usa como medida de presión o desgaste sin una causa técnica u organizacional real, encuadra como falta de probidad y causa análoga grave (Art. 51 fracc. II, IX y X LFT).
                              </li>
                              <li>
                                <strong>Precaución antes de dejar de asistir (Art. 47 fracc. X LFT):</strong>{' '}
                                No dejes de presentarte sin antes documentar por escrito tu inconformidad o acudir a asesoría, para evitar que el patrón levante actas por más de 3 faltas injustificadas en 30 días.
                              </li>
                            </ul>
                          </div>
                        )}

                        {/* Opción "Otros" (Art. 51 fracc. X LFT) con descripción y aviso de validación */}
                        {causalArt51 === 'otros_fracc_x' && (
                          <div
                            className="p-4 rounded-md border space-y-3"
                            style={{
                              backgroundColor: 'var(--main-bg-90)',
                              borderColor: 'var(--details)'
                            }}
                          >
                            <div>
                              <label
                                className="block text-xs font-semibold mb-1"
                                style={{ color: 'var(--main-title)' }}
                              >
                                Describe brevemente tu situación (opcional, se incluirá en tu reporte descargable):
                              </label>
                              <textarea
                                rows={2}
                                value={descripcionOtros}
                                onChange={(e) => setDescripcionOtros(e.target.value)}
                                placeholder="Ej: Me retiraron mis herramientas y accesos de trabajo para presionarme a firmar mi renuncia..."
                                className="w-full p-2 border rounded-md text-sm"
                                style={{
                                  backgroundColor: 'var(--main-bg)',
                                  borderColor: 'var(--brackets)',
                                  color: 'var(--main-text)'
                                }}
                              />
                            </div>

                            <div className="flex items-start gap-2">
                              <AlertTriangle
                                className="h-5 w-5 shrink-0 mt-0.5"
                                style={{ color: 'var(--subtitle)' }}
                              />
                              <div className="text-xs space-y-1.5" style={{ color: 'var(--main-text)' }}>
                                <p className="font-semibold" style={{ color: 'var(--subtitle)' }}>
                                  Importante — Resultados sujetos a validación jurídica (Art. 51 fracc. X LFT):
                                </p>
                                <p>
                                  El cálculo mostrado refleja la indemnización máxima de ley (90 días + 20 días por año + prima de antigüedad + finiquito), pero{' '}
                                  <strong>su procedencia requiere valoración legal previa</strong>. Antes de separarte de tu empleo, un abogado laboralista o procurador de la{' '}
                                  <strong>PROFEDET</strong> debe confirmar que tu caso cumpla con:
                                </p>
                                <ol className="list-decimal pl-5 space-y-1">
                                  <li>
                                    <strong>Gravedad semejante:</strong> Que la conducta del patrón afecte gravemente tus condiciones pactadas, tu salario, tu seguridad o tu dignidad.
                                  </li>
                                  <li>
                                    <strong>Pruebas:</strong> Que cuentes con evidencia (correos, mensajes, oficios, grabaciones, recibos o testigos).
                                  </li>
                                  <li>
                                    <strong>Vigencia (Art. 52 LFT):</strong> Que no hayan transcurrido más de 30 días naturales desde el hecho.
                                  </li>
                                </ol>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Validador de Plazo de 30 días (Art. 52 LFT) */}
                        <div className="pt-2 border-t" style={{ borderColor: 'var(--brackets)' }}>
                          <label
                            className="block text-sm font-medium mb-2"
                            style={{ color: 'var(--main-text)' }}
                          >
                            2. Verificación del plazo legal de 30 días naturales (Art. 52 y 517 fracc. II LFT):
                          </label>
                          <div className="grid sm:grid-cols-2 gap-4 items-center">
                            <div>
                              <span className="block text-xs mb-1" style={{ color: 'var(--labels)' }}>
                                Días transcurridos desde que ocurrió la falta:
                              </span>
                              <input
                                type="number"
                                min="0"
                                disabled={esFaltaContinua}
                                value={diasDesdeFalta}
                                onChange={(e) => setDiasDesdeFalta(parseInt(e.target.value, 10) || 0)}
                                className="w-full p-2 border rounded-md text-sm"
                                style={{
                                  backgroundColor: 'var(--main-bg-90)',
                                  borderColor: 'var(--brackets)',
                                  color: 'var(--main-text)',
                                  opacity: esFaltaContinua ? 0.5 : 1
                                }}
                              />
                            </div>
                            <label className="flex items-center gap-2 text-xs cursor-pointer mt-3 sm:mt-0" style={{ color: 'var(--main-text)' }}>
                              <input
                                type="checkbox"
                                checked={esFaltaContinua}
                                onChange={(e) => setEsFaltaContinua(e.target.checked)}
                                className="h-4 w-4"
                              />
                              <span>
                                Es una falta continua / de tracto sucesivo (ej. sigue ocurriendo actualmente)
                              </span>
                            </label>
                          </div>

                          {plazoExcedidoArt52 ? (
                            <div
                              className="mt-3 p-3 rounded-md border flex items-start gap-2 text-xs"
                              style={{
                                backgroundColor: 'var(--main-bg-90)',
                                borderColor: '#dc2626',
                                color: 'var(--main-text)'
                              }}
                            >
                              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                              <span>
                                <strong>Atención (Art. 52 y 517 fracc. II LFT):</strong> La ley otorga{' '}
                                <strong>30 días naturales</strong> desde la fecha en que se dio la causa de rescisión para separarse del trabajo. Si han pasado {diasDesdeFalta} días y fue un hecho aislado, la acción podría estar prescrita; consulta con un abogado si la afectación se renueva día con día.
                              </span>
                            </div>
                          ) : (
                            <p className="text-xs mt-2" style={{ color: 'var(--subtitle)' }}>
                              ✓ Dentro del plazo legal de 30 días naturales del Artículo 52 LFT.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel - Summary */}
          <div className="lg:col-span-1">
            <div
              className="p-6 rounded-lg border sticky top-8"
              style={{ backgroundColor: 'var(--section-light-90)', borderColor: 'var(--brackets)' }}
            >
              <h3 className="text-xl font-semibold mb-4" style={{ color: 'var(--main-text)' }}>
                Resumen de Cálculo
              </h3>

              {/* Badge de antigüedad */}
              <div
                className="mb-4 p-2.5 rounded-md text-xs flex justify-between"
                style={{ backgroundColor: 'var(--card-code)', color: 'var(--main-text)' }}
              >
                <span>Antigüedad calculada:</span>
                <strong>
                  {diasTrabajados} días ({results.añosAntiguedad.toFixed(2)} años)
                </strong>
              </div>

              <div className="space-y-3 text-sm">
                {activeTab === 'finiquito' ? (
                  <>
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--labels)' }}>Salario diario base (SD):</span>
                      <span style={{ color: 'var(--main-text)' }}>${salarioDiario.toFixed(2)}</span>
                    </div>
                    {results.totalExtrasDiarios > 0 && (
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Salario diario + extras:</span>
                        <span className="font-medium" style={{ color: 'var(--main-text)' }}>
                          ${results.salarioDiarioConExtras.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--labels)' }}>
                        Salario diario integrado (SDI):
                      </span>
                      <span className="font-semibold" style={{ color: 'var(--details)' }}>
                        ${results.salarioDiarioIntegrado.toFixed(2)}
                      </span>
                    </div>
                    <div
                      className="border-t my-2 pt-2 space-y-2"
                      style={{ borderColor: 'var(--brackets)' }}
                    >
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Aguinaldo proporcional:</span>
                        <span style={{ color: 'var(--main-text)' }}>
                          ${results.aguinaldo.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>
                          Vacaciones proporcionales ({diasVacaciones} d):
                        </span>
                        <span style={{ color: 'var(--main-text)' }}>
                          ${results.vacaciones.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Prima vacacional (25%):</span>
                        <span style={{ color: 'var(--main-text)' }}>
                          ${results.primaVacacional.toFixed(2)}
                        </span>
                      </div>
                      {diasTrabajadosNoPagados > 0 && (
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--labels)' }}>
                            Días no pagados ({diasTrabajadosNoPagados} d):
                          </span>
                          <span style={{ color: 'var(--main-text)' }}>
                            ${results.diasNoPagados.toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>
                          Prima de antigüedad {results.aplicaPrimaEnFiniquito ? '(≥15 años)' : '(<15 años)'}:
                        </span>
                        <span style={{ color: 'var(--main-text)' }}>
                          ${results.primaAntiguedadFiniquito.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--labels)' }}>Salario diario base (SD):</span>
                      <span style={{ color: 'var(--main-text)' }}>${salarioDiario.toFixed(2)}</span>
                    </div>
                    {results.totalExtrasDiarios > 0 && (
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Salario diario + extras:</span>
                        <span className="font-medium" style={{ color: 'var(--main-text)' }}>
                          ${results.salarioDiarioConExtras.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span style={{ color: 'var(--labels)' }}>
                        Salario diario integrado (SDI):
                      </span>
                      <span className="font-semibold" style={{ color: 'var(--details)' }}>
                        ${results.salarioDiarioIntegrado.toFixed(2)}
                      </span>
                    </div>
                    <div
                      className="border-t my-2 pt-2 space-y-2"
                      style={{ borderColor: 'var(--brackets)' }}
                    >
                      <p className="text-xs font-semibold" style={{ color: 'var(--main-title)' }}>
                        Prestaciones Devengadas:
                      </p>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Aguinaldo proporcional:</span>
                        <span style={{ color: 'var(--main-text)' }}>
                          ${results.aguinaldo.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Vacaciones proporcionales:</span>
                        <span style={{ color: 'var(--main-text)' }}>
                          ${results.vacaciones.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Prima vacacional (25%):</span>
                        <span style={{ color: 'var(--main-text)' }}>
                          ${results.primaVacacional.toFixed(2)}
                        </span>
                      </div>
                      {diasTrabajadosNoPagados > 0 && (
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--labels)' }}>
                            Días no pagados ({diasTrabajadosNoPagados} d):
                          </span>
                          <span style={{ color: 'var(--main-text)' }}>
                            ${results.diasNoPagados.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      className="border-t my-2 pt-2 space-y-2"
                      style={{ borderColor: 'var(--brackets)' }}
                    >
                      <p className="text-xs font-semibold" style={{ color: 'var(--main-title)' }}>
                        Indemnizaciones de Ley:
                      </p>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>
                          Prima de antigüedad (tope 2 SM):
                        </span>
                        <span style={{ color: 'var(--main-text)' }}>
                          ${results.primaAntiguedad.toFixed(2)}
                        </span>
                      </div>

                      {tipoAccion === 'despido_ordinario' ? (
                        <>
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--labels)' }}>
                              Indemnización Conciliación (45 d):
                            </span>
                            <span style={{ color: 'var(--main-text)' }}>
                              ${results.indemnizacion45.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--labels)' }}>
                              Indemnización Constitucional (90 d):
                            </span>
                            <span style={{ color: 'var(--main-text)' }}>
                              ${results.indemnizacion90.toFixed(2)}
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--labels)' }}>
                              Indemnización Constitucional (90 d):
                            </span>
                            <span style={{ color: 'var(--main-text)' }}>
                              ${results.indemnizacion90.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--labels)' }}>
                              20 días por año (Art. 50 fracc. II):
                            </span>
                            <span style={{ color: 'var(--main-text)' }}>
                              ${results.indemnizacion20DiasPorAnio.toFixed(2)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}

                <div className="border-t pt-4" style={{ borderColor: 'var(--brackets)' }}>
                  {activeTab === 'finiquito' ? (
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-semibold" style={{ color: 'var(--main-text)' }}>
                        TOTAL FINIQUITO:
                      </span>
                      <span className="text-2xl font-bold" style={{ color: 'var(--subtitle)' }}>
                        ${results.totalFiniquito.toFixed(2)}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {tipoAccion === 'despido_ordinario' ? (
                        <>
                          <div className="flex justify-between items-center">
                            <div>
                              <span
                                className="block text-sm font-semibold"
                                style={{ color: 'var(--main-text)' }}
                              >
                                TOTAL CONCILIACIÓN (45 días):
                              </span>
                              <span className="text-xs" style={{ color: 'var(--labels)' }}>
                                Parámetro habitual de arreglo
                              </span>
                            </div>
                            <span
                              className="text-xl font-bold"
                              style={{ color: 'var(--subtitle)' }}
                            >
                              ${results.totalConciliacion45.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <div>
                              <span
                                className="block text-sm font-semibold"
                                style={{ color: 'var(--main-text)' }}
                              >
                                TOTAL CONSTITUCIONAL (90 días):
                              </span>
                              <span className="text-xs" style={{ color: 'var(--labels)' }}>
                                Derecho por despido (Art. 48 LFT)
                              </span>
                            </div>
                            <span
                              className="text-xl font-bold"
                              style={{ color: 'var(--subtitle)' }}
                            >
                              ${results.totalConstitucional90.toFixed(2)}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <div>
                              <span
                                className="block text-sm font-semibold"
                                style={{ color: 'var(--main-text)' }}
                              >
                                TOTAL INDEMNIZACIÓN (Art. 50):
                              </span>
                              <span className="text-xs" style={{ color: 'var(--labels)' }}>
                                90 días + 20 días/año + prima + finiquito
                              </span>
                            </div>
                            <span
                              className="text-2xl font-bold"
                              style={{ color: 'var(--subtitle)' }}
                            >
                              ${results.totalIndemnizacionCompleta.toFixed(2)}
                            </span>
                          </div>
                          {tipoAccion === 'rescision_patron' && (
                            <p
                              className="text-xs p-2 rounded border"
                              style={{
                                backgroundColor: 'var(--card-code)',
                                borderColor: 'var(--details)',
                                color: 'var(--main-text)'
                              }}
                            >
                              * Monto sujeto a validación legal y acreditación de la causal del Art. 51 LFT.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-3 pt-4">
                  <button
                    onClick={descargarReporte}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 font-semibold rounded-md transition-colors hover:opacity-90"
                    style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                  >
                    <Download className="h-4 w-4" />
                    Descargar Reporte (.TXT)
                  </button>
                  <button
                    onClick={() => setShowDetails(!showDetails)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 font-semibold rounded-md transition-colors hover:opacity-90 border"
                    style={{ borderColor: 'var(--btn)', color: 'var(--main-title)' }}
                  >
                    <span className="text-sm">📊</span>
                    {showDetails ? 'Ocultar Fórmulas y Detalles' : 'Ver Fórmulas y Detalles'}
                  </button>
                </div>
              </div>

              {/* Sección de Detalles de Fórmulas */}
              {showDetails && (
                <div
                  className="mt-6 p-4 rounded-lg border"
                  style={{ backgroundColor: 'var(--card-code)', borderColor: 'var(--brackets)' }}
                >
                  <h4 className="text-base font-semibold mb-3" style={{ color: 'var(--main-text)' }}>
                    📊 Desglose de Fórmulas Legales
                  </h4>
                  <div className="space-y-3 text-xs">
                    <div
                      className="p-3 rounded"
                      style={{ backgroundColor: 'var(--main-bg-90)', color: 'var(--main-text)' }}
                    >
                      <strong>Salario Diario Integrado (Arts. 84 y 89 LFT):</strong>
                      <p style={{ color: 'var(--labels)' }}>
                        ${salarioDiario.toFixed(2)} (SD) + ${results.cuotaDiariaAguinaldo.toFixed(2)}{' '}
                        (aguinaldo diario) + ${results.cuotaDiariaPrimaVacacional.toFixed(2)} (prima
                        vac. diaria)
                        {results.totalExtrasDiarios > 0
                          ? ` + $${results.totalExtrasDiarios.toFixed(2)} (extras)`
                          : ''}{' '}
                        = <strong>${results.salarioDiarioIntegrado.toFixed(2)}</strong>
                      </p>
                    </div>

                    <div
                      className="p-3 rounded"
                      style={{ backgroundColor: 'var(--main-bg-90)', color: 'var(--main-text)' }}
                    >
                      <strong>Aguinaldo Proporcional (Art. 87 LFT):</strong>
                      <p style={{ color: 'var(--labels)' }}>
                        ({diasAguinaldo} días ÷ 365) × {diasTrabajadosAnio} días × $
                        {results.salarioDiarioConExtras.toFixed(2)}{' '}
                        {results.totalExtrasDiarios > 0 ? '(SD + extras)' : '(SD)'} = $
                        {results.aguinaldo.toFixed(2)}
                      </p>
                    </div>

                    <div
                      className="p-3 rounded"
                      style={{ backgroundColor: 'var(--main-bg-90)', color: 'var(--main-text)' }}
                    >
                      <strong>Vacaciones Proporcionales (Arts. 76 y 79 LFT):</strong>
                      <p style={{ color: 'var(--labels)' }}>
                        ({diasVacaciones} días ÷ 365) × {diasVacacionesTrabajados} días × $
                        {results.salarioDiarioConExtras.toFixed(2)}{' '}
                        {results.totalExtrasDiarios > 0 ? '(SD + extras)' : '(SD)'} = $
                        {results.vacaciones.toFixed(2)}
                      </p>
                    </div>

                    <div
                      className="p-3 rounded"
                      style={{ backgroundColor: 'var(--main-bg-90)', color: 'var(--main-text)' }}
                    >
                      <strong>Prima Vacacional (Art. 80 LFT):</strong>
                      <p style={{ color: 'var(--labels)' }}>
                        ${results.vacaciones.toFixed(2)} × 25% = ${results.primaVacacional.toFixed(2)}
                      </p>
                    </div>

                    {diasTrabajadosNoPagados > 0 && (
                      <div
                        className="p-3 rounded"
                        style={{ backgroundColor: 'var(--main-bg-90)', color: 'var(--main-text)' }}
                      >
                        <strong>Días Trabajados No Pagados (Art. 82 LFT):</strong>
                        <p style={{ color: 'var(--labels)' }}>
                          {diasTrabajadosNoPagados} días × ${results.salarioDiarioConExtras.toFixed(2)} = $
                          {results.diasNoPagados.toFixed(2)}
                        </p>
                      </div>
                    )}

                    <div
                      className="p-3 rounded"
                      style={{ backgroundColor: 'var(--main-bg-90)', color: 'var(--main-text)' }}
                    >
                      <strong>Prima de Antigüedad (Arts. 162, 485 y 486 LFT):</strong>
                      <p style={{ color: 'var(--labels)' }}>
                        Base topada a 2 SM ($
                        {results.topePrimaAntiguedad.toFixed(2)}): $
                        {results.salarioBasePrimaAntiguedad.toFixed(2)}
                      </p>
                      <p style={{ color: 'var(--labels)' }}>
                        (12 ÷ 365) × {diasTrabajados} días × $
                        {results.salarioBasePrimaAntiguedad.toFixed(2)} = $
                        {(activeTab === 'finiquito'
                          ? results.primaAntiguedadFiniquito
                          : results.primaAntiguedad
                        ).toFixed(2)}
                      </p>
                      {activeTab === 'finiquito' && !results.aplicaPrimaEnFiniquito && (
                        <p className="mt-1" style={{ color: 'var(--subtitle)' }}>
                          * En renuncia voluntaria solo aplica a partir de 15 años cumplidos (tienes{' '}
                          {results.añosAntiguedad.toFixed(1)} años).
                        </p>
                      )}
                    </div>

                    {activeTab === 'indemnizacion' && (
                      <>
                        {tipoAccion === 'despido_ordinario' ? (
                          <>
                            <div
                              className="p-3 rounded"
                              style={{
                                backgroundColor: 'var(--main-bg-90)',
                                color: 'var(--main-text)'
                              }}
                            >
                              <strong>Indemnización Conciliación (45 días):</strong>
                              <p style={{ color: 'var(--labels)' }}>
                                45 días × ${results.salarioDiarioIntegrado.toFixed(2)} (SDI) = $
                                {results.indemnizacion45.toFixed(2)}
                              </p>
                            </div>
                            <div
                              className="p-3 rounded"
                              style={{
                                backgroundColor: 'var(--main-bg-90)',
                                color: 'var(--main-text)'
                              }}
                            >
                              <strong>Indemnización Constitucional (90 días - Art. 48 LFT):</strong>
                              <p style={{ color: 'var(--labels)' }}>
                                90 días × ${results.salarioDiarioIntegrado.toFixed(2)} (SDI) = $
                                {results.indemnizacion90.toFixed(2)}
                              </p>
                            </div>
                          </>
                        ) : (
                          <>
                            <div
                              className="p-3 rounded"
                              style={{
                                backgroundColor: 'var(--main-bg-90)',
                                color: 'var(--main-text)'
                              }}
                            >
                              <strong>
                                Indemnización Constitucional (90 días - Art. 50 fracc. III LFT):
                              </strong>
                              <p style={{ color: 'var(--labels)' }}>
                                90 días × ${results.salarioDiarioIntegrado.toFixed(2)} (SDI) = $
                                {results.indemnizacion90.toFixed(2)}
                              </p>
                            </div>
                            <div
                              className="p-3 rounded"
                              style={{
                                backgroundColor: 'var(--main-bg-90)',
                                color: 'var(--main-text)'
                              }}
                            >
                              <strong>
                                20 días por año de servicios (Art. 50 fracc. II LFT):
                              </strong>
                              <p style={{ color: 'var(--labels)' }}>
                                (20 ÷ 365) × {diasTrabajados} días × $
                                {results.salarioDiarioIntegrado.toFixed(2)} (SDI) = $
                                {results.indemnizacion20DiasPorAnio.toFixed(2)}
                              </p>
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnifiedCalculator;
