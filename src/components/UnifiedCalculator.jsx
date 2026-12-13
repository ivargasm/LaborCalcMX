import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Download,
  AlertTriangle,
  CheckCircle2,
  Info,
  Scale,
  Clock,
  ShieldCheck,
  Briefcase,
  FileText,
  UserX,
  RefreshCw,
  Plus,
  Trash2,
  Calculator,
  Zap,
  Share2,
  Copy,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  Send,
  User,
  Receipt,
  FileDown,
  Columns3,
  FolderOpen,
  Save,
  Gift
} from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  useCalculos,
  calcularPeriodoLaboral,
  convertirASalarioDiario
} from '../hooks/useCalculos';
import { generarReporteTxt } from '../core/reporteTxt';
import { descargarReportePdf } from '../core/reportePdf';
import {
  listarCasosGuardados,
  guardarCaso,
  duplicarCaso,
  eliminarCaso
} from '../services/historialService';
import {
  buildShareSummaryText,
  copyTextToClipboard,
  openWhatsAppShare,
  nativeShareOrCopy
} from '../utils/shareSummary';
import { getTelegramWebApp, shareViaTelegram } from '../utils/telegram';
import ThemeButton from './ThemeButton';
import ScenarioComparisonModal from './ScenarioComparisonModal';
import SavedCasesDrawer from './SavedCasesDrawer';

const formatMXN = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

