import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Gift,
  Scale,
  User,
  Briefcase,
  FolderOpen,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Info,
  ChevronDown,
  ChevronUp,
  FileDown,
  Download,
  Copy,
  MessageCircle,
  Send,
  ShieldCheck,
  Receipt,
  SlidersHorizontal
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { convertirASalarioDiario } from '../core/calculos';
import { calcularAguinaldoCompleto, UMAS_EXENTAS_AGUINALDO } from '../core/aguinaldo';
import { generarReporteAguinaldoTxt } from '../core/reporteAguinaldoTxt';
import { descargarReporteAguinaldoPdf } from '../core/reporteAguinaldoPdf';
import {
  listarCasosAguinaldo,
  guardarCasoAguinaldo,
  duplicarCasoAguinaldo,
  eliminarCasoAguinaldo
} from '../services/historialService';
import {
  buildAguinaldoShareText,
  copyTextToClipboard,
  openWhatsAppShare
} from '../utils/shareSummary';
import { getTelegramWebApp, shareViaTelegram } from '../utils/telegram';
import ThemeButton from './ThemeButton';
import SavedCasesDrawer from './SavedCasesDrawer';

const formatMXN = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

const PRESETS_DIAS_AGUINALDO = [
  { dias: 15, label: '15 días (Ley)' },
  { dias: 20, label: '20 días' },
  { dias: 30, label: '30 días' },
  { dias: 40, label: '40 días (Gob.)' }
];

const PERIODICIDADES = [
  { id: 'mensual', label: 'Mensual' },
  { id: 'quincenal', label: 'Quincenal' },
  { id: 'semanal', label: 'Semanal' },
  { id: 'diario', label: 'Diario' }
];

