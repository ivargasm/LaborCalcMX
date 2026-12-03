import { useEffect, useState } from 'react';
import { X, Scale, Copy, Check, ArrowRight } from 'lucide-react';
import { construirComparativaEscenarios } from '../core/calculos';
import { copyTextToClipboard } from '../utils/shareSummary';

const formatMXN = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

const ScenarioComparisonModal = ({
  isOpen,
  onClose,
  results,
  activeTab,
  tipoAccion,
  onSelectScenario
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const escenarios = construirComparativaEscenarios(results);

  const isEscenarioActual = (esc) => {
    if (activeTab === 'finiquito') return esc.id === 'finiquito';
    if (tipoAccion === 'despido_ordinario') return esc.id === 'despido_ordinario';
    return esc.id === 'rescision_patron';
  };

  const handleCopyComparison = async () => {
    const lines = [
      '*COMPARATIVA DE ESCENARIOS — LABORCALCMX (LFT & LISR 2026)*',
      `Salario Diario Base: $${formatMXN(results.salarioDiario)} | SDI: $${formatMXN(results.salarioDiarioIntegrado)} | Antigüedad: ${results.añosAntiguedad.toFixed(2)} años`,
      ''
    ];

    escenarios.forEach((esc) => {
      const diffTxt =
        esc.diferenciaNetaVsFiniquito > 0
          ? ` (+$${formatMXN(esc.diferenciaNetaVsFiniquito)} vs. Finiquito)`
          : '';
      lines.push(
        `*${esc.titulo}* (${esc.subtitulo})`,
        `- Bruto: $${formatMXN(esc.bruto)} | ISR est.: -$${formatMXN(esc.isr)}`,
        `- *Neto estimado: $${formatMXN(esc.neto)} MXN*${diffTxt}`,
        ''
      );
    });

    await copyTextToClipboard(lines.join('\n'));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleSelect = (esc) => {
    onSelectScenario(esc.tab, esc.tipoAccion);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-comparativa-title"
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--section-light)',
          borderColor: 'var(--border-strong)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className="sticky top-0 z-10 px-6 py-4 border-b flex items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--section-light)',
            borderColor: 'var(--brackets)'
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="p-2 rounded-xl"
              style={{ backgroundColor: 'var(--blue-bg)', color: 'var(--blue-text)' }}
            >
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="modal-comparativa-title"
                className="text-lg font-extrabold"
                style={{ color: 'var(--main-text)' }}
              >
                Comparativa Lado a Lado (Mesa de Negociación)
              </h2>
              <p className="text-xs tabular-nums" style={{ color: 'var(--gray)' }}>
                SD: ${formatMXN(results.salarioDiario)} • SDI: $
                {formatMXN(results.salarioDiarioIntegrado)} • Antigüedad:{' '}
                {results.añosAntiguedad.toFixed(2)} años
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyComparison}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: copied ? 'var(--teal-bg)' : 'var(--blue-bg)',
                borderColor: copied ? 'var(--teal-border)' : 'var(--blue-border)',
                color: copied ? 'var(--teal-dark)' : 'var(--blue-text)'
              }}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copied ? '¡Copiada!' : 'Copiar comparativa'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border transition-colors hover:opacity-80 cursor-pointer"
              style={{
                backgroundColor: 'var(--main-bg)',
                borderColor: 'var(--brackets)',
                color: 'var(--main-text)'
              }}
              aria-label="Cerrar comparativa"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {/* Vista Escritorio (Tabla comparativa) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-sm tabular-nums">
              <thead>
                <tr>
                  <th
                    className="p-3 text-left text-xs font-bold uppercase tracking-wider border-b"
                    style={{ color: 'var(--gray)', borderColor: 'var(--brackets)' }}
                  >
                    Concepto
                  </th>
                  {escenarios.map((esc) => {
                    const active = isEscenarioActual(esc);
                    return (
                      <th
                        key={esc.id}
                        className="p-3 text-right border-b align-top"
                        style={{
                          borderColor: 'var(--brackets)',
                          backgroundColor: active ? 'var(--blue-bg)' : 'transparent'
                        }}
                      >
                        <div className="space-y-1">
                          {active && (
                            <span
                              className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                            >
                              Actual
                            </span>
                          )}
                          <div className="text-xs font-extrabold" style={{ color: 'var(--main-text)' }}>
                            {esc.titulo}
                          </div>
                          <div className="text-[11px] font-medium" style={{ color: 'var(--gray)' }}>
                            {esc.subtitulo}
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--brackets)' }}>
                <tr>
                  <td className="p-3 font-medium text-xs" style={{ color: 'var(--labels)' }}>
                    Prestaciones devengadas (Finiquito)
                  </td>
                  {escenarios.map((esc) => (
                    <td
                      key={esc.id}
                      className="p-3 text-right font-semibold"
                      style={{
                        color: 'var(--main-text)',
                        backgroundColor: isEscenarioActual(esc) ? 'var(--blue-bg)' : 'transparent'
                      }}
                    >
                      ${formatMXN(esc.devengado)}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 font-medium text-xs" style={{ color: 'var(--labels)' }}>
                    Prima de antigüedad (Art. 162)
                  </td>
                  {escenarios.map((esc) => (
                    <td
                      key={esc.id}
                      className="p-3 text-right font-semibold"
                      style={{
                        color: esc.primaAntiguedad > 0 ? 'var(--main-text)' : 'var(--gray)',
                        backgroundColor: isEscenarioActual(esc) ? 'var(--blue-bg)' : 'transparent'
                      }}
                    >
                      ${formatMXN(esc.primaAntiguedad)}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 font-medium text-xs" style={{ color: 'var(--labels)' }}>
                    Indemnización legal (SDI)
                  </td>
                  {escenarios.map((esc) => (
                    <td
                      key={esc.id}
                      className="p-3 text-right font-semibold"
                      style={{
                        color: esc.indemnizacion > 0 ? 'var(--main-text)' : 'var(--gray)',
                        backgroundColor: isEscenarioActual(esc) ? 'var(--blue-bg)' : 'transparent'
                      }}
                    >
                      ${formatMXN(esc.indemnizacion)}
                    </td>
                  ))}
                </tr>

                <tr style={{ backgroundColor: 'var(--main-bg)' }}>
                  <td className="p-3 font-bold text-xs" style={{ color: 'var(--main-text)' }}>
                    Total Bruto
                  </td>
                  {escenarios.map((esc) => (
                    <td
                      key={esc.id}
                      className="p-3 text-right font-extrabold"
                      style={{ color: 'var(--main-text)' }}
                    >
                      ${formatMXN(esc.bruto)}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 font-medium text-xs" style={{ color: 'var(--labels)' }}>
                    Exento en UMAs (Art. 93 LISR)
                  </td>
                  {escenarios.map((esc) => (
                    <td
                      key={esc.id}
                      className="p-3 text-right font-semibold text-xs"
                      style={{ color: 'var(--teal-dark)' }}
                    >
                      ${formatMXN(esc.exento)}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 font-medium text-xs" style={{ color: 'var(--labels)' }}>
                    (-) ISR estimado a retener (Art. 96)
                  </td>
                  {escenarios.map((esc) => (
                    <td
                      key={esc.id}
                      className="p-3 text-right font-bold text-red-600 dark:text-red-400"
                    >
                      -${formatMXN(esc.isr)}
                    </td>
                  ))}
                </tr>

                <tr style={{ backgroundColor: 'var(--teal-bg)' }}>
                  <td
                    className="p-3.5 font-extrabold text-xs uppercase tracking-wider"
                    style={{ color: 'var(--teal-dark)' }}
                  >
                    Total Neto Estimado
                  </td>
                  {escenarios.map((esc) => (
                    <td
                      key={esc.id}
                      className="p-3.5 text-right font-extrabold text-base"
                      style={{ color: 'var(--teal-dark)' }}
                    >
                      ${formatMXN(esc.neto)}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3 font-medium text-xs" style={{ color: 'var(--labels)' }}>
                    Diferencia Neta vs. Renuncia
                  </td>
                  {escenarios.map((esc) => (
                    <td
                      key={esc.id}
                      className="p-3 text-right text-xs font-bold"
                      style={{
                        color:
                          esc.diferenciaNetaVsFiniquito > 0 ? 'var(--blue-text)' : 'var(--gray)'
                      }}
                    >
                      {esc.diferenciaNetaVsFiniquito > 0
                        ? `+$${formatMXN(esc.diferenciaNetaVsFiniquito)}`
                        : 'Base ($0.00)'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-3" />
                  {escenarios.map((esc) => (
                    <td key={esc.id} className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleSelect(esc)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors hover:opacity-90 cursor-pointer"
                        style={{
                          backgroundColor: isEscenarioActual(esc)
                            ? 'var(--btn)'
                            : 'var(--main-bg)',
                          borderColor: isEscenarioActual(esc)
                            ? 'var(--btn)'
                            : 'var(--border-strong)',
                          color: isEscenarioActual(esc) ? 'var(--btn-text)' : 'var(--main-text)'
                        }}
                      >
                        <span>{isEscenarioActual(esc) ? 'Activo' : 'Usar'}</span>
                        {!isEscenarioActual(esc) && <ArrowRight className="h-3 w-3" />}
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Vista Móvil (Tarjetas apiladas) */}
          <div className="grid gap-4 md:hidden tabular-nums">
            {escenarios.map((esc) => {
              const active = isEscenarioActual(esc);
              return (
                <div
                  key={esc.id}
                  className="p-4 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: active ? 'var(--blue-bg)' : 'var(--main-bg)',
                    borderColor: active ? 'var(--btn)' : 'var(--brackets)'
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold" style={{ color: 'var(--main-text)' }}>
                        {esc.titulo}
                      </h3>
                      <p className="text-[11px]" style={{ color: 'var(--gray)' }}>
                        {esc.subtitulo}
                      </p>
                    </div>
                    {active && (
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                      >
                        Actual
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex justify-between col-span-2">
                      <span style={{ color: 'var(--labels)' }}>Bruto total:</span>
                      <span className="font-bold" style={{ color: 'var(--main-text)' }}>
                        ${formatMXN(esc.bruto)}
                      </span>
                    </div>
                    <div className="flex justify-between col-span-2">
                      <span style={{ color: 'var(--labels)' }}>(-) ISR estimado:</span>
                      <span className="font-bold text-red-600 dark:text-red-400">
                        -${formatMXN(esc.isr)}
                      </span>
                    </div>
                  </div>

                  <div
                    className="p-3 rounded-lg border flex items-center justify-between"
                    style={{
                      backgroundColor: 'var(--teal-bg)',
                      borderColor: 'var(--teal-border)'
                    }}
                  >
                    <div>
                      <span
                        className="block text-[10px] font-bold uppercase"
                        style={{ color: 'var(--teal-dark)' }}
                      >
                        Neto Estimado
                      </span>
                      <span
                        className="block text-lg font-extrabold"
                        style={{ color: 'var(--teal-dark)' }}
                      >
                        ${formatMXN(esc.neto)} MXN
                      </span>
                    </div>
                    {esc.diferenciaNetaVsFiniquito > 0 && (
                      <span
                        className="text-[11px] font-bold px-2 py-1 rounded-full"
                        style={{
                          backgroundColor: 'var(--section-light)',
                          color: 'var(--blue-text)'
                        }}
                      >
                        +${formatMXN(esc.diferenciaNetaVsFiniquito)}
                      </span>
                    )}
                  </div>

                  {!active && (
                    <button
                      type="button"
                      onClick={() => handleSelect(esc)}
                      className="w-full py-2 rounded-lg text-xs font-bold border cursor-pointer"
                      style={{
                        backgroundColor: 'var(--section-light)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                    >
                      Cambiar a este escenario →
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--gray)' }}>
            * Comparativa calculada con los mismos datos salariales y antigüedad capturados, aplicando
            LFT vigente y retención estimada de ISR 2026 (Anexo 8 RMF y UMA ${results.umaDiaria?.toFixed(2) || '117.31'}).
          </p>
        </div>
      </div>
    </div>
  );
};

export default ScenarioComparisonModal;