const CAUSALES_ART_51 = [
  {
    id: 'cambio_unilateral',
    titulo: 'Cambio unilateral de área, puesto, funciones o condiciones para presionarme a renunciar',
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

const SITUACIONES = [
  {
    key: 'finiquito',
    tab: 'finiquito',
    accion: 'despido_ordinario',
    titulo: 'Voy a renunciar',
    badge: 'Finiquito ordinario (Arts. 76-87 LFT)',
    descripcion:
      'Prestaciones devengadas y proporcionales (aguinaldo, vacaciones, prima vacacional y días trabajados).',
    footer: 'Sin indemnización constitucional',
    icon: FileText
  },
  {
    key: 'despido_ordinario',
    tab: 'indemnizacion',
    accion: 'despido_ordinario',
    titulo: 'Me despidieron',
    badge: 'Indemnización (Art. 48 LFT)',
    descripcion:
      'Despido injustificado con 90 días de salario integrado (SDI), prima de antigüedad y finiquito (más comparativa de 45 días en Conciliación).',
    footer: 'Incluye 3 meses de salario integrado',
    icon: UserX
  },
  {
    key: 'rescision_patron',
    tab: 'indemnizacion',
    accion: 'rescision_patron',
    titulo: 'Me presionan / Cambiaron puesto',
    badge: 'Rescisión (Arts. 51 y 52 LFT - Causa patronal)',
    descripcion:
      'Falta grave del patrón: 90 días constitucionales + 20 días de salario integrado por cada año de servicios + prima de antigüedad + finiquito.',
    footer: 'Máxima protección legal laboral',
    icon: ShieldCheck
  },
  {
    key: 'negativa_reinstalacion',
    tab: 'indemnizacion',
    accion: 'negativa_reinstalacion',
    titulo: 'Negativa de reinstalación',
    badge: 'Arts. 49, 50 y 947 LFT',
    descripcion:
      'El patrón se exime o niega a reinstalar al trabajador despedido en los supuestos del Art. 49 LFT.',
    footer: '20 días por año + indemnización completa',
    icon: RefreshCw
  }
];

const UnifiedCalculator = () => {
  const {
    setCurrentStep,
    openAguinaldoCalculator,
    initialScenario,
    salariosMinimosVigentes,
    modoApp,
    setModoApp,
    sharedData
  } = useStore();
  const isProMode = modoApp === 'profesional';
  const umaDiaria = salariosMinimosVigentes.uma?.diario || 117.31;
  const [activeTab, setActiveTab] = useState(
    initialScenario && initialScenario !== 'finiquito' ? 'indemnizacion' : 'finiquito'
  );

  // Salario y periodicidad para facilitar la captura al trabajador
  const [montoSalarioInput, setMontoSalarioInput] = useState(
    Number(sharedData?.salarioDiario) > 0 ? Number(sharedData.salarioDiario) : 0
  );
  const [periodicidadSalario, setPeriodicidadSalario] = useState('diario');
  const [salarioDiario, setSalarioDiario] = useState(
    Number(sharedData?.salarioDiario) > 0 ? Number(sharedData.salarioDiario) : 0
  );

  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [diasAguinaldo, setDiasAguinaldo] = useState(Number(sharedData?.diasAguinaldo) || 15);
  const [diasVacaciones, setDiasVacaciones] = useState(12);
  const [salarioMinimo, setSalarioMinimo] = useState(salariosMinimosVigentes.general);
  const [diasTrabajadosNoPagados, setDiasTrabajadosNoPagados] = useState(0);

  // Sincronizar salario mínimo general cuando se resuelve la consulta a la API de Banxico
  useEffect(() => {
    setSalarioMinimo(salariosMinimosVigentes.general);
  }, [salariosMinimosVigentes.general]);

  // Supuesto en la pestaña Indemnización:
  // 'despido_ordinario' | 'negativa_reinstalacion' | 'rescision_patron'
  const [tipoAccion, setTipoAccion] = useState(
    initialScenario && initialScenario !== 'finiquito' ? initialScenario : 'despido_ordinario'
  );

  // Estados para Rescisión Imputable al Patrón (Arts. 51 y 52 LFT)
  const [causalArt51, setCausalArt51] = useState('cambio_unilateral');
  const [descripcionOtros, setDescripcionOtros] = useState('');
  const [diasDesdeFalta, setDiasDesdeFalta] = useState(0);
  const [esFaltaContinua, setEsFaltaContinua] = useState(false);

  const [extras, setExtras] = useState([]);
  const [expediente, setExpediente] = useState({
    trabajador: '',
    empresa: '',
    puesto: '',
    folio: ''
  });
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const [showCasesDrawer, setShowCasesDrawer] = useState(false);
  const [casosGuardados, setCasosGuardados] = useState(() => listarCasosGuardados());
  const [casoActivoId, setCasoActivoId] = useState(null);
  const skipAutoOverridesRef = useRef(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showIsrDetails, setShowIsrDetails] = useState(isProMode);
  const [shareFeedback, setShareFeedback] = useState('');
  const [isSummaryVisible, setIsSummaryVisible] = useState(false);
  const summaryRef = useRef(null);
  const isTelegram = Boolean(getTelegramWebApp());

  // En Modo Profesional desplegar el detalle fiscal automáticamente; en Trabajador mantenerlo limpio
  useEffect(() => {
    setShowIsrDetails(isProMode);
  }, [isProMode]);

  // Observar si el panel de resumen ya está visible en pantalla (para ocultar la barra flotante móvil)
  useEffect(() => {
    const node = summaryRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSummaryVisible(entry.isIntersecting);
      },
      { threshold: 0.12 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Cálculos automáticos de días
  const [diasTrabajados, setDiasTrabajados] = useState(0);
  const [diasTrabajadosAnio, setDiasTrabajadosAnio] = useState(0);
  const [diasVacacionesTrabajados, setDiasVacacionesTrabajados] = useState(0);
  const [aniosCompletos, setAniosCompletos] = useState(0);
  const [mesesAdicionales, setMesesAdicionales] = useState(0);

  // Convertir monto ingresado según periodicidad a Salario Diario Base (Art. 82 LFT)
  useEffect(() => {
    setSalarioDiario(convertirASalarioDiario(montoSalarioInput, periodicidadSalario));
  }, [montoSalarioInput, periodicidadSalario]);

  useEffect(() => {
    const periodo = calcularPeriodoLaboral(fechaInicio, fechaFin);
    setDiasTrabajados(periodo.diasTrabajados);
    setAniosCompletos(periodo.aniosCompletos);
    setMesesAdicionales(periodo.mesesAdicionales);
    setDiasVacacionesTrabajados(periodo.diasVacacionesTrabajados);
    setDiasTrabajadosAnio(periodo.diasTrabajadosAnio);

    if (periodo.valido) {
      if (skipAutoOverridesRef.current) {
        skipAutoOverridesRef.current = false;
      } else {
        setDiasVacaciones(periodo.diasVacacionesLey);
        setDiasTrabajadosNoPagados(periodo.diasQuincenaActual);
      }
    }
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
    umaDiaria,
    diasTrabajadosNoPagados,
    tipoAccion
  });

  const situacionActivaKey = activeTab === 'finiquito' ? 'finiquito' : tipoAccion;

  const seleccionarSituacion = (sit) => {
    setActiveTab(sit.tab);
    if (sit.tab === 'indemnizacion') {
      setTipoAccion(sit.accion);
    }
  };

  const causalSeleccionadaObj =
    CAUSALES_ART_51.find((c) => c.id === causalArt51) || CAUSALES_ART_51[0];

  const plazoExcedidoArt52 = diasDesdeFalta > 30 && !esFaltaContinua;

  // Cálculo de porcentajes para la barra de composición de liquidación
  const totalReferencia =
    activeTab === 'finiquito'
      ? results.totalFiniquito
      : tipoAccion === 'despido_ordinario'
        ? results.totalConstitucional90
        : results.totalIndemnizacionCompleta;

  const isrActivo =
    activeTab === 'finiquito'
      ? results.isr.finiquito
      : tipoAccion === 'despido_ordinario'
        ? results.isr.constitucional90
        : results.isr.indemnizacionCompleta;

  const montoFiniquitoBarra = results.subtotalDevengado;
  const montoPrimaBarra =
    activeTab === 'finiquito' ? results.primaAntiguedadFiniquito : results.primaAntiguedad;
  const montoIndemnizacionBarra =
    activeTab === 'finiquito'
      ? 0
      : tipoAccion === 'despido_ordinario'
        ? results.indemnizacion90
        : results.indemnizacion90 + results.indemnizacion20DiasPorAnio;

  const pctFiniquito =
    totalReferencia > 0 ? Math.round((montoFiniquitoBarra / totalReferencia) * 100) : 100;
  const pctPrima =
    totalReferencia > 0 ? Math.round((montoPrimaBarra / totalReferencia) * 100) : 0;
  const pctIndemnizacion =
    totalReferencia > 0 ? Math.max(0, 100 - pctFiniquito - pctPrima) : 0;

  const subtotalIndemnizaciones = montoPrimaBarra + montoIndemnizacionBarra;

  const obtenerTextoCompartir = (options = {}) =>
    buildShareSummaryText({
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
      ...options
    });

  const mostrarFeedbackCompartir = (mensaje) => {
    setShareFeedback(mensaje);
    window.setTimeout(() => setShareFeedback(''), 3200);
  };

  const handleCompartirResumen = async () => {
    const text = obtenerTextoCompartir();
    const title =
      activeTab === 'finiquito'
        ? 'Resumen de Finiquito — LaborCalcMX'
        : 'Resumen de Liquidación — LaborCalcMX';
    const outcome = await nativeShareOrCopy({ title, text });
    if (outcome === 'copied') {
      mostrarFeedbackCompartir('¡Resumen copiado al portapapeles!');
    } else if (outcome === 'shared') {
      mostrarFeedbackCompartir('¡Resumen compartido!');
    }
  };

  const handleCompartirWhatsApp = async () => {
    // Evitar http(s):// para sortear el bug de WhatsApp Desktop macOS que recorta el texto al detectar una URL
    const textWhatsApp = obtenerTextoCompartir({ includeProtocolInUrl: false });
    copyTextToClipboard(textWhatsApp).catch(() => {});
    openWhatsAppShare(textWhatsApp);
    mostrarFeedbackCompartir('Abriendo WhatsApp... (resumen también copiado al portapapeles)');
  };

  const handleCompartirTelegram = () => {
    shareViaTelegram(obtenerTextoCompartir());
  };

  const scrollToSummary = () => {
    summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const nombreEscenarioCorto =
    activeTab === 'finiquito'
      ? 'Finiquito (Renuncia)'
      : tipoAccion === 'despido_ordinario'
        ? 'Despido Art. 48'
        : tipoAccion === 'negativa_reinstalacion'
          ? 'Negativa Reinstalación'
          : 'Rescisión Art. 51';

  const suggestedCaseName = expediente.trabajador.trim()
    ? `${expediente.trabajador.trim()} — ${nombreEscenarioCorto}`
    : `${nombreEscenarioCorto} (${new Date().toLocaleDateString('es-MX')})`;

  const handleSaveCase = ({ id, nombre }) => {
    const { caso, casos } = guardarCaso({
      id,
      nombre,
      resumen: {
        escenario: nombreEscenarioCorto,
        bruto: totalReferencia,
        isr: isrActivo.totalIsr,
        neto: isrActivo.totalNeto,
        antiguedad: `${results.añosAntiguedad.toFixed(2)} años`
      },
      datos: {
        activeTab,
        tipoAccion,
        montoSalarioInput,
        periodicidadSalario,
        fechaInicio,
        fechaFin,
        diasAguinaldo,
        diasVacaciones,
        salarioMinimo,
        diasTrabajadosNoPagados,
        extras,
        causalArt51,
        descripcionOtros,
        diasDesdeFalta,
        esFaltaContinua,
        expediente
      }
    });
    setCasosGuardados(casos);
    setCasoActivoId(caso.id);
  };

  const handleLoadCase = (caso) => {
    const d = caso?.datos;
    if (!d) return;
    skipAutoOverridesRef.current = true;
    setActiveTab(d.activeTab || 'finiquito');
    setTipoAccion(d.tipoAccion || 'despido_ordinario');
    setMontoSalarioInput(Number(d.montoSalarioInput) || 0);
    setPeriodicidadSalario(d.periodicidadSalario || 'diario');
    setFechaInicio(d.fechaInicio || '');
    setFechaFin(d.fechaFin || '');
    setDiasAguinaldo(Number(d.diasAguinaldo) || 15);
    setDiasVacaciones(Number(d.diasVacaciones) || 12);
    setSalarioMinimo(Number(d.salarioMinimo) || salariosMinimosVigentes.general);
    setDiasTrabajadosNoPagados(Number(d.diasTrabajadosNoPagados) || 0);
    setExtras(Array.isArray(d.extras) ? d.extras : []);
    setCausalArt51(d.causalArt51 || 'cambio_unilateral');
    setDescripcionOtros(d.descripcionOtros || '');
    setDiasDesdeFalta(Number(d.diasDesdeFalta) || 0);
    setEsFaltaContinua(Boolean(d.esFaltaContinua));
    setExpediente(
      d.expediente || { trabajador: '', empresa: '', puesto: '', folio: '' }
    );
    setCasoActivoId(caso.id);
    mostrarFeedbackCompartir(`Caso "${caso.nombre}" cargado`);
  };

  const handleDuplicateCase = (id) => {
    const { casos } = duplicarCaso(id);
    setCasosGuardados(casos);
  };

  const handleDeleteCase = (id) => {
    const nuevos = eliminarCaso(id);
    setCasosGuardados(nuevos);
    if (casoActivoId === id) {
      setCasoActivoId(null);
    }
  };

  const handleDescargarPdf = async () => {
    try {
      setGenerandoPdf(true);
      await descargarReportePdf({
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
        descripcionOtros,
        diasDesdeFalta,
        esFaltaContinua,
        plazoExcedidoArt52,
        expediente: isProMode ? expediente : {}
      });
      mostrarFeedbackCompartir('¡Propuesta PDF descargada correctamente!');
    } catch {
      mostrarFeedbackCompartir('No se pudo generar el PDF. Intenta descargar el .TXT.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  const descargarReporte = () => {
    const fecha = new Date().toLocaleDateString('es-MX');
    const contenido = generarReporteTxt({
      fecha,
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
      extras,
      results,
      causalSeleccionadaObj,
      descripcionOtros,
      diasDesdeFalta,
      esFaltaContinua,
      plazoExcedidoArt52
    });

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
    <div className="min-h-screen pb-24 lg:pb-0" style={{ backgroundColor: 'var(--main-bg)' }}>
      {/* Top Navbar (Stitch Style) */}
      <header
        className="border-b sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--section-light)',
          borderColor: 'var(--brackets)',
          boxShadow: '0 1px 2px 0 var(--shadow)'
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentStep('welcome')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--main-bg-90)',
                borderColor: 'var(--border-strong)',
                color: 'var(--main-text)'
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              Inicio
            </button>

            <div className="flex items-center gap-2.5">
              <div
                className="p-2 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
              >
                <Scale className="h-4 w-4" />
              </div>
              <span
                className="text-lg font-extrabold tracking-tight"
                style={{ color: 'var(--main-text)' }}
              >
                LaborCalcMX
              </span>
              <span
                className="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded-full border"
                style={{
                  backgroundColor: 'var(--blue-bg)',
                  borderColor: 'var(--blue-border)',
                  color: 'var(--blue-text)'
                }}
              >
                Calculadora Laboral LFT 2026
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={openAguinaldoCalculator}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--teal-bg)',
                borderColor: 'var(--teal-border)',
                color: 'var(--teal-dark)'
              }}
              title="Abrir calculadora de Aguinaldo"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>Aguinaldo</span>
            </button>

            {/* Selector de Modo: Trabajador vs Profesional (RH / Abogados) */}
            <div
              className="inline-flex items-center p-0.5 rounded-xl border"
              style={{
                backgroundColor: 'var(--main-bg)',
                borderColor: 'var(--border-strong)'
              }}
              role="group"
              aria-label="Modo de calculadora"
            >
              <button
                type="button"
                onClick={() => setModoApp('trabajador')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                style={{
                  backgroundColor: !isProMode ? 'var(--btn)' : 'transparent',
                  color: !isProMode ? 'var(--btn-text)' : 'var(--labels)'
                }}
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden xs:inline sm:inline">Trabajador</span>
              </button>
              <button
                type="button"
                onClick={() => setModoApp('profesional')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                style={{
                  backgroundColor: isProMode ? 'var(--btn)' : 'transparent',
                  color: isProMode ? 'var(--btn-text)' : 'var(--labels)'
                }}
                title="Modo Profesional para RH, Contadores y Abogados Laboralistas"
              >
                <Briefcase className="h-3.5 w-3.5" />
                <span className="hidden xs:inline sm:inline">Profesional</span>
              </button>
            </div>
            <ThemeButton />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Hero Title + Quick Professional Actions */}
        <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h1
              className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2 leading-tight"
              style={{ color: 'var(--main-text)' }}
            >
              Cálculo Integral de Finiquito e Indemnización Laboral
            </h1>
            <p className="text-sm sm:text-base" style={{ color: 'var(--labels)' }}>
              Estimación legal fundamentada en la Ley Federal del Trabajo (LFT 2026), salarios mínimos
              vigentes y criterios jurisprudenciales de la SCJN.
            </p>
          </div>

          {isProMode && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowCasesDrawer(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--section-light)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--main-text)'
                }}
              >
                <FolderOpen className="h-4 w-4" style={{ color: 'var(--main-title)' }} />
                <span>Casos guardados ({casosGuardados.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setShowComparison(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--blue-bg)',
                  borderColor: 'var(--blue-border)',
                  color: 'var(--blue-text)'
                }}
              >
                <Columns3 className="h-4 w-4" />
                <span>Comparar 4 escenarios</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN (7 cols on lg) */}
          <div className="lg:col-span-7 space-y-8">
            {/* PASO 1: ¿Cuál es tu situación actual? */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center"
                    style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                  >
                    1
                  </span>
                  <h2 className="text-lg font-bold" style={{ color: 'var(--main-text)' }}>
                    ¿Cuál es tu situación actual?
                  </h2>
                </div>
                <span className="text-xs font-medium" style={{ color: 'var(--gray)' }}>
                  Selecciona el escenario aplicable
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {SITUACIONES.map((sit) => {
                  const isSelected = situacionActivaKey === sit.key;
                  const IconComp = sit.icon;
                  return (
                    <button
                      key={sit.key}
                      type="button"
                      onClick={() => seleccionarSituacion(sit)}
                      className="text-left p-5 rounded-2xl border transition-all flex flex-col justify-between gap-3 cursor-pointer"
                      style={{
                        backgroundColor: isSelected ? 'var(--blue-bg)' : 'var(--section-light)',
                        borderColor: isSelected ? 'var(--btn)' : 'var(--brackets)',
                        borderWidth: isSelected ? '2px' : '1px',
                        boxShadow: isSelected
                          ? '0 4px 12px -2px var(--shadow)'
                          : '0 1px 3px 0 var(--shadow)'
                      }}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className="text-base font-bold"
                            style={{ color: 'var(--main-text)' }}
                          >
                            {sit.titulo}
                          </span>
                          <span
                            className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 border"
                            style={{
                              backgroundColor: isSelected ? 'var(--btn)' : 'transparent',
                              borderColor: isSelected ? 'var(--btn)' : 'var(--border-strong)',
                              color: '#FFFFFF'
                            }}
                          >
                            {isSelected && <CheckCircle2 className="h-3.5 w-3.5" />}
                          </span>
                        </div>

                        <div>
                          <span
                            className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--section-light)'
                                : 'var(--blue-bg)',
                              borderColor: 'var(--blue-border)',
                              color: 'var(--blue-text)'
                            }}
                          >
                            {sit.badge}
                          </span>
                        </div>

                        <p className="text-xs leading-relaxed" style={{ color: 'var(--labels)' }}>
                          {sit.descripcion}
                        </p>
                      </div>

                      <div
                        className="pt-2 border-t flex items-center gap-1.5 text-[11px] font-semibold"
                        style={{
                          borderColor: 'var(--brackets)',
                          color: isSelected ? 'var(--blue-text)' : 'var(--gray)'
                        }}
                      >
                        <IconComp className="h-3.5 w-3.5 shrink-0" />
                        <span>{sit.footer}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* TARJETA CONTEXTUAL DEL SUPUESTO SELECCIONADO */}
              {situacionActivaKey === 'rescision_patron' && (
                <div
                  className="p-6 rounded-2xl border space-y-5"
                  style={{
                    backgroundColor: 'var(--section-light)',
                    borderColor: 'var(--border-strong)',
                    boxShadow: '0 4px 6px -1px var(--shadow)'
                  }}
                >
                  <div className="flex items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--brackets)' }}>
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-5 w-5 shrink-0" style={{ color: 'var(--main-title)' }} />
                      <h3 className="text-base font-bold" style={{ color: 'var(--main-text)' }}>
                        Validador de Rescisión por Causa Imputable al Patrón (Arts. 51 y 52 LFT)
                      </h3>
                    </div>
                    <span
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0"
                      style={{
                        backgroundColor: 'var(--blue-bg)',
                        borderColor: 'var(--blue-border)',
                        color: 'var(--blue-text)'
                      }}
                    >
                      Art. 51 LFT
                    </span>
                  </div>

                  {/* Selector de causal */}
                  <div>
                    <label
                      className="block text-xs font-bold uppercase tracking-wider mb-2"
                      style={{ color: 'var(--labels)' }}
                    >
                      ¿Qué situación estás viviendo?
                    </label>
                    <select
                      value={causalArt51}
                      onChange={(e) => setCausalArt51(e.target.value)}
                      className="w-full p-3 border rounded-lg text-sm font-medium"
                      style={{
                        backgroundColor: 'var(--main-bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    >
                      {CAUSALES_ART_51.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.titulo} ({c.fundamento})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Panel azul de verificación legal */}
                  <div
                    className="p-4 rounded-xl border space-y-2"
                    style={{
                      backgroundColor: 'var(--blue-bg)',
                      borderColor: 'var(--blue-border)'
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Info className="h-4 w-4 shrink-0" style={{ color: 'var(--blue-text)' }} />
                      <span className="text-xs font-bold" style={{ color: 'var(--blue-text)' }}>
                        Puntos clave de verificación legal ({causalSeleccionadaObj.fundamento})
                      </span>
                    </div>

                    {causalArt51 === 'cambio_unilateral' ? (
                      <ul
                        className="text-xs list-disc pl-5 space-y-1.5"
                        style={{ color: 'var(--main-text)' }}
                      >
                        <li>
                          <strong>Contrato individual (Arts. 25 fracc. III, 31 y 134 fracc. IV LFT):</strong>{' '}
                          Revisar funciones y adscripción pactadas originalmente.
                        </li>
                        <li>
                          <strong>Afectación a categoría o dignidad (Jurisprudencia SCJN):</strong>{' '}
                          Evaluar si el cambio implica menoscabo salarial, jerárquico, de jornada o moral para forzarte a renunciar.
                        </li>
                        <li>
                          <strong>Falta de justificación operativa:</strong> Confirmar ausencia de causa técnica u organizacional real que justifique el cambio unilateral.
                        </li>
                        <li>
                          <strong>Precaución procesal (Art. 47 fracc. X LFT):</strong> No acumular más de 3 faltas injustificadas en 30 días antes de recibir asesoría legal.
                        </li>
                      </ul>
                    ) : (
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--main-text)' }}>
                        {causalSeleccionadaObj.resumen} Para que proceda la rescisión sin responsabilidad para el trabajador, la falta debe ser grave, imputable al patrón o sus representantes y acreditable mediante pruebas.
                      </p>
                    )}
                  </div>

                  {/* Alerta ámbar: Sujeto a validación jurídica + campo de descripción */}
                  <div
                    className="p-4 rounded-xl border-l-4 space-y-3"
                    style={{
                      backgroundColor: 'var(--amber-bg)',
                      borderColor: 'var(--amber-border)',
                      borderLeftColor: 'var(--amber-accent)'
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 mt-0.5"
                        style={{ color: 'var(--amber-text)' }}
                      />
                      <div className="text-xs space-y-1" style={{ color: 'var(--main-text)' }}>
                        <p className="font-bold" style={{ color: 'var(--amber-text)' }}>
                          Resultados sujetos a validación jurídica (PROFEDET / Abogado laboralista)
                        </p>
                        <p style={{ color: 'var(--labels)' }}>
                          {causalArt51 === 'otros_fracc_x'
                            ? 'Seleccionaste "Otros (Art. 51 fracc. X LFT)". La autoridad evaluará que la falta tenga gravedad equivalente a las demás fracciones, que cuentes con pruebas y que estés dentro de los 30 días.'
                            : 'El monto calculado contempla la indemnización máxima del Art. 50 LFT. Antes de separarte del trabajo, valida tus pruebas con un especialista.'}
                        </p>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={descripcionOtros}
                      onChange={(e) => setDescripcionOtros(e.target.value)}
                      placeholder="Describe brevemente tu situación para incluirla en tu reporte (opcional)..."
                      className="w-full p-2.5 border rounded-lg text-xs"
                      style={{
                        backgroundColor: 'var(--section-light)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    />
                  </div>

                  {/* Verificador de vigencia legal (Art. 52 LFT) */}
                  <div className="pt-2 border-t space-y-2.5" style={{ borderColor: 'var(--brackets)' }}>
                    <span
                      className="block text-xs font-bold"
                      style={{ color: 'var(--main-text)' }}
                    >
                      Verificador de vigencia legal (Art. 52 y 517 fracc. II LFT)
                    </span>

                    <div className="grid sm:grid-cols-3 gap-3 items-center">
                      <div
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--brackets)'
                        }}
                      >
                        <span className="text-xs" style={{ color: 'var(--labels)' }}>
                          Días desde el hecho:
                        </span>
                        <input
                          type="number"
                          min="0"
                          disabled={esFaltaContinua}
                          value={diasDesdeFalta === 0 ? '' : diasDesdeFalta}
                          placeholder="0"
                          onChange={(e) => setDiasDesdeFalta(parseInt(e.target.value, 10) || 0)}
                          className="w-16 p-1 text-center font-bold border rounded text-xs tabular-nums"
                          style={{
                            backgroundColor: 'var(--section-light)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--main-text)',
                            opacity: esFaltaContinua ? 0.5 : 1
                          }}
                        />
                      </div>

                      <label
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border cursor-pointer"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--brackets)'
                        }}
                      >
                        <span className="text-xs leading-tight" style={{ color: 'var(--labels)' }}>
                          Es situación continua que sigue ocurriendo hoy
                        </span>
                        <input
                          type="checkbox"
                          checked={esFaltaContinua}
                          onChange={(e) => setEsFaltaContinua(e.target.checked)}
                          className="h-4 w-4 accent-blue-800 shrink-0"
                        />
                      </label>

                      {plazoExcedidoArt52 ? (
                        <div
                          className="p-2.5 rounded-lg border flex items-center gap-2 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--amber-bg)',
                            borderColor: 'var(--amber-accent)',
                            color: 'var(--amber-text)'
                          }}
                        >
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          <span>Excede 30 días (Art. 52 LFT)</span>
                        </div>
                      ) : (
                        <div
                          className="p-2.5 rounded-lg border flex items-center gap-2 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--teal-bg)',
                            borderColor: 'var(--teal-border)',
                            color: 'var(--teal-dark)'
                          }}
                        >
                          <span className="h-2 w-2 rounded-full bg-teal-500 shrink-0"></span>
                          <span>Dentro del plazo legal de 30 días</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {situacionActivaKey === 'despido_ordinario' && (
                <div
                  className="p-4 rounded-xl border flex items-start gap-3"
                  style={{
                    backgroundColor: 'var(--blue-bg)',
                    borderColor: 'var(--blue-border)'
                  }}
                >
                  <Scale className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--blue-text)' }} />
                  <div className="text-xs space-y-1" style={{ color: 'var(--main-text)' }}>
                    <p className="font-bold" style={{ color: 'var(--blue-text)' }}>
                      Despido Injustificado Ordinario (Art. 48 LFT)
                    </p>
                    <p>
                      Por ley te corresponden <strong>90 días de Salario Diario Integrado (SDI)</strong> +{' '}
                      <strong>Prima de Antigüedad (12 días por año)</strong> + <strong>Finiquito devengado</strong>. En el Centro de Conciliación es frecuente negociar acuerdos rápidos a partir de <strong>45 días de SDI</strong>; en el recibo derecho verás ambos totales.
                    </p>
                    <p style={{ color: 'var(--labels)' }}>
                      * Nota: Los 20 días por año no aplican en despido ordinario; solo proceden en negativa de reinstalación (Arts. 49 y 50) o rescisión imputable al patrón (Art. 51).
                    </p>
                  </div>
                </div>
              )}

              {situacionActivaKey === 'negativa_reinstalacion' && (
                <div
                  className="p-4 rounded-xl border space-y-2"
                  style={{
                    backgroundColor: 'var(--blue-bg)',
                    borderColor: 'var(--blue-border)'
                  }}
                >
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 shrink-0" style={{ color: 'var(--blue-text)' }} />
                    <span className="text-xs font-bold" style={{ color: 'var(--blue-text)' }}>
                      Supuestos en que el patrón puede eximirse de reinstalar pagando 20 días por año (Art. 49 LFT):
                    </span>
                  </div>
                  <ul className="text-xs list-disc pl-5 space-y-1" style={{ color: 'var(--main-text)' }}>
                    {SUPUESTOS_ART_49.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* PASO 2: Datos de la Relación Laboral */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center"
                    style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                  >
                    2
                  </span>
                  <h2 className="text-lg font-bold" style={{ color: 'var(--main-text)' }}>
                    Datos de la Relación Laboral
                  </h2>
                </div>
                <span className="text-xs font-semibold" style={{ color: 'var(--subtitle)' }}>
                  Salarios verificados LFT
                </span>
              </div>

              <div
                className="p-6 rounded-2xl border space-y-6"
                style={{
                  backgroundColor: 'var(--section-light)',
                  borderColor: 'var(--brackets)',
                  boxShadow: '0 1px 3px 0 var(--shadow)'
                }}
              >
                {/* Salario Ordinario + Periodicidad */}
                <div className="space-y-2">
                  <div className="grid sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-7">
                      <label
                        className="block text-xs font-bold mb-1.5"
                        style={{ color: 'var(--labels)' }}
                      >
                        Salario Ordinario Percibido
                      </label>
                      <div
                        className="flex items-center border rounded-lg overflow-hidden"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)'
                        }}
                      >
                        <span
                          className="px-3 py-2.5 text-xs font-bold border-r select-none"
                          style={{
                            color: 'var(--gray)',
                            borderColor: 'var(--brackets)'
                          }}
                        >
                          MXN $
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={montoSalarioInput === 0 ? '' : montoSalarioInput}
                          onChange={(e) => setMontoSalarioInput(parseFloat(e.target.value) || 0)}
                          placeholder="Ej: 1300.00"
                          className="w-full p-2.5 font-bold text-base outline-none tabular-nums"
                          style={{
                            backgroundColor: 'transparent',
                            color: 'var(--main-text)'
                          }}
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-5">
                      <label
                        className="block text-xs font-bold mb-1.5"
                        style={{ color: 'var(--labels)' }}
                      >
                        Frecuencia de pago en nómina
                      </label>
                      <select
                        value={periodicidadSalario}
                        onChange={(e) => setPeriodicidadSalario(e.target.value)}
                        className="w-full p-2.5 border rounded-lg font-semibold text-sm h-[44px]"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      >
                        <option value="diario">Periodicidad: Diario</option>
                        <option value="semanal">Periodicidad: Semanal (÷ 7)</option>
                        <option value="quincenal">Periodicidad: Quincenal (÷ 15)</option>
                        <option value="mensual">Periodicidad: Mensual (÷ 30)</option>
                      </select>
                    </div>
                  </div>

                  <div
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--teal-pill)',
                      color: 'var(--teal-dark)'
                    }}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span className="tabular-nums">
                      Equivale a ${formatMXN(salarioDiario)} MXN diarios base (Salario Diario Cuota
                      Diaria - Art. 82 LFT)
                    </span>
                  </div>
                </div>

                {/* Fechas de Ingreso y Salida */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      className="block text-xs font-bold mb-1.5"
                      style={{ color: 'var(--labels)' }}
                    >
                      Fecha de Ingreso a la Empresa
                    </label>
                    <input
                      type="date"
                      value={fechaInicio}
                      onChange={(e) => setFechaInicio(e.target.value)}
                      className="w-full p-2.5 border rounded-lg text-sm font-medium tabular-nums"
                      style={{
                        backgroundColor: 'var(--main-bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    />
                  </div>
                  <div>
                    <label
                      className="block text-xs font-bold mb-1.5"
                      style={{ color: 'var(--labels)' }}
                    >
                      Fecha de Salida / Último Día Laborado
                    </label>
                    <input
                      type="date"
                      value={fechaFin}
                      onChange={(e) => setFechaFin(e.target.value)}
                      className="w-full p-2.5 border rounded-lg text-sm font-medium tabular-nums"
                      style={{
                        backgroundColor: 'var(--main-bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    />
                  </div>
                </div>

                {/* Banner de Antigüedad Computada */}
                <div
                  className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--blue-bg)',
                    borderColor: 'var(--blue-border)'
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                    >
                      <Clock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold tabular-nums" style={{ color: 'var(--main-text)' }}>
                        Antigüedad: {aniosCompletos} años, {mesesAdicionales} meses (
                        {diasTrabajados.toLocaleString('es-MX')} días computados)
                      </p>
                      <p className="text-xs" style={{ color: 'var(--labels)' }}>
                        Año {aniosCompletos + 1} en curso — Aplica tabla vigente de Vacaciones Dignas (
                        {diasVacaciones} días - Art. 76 LFT)
                      </p>
                    </div>
                  </div>
                  <span
                    className="text-[11px] font-bold px-3 py-1 rounded-full border"
                    style={{
                      backgroundColor: 'var(--section-light)',
                      borderColor: 'var(--blue-border)',
                      color: 'var(--blue-text)'
                    }}
                  >
                    {activeTab === 'finiquito' && !results.aplicaPrimaEnFiniquito
                      ? 'Art. 76 y 87 LFT'
                      : 'Art. 162 LFT aplicable'}
                  </span>
                </div>

                {/* 3 Tarjetas: Aguinaldo, Vacaciones y Zona Salarial 2026 */}
                <div className="grid sm:grid-cols-3 gap-4">
                  {/* Aguinaldo */}
                  <div
                    className="p-3.5 rounded-xl border space-y-2"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--brackets)'
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold" style={{ color: 'var(--labels)' }}>
                        Aguinaldo Legal
                      </span>
                      <Briefcase className="h-3.5 w-3.5" style={{ color: 'var(--main-title)' }} />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="15"
                        value={diasAguinaldo}
                        onChange={(e) => setDiasAguinaldo(parseInt(e.target.value, 10) || 15)}
                        className="w-16 p-1.5 border rounded-md text-center font-bold text-sm tabular-nums"
                        style={{
                          backgroundColor: 'var(--section-light)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                      <span className="text-xs" style={{ color: 'var(--gray)' }}>
                        días/año
                      </span>
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--gray)' }}>
                      Mínimo Art. 87 LFT: 15 días
                    </p>
                  </div>

                  {/* Vacaciones */}
                  <div
                    className="p-3.5 rounded-xl border space-y-2"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--brackets)'
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold" style={{ color: 'var(--labels)' }}>
                        Días Vacaciones
                      </span>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: 'var(--teal-pill)',
                          color: 'var(--teal-dark)'
                        }}
                      >
                        Auto
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="12"
                        value={diasVacaciones}
                        onChange={(e) => setDiasVacaciones(parseInt(e.target.value, 10) || 12)}
                        className="w-16 p-1.5 border rounded-md text-center font-bold text-sm tabular-nums"
                        style={{
                          backgroundColor: 'var(--section-light)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                      <span className="text-xs" style={{ color: 'var(--gray)' }}>
                        días
                      </span>
                    </div>
                    <p className="text-[11px]" style={{ color: 'var(--gray)' }}>
                      Tabulador Art. 76 LFT (Año {aniosCompletos + 1})
                    </p>
                  </div>

                  {/* Zona Salarial Vigente */}
                  <div
                    className="p-3.5 rounded-xl border space-y-2"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--brackets)'
                    }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="block text-xs font-bold" style={{ color: 'var(--labels)' }}>
                        Zona Salarial {salariosMinimosVigentes.anio}
                      </span>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: salariosMinimosVigentes.actualizadoDesdeApi
                            ? 'var(--teal-pill)'
                            : 'var(--blue-bg)',
                          color: salariosMinimosVigentes.actualizadoDesdeApi
                            ? 'var(--teal-dark)'
                            : 'var(--blue-text)'
                        }}
                      >
                        {salariosMinimosVigentes.actualizadoDesdeApi ? 'Banxico SIE' : 'CONASAMI'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSalarioMinimo(salariosMinimosVigentes.general)}
                        className="px-2 py-1.5 rounded-md text-[11px] font-bold border transition-colors cursor-pointer tabular-nums"
                        style={{
                          backgroundColor:
                            salarioMinimo === salariosMinimosVigentes.general
                              ? 'var(--btn)'
                              : 'var(--section-light)',
                          color:
                            salarioMinimo === salariosMinimosVigentes.general
                              ? 'var(--btn-text)'
                              : 'var(--main-text)',
                          borderColor:
                            salarioMinimo === salariosMinimosVigentes.general
                              ? 'var(--btn)'
                              : 'var(--border-strong)'
                        }}
                      >
                        General ${salariosMinimosVigentes.general.toFixed(2)}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSalarioMinimo(salariosMinimosVigentes.zlfn)}
                        className="px-2 py-1.5 rounded-md text-[11px] font-bold border transition-colors cursor-pointer tabular-nums"
                        style={{
                          backgroundColor:
                            salarioMinimo === salariosMinimosVigentes.zlfn
                              ? 'var(--btn)'
                              : 'var(--section-light)',
                          color:
                            salarioMinimo === salariosMinimosVigentes.zlfn
                              ? 'var(--btn-text)'
                              : 'var(--main-text)',
                          borderColor:
                            salarioMinimo === salariosMinimosVigentes.zlfn
                              ? 'var(--btn)'
                              : 'var(--border-strong)'
                        }}
                      >
                        ZLFN ${salariosMinimosVigentes.zlfn.toFixed(2)}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px]" style={{ color: 'var(--gray)' }}>
                        SMG editable:
                      </span>
                      <div
                        className="flex items-center border rounded-md overflow-hidden w-24"
                        style={{
                          backgroundColor: 'var(--section-light)',
                          borderColor: 'var(--border-strong)'
                        }}
                      >
                        <span
                          className="px-1.5 py-0.5 text-[10px] font-bold border-r"
                          style={{ color: 'var(--gray)', borderColor: 'var(--brackets)' }}
                        >
                          $
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={salarioMinimo === 0 ? '' : salarioMinimo}
                          onChange={(e) =>
                            setSalarioMinimo(
                              parseFloat(e.target.value) || salariosMinimosVigentes.general
                            )
                          }
                          className="w-full px-1.5 py-0.5 text-xs font-bold outline-none tabular-nums"
                          style={{ backgroundColor: 'transparent', color: 'var(--main-text)' }}
                        />
                      </div>
                    </div>

                    <p className="text-[11px] tabular-nums" style={{ color: 'var(--gray)' }}>
                      Tope prima 2 SMG: ${formatMXN(results.topePrimaAntiguedad)}
                    </p>

                    {salariosMinimosVigentes.desactualizado && (
                      <p className="text-[10px] font-semibold" style={{ color: 'var(--amber-text)' }}>
                        ⚠ Verifica el SMG del año en curso o edítalo manualmente arriba.
                      </p>
                    )}
                  </div>
                </div>

                {/* Días trabajados no cobrados (Quincena en curso) */}
                <div
                  className="p-4 rounded-xl border flex flex-wrap sm:flex-nowrap items-center justify-between gap-4"
                  style={{
                    backgroundColor: 'var(--main-bg)',
                    borderColor: 'var(--brackets)'
                  }}
                >
                  <div>
                    <label
                      className="block text-xs font-bold"
                      style={{ color: 'var(--main-text)' }}
                    >
                      Días trabajados no cobrados (Quincena en curso — Arts. 82 y 99 LFT)
                    </label>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--gray)' }}>
                      Calculados automáticamente entre el último corte quincenal y tu fecha de baja. Puedes editarlo o poner 0.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min="0"
                      value={diasTrabajadosNoPagados}
                      onChange={(e) => setDiasTrabajadosNoPagados(parseFloat(e.target.value) || 0)}
                      className="w-20 p-2 border rounded-lg text-center font-bold text-sm tabular-nums"
                      style={{
                        backgroundColor: 'var(--section-light)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    />
                    <span className="text-xs font-medium" style={{ color: 'var(--gray)' }}>
                      días
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* PASO 3: Prestaciones Superiores e Integraciones al Salario */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center"
                    style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                  >
                    3
                  </span>
                  <h2 className="text-lg font-bold" style={{ color: 'var(--main-text)' }}>
                    Prestaciones Superiores e Integraciones al Salario (Art. 84 LFT)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setExtras([
                      ...extras,
                      { id: Date.now(), concepto: '', monto: 0, periodicidad: 'mensual' }
                    ])
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors hover:opacity-90 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--blue-bg)',
                    borderColor: 'var(--blue-border)',
                    color: 'var(--blue-text)'
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar concepto
                </button>
              </div>

              <div
                className="p-6 rounded-2xl border space-y-4"
                style={{
                  backgroundColor: 'var(--section-light)',
                  borderColor: 'var(--brackets)',
                  boxShadow: '0 1px 3px 0 var(--shadow)'
                }}
              >
                {extras.length > 0 ? (
                  <div className="space-y-3">
                    <div
                      className="hidden sm:grid sm:grid-cols-12 gap-3 text-[11px] font-bold uppercase tracking-wider pb-1 border-b"
                      style={{ color: 'var(--gray)', borderColor: 'var(--brackets)' }}
                    >
                      <span className="sm:col-span-5">Concepto / Prestación</span>
                      <span className="sm:col-span-3">Periodicidad</span>
                      <span className="sm:col-span-3">Monto Percibido</span>
                      <span className="sm:col-span-1 text-right">Acción</span>
                    </div>

                    {extras.map((extra) => (
                      <div
                        key={extra.id}
                        className="grid sm:grid-cols-12 gap-3 items-center py-1"
                      >
                        <div className="sm:col-span-5">
                          <input
                            type="text"
                            placeholder="Ej: Vales de despensa o Bono"
                            value={extra.concepto}
                            onChange={(e) =>
                              setExtras(
                                extras.map((ex) =>
                                  ex.id === extra.id ? { ...ex, concepto: e.target.value } : ex
                                )
                              )
                            }
                            className="w-full p-2.5 border rounded-lg text-sm font-medium"
                            style={{
                              backgroundColor: 'var(--main-bg)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--main-text)'
                            }}
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <select
                            value={extra.periodicidad}
                            onChange={(e) =>
                              setExtras(
                                extras.map((ex) =>
                                  ex.id === extra.id
                                    ? { ...ex, periodicidad: e.target.value }
                                    : ex
                                )
                              )
                            }
                            className="w-full p-2.5 border rounded-lg text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--main-bg)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--main-text)'
                            }}
                          >
                            <option value="mensual">Mensual (÷ 30)</option>
                            <option value="quincenal">Quincenal (÷ 15)</option>
                            <option value="semanal">Semanal (÷ 7)</option>
                            <option value="diario">Diario</option>
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <div
                            className="flex items-center border rounded-lg overflow-hidden"
                            style={{
                              backgroundColor: 'var(--main-bg)',
                              borderColor: 'var(--border-strong)'
                            }}
                          >
                            <span
                              className="px-2.5 py-2 text-xs font-bold border-r"
                              style={{ color: 'var(--gray)', borderColor: 'var(--brackets)' }}
                            >
                              $
                            </span>
                            <input
                              type="number"
                              placeholder="0.00"
                              value={extra.monto === 0 ? '' : extra.monto}
                              onChange={(e) =>
                                setExtras(
                                  extras.map((ex) =>
                                    ex.id === extra.id
                                      ? { ...ex, monto: Number(e.target.value) || 0 }
                                      : ex
                                  )
                                )
                              }
                              className="w-full p-2 text-sm font-bold outline-none tabular-nums"
                              style={{ backgroundColor: 'transparent', color: 'var(--main-text)' }}
                            />
                          </div>
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setExtras(extras.filter((ex) => ex.id !== extra.id))}
                            className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                            title="Eliminar concepto"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--gray)' }}>
                    El Salario Diario Integrado (SDI) ya suma en automático tus cuotas diarias de aguinaldo y prima vacacional. Si además percibes vales de despensa, bonos periódicos o comisiones ordinarias, agrégalos aquí.
                  </p>
                )}

                <div
                  className="p-3.5 rounded-xl border flex items-center justify-between"
                  style={{
                    backgroundColor: 'var(--teal-bg)',
                    borderColor: 'var(--teal-border)'
                  }}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--teal-dark)' }}>
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span className="tabular-nums">
                      + ${formatMXN(results.totalExtrasDiarios)} MXN diarios se integran al salario
                      conforme al Art. 84 LFT
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* PASO 4 (Modo Profesional): Datos del Expediente para PDF */}
            {isProMode && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center"
                      style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                    >
                      4
                    </span>
                    <h2 className="text-lg font-bold" style={{ color: 'var(--main-text)' }}>
                      Datos del Expediente (Encabezado y Firmas en PDF)
                    </h2>
                  </div>
                  <span
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full border"
                    style={{
                      backgroundColor: 'var(--blue-bg)',
                      borderColor: 'var(--blue-border)',
                      color: 'var(--blue-text)'
                    }}
                  >
                    Modo Profesional
                  </span>
                </div>

                <div
                  className="p-6 rounded-2xl border space-y-4"
                  style={{
                    backgroundColor: 'var(--section-light)',
                    borderColor: 'var(--brackets)',
                    boxShadow: '0 1px 3px 0 var(--shadow)'
                  }}
                >
                  <p className="text-xs" style={{ color: 'var(--gray)' }}>
                    Campos opcionales. Si los llenas, se incluirán en el encabezado formal y el bloque de firmas al exportar tu propuesta en PDF.
                  </p>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--labels)' }}>
                        Nombre del Trabajador
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Juan Pérez López"
                        value={expediente.trabajador}
                        onChange={(e) => setExpediente({ ...expediente, trabajador: e.target.value })}
                        className="w-full p-2.5 border rounded-lg text-sm font-medium"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--labels)' }}>
                        Empresa / Patrón
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Comercializadora del Norte S.A. de C.V."
                        value={expediente.empresa}
                        onChange={(e) => setExpediente({ ...expediente, empresa: e.target.value })}
                        className="w-full p-2.5 border rounded-lg text-sm font-medium"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--labels)' }}>
                        Puesto / Categoría
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Analista Administrativo"
                        value={expediente.puesto}
                        onChange={(e) => setExpediente({ ...expediente, puesto: e.target.value })}
                        className="w-full p-2.5 border rounded-lg text-sm font-medium"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--labels)' }}>
                        Folio / Expediente o Referencia
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: EXP-2026-041 / Conciliación CFCRL"
                        value={expediente.folio}
                        onChange={(e) => setExpediente({ ...expediente, folio: e.target.value })}
                        className="w-full p-2.5 border rounded-lg text-sm font-medium"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* RIGHT COLUMN: RECIBO DESGLOSADO LFT (5 cols on lg, Sticky) */}
          <div
            id="resumen-calculo"
            ref={summaryRef}
            className="lg:col-span-5 lg:sticky lg:top-20 space-y-4 scroll-mt-24"
          >
            {/* Pill superior de valores vigentes */}
            <div
              className="px-4 py-2 rounded-full border text-xs font-semibold flex items-center justify-center gap-2 text-center tabular-nums"
              style={{
                backgroundColor: 'var(--blue-bg)',
                borderColor: 'var(--blue-border)',
                color: 'var(--blue-text)'
              }}
            >
              <Scale className="h-3.5 w-3.5 shrink-0" />
              <span>
                {salariosMinimosVigentes.anio}: SMG ${salariosMinimosVigentes.general.toFixed(2)} |
                ZLFN ${salariosMinimosVigentes.zlfn.toFixed(2)} | UMA ${umaDiaria.toFixed(2)}
              </span>
            </div>

            {/* Tarjeta Principal de Recibo */}
            <div
              className="p-6 rounded-2xl border space-y-6"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--border-strong)',
                boxShadow: '0 4px 12px -2px var(--shadow)'
              }}
            >
              {/* Encabezado del recibo */}
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className="block text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--gray)' }}
                  >
                    {activeTab === 'finiquito'
                      ? 'FINIQUITO ESTIMADO LFT'
                      : 'LIQUIDACIÓN ESTIMADA LFT'}
                  </span>
                  <h3 className="text-xl font-extrabold" style={{ color: 'var(--main-text)' }}>
                    Resumen de {activeTab === 'finiquito' ? 'Finiquito' : 'Liquidación'}
                  </h3>
                </div>
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-full border tabular-nums"
                  style={{
                    backgroundColor: 'var(--main-bg)',
                    borderColor: 'var(--brackets)',
                    color: 'var(--labels)'
                  }}
                >
                  {results.añosAntiguedad.toFixed(2)} años
                </span>
              </div>

              {/* 2 Cajas Comparativas: Salario Diario Base vs SDI Integrado */}
              <div className="grid grid-cols-2 gap-3">
                <div
                  className="p-3.5 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--main-bg)',
                    borderColor: 'var(--brackets)'
                  }}
                >
                  <span className="block text-[11px] font-semibold" style={{ color: 'var(--gray)' }}>
                    Salario Diario Base
                  </span>
                  <span
                    className="block text-lg font-extrabold mt-0.5 tabular-nums"
                    style={{ color: 'var(--main-text)' }}
                  >
                    ${formatMXN(salarioDiario)}
                  </span>
                  <span className="block text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--gray)' }}>
                    {results.totalExtrasDiarios > 0
                      ? `Con extras: $${formatMXN(results.salarioDiarioConExtras)}/día`
                      : `Mensual: $${formatMXN(salarioDiario * 30)}`}
                  </span>
                </div>

                <div
                  className="p-3.5 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--blue-bg)',
                    borderColor: 'var(--blue-border)'
                  }}
                >
                  <span
                    className="block text-[11px] font-semibold"
                    style={{ color: 'var(--blue-text)' }}
                  >
                    SDI Integrado (Art. 84)
                  </span>
                  <span
                    className="block text-lg font-extrabold mt-0.5 tabular-nums"
                    style={{ color: 'var(--blue-text)' }}
                  >
                    ${formatMXN(results.salarioDiarioIntegrado)}
                  </span>
                  <span
                    className="block text-[11px] mt-0.5 tabular-nums"
                    style={{ color: 'var(--labels)' }}
                  >
                    +Aguinaldo +Prima Vac. {results.totalExtrasDiarios > 0 ? '+Extras' : ''}
                  </span>
                </div>
              </div>

              {/* Barra de Composición de Liquidación */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span style={{ color: 'var(--labels)' }}>Composición del Cálculo</span>
                  <span className="tabular-nums" style={{ color: 'var(--main-text)' }}>
                    100% Total
                  </span>
                </div>
                <div
                  className="h-2.5 w-full rounded-full overflow-hidden flex"
                  style={{ backgroundColor: 'var(--main-bg-90)' }}
                >
                  <div
                    style={{
                      width: `${pctFiniquito}%`,
                      backgroundColor: '#0D9488'
                    }}
                    title={`Finiquito: ${pctFiniquito}%`}
                  />
                  <div
                    style={{
                      width: `${pctPrima}%`,
                      backgroundColor: '#1E3A8A'
                    }}
                    title={`Prima de Antigüedad: ${pctPrima}%`}
                  />
                  <div
                    style={{
                      width: `${pctIndemnizacion}%`,
                      backgroundColor: '#3B82F6'
                    }}
                    title={`Indemnización: ${pctIndemnizacion}%`}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-[11px] font-medium tabular-nums" style={{ color: 'var(--labels)' }}>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#0D9488]"></span>
                    Finiquito: {pctFiniquito}%
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#1E3A8A]"></span>
                    Prima Ant.: {pctPrima}%
                  </span>
                  {activeTab === 'indemnizacion' && (
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#3B82F6]"></span>
                      Indemniz.: {pctIndemnizacion}%
                    </span>
                  )}
                </div>
              </div>

              {/* Desglose 1: Prestaciones Devengadas (Finiquito) */}
              <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: 'var(--brackets)' }}>
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                  <span style={{ color: 'var(--main-title)' }}>
                    Prestaciones Devengadas (Finiquito)
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--gray)' }}>
                    Subtotal: ${formatMXN(results.subtotalDevengado)}
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center">
                    <span style={{ color: 'var(--labels)' }}>
                      Aguinaldo proporcional ({diasTrabajadosAnio} días)
                    </span>
                    <span className="font-bold tabular-nums" style={{ color: 'var(--main-text)' }}>
                      ${formatMXN(results.aguinaldo)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span style={{ color: 'var(--labels)' }}>
                      Vacaciones proporcionales ({diasVacaciones} días)
                    </span>
                    <span className="font-bold tabular-nums" style={{ color: 'var(--main-text)' }}>
                      ${formatMXN(results.vacaciones)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span style={{ color: 'var(--labels)' }}>Prima vacacional legal (25%)</span>
                    <span className="font-bold tabular-nums" style={{ color: 'var(--main-text)' }}>
                      ${formatMXN(results.primaVacacional)}
                    </span>
                  </div>

                  {diasTrabajadosNoPagados > 0 && (
                    <div className="flex justify-between items-center">
                      <span style={{ color: 'var(--labels)' }}>
                        Días trabajados no pagados ({diasTrabajadosNoPagados} días)
                      </span>
                      <span
                        className="font-bold tabular-nums"
                        style={{ color: 'var(--main-text)' }}
                      >
                        ${formatMXN(results.diasNoPagados)}
                      </span>
                    </div>
                  )}

                  {activeTab === 'finiquito' && (
                    <div className="flex justify-between items-center pt-1">
                      <span style={{ color: 'var(--labels)' }}>
                        Prima de antigüedad{' '}
                        {results.aplicaPrimaEnFiniquito ? '(≥ 15 años)' : '(< 15 años no aplica)'}
                      </span>
                      <span
                        className="font-bold tabular-nums"
                        style={{ color: 'var(--main-text)' }}
                      >
                        ${formatMXN(results.primaAntiguedadFiniquito)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Desglose 2: Indemnizaciones (Solo en pestaña Indemnización) */}
              {activeTab === 'indemnizacion' && (
                <div
                  className="space-y-2.5 pt-3 border-t"
                  style={{ borderColor: 'var(--brackets)' }}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                    <span style={{ color: 'var(--main-title)' }}>
                      {tipoAccion === 'despido_ordinario'
                        ? 'Indemnizaciones Art. 48 LFT'
                        : 'Indemnizaciones Art. 50 LFT'}
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--gray)' }}>
                      Subtotal: ${formatMXN(subtotalIndemnizaciones)}
                    </span>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="block" style={{ color: 'var(--labels)' }}>
                          Prima de antigüedad (Art. 162)
                        </span>
                        <span
                          className="block text-[11px] tabular-nums"
                          style={{ color: 'var(--gray)' }}
                        >
                          Base topada: ${formatMXN(results.salarioBasePrimaAntiguedad)} × 12d ×{' '}
                          {results.añosAntiguedad.toFixed(2)}a
                        </span>
                      </div>
                      <span
                        className="font-bold tabular-nums"
                        style={{ color: 'var(--main-text)' }}
                      >
                        ${formatMXN(results.primaAntiguedad)}
                      </span>
                    </div>

                    <div className="flex justify-between items-start">
                      <div>
                        <span className="block" style={{ color: 'var(--labels)' }}>
                          Indemnización Constitucional
                        </span>
                        <span
                          className="block text-[11px] tabular-nums"
                          style={{ color: 'var(--gray)' }}
                        >
                          90 días de SDI (${formatMXN(results.salarioDiarioIntegrado)}/día)
                        </span>
                      </div>
                      <span
                        className="font-bold tabular-nums"
                        style={{ color: 'var(--main-text)' }}
                      >
                        ${formatMXN(results.indemnizacion90)}
                      </span>
                    </div>

                    {tipoAccion === 'despido_ordinario' ? (
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="block" style={{ color: 'var(--labels)' }}>
                            Parámetro Conciliación (45 días)
                          </span>
                          <span
                            className="block text-[11px] tabular-nums"
                            style={{ color: 'var(--gray)' }}
                          >
                            45 días de SDI (${formatMXN(results.salarioDiarioIntegrado)}/día)
                          </span>
                        </div>
                        <span
                          className="font-semibold tabular-nums"
                          style={{ color: 'var(--gray)' }}
                        >
                          ${formatMXN(results.indemnizacion45)}
                        </span>
                      </div>
                    ) : (
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="block" style={{ color: 'var(--labels)' }}>
                            Indemnización 20 días por año
                          </span>
                          <span
                            className="block text-[11px] tabular-nums"
                            style={{ color: 'var(--gray)' }}
                          >
                            Art. 50 fracc. II (20d × {results.añosAntiguedad.toFixed(2)}a × SDI)
                          </span>
                        </div>
                        <span
                          className="font-bold tabular-nums"
                          style={{ color: 'var(--main-text)' }}
                        >
                          ${formatMXN(results.indemnizacion20DiasPorAnio)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* GRAN TOTAL BANNER: Bruto, ISR Estimado y Neto (Emerald Teal Box) */}
              <div
                className="p-5 rounded-2xl border space-y-3"
                style={{
                  backgroundColor: 'var(--teal-bg)',
                  borderColor: 'var(--teal-border)'
                }}
              >
                <div className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold" style={{ color: 'var(--labels)' }}>
                      Total Bruto (antes de impuestos):
                    </span>
                    <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                      ${formatMXN(totalReferencia)} MXN
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold" style={{ color: 'var(--labels)' }}>
                      (-) ISR estimado a retener (Arts. 93 y 96 LISR):
                    </span>
                    <span className="font-bold text-red-600 dark:text-red-400">
                      -${formatMXN(isrActivo.totalIsr)} MXN
                    </span>
                  </div>
                </div>

                <div className="pt-2.5 border-t space-y-1" style={{ borderColor: 'var(--teal-border)' }}>
                  <div className="flex items-center justify-between">
                    <span
                      className="text-xs font-extrabold uppercase tracking-wider"
                      style={{ color: 'var(--teal-dark)' }}
                    >
                      Gran Total Neto Estimado
                    </span>
                    <span
                      className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: '#0D9488',
                        color: '#FFFFFF'
                      }}
                    >
                      LFT + LISR 2026
                    </span>
                  </div>

                  <div
                    className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums"
                    style={{ color: 'var(--teal-dark)' }}
                  >
                    ${formatMXN(isrActivo.totalNeto)}{' '}
                    <span className="text-base font-bold">MXN</span>
                  </div>
                </div>

                {activeTab === 'indemnizacion' && tipoAccion === 'despido_ordinario' && (
                  <div
                    className="pt-2.5 border-t space-y-1 text-xs tabular-nums"
                    style={{
                      borderColor: 'var(--teal-border)',
                      color: 'var(--main-text)'
                    }}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>Conciliación 45 días (Neto est.):</span>
                      <span>${formatMXN(results.isr.conciliacion45.totalNeto)} MXN</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--labels)' }}>
                      <span>Bruto 45 días: ${formatMXN(results.totalConciliacion45)}</span>
                      <span>ISR est.: -${formatMXN(results.isr.conciliacion45.totalIsr)}</span>
                    </div>
                  </div>
                )}

                <p className="text-[11px]" style={{ color: 'var(--labels)' }}>
                  Retención estimada con Tarifa Mensual Art. 96 (Anexo 8 RMF 2026) y exenciones en
                  UMA (${umaDiaria.toFixed(2)}).
                </p>
              </div>

              {/* Desglose Fiscal de ISR y Exenciones en UMAs (abierto en Modo Profesional, acordeón en Trabajador) */}
              <div
                className="rounded-xl border overflow-hidden"
                style={{
                  backgroundColor: 'var(--main-bg)',
                  borderColor: 'var(--brackets)'
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowIsrDetails(!showIsrDetails)}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold cursor-pointer"
                  style={{ color: 'var(--main-text)' }}
                >
                  <span className="flex items-center gap-2">
                    <Receipt className="h-4 w-4" style={{ color: 'var(--main-title)' }} />
                    <span>Desglose Fiscal: ISR y Exenciones en UMAs (Art. 93 y 96)</span>
                  </span>
                  {showIsrDetails ? (
                    <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--gray)' }} />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--gray)' }} />
                  )}
                </button>

                {showIsrDetails && (
                  <div
                    className="px-4 pb-4 pt-2 border-t space-y-3 text-xs tabular-nums"
                    style={{ borderColor: 'var(--brackets)' }}
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr
                            className="text-[10px] uppercase tracking-wider border-b"
                            style={{ color: 'var(--gray)', borderColor: 'var(--brackets)' }}
                          >
                            <th className="py-1.5 pr-2">Concepto</th>
                            <th className="py-1.5 px-2 text-right">Exento (UMA)</th>
                            <th className="py-1.5 pl-2 text-right">Gravado</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y" style={{ borderColor: 'var(--brackets)' }}>
                          <tr>
                            <td className="py-1.5 pr-2" style={{ color: 'var(--labels)' }}>
                              Aguinaldo (30 UMAs)
                            </td>
                            <td className="py-1.5 px-2 text-right font-semibold" style={{ color: 'var(--teal-dark)' }}>
                              ${formatMXN(isrActivo.conceptos.aguinaldo.exento)}
                            </td>
                            <td className="py-1.5 pl-2 text-right font-semibold" style={{ color: 'var(--main-text)' }}>
                              ${formatMXN(isrActivo.conceptos.aguinaldo.gravado)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-1.5 pr-2" style={{ color: 'var(--labels)' }}>
                              Prima Vac. (15 UMAs)
                            </td>
                            <td className="py-1.5 px-2 text-right font-semibold" style={{ color: 'var(--teal-dark)' }}>
                              ${formatMXN(isrActivo.conceptos.primaVacacional.exento)}
                            </td>
                            <td className="py-1.5 pl-2 text-right font-semibold" style={{ color: 'var(--main-text)' }}>
                              ${formatMXN(isrActivo.conceptos.primaVacacional.gravado)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-1.5 pr-2" style={{ color: 'var(--labels)' }}>
                              Vacaciones + Días lab.
                            </td>
                            <td className="py-1.5 px-2 text-right" style={{ color: 'var(--gray)' }}>
                              $0.00
                            </td>
                            <td className="py-1.5 pl-2 text-right font-semibold" style={{ color: 'var(--main-text)' }}>
                              ${formatMXN(
                                isrActivo.conceptos.vacaciones.gravado +
                                  isrActivo.conceptos.diasNoPagados.gravado
                              )}
                            </td>
                          </tr>
                          {isrActivo.totalSeparacionBruto > 0 && (
                            <tr>
                              <td className="py-1.5 pr-2" style={{ color: 'var(--labels)' }}>
                                Indemniz. + Prima Ant. ({isrActivo.aniosExencion}a × 90 UMAs)
                              </td>
                              <td className="py-1.5 px-2 text-right font-semibold" style={{ color: 'var(--teal-dark)' }}>
                                ${formatMXN(isrActivo.exentoSeparacion)}
                              </td>
                              <td className="py-1.5 pl-2 text-right font-semibold" style={{ color: 'var(--main-text)' }}>
                                ${formatMXN(isrActivo.gravadoSeparacion)}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div
                      className="p-3 rounded-lg border space-y-1.5 text-[11px]"
                      style={{
                        backgroundColor: 'var(--section-light)',
                        borderColor: 'var(--brackets)'
                      }}
                    >
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Total Exento (Art. 93 LISR):</span>
                        <span className="font-bold" style={{ color: 'var(--teal-dark)' }}>
                          ${formatMXN(isrActivo.totalExento)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span style={{ color: 'var(--labels)' }}>Total Base Gravada:</span>
                        <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                          ${formatMXN(isrActivo.totalGravado)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 border-t" style={{ borderColor: 'var(--brackets)' }}>
                        <span style={{ color: 'var(--labels)' }}>ISR Ordinario (Art. 96 LISR):</span>
                        <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                          ${formatMXN(isrActivo.isrOrdinario)}
                        </span>
                      </div>
                      {isrActivo.subsidioAplicado > 0 && (
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--teal-dark)' }}>
                            Subsidio para el Empleo 2026 acreditado:
                          </span>
                          <span className="font-bold" style={{ color: 'var(--teal-dark)' }}>
                            -${formatMXN(isrActivo.subsidioAplicado)}
                          </span>
                        </div>
                      )}
                      {isrActivo.esSalarioMinimoPuro && (
                        <p className="text-[10px]" style={{ color: 'var(--teal-dark)' }}>
                          * Salario mínimo general exento de retención ordinaria (Art. 96 párrafo 1° LISR).
                        </p>
                      )}
                      {isrActivo.totalSeparacionBruto > 0 && (
                        <>
                          <div className="flex justify-between">
                            <span style={{ color: 'var(--labels)' }}>
                              ISR Separación (
                              {isrActivo.metodoSeparacion === 'tasa_usmo_art96_p6'
                                ? `Tasa USMO ${isrActivo.tasaEfectivaPorcentaje.toFixed(2)}%`
                                : 'Tarifa Art. 96'}
                              ):
                            </span>
                            <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                              ${formatMXN(isrActivo.isrSeparacion)}
                            </span>
                          </div>
                          {isrActivo.metodoSeparacion === 'tasa_usmo_art96_p6' && (
                            <p className="text-[10px]" style={{ color: 'var(--gray)' }}>
                              USMO (SD × 30): ${formatMXN(isrActivo.usmo)} → ISR USMO: $
                              {formatMXN(isrActivo.isrUsmo)} (Art. 96 párrafo 6° y Art. 95 LISR).
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Alerta Ámbar en el Recibo para Rescisión */}
              {activeTab === 'indemnizacion' && tipoAccion === 'rescision_patron' && (
                <div
                  className="p-3.5 rounded-xl border flex items-start gap-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--amber-bg)',
                    borderColor: 'var(--amber-border)',
                    color: 'var(--amber-text)'
                  }}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Aviso procesal:</strong> La rescisión por Art. 51 LFT requiere acreditar
                    la falta grave del patrón y solicitar conciliación/demanda dentro de los{' '}
                    <strong>30 días naturales</strong> siguientes (Art. 52 LFT).
                  </span>
                </div>
              )}

              {/* Botones de Acción */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleDescargarPdf}
                  disabled={generandoPdf}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3.5 font-bold rounded-xl transition-colors hover:opacity-95 cursor-pointer text-sm disabled:opacity-60"
                  style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                >
                  <FileDown className="h-4 w-4" />
                  {generandoPdf ? 'Generando Propuesta PDF...' : 'Descargar Propuesta en PDF'}
                </button>

                {/* Fila de Compartición Rápida (WhatsApp / Telegram / Copiar) */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={isTelegram ? handleCompartirTelegram : handleCompartirWhatsApp}
                    className="flex items-center justify-center gap-1.5 px-3 py-3 font-bold rounded-xl transition-colors hover:opacity-95 cursor-pointer text-xs text-white"
                    style={{ backgroundColor: '#0D9488' }}
                  >
                    {isTelegram ? (
                      <>
                        <Send className="h-4 w-4 shrink-0" />
                        <span>Enviar por Telegram</span>
                      </>
                    ) : (
                      <>
                        <MessageCircle className="h-4 w-4 shrink-0" />
                        <span>WhatsApp</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCompartirResumen}
                    className="flex items-center justify-center gap-1.5 px-3 py-3 font-bold rounded-xl border transition-colors hover:opacity-90 cursor-pointer text-xs"
                    style={{
                      backgroundColor: 'var(--blue-bg)',
                      borderColor: 'var(--blue-border)',
                      color: 'var(--blue-text)'
                    }}
                  >
                    {typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? (
                      <>
                        <Share2 className="h-4 w-4 shrink-0" />
                        <span>Compartir</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 shrink-0" />
                        <span>Copiar resumen</span>
                      </>
                    )}
                  </button>
                </div>

                {shareFeedback && (
                  <div
                    className="px-3 py-2 rounded-lg text-center text-xs font-bold border"
                    style={{
                      backgroundColor: 'var(--teal-bg)',
                      borderColor: 'var(--teal-border)',
                      color: 'var(--teal-dark)'
                    }}
                  >
                    {shareFeedback}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowComparison(true)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 font-bold rounded-xl border transition-colors hover:opacity-90 cursor-pointer text-xs"
                    style={{
                      backgroundColor: 'var(--section-light)',
                      borderColor: 'var(--blue-border)',
                      color: 'var(--blue-text)'
                    }}
                  >
                    <Columns3 className="h-3.5 w-3.5 shrink-0" />
                    <span>Comparar 4</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCasesDrawer(true)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 font-bold rounded-xl border transition-colors hover:opacity-90 cursor-pointer text-xs"
                    style={{
                      backgroundColor: 'var(--section-light)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--main-text)'
                    }}
                  >
                    <Save className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--main-title)' }} />
                    <span>Guardar ({casosGuardados.length})</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={descargarReporte}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 font-bold rounded-xl border transition-colors hover:opacity-90 cursor-pointer text-xs"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--main-text)'
                    }}
                  >
                    <Download className="h-3.5 w-3.5" style={{ color: 'var(--main-title)' }} />
                    <span>Descargar .TXT</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDetails(!showDetails)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 font-bold rounded-xl border transition-colors hover:opacity-90 cursor-pointer text-xs"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--main-text)'
                    }}
                  >
                    <Calculator className="h-3.5 w-3.5" style={{ color: 'var(--main-title)' }} />
                    <span>{showDetails ? 'Ocultar fórmulas' : 'Ver fórmulas'}</span>
                  </button>
                </div>
              </div>

              {/* Desglose Matemático Expandible */}
              {showDetails && (
                <div
                  className="p-4 rounded-xl border space-y-3 text-xs tabular-nums"
                  style={{
                    backgroundColor: 'var(--main-bg)',
                    borderColor: 'var(--brackets)'
                  }}
                >
                  <h4 className="font-bold text-sm" style={{ color: 'var(--main-text)' }}>
                    Desglose Matemático de Fórmulas LFT
                  </h4>

                  <div
                    className="p-3 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--section-light)',
                      borderColor: 'var(--brackets)'
                    }}
                  >
                    <strong style={{ color: 'var(--main-title)' }}>
                      Salario Diario Integrado (Arts. 84 y 89 LFT):
                    </strong>
                    <p className="mt-1" style={{ color: 'var(--labels)' }}>
                      ${formatMXN(salarioDiario)} (SD) + ${formatMXN(results.cuotaDiariaAguinaldo)}{' '}
                      (aguinaldo diario) + ${formatMXN(results.cuotaDiariaPrimaVacacional)} (prima
                      vac. diaria)
                      {results.totalExtrasDiarios > 0
                        ? ` + $${formatMXN(results.totalExtrasDiarios)} (extras)`
                        : ''}{' '}
                      = <strong>${formatMXN(results.salarioDiarioIntegrado)}</strong>
                    </p>
                  </div>

                  <div
                    className="p-3 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--section-light)',
                      borderColor: 'var(--brackets)'
                    }}
                  >
                    <strong style={{ color: 'var(--main-title)' }}>
                      Aguinaldo Proporcional (Art. 87 LFT):
                    </strong>
                    <p className="mt-1" style={{ color: 'var(--labels)' }}>
                      ({diasAguinaldo} ÷ 365) × {diasTrabajadosAnio} días × $
                      {formatMXN(results.salarioDiarioConExtras)} = $
                      {formatMXN(results.aguinaldo)}
                    </p>
                  </div>

                  <div
                    className="p-3 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--section-light)',
                      borderColor: 'var(--brackets)'
                    }}
                  >
                    <strong style={{ color: 'var(--main-title)' }}>
                      Vacaciones y Prima Vacacional (Arts. 76, 79 y 80 LFT):
                    </strong>
                    <p className="mt-1" style={{ color: 'var(--labels)' }}>
                      Vacaciones: ({diasVacaciones} ÷ 365) × {diasVacacionesTrabajados} días × $
                      {formatMXN(results.salarioDiarioConExtras)} = $
                      {formatMXN(results.vacaciones)}
                    </p>
                    <p style={{ color: 'var(--labels)' }}>
                      Prima Vacacional (25%): ${formatMXN(results.vacaciones)} × 0.25 = $
                      {formatMXN(results.primaVacacional)}
                    </p>
                  </div>

                  <div
                    className="p-3 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--section-light)',
                      borderColor: 'var(--brackets)'
                    }}
                  >
                    <strong style={{ color: 'var(--main-title)' }}>
                      Prima de Antigüedad (Arts. 162, 485 y 486 LFT):
                    </strong>
                    <p className="mt-1" style={{ color: 'var(--labels)' }}>
                      (12 ÷ 365) × {diasTrabajados} días × $
                      {formatMXN(results.salarioBasePrimaAntiguedad)} (tope 2 SM) = $
                      {formatMXN(
                        activeTab === 'finiquito'
                          ? results.primaAntiguedadFiniquito
                          : results.primaAntiguedad
                      )}
                    </p>
                  </div>

                  {activeTab === 'indemnizacion' && (
                    <div
                      className="p-3 rounded-lg border space-y-1"
                      style={{
                        backgroundColor: 'var(--section-light)',
                        borderColor: 'var(--brackets)'
                      }}
                    >
                      <strong style={{ color: 'var(--main-title)' }}>
                        Indemnizaciones (Arts. 48 y 50 LFT):
                      </strong>
                      <p style={{ color: 'var(--labels)' }}>
                        90 días Constitucionales: 90 × ${formatMXN(results.salarioDiarioIntegrado)}{' '}
                        = ${formatMXN(results.indemnizacion90)}
                      </p>
                      {tipoAccion === 'despido_ordinario' ? (
                        <p style={{ color: 'var(--labels)' }}>
                          45 días Conciliación: 45 × ${formatMXN(results.salarioDiarioIntegrado)} =
                          ${formatMXN(results.indemnizacion45)}
                        </p>
                      ) : (
                        <p style={{ color: 'var(--labels)' }}>
                          20 días por año: (20 ÷ 365) × {diasTrabajados} días × $
                          {formatMXN(results.salarioDiarioIntegrado)} = $
                          {formatMXN(results.indemnizacion20DiasPorAnio)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Barra Flotante Móvil de Resumen en Tiempo Real (< lg) */}
      {!isSummaryVisible && (
        <div
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t px-4 py-3 backdrop-blur-md"
          style={{
            backgroundColor: 'var(--section-light)',
            borderColor: 'var(--border-strong)',
            boxShadow: '0 -6px 20px -4px var(--shadow)',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))'
          }}
        >
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span
                className="block text-[10px] font-bold uppercase tracking-wider truncate"
                style={{ color: 'var(--gray)' }}
              >
                {activeTab === 'finiquito' ? 'Neto Finiquito Est.' : 'Neto Liquidación Est.'}
              </span>
              <span
                className="block text-xl font-extrabold tracking-tight tabular-nums truncate"
                style={{ color: 'var(--teal-dark)' }}
              >
                ${formatMXN(isrActivo.totalNeto)}{' '}
                <span className="text-xs font-bold">MXN</span>
              </span>
              <span
                className="block text-[10px] tabular-nums truncate"
                style={{ color: 'var(--labels)' }}
              >
                Bruto: ${formatMXN(totalReferencia)} • ISR: -${formatMXN(isrActivo.totalIsr)}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={isTelegram ? handleCompartirTelegram : handleCompartirWhatsApp}
                className="p-2.5 rounded-xl text-white transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: '#0D9488' }}
                title={isTelegram ? 'Compartir en Telegram' : 'Compartir por WhatsApp'}
                aria-label={isTelegram ? 'Compartir en Telegram' : 'Compartir por WhatsApp'}
              >
                {isTelegram ? <Send className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={scrollToSummary}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
              >
                <span>Ver desglose</span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal de Comparativa Lado a Lado */}
      <ScenarioComparisonModal
        isOpen={showComparison}
        onClose={() => setShowComparison(false)}
        results={results}
        activeTab={activeTab}
        tipoAccion={tipoAccion}
        onSelectScenario={(tab, accion) => {
          setActiveTab(tab);
          if (tab === 'indemnizacion') {
            setTipoAccion(accion);
          }
        }}
      />

      {/* Panel Lateral de Casos y Expedientes Guardados */}
      <SavedCasesDrawer
        isOpen={showCasesDrawer}
        onClose={() => setShowCasesDrawer(false)}
        casos={casosGuardados}
        casoActivoId={casoActivoId}
        suggestedName={suggestedCaseName}
        onSaveCase={handleSaveCase}
        onLoadCase={handleLoadCase}
        onDuplicateCase={handleDuplicateCase}
        onDeleteCase={handleDeleteCase}
      />
    </div>
  );
};

export default UnifiedCalculator;