const AguinaldoCalculator = () => {
  const {
    setCurrentStep,
    startWithScenario,
    salariosMinimosVigentes,
    modoApp,
    setModoApp,
    updateSharedData
  } = useStore();

  const isProMode = modoApp === 'profesional';
  const anioDefault = salariosMinimosVigentes.anio || 2026;

  // Entradas salariales
  const [tipoSalario, setTipoSalario] = useState('fijo'); // 'fijo' | 'variable'
  const [montoSalarioInput, setMontoSalarioInput] = useState(15000);
  const [periodicidadSalario, setPeriodicidadSalario] = useState('mensual');
  const [montoUltimos30Dias, setMontoUltimos30Dias] = useState(15000);

  // Parámetros laborales
  const [diasAguinaldo, setDiasAguinaldo] = useState(15);
  const [anio, setAnio] = useState(anioDefault);
  const umaDiaria =
    salariosMinimosVigentes.uma?.historico?.[anio] ||
    salariosMinimosVigentes.uma?.diario ||
    117.31;
  const [trabajoAnioCompleto, setTrabajoAnioCompleto] = useState(true);
  const [fechaIngreso, setFechaIngreso] = useState(`${anioDefault}-07-01`);
  const [fechaCorte, setFechaCorte] = useState(`${anioDefault}-12-31`);

  // Incidencias y ajustes fiscales
  const [diasDescontables, setDiasDescontables] = useState(0);
  const [zonaSalarial, setZonaSalarial] = useState('general'); // 'general' | 'zlfn'
  const [factorMensualImo, setFactorMensualImo] = useState(30); // 30 | 30.4
  const [metodoFiscal, setMetodoFiscal] = useState('art174'); // 'art174' | 'art96'

  // Secciones colapsables
  const [showAvanzados, setShowAvanzados] = useState(isProMode);
  const [showDesgloseFiscal, setShowDesgloseFiscal] = useState(isProMode);

  // Datos de expediente e historial (exclusivos de Modo Profesional / Patrones)
  const [expediente, setExpediente] = useState({
    trabajador: '',
    empresa: '',
    puesto: '',
    folio: ''
  });
  const [showCasesDrawer, setShowCasesDrawer] = useState(false);
  const [casosGuardados, setCasosGuardados] = useState(() => listarCasosAguinaldo());
  const [casoActivoId, setCasoActivoId] = useState(null);

  // Estados de acciones / exportación
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [isSummaryVisible, setIsSummaryVisible] = useState(false);
  const summaryRef = useRef(null);
  const isTelegram = Boolean(getTelegramWebApp());

  // En Modo Profesional expandir controles avanzados y desglose fiscal automáticamente
  useEffect(() => {
    setShowAvanzados(isProMode);
    setShowDesgloseFiscal(isProMode);
  }, [isProMode]);

  // Ajustar fecha de corte al cambiar de ejercicio si sigue en 31 de diciembre
  const handleAnioChange = (nuevoAnio) => {
    const y = Number(nuevoAnio) || 2026;
    setAnio(y);
    setFechaCorte(`${y}-12-31`);
    if (fechaIngreso && fechaIngreso.endsWith('-07-01')) {
      setFechaIngreso(`${y}-07-01`);
    }
  };

  // Observar visibilidad del resumen para barra flotante móvil
  useEffect(() => {
    const node = summaryRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsSummaryVisible(entry.isIntersecting),
      { threshold: 0.12 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const mostrarFeedback = (msg) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3000);
  };

  const salarioDiario = useMemo(() => {
    if (tipoSalario === 'variable') {
      return Number(((Number(montoUltimos30Dias) || 0) / 30).toFixed(4));
    }
    return convertirASalarioDiario(montoSalarioInput, periodicidadSalario);
  }, [tipoSalario, montoSalarioInput, periodicidadSalario, montoUltimos30Dias]);

  const salarioMinimoActivo =
    zonaSalarial === 'zlfn' ? salariosMinimosVigentes.zlfn : salariosMinimosVigentes.general;

  const resultado = useMemo(
    () =>
      calcularAguinaldoCompleto({
        salarioDiario,
        diasAguinaldo,
        anio,
        trabajoAnioCompleto,
        fechaIngreso,
        fechaCorte,
        diasDescontables,
        salarioMinimo: salarioMinimoActivo,
        umaDiaria,
        factorMensualImo
      }),
    [
      salarioDiario,
      diasAguinaldo,
      anio,
      trabajoAnioCompleto,
      fechaIngreso,
      fechaCorte,
      diasDescontables,
      salarioMinimoActivo,
      umaDiaria,
      factorMensualImo
    ]
  );

  const isrActivo = metodoFiscal === 'art96' ? resultado.isr.art96 : resultado.isr.art174;
  const { periodo, isr, comparativa, alertas } = resultado;

  // Porcentajes para la barra visual de composición
  const pctExento =
    resultado.aguinaldoBruto > 0
      ? Math.min(100, Math.round((resultado.aguinaldoExento / resultado.aguinaldoBruto) * 100))
      : 100;
  const pctIsr =
    resultado.aguinaldoBruto > 0
      ? Math.min(100 - pctExento, Math.round((isrActivo.isr / resultado.aguinaldoBruto) * 100))
      : 0;
  const pctGravadoNeto = Math.max(0, 100 - pctExento - pctIsr);

  // Historial de casos (Modo Profesional / Patrones)
  const suggestedCaseName = useMemo(() => {
    const nombre = expediente.trabajador?.trim();
    const prefijo = nombre || `Aguinaldo ${anio}`;
    return `${prefijo} — ${diasAguinaldo} d (${metodoFiscal === 'art96' ? 'Art. 96' : 'Art. 174'})`;
  }, [expediente.trabajador, anio, diasAguinaldo, metodoFiscal]);

  const handleSaveCase = ({ id, nombre }) => {
    const { caso, casos } = guardarCasoAguinaldo({
      id,
      nombre,
      resumen: {
        escenario: `Aguinaldo ${anio} (${metodoFiscal === 'art96' ? 'Art. 96 LISR' : 'Art. 174 RLISR'})`,
        bruto: resultado.aguinaldoBruto,
        isr: isrActivo.isr,
        neto: isrActivo.neto,
        antiguedad: `${periodo.diasComputables}/${periodo.diasDelAnio} días · ${diasAguinaldo} d`
      },
      datos: {
        tipoSalario,
        montoSalarioInput,
        periodicidadSalario,
        montoUltimos30Dias,
        diasAguinaldo,
        anio,
        trabajoAnioCompleto,
        fechaIngreso,
        fechaCorte,
        diasDescontables,
        zonaSalarial,
        factorMensualImo,
        metodoFiscal,
        expediente
      }
    });
    setCasosGuardados(casos);
    setCasoActivoId(caso.id);
  };

  const handleLoadCase = (caso) => {
    const d = caso?.datos;
    if (!d) return;
    setTipoSalario(d.tipoSalario || 'fijo');
    setMontoSalarioInput(Number(d.montoSalarioInput) || 0);
    setPeriodicidadSalario(d.periodicidadSalario || 'mensual');
    setMontoUltimos30Dias(Number(d.montoUltimos30Dias) || 0);
    setDiasAguinaldo(Number(d.diasAguinaldo) || 15);
    setAnio(Number(d.anio) || anioDefault);
    setTrabajoAnioCompleto(d.trabajoAnioCompleto !== false);
    setFechaIngreso(d.fechaIngreso || `${anioDefault}-07-01`);
    setFechaCorte(d.fechaCorte || `${anioDefault}-12-31`);
    setDiasDescontables(Number(d.diasDescontables) || 0);
    setZonaSalarial(d.zonaSalarial || 'general');
    setFactorMensualImo(Number(d.factorMensualImo) === 30.4 ? 30.4 : 30);
    setMetodoFiscal(d.metodoFiscal === 'art96' ? 'art96' : 'art174');
    setExpediente(d.expediente || { trabajador: '', empresa: '', puesto: '', folio: '' });
    setCasoActivoId(caso.id);
    mostrarFeedback(`Caso "${caso.nombre}" cargado`);
  };

  const handleDuplicateCase = (id) => {
    const { casos } = duplicarCasoAguinaldo(id);
    setCasosGuardados(casos);
  };

  const handleDeleteCase = (id) => {
    const nuevos = eliminarCasoAguinaldo(id);
    setCasosGuardados(nuevos);
    if (casoActivoId === id) {
      setCasoActivoId(null);
    }
  };

  // Exportación y compartir
  const handleDescargarPdf = async () => {
    try {
      setGenerandoPdf(true);
      await descargarReporteAguinaldoPdf({
        metodoSeleccionado: metodoFiscal,
        tipoSalario,
        zonaSalarial,
        resultado,
        expediente: isProMode ? expediente : {}
      });
      mostrarFeedback('¡Reporte PDF de aguinaldo descargado!');
    } catch {
      mostrarFeedback('No se pudo generar el PDF. Intenta descargar el .TXT.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleDescargarTxt = () => {
    const fecha = new Date().toLocaleDateString('es-MX');
    const contenido = generarReporteAguinaldoTxt({
      fecha,
      metodoSeleccionado: metodoFiscal,
      tipoSalario,
      zonaSalarial,
      resultado,
      expediente: isProMode ? expediente : {}
    });
    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Aguinaldo_${anio}_${metodoFiscal === 'art96' ? 'Art96' : 'Art174'}_${fecha.replace(/\//g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    mostrarFeedback('Reporte .TXT descargado');
  };

  const handleCopiarResumen = async () => {
    const texto = buildAguinaldoShareText({ resultado, metodoSeleccionado: metodoFiscal });
    await copyTextToClipboard(texto);
    mostrarFeedback('¡Resumen copiado al portapapeles!');
  };

  const handleCompartirWhatsApp = () => {
    const texto = buildAguinaldoShareText({ resultado, metodoSeleccionado: metodoFiscal });
    openWhatsAppShare(texto);
  };

  const handleCompartirTelegram = () => {
    const texto = buildAguinaldoShareText({
      resultado,
      metodoSeleccionado: metodoFiscal,
      includeProtocolInUrl: false
    });
    shareViaTelegram(texto);
  };

  const handleIrALiquidacion = () => {
    updateSharedData({
      salarioDiario,
      diasAguinaldo,
      salarioMinimo: salarioMinimoActivo
    });
    startWithScenario('finiquito');
  };

  return (
    <div className="min-h-screen pb-24 lg:pb-0" style={{ backgroundColor: 'var(--main-bg)' }}>
      {/* Top Navbar */}
      <header
        className="border-b sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--section-light)',
          borderColor: 'var(--brackets)',
          boxShadow: '0 1px 2px 0 var(--shadow)'
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setCurrentStep('welcome')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors hover:opacity-90 cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--main-bg-90)',
                borderColor: 'var(--border-strong)',
                color: 'var(--main-text)'
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Inicio</span>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <div
                className="p-2 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
              >
                <Gift className="h-4 w-4" />
              </div>
              <span
                className="text-base sm:text-lg font-extrabold tracking-tight truncate"
                style={{ color: 'var(--main-text)' }}
              >
                LaborCalcMX
              </span>
              <span
                className="hidden md:inline-block text-xs font-semibold px-2.5 py-1 rounded-full border shrink-0"
                style={{
                  backgroundColor: 'var(--teal-bg)',
                  borderColor: 'var(--teal-border)',
                  color: 'var(--teal-dark)'
                }}
              >
                Aguinaldo LFT {anio}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleIrALiquidacion}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--main-bg)',
                borderColor: 'var(--border-strong)',
                color: 'var(--labels)'
              }}
              title="Cambiar a la calculadora de Finiquito e Indemnización"
            >
              <Scale className="h-3.5 w-3.5" />
              <span>Finiquito / Liquidación</span>
            </button>

            {/* Selector de Modo: Trabajador vs Profesional (Patrones / RH / Contadores) */}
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
                <span className="hidden sm:inline">Trabajador</span>
              </button>
              <button
                type="button"
                onClick={() => setModoApp('profesional')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                style={{
                  backgroundColor: isProMode ? 'var(--btn)' : 'transparent',
                  color: isProMode ? 'var(--btn-text)' : 'var(--labels)'
                }}
                title="Modo Profesional para Patrones, RH, Contadores y Abogados"
              >
                <Briefcase className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Profesional</span>
              </button>
            </div>

            <ThemeButton />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Encabezado Principal + Botón de Casos Guardados (solo Modo Profesional / Patrones) */}
        <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold mb-3"
              style={{
                backgroundColor: 'var(--teal-bg)',
                borderColor: 'var(--teal-border)',
                color: 'var(--teal-dark)'
              }}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Fecha límite de pago por ley: antes del 20 de diciembre (Art. 87 LFT)</span>
            </div>
            <h1
              className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2 leading-tight"
              style={{ color: 'var(--main-text)' }}
            >
              Calculadora de Aguinaldo {anio} (Bruto, Exento e ISR Neto)
            </h1>
            <p className="text-sm sm:text-base" style={{ color: 'var(--labels)' }}>
              Compara en tiempo real las <strong>2 opciones legales de retención de ISR</strong>{' '}
              (Art. 174 RLISR vs Art. 96 LISR), con exención de 30 UMAs {anio} ($
              {formatMXN(resultado.topeExento)}), proporcionalidad exacta e incidencias.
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
                <FolderOpen className="h-4 w-4" style={{ color: 'var(--blue-text)' }} />
                <span>Aguinaldos guardados</span>
                <span
                  className="px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums"
                  style={{ backgroundColor: 'var(--blue-bg)', color: 'var(--blue-text)' }}
                >
                  {casosGuardados.length}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Grid Principal: 7 cols Formulario | 5 cols Resumen Sticky */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* COLUMNA IZQUIERDA: FORMULARIO */}
          <div className="lg:col-span-7 space-y-6">
            {/* Datos de Expediente (exclusivo Modo Profesional / Patrones) */}
            {isProMode && (
              <section
                className="p-5 sm:p-6 rounded-2xl border space-y-4"
                style={{
                  backgroundColor: 'var(--section-light)',
                  borderColor: 'var(--blue-border)',
                  boxShadow: '0 2px 6px 0 var(--shadow)'
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4" style={{ color: 'var(--blue-text)' }} />
                    <h2 className="text-sm font-extrabold" style={{ color: 'var(--main-text)' }}>
                      Datos de Expediente / Nómina (Patrones y RH)
                    </h2>
                  </div>
                  <span
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--blue-bg)', color: 'var(--blue-text)' }}
                  >
                    Aparece en PDF y Casos
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ag-exp-trabajador"
                      className="block text-xs font-bold mb-1"
                      style={{ color: 'var(--labels)' }}
                    >
                      Nombre del trabajador
                    </label>
                    <input
                      id="ag-exp-trabajador"
                      type="text"
                      value={expediente.trabajador}
                      onChange={(e) =>
                        setExpediente((prev) => ({ ...prev, trabajador: e.target.value }))
                      }
                      placeholder="Ej: María López Hernández"
                      className="w-full p-2.5 rounded-lg border text-sm"
                      style={{
                        backgroundColor: 'var(--main-bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ag-exp-empresa"
                      className="block text-xs font-bold mb-1"
                      style={{ color: 'var(--labels)' }}
                    >
                      Empresa / Patrón
                    </label>
                    <input
                      id="ag-exp-empresa"
                      type="text"
                      value={expediente.empresa}
                      onChange={(e) =>
                        setExpediente((prev) => ({ ...prev, empresa: e.target.value }))
                      }
                      placeholder="Ej: Comercializadora del Norte S.A."
                      className="w-full p-2.5 rounded-lg border text-sm"
                      style={{
                        backgroundColor: 'var(--main-bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ag-exp-puesto"
                      className="block text-xs font-bold mb-1"
                      style={{ color: 'var(--labels)' }}
                    >
                      Puesto / Departamento
                    </label>
                    <input
                      id="ag-exp-puesto"
                      type="text"
                      value={expediente.puesto}
                      onChange={(e) =>
                        setExpediente((prev) => ({ ...prev, puesto: e.target.value }))
                      }
                      placeholder="Ej: Coordinador de Operaciones"
                      className="w-full p-2.5 rounded-lg border text-sm"
                      style={{
                        backgroundColor: 'var(--main-bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ag-exp-folio"
                      className="block text-xs font-bold mb-1"
                      style={{ color: 'var(--labels)' }}
                    >
                      Folio / No. Empleado
                    </label>
                    <input
                      id="ag-exp-folio"
                      type="text"
                      value={expediente.folio}
                      onChange={(e) =>
                        setExpediente((prev) => ({ ...prev, folio: e.target.value }))
                      }
                      placeholder="Ej: EMP-1042 / AG-2026"
                      className="w-full p-2.5 rounded-lg border text-sm"
                      style={{
                        backgroundColor: 'var(--main-bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    />
                  </div>
                </div>
              </section>
            )}

            {/* 1. Salario Base */}
            <section
              className="p-5 sm:p-6 rounded-2xl border space-y-5"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)',
                boxShadow: '0 2px 6px 0 var(--shadow)'
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span
                    className="block text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: 'var(--main-title)' }}
                  >
                    Paso 1 • Base Salarial (Arts. 82 y 89 LFT)
                  </span>
                  <h2 className="text-lg font-extrabold" style={{ color: 'var(--main-text)' }}>
                    ¿Cuál es tu salario bruto antes de impuestos?
                  </h2>
                </div>

                {/* Toggle Salario Fijo vs Variable */}
                <div
                  className="inline-flex p-0.5 rounded-lg border self-start"
                  style={{
                    backgroundColor: 'var(--main-bg)',
                    borderColor: 'var(--border-strong)'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setTipoSalario('fijo')}
                    className="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: tipoSalario === 'fijo' ? 'var(--btn)' : 'transparent',
                      color: tipoSalario === 'fijo' ? 'var(--btn-text)' : 'var(--labels)'
                    }}
                  >
                    Salario fijo
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoSalario('variable')}
                    className="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: tipoSalario === 'variable' ? 'var(--btn)' : 'transparent',
                      color: tipoSalario === 'variable' ? 'var(--btn-text)' : 'var(--labels)'
                    }}
                  >
                    Variable / Comisiones
                  </button>
                </div>
              </div>

              {tipoSalario === 'fijo' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PERIODICIDADES.map((p) => {
                      const active = periodicidadSalario === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPeriodicidadSalario(p.id)}
                          className="py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer"
                          style={{
                            backgroundColor: active ? 'var(--blue-bg)' : 'var(--main-bg)',
                            borderColor: active ? 'var(--btn)' : 'var(--brackets)',
                            color: active ? 'var(--blue-text)' : 'var(--labels)'
                          }}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label
                      htmlFor="ag-salario-input"
                      className="block text-xs font-bold mb-1.5"
                      style={{ color: 'var(--labels)' }}
                    >
                      Salario bruto {periodicidadSalario} (MXN)
                    </label>
                    <div className="relative">
                      <span
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-extrabold"
                        style={{ color: 'var(--gray)' }}
                      >
                        $
                      </span>
                      <input
                        id="ag-salario-input"
                        type="number"
                        min="0"
                        step="0.01"
                        value={montoSalarioInput === 0 ? '' : montoSalarioInput}
                        onChange={(e) => setMontoSalarioInput(Number(e.target.value) || 0)}
                        placeholder="Ej: 15000"
                        className="w-full pl-8 pr-16 py-3 rounded-xl border text-lg font-extrabold tabular-nums"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                      <span
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold"
                        style={{ color: 'var(--gray)' }}
                      >
                        MXN
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    className="p-3 rounded-xl border text-xs flex items-start gap-2"
                    style={{
                      backgroundColor: 'var(--blue-bg)',
                      borderColor: 'var(--blue-border)',
                      color: 'var(--blue-text)'
                    }}
                  >
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Para salario variable o comisiones, la LFT (Art. 89) y criterios de la SCJN
                      establecen promediar las percepciones de los{' '}
                      <strong>últimos 30 días efectivamente trabajados</strong>.
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="ag-salario-variable"
                      className="block text-xs font-bold mb-1.5"
                      style={{ color: 'var(--labels)' }}
                    >
                      Total percibido en los últimos 30 días trabajados (MXN)
                    </label>
                    <div className="relative">
                      <span
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-extrabold"
                        style={{ color: 'var(--gray)' }}
                      >
                        $
                      </span>
                      <input
                        id="ag-salario-variable"
                        type="number"
                        min="0"
                        step="0.01"
                        value={montoUltimos30Dias === 0 ? '' : montoUltimos30Dias}
                        onChange={(e) => setMontoUltimos30Dias(Number(e.target.value) || 0)}
                        placeholder="Ej: 18500"
                        className="w-full pl-8 pr-16 py-3 rounded-xl border text-lg font-extrabold tabular-nums"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                      <span
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold"
                        style={{ color: 'var(--gray)' }}
                      >
                        / 30 d
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Indicadores de Salario Diario e IMO */}
              <div
                className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border text-xs tabular-nums"
                style={{
                  backgroundColor: 'var(--main-bg)',
                  borderColor: 'var(--brackets)'
                }}
              >
                <div>
                  <span className="block text-[11px]" style={{ color: 'var(--gray)' }}>
                    Salario Diario Base (cuota diaria)
                  </span>
                  <span className="text-sm font-extrabold" style={{ color: 'var(--main-text)' }}>
                    ${formatMXN(salarioDiario)} MXN
                  </span>
                </div>
                <div>
                  <span className="block text-[11px]" style={{ color: 'var(--gray)' }}>
                    Ingreso Mensual Ordinario (×{factorMensualImo} d)
                  </span>
                  <span className="text-sm font-extrabold" style={{ color: 'var(--blue-text)' }}>
                    ${formatMXN(resultado.imo)} MXN
                  </span>
                </div>
              </div>

              {alertas.salarioMenorAMinimo && (
                <div className="p-3 rounded-xl border border-amber-400/50 bg-amber-500/10 text-xs flex items-start gap-2 text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    El salario diario (${formatMXN(salarioDiario)}) es inferior al salario mínimo{' '}
                    {zonaSalarial === 'zlfn' ? 'ZLFN' : 'General'} vigente ($
                    {formatMXN(salarioMinimoActivo)}/día — Art. 90 LFT).
                  </span>
                </div>
              )}
            </section>

            {/* 2. Días de Aguinaldo y Periodo */}
            <section
              className="p-5 sm:p-6 rounded-2xl border space-y-5"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)',
                boxShadow: '0 2px 6px 0 var(--shadow)'
              }}
            >
              <div>
                <span
                  className="block text-[11px] font-extrabold uppercase tracking-wider"
                  style={{ color: 'var(--main-title)' }}
                >
                  Paso 2 • Días y Tiempo Trabajado (Art. 87 LFT)
                </span>
                <h2 className="text-lg font-extrabold" style={{ color: 'var(--main-text)' }}>
                  Días de aguinaldo y periodo laborado en {anio}
                </h2>
              </div>

              {/* Días de aguinaldo */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ag-dias-input"
                    className="text-xs font-bold"
                    style={{ color: 'var(--labels)' }}
                  >
                    Días de aguinaldo anual según tu contrato
                  </label>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--gray)' }}>
                    Mínimo LFT: 15 días
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {PRESETS_DIAS_AGUINALDO.map((preset) => {
                    const active = Number(diasAguinaldo) === preset.dias;
                    return (
                      <button
                        key={preset.dias}
                        type="button"
                        onClick={() => setDiasAguinaldo(preset.dias)}
                        className="px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--teal-bg)' : 'var(--main-bg)',
                          borderColor: active ? 'var(--teal-border)' : 'var(--brackets)',
                          color: active ? 'var(--teal-dark)' : 'var(--labels)'
                        }}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  <input
                    id="ag-dias-input"
                    type="number"
                    min="1"
                    max="365"
                    value={diasAguinaldo === 0 ? '' : diasAguinaldo}
                    onChange={(e) => setDiasAguinaldo(Number(e.target.value) || 0)}
                    aria-label="Días de aguinaldo personalizados"
                    className="w-24 px-3 py-1.5 rounded-lg border text-xs font-extrabold tabular-nums"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--main-text)'
                    }}
                  />
                </div>

                {alertas.diasMenoresALey && (
                  <div className="p-3 rounded-xl border border-amber-400/50 bg-amber-500/10 text-xs flex items-start gap-2 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Por ley (Art. 87 LFT), ningún trabajador puede recibir menos de{' '}
                      <strong>15 días de aguinaldo</strong> por año completo.
                    </span>
                  </div>
                )}
              </div>

              {/* Año completo vs Proporcional */}
              <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--brackets)' }}>
                <span className="block text-xs font-bold" style={{ color: 'var(--labels)' }}>
                  ¿Trabajaste todo el año {anio}?
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTrabajoAnioCompleto(true)}
                    className="p-3.5 rounded-xl border text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: trabajoAnioCompleto ? 'var(--blue-bg)' : 'var(--main-bg)',
                      borderColor: trabajoAnioCompleto ? 'var(--btn)' : 'var(--brackets)'
                    }}
                  >
                    <span
                      className="block text-xs font-extrabold"
                      style={{
                        color: trabajoAnioCompleto ? 'var(--blue-text)' : 'var(--main-text)'
                      }}
                    >
                      Sí, todo el año {anio}
                    </span>
                    <span className="block text-[11px] mt-0.5" style={{ color: 'var(--gray)' }}>
                      {periodo.diasDelAnio} días calendario completos
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTrabajoAnioCompleto(false)}
                    className="p-3.5 rounded-xl border text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: !trabajoAnioCompleto ? 'var(--blue-bg)' : 'var(--main-bg)',
                      borderColor: !trabajoAnioCompleto ? 'var(--btn)' : 'var(--brackets)'
                    }}
                  >
                    <span
                      className="block text-xs font-extrabold"
                      style={{
                        color: !trabajoAnioCompleto ? 'var(--blue-text)' : 'var(--main-text)'
                      }}
                    >
                      No, ingresé durante el año (proporcional)
                    </span>
                    <span className="block text-[11px] mt-0.5" style={{ color: 'var(--gray)' }}>
                      Art. 87 párr. 2 LFT • Calcula días exactos
                    </span>
                  </button>
                </div>

                {!trabajoAnioCompleto && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor="ag-fecha-ingreso"
                        className="block text-xs font-bold mb-1"
                        style={{ color: 'var(--labels)' }}
                      >
                        Fecha de ingreso
                      </label>
                      <input
                        id="ag-fecha-ingreso"
                        type="date"
                        value={fechaIngreso}
                        onChange={(e) => setFechaIngreso(e.target.value)}
                        className="w-full p-2.5 rounded-lg border text-sm font-semibold"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ag-fecha-corte"
                        className="block text-xs font-bold mb-1"
                        style={{ color: 'var(--labels)' }}
                      >
                        Fecha de corte (default 31 dic)
                      </label>
                      <input
                        id="ag-fecha-corte"
                        type="date"
                        value={fechaCorte}
                        onChange={(e) => setFechaCorte(e.target.value)}
                        className="w-full p-2.5 rounded-lg border text-sm font-semibold"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                    </div>
                  </div>
                )}

                {periodo.valido ? (
                  <div
                    className="p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums"
                    style={{
                      backgroundColor: 'var(--teal-bg)',
                      borderColor: 'var(--teal-border)',
                      color: 'var(--teal-dark)'
                    }}
                  >
                    <span className="font-bold">
                      Días computables: {periodo.diasComputables} de {periodo.diasDelAnio} días
                      {periodo.esBisiesto ? ' (año bisiesto)' : ''}
                    </span>
                    <span className="font-extrabold">
                      Equivalente a {resultado.diasPagables.toFixed(2)} días de salario
                    </span>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl border border-red-400/50 bg-red-500/10 text-xs text-red-600 dark:text-red-300 font-semibold">
                    Verifica las fechas: la fecha de corte debe ser igual o posterior a la fecha de
                    ingreso dentro del ejercicio {anio}.
                  </div>
                )}
              </div>
            </section>

            {/* 3. Incidencias y Ajustes Fiscales Avanzados */}
            <section
              className="rounded-2xl border overflow-hidden"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)',
                boxShadow: '0 2px 6px 0 var(--shadow)'
              }}
            >
              <button
                type="button"
                onClick={() => setShowAvanzados((v) => !v)}
                className="w-full p-5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-95"
              >
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className="h-4 w-4" style={{ color: 'var(--blue-text)' }} />
                  <div>
                    <h2 className="text-sm font-extrabold" style={{ color: 'var(--main-text)' }}>
                      Incidencias (faltas / incapacidades) y parámetros fiscales
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--gray)' }}>
                      Opcional • Zona salarial ({zonaSalarial === 'zlfn' ? 'ZLFN' : 'General'}),
                      ejercicio {anio}
                      {diasDescontables > 0 ? ` • ${diasDescontables} d descontables` : ''}
                    </p>
                  </div>
                </div>
                {showAvanzados ? (
                  <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--gray)' }} />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--gray)' }} />
                )}
              </button>

              {showAvanzados && (
                <div
                  className="px-5 pb-5 pt-4 border-t space-y-4"
                  style={{ borderColor: 'var(--brackets)' }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="ag-dias-descontables"
                        className="block text-xs font-bold mb-1"
                        style={{ color: 'var(--labels)' }}
                      >
                        Días descontables en {anio}
                      </label>
                      <input
                        id="ag-dias-descontables"
                        type="number"
                        min="0"
                        max={periodo.diasPeriodo || 366}
                        value={diasDescontables === 0 ? '' : diasDescontables}
                        onChange={(e) =>
                          setDiasDescontables(Math.max(0, Number(e.target.value) || 0))
                        }
                        placeholder="0"
                        className="w-full p-2.5 rounded-lg border text-sm font-bold tabular-nums"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      />
                      <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--gray)' }}>
                        Solo faltas injustificadas, permisos sin goce o incapacidad por enfermedad
                        general (Art. 42 fracc. II LFT).
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="ag-anio-select"
                        className="block text-xs font-bold mb-1"
                        style={{ color: 'var(--labels)' }}
                      >
                        Ejercicio fiscal
                      </label>
                      <select
                        id="ag-anio-select"
                        value={anio}
                        onChange={(e) => handleAnioChange(e.target.value)}
                        className="w-full p-2.5 rounded-lg border text-sm font-bold"
                        style={{
                          backgroundColor: 'var(--main-bg)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--main-text)'
                        }}
                      >
                        {[2024, 2025, 2026, 2027, 2028].map((y) => (
                          <option key={y} value={y}>
                            {y} {y % 4 === 0 ? '(366 días — bisiesto)' : '(365 días)'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Qué NO se descuenta */}
                  <div
                    className="p-3 rounded-xl border text-[11px] leading-relaxed flex items-start gap-2"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--brackets)',
                      color: 'var(--labels)'
                    }}
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 mt-0.5"
                      style={{ color: 'var(--teal-dark)' }}
                    />
                    <span>
                      <strong>NO se descuentan del aguinaldo:</strong> incapacidad por maternidad
                      (Art. 170 LFT), permiso de paternidad, incapacidad por riesgo de trabajo
                      (Art. 473 LFT), vacaciones ni días de descanso obligatorio.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Zona Salarial */}
                    <div>
                      <span
                        className="block text-xs font-bold mb-1.5"
                        style={{ color: 'var(--labels)' }}
                      >
                        Zona de Salario Mínimo (Art. 96 párr. 1 LISR)
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setZonaSalarial('general')}
                          className="p-2 rounded-lg border text-xs font-bold cursor-pointer"
                          style={{
                            backgroundColor:
                              zonaSalarial === 'general' ? 'var(--blue-bg)' : 'var(--main-bg)',
                            borderColor:
                              zonaSalarial === 'general' ? 'var(--btn)' : 'var(--brackets)',
                            color:
                              zonaSalarial === 'general' ? 'var(--blue-text)' : 'var(--labels)'
                          }}
                        >
                          General (${salariosMinimosVigentes.general.toFixed(2)})
                        </button>
                        <button
                          type="button"
                          onClick={() => setZonaSalarial('zlfn')}
                          className="p-2 rounded-lg border text-xs font-bold cursor-pointer"
                          style={{
                            backgroundColor:
                              zonaSalarial === 'zlfn' ? 'var(--blue-bg)' : 'var(--main-bg)',
                            borderColor: zonaSalarial === 'zlfn' ? 'var(--btn)' : 'var(--brackets)',
                            color: zonaSalarial === 'zlfn' ? 'var(--blue-text)' : 'var(--labels)'
                          }}
                        >
                          ZLFN (${salariosMinimosVigentes.zlfn.toFixed(2)})
                        </button>
                      </div>
                    </div>

                    {/* Factor IMO (30 vs 30.4) */}
                    <div>
                      <span
                        className="block text-xs font-bold mb-1.5"
                        style={{ color: 'var(--labels)' }}
                      >
                        Factor Ingreso Mensual Ordinario (IMO)
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFactorMensualImo(30)}
                          className="p-2 rounded-lg border text-xs font-bold cursor-pointer"
                          style={{
                            backgroundColor:
                              factorMensualImo === 30 ? 'var(--blue-bg)' : 'var(--main-bg)',
                            borderColor:
                              factorMensualImo === 30 ? 'var(--btn)' : 'var(--brackets)',
                            color: factorMensualImo === 30 ? 'var(--blue-text)' : 'var(--labels)'
                          }}
                        >
                          30 días (Estándar)
                        </button>
                        <button
                          type="button"
                          onClick={() => setFactorMensualImo(30.4)}
                          className="p-2 rounded-lg border text-xs font-bold cursor-pointer"
                          style={{
                            backgroundColor:
                              factorMensualImo === 30.4 ? 'var(--blue-bg)' : 'var(--main-bg)',
                            borderColor:
                              factorMensualImo === 30.4 ? 'var(--btn)' : 'var(--brackets)',
                            color: factorMensualImo === 30.4 ? 'var(--blue-text)' : 'var(--labels)'
                          }}
                        >
                          30.4 días (Factor RLISR)
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Derechos y Plazos Legales */}
            <section
              className="p-5 rounded-2xl border space-y-3"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)'
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" style={{ color: 'var(--teal-dark)' }} />
                <h2 className="text-sm font-extrabold" style={{ color: 'var(--main-text)' }}>
                  Tus derechos legales sobre el aguinaldo (LFT)
                </h2>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed" style={{ color: 'var(--labels)' }}>
                <li>
                  <strong>1. Fecha límite obligatoria (Art. 87 LFT):</strong> Debe pagarse{' '}
                  <strong>antes del 20 de diciembre</strong> de cada año.
                </li>
                <li>
                  <strong>2. Prohibido el pago en especie (Art. 101 LFT):</strong> Debe cubrirse en
                  moneda de curso legal (transferencia o efectivo); no puede sustituirse por
                  mercancías, vales o fichas.
                </li>
                <li>
                  <strong>3. Plazo para reclamar (Art. 516 LFT):</strong> Si no te lo pagan o te lo
                  pagan incompleto, tienes <strong>1 año</strong> a partir del 20 de diciembre para
                  acudir a PROFEDET o al Centro de Conciliación Laboral.
                </li>
              </ul>
            </section>
          </div>

          {/* COLUMNA DERECHA: RESULTADOS STICKY */}
          <div ref={summaryRef} className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            {/* Selector de las 2 Opciones Legales de ISR */}
            <div
              className="p-1.5 rounded-2xl border grid grid-cols-2 gap-1.5"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--border-strong)'
              }}
              role="tablist"
              aria-label="Método legal de retención de ISR"
            >
              <button
                type="button"
                role="tab"
                aria-selected={metodoFiscal === 'art174'}
                onClick={() => setMetodoFiscal('art174')}
                className="p-2.5 rounded-xl text-left transition-all cursor-pointer"
                style={{
                  backgroundColor: metodoFiscal === 'art174' ? 'var(--btn)' : 'transparent',
                  color: metodoFiscal === 'art174' ? 'var(--btn-text)' : 'var(--main-text)'
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">Art. 174 RLISR</span>
                  {comparativa.metodoMasFavorable === 'art174' && (
                    <span
                      className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          metodoFiscal === 'art174' ? 'rgba(255,255,255,0.2)' : 'var(--teal-bg)',
                        color: metodoFiscal === 'art174' ? '#FFFFFF' : 'var(--teal-dark)'
                      }}
                    >
                      Menor ISR
                    </span>
                  )}
                </div>
                <span
                  className="block text-[10px] mt-0.5 opacity-85"
                  style={{
                    color: metodoFiscal === 'art174' ? 'var(--btn-text)' : 'var(--gray)'
                  }}
                >
                  Reglamento (más usado)
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={metodoFiscal === 'art96'}
                onClick={() => setMetodoFiscal('art96')}
                className="p-2.5 rounded-xl text-left transition-all cursor-pointer"
                style={{
                  backgroundColor: metodoFiscal === 'art96' ? 'var(--btn)' : 'transparent',
                  color: metodoFiscal === 'art96' ? 'var(--btn-text)' : 'var(--main-text)'
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">Art. 96 LISR</span>
                  {comparativa.metodoMasFavorable === 'art96' && (
                    <span
                      className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          metodoFiscal === 'art96' ? 'rgba(255,255,255,0.2)' : 'var(--teal-bg)',
                        color: metodoFiscal === 'art96' ? '#FFFFFF' : 'var(--teal-dark)'
                      }}
                    >
                      Menor ISR
                    </span>
                  )}
                </div>
                <span
                  className="block text-[10px] mt-0.5 opacity-85"
                  style={{
                    color: metodoFiscal === 'art96' ? 'var(--btn-text)' : 'var(--gray)'
                  }}
                >
                  Ley (acumulado al mes)
                </span>
              </button>
            </div>

            {/* Tarjeta Principal de Resultado */}
            <div
              className="p-6 rounded-2xl border space-y-5"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--border-strong)',
                boxShadow: '0 10px 24px -6px var(--shadow)'
              }}
            >
              {/* Neto Destacado */}
              <div
                className="p-5 rounded-xl border"
                style={{
                  backgroundColor: 'var(--teal-bg)',
                  borderColor: 'var(--teal-border)'
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: 'var(--teal-dark)' }}
                  >
                    Aguinaldo Neto Estimado ({metodoFiscal === 'art96' ? 'Art. 96' : 'Art. 174'})
                  </span>
                  {alertas.totalmenteExento && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                      100% Exento
                    </span>
                  )}
                  {!alertas.totalmenteExento && alertas.exentoPorSalarioMinimo && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                      Protección SMG
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-2 mt-1.5">
                  <span
                    className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums"
                    style={{ color: 'var(--teal-dark)' }}
                  >
                    ${formatMXN(isrActivo.neto)}
                  </span>
                  <span className="text-xs font-bold" style={{ color: 'var(--teal-dark)' }}>
                    MXN
                  </span>
                </div>
              </div>

              {/* Barra visual de composición */}
              <div className="space-y-2">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span style={{ color: 'var(--labels)' }}>Composición del Aguinaldo Bruto</span>
                  <span className="tabular-nums" style={{ color: 'var(--main-text)' }}>
                    ${formatMXN(resultado.aguinaldoBruto)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-slate-200 dark:bg-slate-700">
                  <div className="h-full bg-[#0D9488]" style={{ width: `${pctExento}%` }} />
                  <div className="h-full bg-[#3B82F6]" style={{ width: `${pctGravadoNeto}%` }} />
                  <div className="h-full bg-[#EF4444]" style={{ width: `${pctIsr}%` }} />
                </div>
                <div
                  className="flex flex-wrap gap-3 text-[11px] font-medium"
                  style={{ color: 'var(--labels)' }}
                >
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
                    Exento ({pctExento}%)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
                    Gravado neto ({pctGravadoNeto}%)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                    ISR ({pctIsr}%)
                  </span>
                </div>
              </div>

              {/* Partidas clave */}
              <div
                className="space-y-2.5 pt-3 border-t text-xs sm:text-sm tabular-nums"
                style={{ borderColor: 'var(--brackets)' }}
              >
                <div className="flex justify-between items-center">
                  <span style={{ color: 'var(--labels)' }}>Aguinaldo Bruto (Art. 87 LFT)</span>
                  <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                    ${formatMXN(resultado.aguinaldoBruto)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ color: 'var(--labels)' }}>
                    Parte Exenta ({UMAS_EXENTAS_AGUINALDO} UMAs · Art. 93 XIV)
                  </span>
                  <span className="font-bold" style={{ color: 'var(--teal-dark)' }}>
                    ${formatMXN(resultado.aguinaldoExento)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ color: 'var(--labels)' }}>Parte Gravada para ISR</span>
                  <span className="font-semibold" style={{ color: 'var(--main-text)' }}>
                    ${formatMXN(resultado.aguinaldoGravado)}
                  </span>
                </div>
                <div
                  className="flex justify-between items-center pt-2 border-t"
                  style={{ borderColor: 'var(--brackets)' }}
                >
                  <span className="font-semibold" style={{ color: 'var(--labels)' }}>
                    (-) ISR Retenido ({metodoFiscal === 'art96' ? 'Art. 96 LISR' : 'Art. 174 RLISR'})
                  </span>
                  <span className="font-extrabold text-red-600 dark:text-red-400">
                    -${formatMXN(isrActivo.isr)}
                  </span>
                </div>
              </div>

              {/* Comparativa Dual (Art. 174 vs Art. 96) */}
              <div
                className="p-3.5 rounded-xl border space-y-2.5"
                style={{
                  backgroundColor: 'var(--main-bg)',
                  borderColor: 'var(--brackets)'
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-extrabold uppercase tracking-wider"
                    style={{ color: 'var(--main-title)' }}
                  >
                    Comparativa de las 2 Opciones de Ley
                  </span>
                  {comparativa.ahorroInmediato >= 0.01 && (
                    <span
                      className="text-[11px] font-extrabold tabular-nums"
                      style={{ color: 'var(--teal-dark)' }}
                    >
                      Dif: ${formatMXN(comparativa.ahorroInmediato)}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div
                    className="p-2.5 rounded-lg border"
                    style={{
                      backgroundColor:
                        metodoFiscal === 'art174' ? 'var(--blue-bg)' : 'var(--section-light)',
                      borderColor: metodoFiscal === 'art174' ? 'var(--btn)' : 'var(--brackets)'
                    }}
                  >
                    <span className="block text-[10px] font-bold" style={{ color: 'var(--gray)' }}>
                      Art. 174 RLISR
                    </span>
                    <span className="block font-extrabold mt-0.5" style={{ color: 'var(--main-text)' }}>
                      Neto: ${formatMXN(isr.art174.neto)}
                    </span>
                    <span className="block text-[11px] text-red-600 dark:text-red-400">
                      ISR: -${formatMXN(isr.art174.isr)} ({(isr.art174.tasaEfectivaGravado * 100).toFixed(1)}%)
                    </span>
                  </div>

                  <div
                    className="p-2.5 rounded-lg border"
                    style={{
                      backgroundColor:
                        metodoFiscal === 'art96' ? 'var(--blue-bg)' : 'var(--section-light)',
                      borderColor: metodoFiscal === 'art96' ? 'var(--btn)' : 'var(--brackets)'
                    }}
                  >
                    <span className="block text-[10px] font-bold" style={{ color: 'var(--gray)' }}>
                      Art. 96 LISR
                    </span>
                    <span className="block font-extrabold mt-0.5" style={{ color: 'var(--main-text)' }}>
                      Neto: ${formatMXN(isr.art96.neto)}
                    </span>
                    <span className="block text-[11px] text-red-600 dark:text-red-400">
                      ISR: -${formatMXN(isr.art96.isr)} ({(isr.art96.tasaEfectivaGravado * 100).toFixed(1)}%)
                    </span>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--gray)' }}>
                  El patrón elige cuál aplicar en nómina (la mayoría usa{' '}
                  <strong>Art. 174 RLISR</strong> para reducir el impacto en diciembre). Al ser
                  retenciones provisionales, en el ajuste anual ambos métodos se igualan.
                </p>
              </div>

              {/* Botones de Exportación y Compartir */}
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleDescargarPdf}
                    disabled={!resultado.valido || generandoPdf}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-opacity hover:opacity-95 disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                  >
                    <FileDown className="h-4 w-4" />
                    <span>{generandoPdf ? 'Generando...' : 'Descargar PDF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDescargarTxt}
                    disabled={!resultado.valido}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--main-text)'
                    }}
                  >
                    <Download className="h-4 w-4" />
                    <span>Reporte .TXT</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {isTelegram ? (
                    <button
                      type="button"
                      onClick={handleCompartirTelegram}
                      disabled={!resultado.valido}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--blue-bg)',
                        borderColor: 'var(--blue-border)',
                        color: 'var(--blue-text)'
                      }}
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Telegram</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCompartirWhatsApp}
                      disabled={!resultado.valido}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--teal-bg)',
                        borderColor: 'var(--teal-border)',
                        color: 'var(--teal-dark)'
                      }}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopiarResumen}
                    disabled={!resultado.valido}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--main-bg)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--main-text)'
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar resumen</span>
                  </button>
                </div>

                {feedback && (
                  <p className="text-xs font-bold text-center" style={{ color: 'var(--teal-dark)' }}>
                    ✓ {feedback}
                  </p>
                )}
              </div>
            </div>

            {/* Desglose Técnico Paso a Paso (Expandible) */}
            <div
              className="rounded-2xl border overflow-hidden"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)'
              }}
            >
              <button
                type="button"
                onClick={() => setShowDesgloseFiscal((v) => !v)}
                className="w-full p-4 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4" style={{ color: 'var(--blue-text)' }} />
                  <span className="text-xs font-extrabold" style={{ color: 'var(--main-text)' }}>
                    Ver desglose paso a paso (Art. 174 Fracc. I–V y Art. 96 LISR)
                  </span>
                </div>
                {showDesgloseFiscal ? (
                  <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--gray)' }} />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--gray)' }} />
                )}
              </button>

              {showDesgloseFiscal && (
                <div
                  className="px-4 pb-4 pt-3 border-t space-y-4 text-xs tabular-nums"
                  style={{ borderColor: 'var(--brackets)', color: 'var(--labels)' }}
                >
                  {/* Paso Laboral */}
                  <div className="space-y-1">
                    <span
                      className="block font-extrabold uppercase text-[10px]"
                      style={{ color: 'var(--main-title)' }}
                    >
                      1. Fórmula Laboral (Art. 87 LFT)
                    </span>
                    <p>
                      ({diasAguinaldo} / {periodo.diasDelAnio}) × {periodo.diasComputables} d × $
                      {formatMXN(salarioDiario)} ={' '}
                      <strong style={{ color: 'var(--main-text)' }}>
                        ${formatMXN(resultado.aguinaldoBruto)}
                      </strong>
                    </p>
                    <p>
                      Exención Art. 93 fracc. XIV LISR: 30 × UMA ${formatMXN(umaDiaria)} = $
                      {formatMXN(resultado.topeExento)} (anual, sin prorratear).
                    </p>
                  </div>

                  {/* Paso Art. 174 RLISR */}
                  <div
                    className="space-y-1 pt-2 border-t"
                    style={{ borderColor: 'var(--brackets)' }}
                  >
                    <span
                      className="block font-extrabold uppercase text-[10px]"
                      style={{ color: 'var(--teal-dark)' }}
                    >
                      2. Procedimiento Art. 174 RLISR (Fracciones I a V)
                    </span>
                    <div className="flex justify-between">
                      <span>Fracc. I · Gravado ÷ 365 × 30.4:</span>
                      <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                        ${formatMXN(isr.art174.fraccionI_aguinaldoMensualizado)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fracc. II · ISR (IMO + Mensualizado):</span>
                      <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                        ${formatMXN(isr.art174.fraccionII_isrConjunto)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fracc. III · Diferencia vs ISR IMO:</span>
                      <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                        ${formatMXN(isr.art174.fraccionIII_diferenciaIsr)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fracc. IV · Cociente / Tasa efectiva:</span>
                      <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                        {(isr.art174.tasaEfectivaGravado * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fracc. V · ISR Art. 174 RLISR:</span>
                      <span className="font-extrabold text-red-600 dark:text-red-400">
                        -${formatMXN(isr.art174.isr)}
                      </span>
                    </div>
                  </div>

                  {/* Paso Art. 96 LISR */}
                  <div
                    className="space-y-1 pt-2 border-t"
                    style={{ borderColor: 'var(--brackets)' }}
                  >
                    <span
                      className="block font-extrabold uppercase text-[10px]"
                      style={{ color: 'var(--blue-text)' }}
                    >
                      3. Procedimiento Art. 96 LISR + Subsidio 2026
                    </span>
                    <div className="flex justify-between">
                      <span>ISR neto IMO solo (Subsidio ${formatMXN(isr.art96.subsidioImo)}):</span>
                      <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                        ${formatMXN(isr.art96.isrImoNeto)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Base acumulada (IMO + Gravado):</span>
                      <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                        ${formatMXN(isr.art96.baseAcumulada)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>
                        ISR neto acumulado (Subsidio ${formatMXN(isr.art96.subsidioAcumulado)}):
                      </span>
                      <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                        ${formatMXN(isr.art96.isrAcumuladoNeto)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>ISR atribuible al aguinaldo (Art. 96):</span>
                      <span className="font-extrabold text-red-600 dark:text-red-400">
                        -${formatMXN(isr.art96.isr)}
                      </span>
                    </div>
                    {isr.art96.perdioSubsidio && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 pt-1">
                        Nota: Al acumularse el aguinaldo gravado se rebasa el límite mensual del
                        Subsidio para el Empleo ($11,492.66), incrementando la retención bajo Art.
                        96.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Enlace contextual a Finiquito / Liquidación */}
            <button
              type="button"
              onClick={handleIrALiquidacion}
              className="w-full p-4 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)'
              }}
            >
              <div>
                <span className="block text-xs font-extrabold" style={{ color: 'var(--main-text)' }}>
                  ¿Vas a renunciar o te despidieron?
                </span>
                <span className="block text-[11px]" style={{ color: 'var(--gray)' }}>
                  Calcula tu Finiquito o Liquidación completa (con tus datos precargados)
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0" style={{ color: 'var(--main-title)' }} />
            </button>
          </div>
        </div>
      </div>

      {/* Barra Flotante Móvil */}
      {!isSummaryVisible && resultado.valido && (
        <div
          className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t px-4 py-3 backdrop-blur-md flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--section-light)',
            borderColor: 'var(--border-strong)',
            boxShadow: '0 -4px 16px var(--shadow)'
          }}
        >
          <div className="min-w-0">
            <span
              className="block text-[10px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--gray)' }}
            >
              Neto ({metodoFiscal === 'art96' ? 'Art. 96' : 'Art. 174'})
            </span>
            <span
              className="block text-lg font-extrabold tabular-nums truncate"
              style={{ color: 'var(--teal-dark)' }}
            >
              ${formatMXN(isrActivo.neto)} MXN
            </span>
          </div>
          <button
            type="button"
            onClick={() => summaryRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
            style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
          >
            Ver detalle fiscal
          </button>
        </div>
      )}

      {/* Drawer de Casos Guardados (exclusivo Modo Profesional / Patrones) */}
      {isProMode && (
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
          title="Aguinaldos Guardados (Patrones / RH)"
          inputPlaceholder="Ej: María López — Aguinaldo 2026"
        />
      )}
    </div>
  );
};

export default AguinaldoCalculator;
