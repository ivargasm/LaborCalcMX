import {
  FileText,
  Scale,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  UserX,
  RefreshCw,
  Calendar,
  Clock,
  AlertTriangle,
  Gift
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { BuyMeACoffeeButton } from './BuyMeACoffeeButton';
import ThemeButton from './ThemeButton';

const VACACIONES_TABULADOR = [
  { label: 'Año 1: 12 días', highlight: false },
  { label: 'Año 2: 14 días', highlight: false },
  { label: 'Año 3: 16 días', highlight: false },
  { label: 'Año 4: 18 días', highlight: false },
  { label: 'Año 5: 20 días', highlight: false },
  { label: 'Años 6–10: 22 días', highlight: true },
  { label: 'Años 11–15: 24 días', highlight: false },
  { label: 'Años 16–20: 26 días', highlight: false }
];

const WelcomeScreen = () => {
  const { startWithScenario, openAguinaldoCalculator, salariosMinimosVigentes } = useStore();
  const { anio, general, zlfn, actualizadoDesdeApi } = salariosMinimosVigentes;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--main-bg)' }}>
      {/* Top Navbar */}
      <header
        className="border-b sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--section-light)',
          borderColor: 'var(--brackets)',
          boxShadow: '0 1px 2px 0 var(--shadow)'
        }}
      >
        <div className="max-w-7xl mx-auto flex justify-between items-center px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <div
              className="p-2 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
            >
              <Scale className="h-5 w-5" />
            </div>
            <span
              className="text-lg font-extrabold tracking-tight"
              style={{ color: 'var(--main-text)' }}
            >
              LaborCalcMX
            </span>
            <span
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full border"
              style={{
                backgroundColor: 'var(--blue-bg)',
                borderColor: 'var(--blue-border)',
                color: 'var(--blue-text)'
              }}
            >
              <span className="hidden sm:inline">Calculadora Laboral </span>LFT 2026
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <span
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border"
              style={{
                backgroundColor: 'var(--teal-bg)',
                borderColor: 'var(--teal-border)',
                color: 'var(--teal-dark)'
              }}
            >
              <span className="h-2 w-2 rounded-full bg-teal-500"></span>
              LFT Actualizada 2026
            </span>
            <BuyMeACoffeeButton />
            <ThemeButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* 1. HERO SECTION (2 Columns on Desktop, Stacked on Mobile) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14 lg:py-16">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold"
                style={{
                  backgroundColor: 'var(--teal-bg)',
                  borderColor: 'var(--teal-border)',
                  color: 'var(--teal-dark)'
                }}
              >
                <span className="h-2 w-2 rounded-full bg-teal-500 shrink-0"></span>
                <span>Actualizada a la Reforma LFT y Salarios Mínimos 2026</span>
              </div>

              <h1
                className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]"
                style={{ color: 'var(--main-text)' }}
              >
                Conoce exactamente cuánto te corresponde por ley antes de firmar tu baja o renuncia.
              </h1>

              <p
                className="text-sm sm:text-lg leading-relaxed max-w-2xl"
                style={{ color: 'var(--labels)' }}
              >
                Calcula en segundos tu <strong>finiquito</strong>,{' '}
                <strong>indemnización por despido injustificado</strong> o{' '}
                <strong>rescisión por cambio unilateral de condiciones laborales</strong>, con
                fundamento artículo por artículo en la Ley Federal del Trabajo.
              </p>

              {/* CTA Row */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => startWithScenario('finiquito')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-4 font-bold rounded-xl shadow-md hover:opacity-95 transition-all text-base cursor-pointer"
                  style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                >
                  <span>Finiquito y Liquidación</span>
                  <ArrowRight className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={openAguinaldoCalculator}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-4 font-bold rounded-xl border transition-all hover:-translate-y-0.5 text-base cursor-pointer"
                  style={{
                    backgroundColor: 'var(--teal-bg)',
                    borderColor: 'var(--teal-border)',
                    color: 'var(--teal-dark)'
                  }}
                >
                  <Gift className="h-5 w-5 shrink-0" />
                  <span>Calcular Aguinaldo {anio}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold" style={{ color: 'var(--labels)' }}>
                <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--subtitle)' }} />
                <span>Sin registro • 100% gratuito • Incluye ISR 2026 (Art. 96 y Art. 174 RLISR)</span>
              </div>

              {/* 3 Mini Metric Cards */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-2">
                <div
                  className="p-3.5 sm:p-4 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--section-light)',
                    borderColor: 'var(--brackets)',
                    boxShadow: '0 1px 2px 0 var(--shadow)'
                  }}
                >
                  <span
                    className="block text-[10px] sm:text-xs font-bold uppercase tracking-wider"
                    style={{ color: 'var(--gray)' }}
                  >
                    SMG {anio} {actualizadoDesdeApi ? '• Banxico' : ''}
                  </span>
                  <span
                    className="block text-sm sm:text-lg font-extrabold mt-0.5 tabular-nums"
                    style={{ color: 'var(--main-text)' }}
                  >
                    ${general.toFixed(2)}{' '}
                    <span className="text-[11px] font-medium" style={{ color: 'var(--gray)' }}>
                      /día
                    </span>
                  </span>
                </div>

                <div
                  className="p-3.5 sm:p-4 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--section-light)',
                    borderColor: 'var(--brackets)',
                    boxShadow: '0 1px 2px 0 var(--shadow)'
                  }}
                >
                  <span
                    className="block text-[10px] sm:text-xs font-bold uppercase tracking-wider"
                    style={{ color: 'var(--gray)' }}
                  >
                    ZLFN {anio}
                  </span>
                  <span
                    className="block text-sm sm:text-lg font-extrabold mt-0.5 tabular-nums"
                    style={{ color: 'var(--main-text)' }}
                  >
                    ${zlfn.toFixed(2)}{' '}
                    <span className="text-[11px] font-medium" style={{ color: 'var(--gray)' }}>
                      /día
                    </span>
                  </span>
                </div>

                <div
                  className="p-3.5 sm:p-4 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--section-light)',
                    borderColor: 'var(--brackets)',
                    boxShadow: '0 1px 2px 0 var(--shadow)'
                  }}
                >
                  <span
                    className="block text-[10px] sm:text-xs font-bold uppercase tracking-wider"
                    style={{ color: 'var(--gray)' }}
                  >
                    Vacaciones
                  </span>
                  <span
                    className="block text-sm sm:text-lg font-extrabold mt-0.5"
                    style={{ color: 'var(--subtitle)' }}
                  >
                    Desde 12 días
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols) — Floating Mockup Receipt Card */}
            <div className="lg:col-span-5">
              <div
                onClick={() => startWithScenario('rescision_patron')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') startWithScenario('rescision_patron');
                }}
                className="p-6 rounded-2xl border space-y-5 transition-transform hover:-translate-y-0.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--section-light)',
                  borderColor: 'var(--border-strong)',
                  boxShadow: '0 12px 24px -6px var(--shadow)'
                }}
              >
                {/* Mockup Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="p-2.5 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                    >
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold" style={{ color: 'var(--main-text)' }}>
                        Recibo de Liquidación LFT
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--gray)' }}>
                        Simulación de Despido / Rescisión
                      </p>
                    </div>
                  </div>
                  <span
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0"
                    style={{
                      backgroundColor: 'var(--blue-bg)',
                      borderColor: 'var(--blue-border)',
                      color: 'var(--blue-text)'
                    }}
                  >
                    Art. 50 y 51 LFT
                  </span>
                </div>

                {/* Wage comparison box */}
                <div
                  className="p-3.5 rounded-xl border grid grid-cols-2 gap-4"
                  style={{
                    backgroundColor: 'var(--blue-bg)',
                    borderColor: 'var(--blue-border)'
                  }}
                >
                  <div>
                    <span className="block text-[11px] font-medium" style={{ color: 'var(--labels)' }}>
                      Salario Diario
                    </span>
                    <span
                      className="block text-base sm:text-lg font-extrabold tabular-nums"
                      style={{ color: 'var(--main-text)' }}
                    >
                      $1,300.00
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium" style={{ color: 'var(--labels)' }}>
                      SDI Integrado
                    </span>
                    <span
                      className="block text-base sm:text-lg font-extrabold tabular-nums"
                      style={{ color: 'var(--blue-text)' }}
                    >
                      $1,439.68
                    </span>
                  </div>
                </div>

                {/* Composición de Liquidación Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span style={{ color: 'var(--labels)' }}>Composición de Liquidación</span>
                    <span className="tabular-nums" style={{ color: 'var(--main-text)' }}>
                      100%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5">
                    <div className="h-full bg-[#1E3A8A]" style={{ width: '48%' }} />
                    <div className="h-full bg-[#0D9488]" style={{ width: '32%' }} />
                    <div className="h-full bg-[#3B82F6]" style={{ width: '20%' }} />
                  </div>
                  <div
                    className="flex flex-wrap gap-4 text-[11px] font-medium"
                    style={{ color: 'var(--labels)' }}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#1E3A8A]" />
                      90 días
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
                      20 días/año
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
                      Proporcionales
                    </span>
                  </div>
                </div>

                {/* Mockup Line Items */}
                <div
                  className="space-y-2.5 pt-2 border-t text-xs sm:text-sm tabular-nums"
                  style={{ borderColor: 'var(--brackets)' }}
                >
                  <div className="flex justify-between items-center py-1">
                    <span style={{ color: 'var(--labels)' }}>90 días constitucionales (SDI)</span>
                    <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                      $129,571.20
                    </span>
                  </div>
                  <div
                    className="flex justify-between items-center py-1 border-t"
                    style={{ borderColor: 'var(--brackets)' }}
                  >
                    <span style={{ color: 'var(--labels)' }}>20 días por año laborado</span>
                    <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                      $287,936.00
                    </span>
                  </div>
                  <div
                    className="flex justify-between items-center py-1 border-t"
                    style={{ borderColor: 'var(--brackets)' }}
                  >
                    <span style={{ color: 'var(--labels)' }}>Prima de antigüedad + Finiquito</span>
                    <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                      $103,072.57
                    </span>
                  </div>
                </div>

                {/* Emerald Total Box */}
                <div
                  className="p-4 rounded-xl border flex items-end justify-between"
                  style={{
                    backgroundColor: 'var(--teal-bg)',
                    borderColor: 'var(--teal-border)'
                  }}
                >
                  <div>
                    <span
                      className="block text-[10px] font-extrabold uppercase tracking-wider"
                      style={{ color: 'var(--teal-dark)' }}
                    >
                      Gran Total Estimado
                    </span>
                    <span
                      className="block text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums mt-0.5"
                      style={{ color: 'var(--teal-dark)' }}
                    >
                      $520,579.77
                    </span>
                  </div>
                  <span
                    className="text-xs font-bold uppercase"
                    style={{ color: 'var(--teal-dark)' }}
                  >
                    MXN
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. SECCIÓN INTERACTIVA: ¿En qué situación laboral te encuentras hoy? */}
        <section
          className="border-y py-14"
          style={{
            backgroundColor: 'var(--main-bg-90)',
            borderColor: 'var(--brackets)'
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span
                  className="block text-xs font-extrabold uppercase tracking-wider mb-1.5"
                  style={{ color: 'var(--main-title)' }}
                >
                  Paso 1 • Diagnóstico LFT
                </span>
                <h2
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: 'var(--main-text)' }}
                >
                  ¿En qué situación laboral te encuentras hoy?
                </h2>
              </div>
              <p className="text-xs sm:text-sm max-w-md" style={{ color: 'var(--labels)' }}>
                Selecciona tu escenario para abrir la calculadora con los artículos y bases
                salariales correspondientes de la LFT 2026.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Card 1: Renuncia Voluntaria */}
              <button
                type="button"
                onClick={() => startWithScenario('finiquito')}
                className="text-left p-6 rounded-2xl border flex flex-col justify-between gap-6 transition-all hover:-translate-y-1 cursor-pointer"
                style={{
                  backgroundColor: 'var(--section-light)',
                  borderColor: 'var(--brackets)',
                  boxShadow: '0 2px 6px 0 var(--shadow)'
                }}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="p-2.5 rounded-xl border"
                      style={{
                        backgroundColor: 'var(--blue-bg)',
                        borderColor: 'var(--blue-border)',
                        color: 'var(--blue-text)'
                      }}
                    >
                      <FileText className="h-5 w-5" />
                    </div>
                    <span
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full border"
                      style={{
                        backgroundColor: 'var(--main-bg)',
                        borderColor: 'var(--brackets)',
                        color: 'var(--labels)'
                      }}
                    >
                      Arts. 76–87 LFT
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold" style={{ color: 'var(--main-text)' }}>
                    Voy a renunciar voluntariamente
                  </h3>

                  <p className="text-xs leading-relaxed" style={{ color: 'var(--labels)' }}>
                    Calcula tu finiquito proporcional: aguinaldo, vacaciones dignas, prima
                    vacacional, días trabajados y prima de antigüedad (si tienes 15+ años).
                  </p>
                </div>

                <div
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold"
                  style={{ color: 'var(--main-title)' }}
                >
                  <span>Calcular mi finiquito</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </button>

              {/* Card 2: Despido Injustificado */}
              <button
                type="button"
                onClick={() => startWithScenario('despido_ordinario')}
                className="text-left p-6 rounded-2xl border flex flex-col justify-between gap-6 transition-all hover:-translate-y-1 cursor-pointer"
                style={{
                  backgroundColor: 'var(--section-light)',
                  borderColor: 'var(--brackets)',
                  boxShadow: '0 2px 6px 0 var(--shadow)'
                }}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="p-2.5 rounded-xl border"
                      style={{
                        backgroundColor: 'var(--blue-bg)',
                        borderColor: 'var(--blue-border)',
                        color: 'var(--blue-text)'
                      }}
                    >
                      <UserX className="h-5 w-5" />
                    </div>
                    <span
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full border"
                      style={{
                        backgroundColor: 'var(--blue-bg)',
                        borderColor: 'var(--blue-border)',
                        color: 'var(--blue-text)'
                      }}
                    >
                      Art. 48 LFT • 90 días
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold" style={{ color: 'var(--main-text)' }}>
                    Me despidieron sin justificación
                  </h3>

                  <p className="text-xs leading-relaxed" style={{ color: 'var(--labels)' }}>
                    Incluye indemnización constitucional de 3 meses de SDI, prima de antigüedad,
                    finiquito completo y comparativa de arreglo en Conciliación (45 días).
                  </p>
                </div>

                <div
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold"
                  style={{ color: 'var(--main-title)' }}
                >
                  <span>Calcular mi liquidación</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </button>

              {/* Card 3 (Destacada Azul Marino): Rescisión Imputable al Patrón */}
              <button
                type="button"
                onClick={() => startWithScenario('rescision_patron')}
                className="text-left p-6 rounded-2xl border flex flex-col justify-between gap-6 transition-all hover:-translate-y-1 cursor-pointer"
                style={{
                  backgroundColor: '#1E3A8A',
                  borderColor: '#1E3A8A',
                  color: '#FFFFFF',
                  boxShadow: '0 10px 20px -5px rgba(30, 58, 138, 0.35)'
                }}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="p-2.5 rounded-xl"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.14)',
                        color: '#FFFFFF'
                      }}
                    >
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <span
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full"
                      style={{
                        backgroundColor: '#0D9488',
                        color: '#FFFFFF'
                      }}
                    >
                      Arts. 51 y 52 LFT
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-white">
                    Me presionan para renunciar o cambiaron mi puesto/área
                  </h3>

                  <p className="text-xs leading-relaxed text-blue-100">
                    Rescisión imputable al patrón por cambio unilateral de condiciones, reducción de
                    salario u hostigamiento, con liquidación completa al 100%.
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-300">
                  <span>Validar causal y calcular</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </button>

              {/* Card 4: Negativa de Reinstalación */}
              <button
                type="button"
                onClick={() => startWithScenario('negativa_reinstalacion')}
                className="text-left p-6 rounded-2xl border flex flex-col justify-between gap-6 transition-all hover:-translate-y-1 cursor-pointer"
                style={{
                  backgroundColor: 'var(--section-light)',
                  borderColor: 'var(--brackets)',
                  boxShadow: '0 2px 6px 0 var(--shadow)'
                }}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="p-2.5 rounded-xl border"
                      style={{
                        backgroundColor: 'var(--teal-bg)',
                        borderColor: 'var(--teal-border)',
                        color: 'var(--teal-dark)'
                      }}
                    >
                      <RefreshCw className="h-5 w-5" />
                    </div>
                    <span
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full border"
                      style={{
                        backgroundColor: 'var(--teal-bg)',
                        borderColor: 'var(--teal-border)',
                        color: 'var(--teal-dark)'
                      }}
                    >
                      Arts. 49, 50 y 947
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold" style={{ color: 'var(--main-text)' }}>
                    Exigiré reinstalación y el patrón se niega
                  </h3>

                  <p className="text-xs leading-relaxed" style={{ color: 'var(--labels)' }}>
                    Calcula la indemnización constitucional completa más 20 días de salario
                    integrado por cada año de servicios prestados.
                  </p>
                </div>

                <div
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold"
                  style={{ color: 'var(--main-title)' }}
                >
                  <span>Calcular con 20 días/año</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </button>
            </div>

            {/* Banner Destacado: Calculadora de Aguinaldo (Trabajadores activos y Patrones/RH) */}
            <button
              type="button"
              onClick={openAguinaldoCalculator}
              className="w-full text-left p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-5 transition-all hover:-translate-y-0.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--teal-border)',
                boxShadow: '0 4px 14px -4px var(--shadow)'
              }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="p-3 rounded-xl border shrink-0"
                  style={{
                    backgroundColor: 'var(--teal-bg)',
                    borderColor: 'var(--teal-border)',
                    color: 'var(--teal-dark)'
                  }}
                >
                  <Gift className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border"
                      style={{
                        backgroundColor: 'var(--teal-bg)',
                        borderColor: 'var(--teal-border)',
                        color: 'var(--teal-dark)'
                      }}
                    >
                      Nuevo • Art. 87 LFT
                    </span>
                    <span
                      className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border"
                      style={{
                        backgroundColor: 'var(--blue-bg)',
                        borderColor: 'var(--blue-border)',
                        color: 'var(--blue-text)'
                      }}
                    >
                      Art. 174 RLISR vs Art. 96 LISR
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold" style={{ color: 'var(--main-text)' }}>
                    ¿Sigues trabajando y quieres calcular tu Aguinaldo {anio}?
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed max-w-2xl" style={{ color: 'var(--labels)' }}>
                    Calcula tu aguinaldo anual o proporcional con exención de 30 UMAs, faltas o
                    incapacidades y comparativa exacta de los 2 métodos legales de retención de ISR.
                  </p>
                </div>
              </div>

              <div
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold shrink-0 self-start md:self-center"
                style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
              >
                <span>Calcular mi aguinaldo</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </button>
          </div>
        </section>

        {/* 3. BENTO GRID: Referencia Rápida de Derechos Laborales (LFT 2026) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <div>
            <span
              className="block text-xs font-extrabold uppercase tracking-wider mb-1.5"
              style={{ color: 'var(--subtitle)' }}
            >
              Marco Normativo Vigente
            </span>
            <h2
              className="text-2xl sm:text-3xl font-extrabold tracking-tight"
              style={{ color: 'var(--main-text)' }}
            >
              Referencia Rápida de Derechos Laborales (LFT 2026)
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Caja 1: Finiquito vs Liquidación */}
            <div
              className="p-6 rounded-2xl border space-y-4"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)',
                boxShadow: '0 1px 3px 0 var(--shadow)'
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="p-2.5 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--teal-bg)',
                    borderColor: 'var(--teal-border)',
                    color: 'var(--teal-dark)'
                  }}
                >
                  <Scale className="h-5 w-5" />
                </div>
                <h3 className="text-base font-extrabold" style={{ color: 'var(--main-text)' }}>
                  Finiquito vs. Liquidación
                </h3>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: 'var(--labels)' }}>
                Diferencia clave entre renuncia voluntaria y despido injustificado o rescisión:
              </p>

              <ul className="space-y-3 text-xs leading-relaxed" style={{ color: 'var(--main-text)' }}>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5"
                    style={{ color: 'var(--subtitle)' }}
                  />
                  <span>
                    <strong>En Renuncia (Finiquito):</strong> Días laborados, aguinaldo, vacaciones
                    y prima vacacional proporcional.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5"
                    style={{ color: 'var(--subtitle)' }}
                  />
                  <span>
                    <strong>En Despido / Rescisión se agrega:</strong> 3 meses de SDI (90 días
                    constitucionales).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5"
                    style={{ color: 'var(--subtitle)' }}
                  />
                  <span>
                    <strong>20 días por año:</strong> Por rescisión imputable al patrón o negativa de
                    reinstalación.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 mt-0.5"
                    style={{ color: 'var(--subtitle)' }}
                  />
                  <span>
                    <strong>Prima de antigüedad:</strong> 12 días por año sin requisito de 15 años
                    de servicio en despido o rescisión.
                  </span>
                </li>
              </ul>
            </div>

            {/* Caja 2: Vacaciones Dignas (Art. 76 LFT) */}
            <div
              className="p-6 rounded-2xl border space-y-4"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)',
                boxShadow: '0 1px 3px 0 var(--shadow)'
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="p-2.5 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--blue-bg)',
                      borderColor: 'var(--blue-border)',
                      color: 'var(--blue-text)'
                    }}
                  >
                    <Calendar className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold" style={{ color: 'var(--main-text)' }}>
                    Vacaciones Dignas (Art. 76 LFT)
                  </h3>
                </div>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: 'var(--labels)' }}>
                Días mínimos de vacaciones pagadas por año de servicios, más 25% de prima vacacional:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {VACACIONES_TABULADOR.map((item, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-2 rounded-lg border text-xs font-bold text-center tabular-nums"
                    style={{
                      backgroundColor: item.highlight ? 'var(--teal-bg)' : 'var(--blue-bg)',
                      borderColor: item.highlight ? 'var(--teal-border)' : 'var(--blue-border)',
                      color: item.highlight ? 'var(--teal-dark)' : 'var(--blue-text)'
                    }}
                  >
                    {item.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Caja 3: Plazos Legales (Arts. 516–518 LFT) */}
            <div
              className="p-6 rounded-2xl border space-y-4"
              style={{
                backgroundColor: 'var(--section-light)',
                borderColor: 'var(--brackets)',
                boxShadow: '0 1px 3px 0 var(--shadow)'
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="p-2.5 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--amber-bg)',
                    borderColor: 'var(--amber-border)',
                    color: 'var(--amber-text)'
                  }}
                >
                  <Clock className="h-5 w-5" />
                </div>
                <h3 className="text-base font-extrabold" style={{ color: 'var(--main-text)' }}>
                  Plazos Legales (Arts. 516–518)
                </h3>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: 'var(--labels)' }}>
                Términos de prescripción que no debes dejar vencer tras tu separación:
              </p>

              <div className="space-y-2.5 text-xs">
                <div
                  className="p-3 rounded-xl border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'rgba(220, 38, 38, 0.08)',
                    borderColor: 'rgba(220, 38, 38, 0.25)'
                  }}
                >
                  <div>
                    <span className="block font-extrabold text-red-600 dark:text-red-400">
                      30 días naturales
                    </span>
                    <span style={{ color: 'var(--labels)' }}>
                      Rescindir contrato por falta grave del patrón (Art. 52 LFT).
                    </span>
                  </div>
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600 shrink-0" />
                </div>

                <div
                  className="p-3 rounded-xl border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--amber-bg)',
                    borderColor: 'var(--amber-border)'
                  }}
                >
                  <div>
                    <span className="block font-extrabold" style={{ color: 'var(--amber-text)' }}>
                      2 meses
                    </span>
                    <span style={{ color: 'var(--labels)' }}>
                      Demandar despido injustificado ante Centro de Conciliación (Art. 518 LFT).
                    </span>
                  </div>
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                </div>

                <div
                  className="p-3 rounded-xl border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--teal-bg)',
                    borderColor: 'var(--teal-border)'
                  }}
                >
                  <div>
                    <span className="block font-extrabold" style={{ color: 'var(--teal-dark)' }}>
                      1 año
                    </span>
                    <span style={{ color: 'var(--labels)' }}>
                      Reclamar aguinaldo, vacaciones o prestaciones devengadas (Art. 516 LFT).
                    </span>
                  </div>
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-600 shrink-0" />
                </div>
              </div>
            </div>
          </div>

          {/* 4. Banner de Aviso Legal */}
          <div
            className="p-5 rounded-2xl border border-l-4 flex items-start gap-3.5"
            style={{
              backgroundColor: 'var(--amber-bg)',
              borderColor: 'var(--amber-border)',
              borderLeftColor: 'var(--amber-accent)',
              boxShadow: '0 1px 3px 0 var(--shadow)'
            }}
          >
            <AlertTriangle
              className="h-5 w-5 mt-0.5 shrink-0"
              style={{ color: 'var(--amber-text)' }}
            />
            <div className="space-y-1 text-xs leading-relaxed">
              <p className="font-bold" style={{ color: 'var(--amber-text)' }}>
                Aviso Legal y Alcance del Cálculo (LFT 2026)
              </p>
              <p style={{ color: 'var(--main-text)' }}>
                Los montos generados por LaborCalcMX son estimaciones informativas basadas en la Ley
                Federal del Trabajo vigente (incluyendo topes de 2 veces el salario mínimo para
                prima de antigüedad conforme a los Arts. 162 y 486 LFT). No constituyen asesoría
                jurídica vinculante ni sustituyen la representación ante el Centro Federal de
                Conciliación y Registro Laboral (CFCRL) o la PROFEDET.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* 5. Footer */}
      <footer
        className="p-6 border-t"
        style={{
          backgroundColor: 'var(--section-light)',
          borderColor: 'var(--brackets)'
        }}
      >
        <div
          className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-xs"
          style={{ color: 'var(--gray)' }}
        >
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="h-4 w-4" style={{ color: 'var(--main-title)' }} />
            <span>Cálculos fundamentados en la Ley Federal del Trabajo de México (DOF 2026)</span>
          </div>
          <div>
            <span>© 2026 LaborCalcMX</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WelcomeScreen;
