import { useEffect, useState } from 'react';
import {
  X,
  FolderOpen,
  Save,
  Copy,
  Trash2,
  Search,
  Lock,
  Upload,
  CheckCircle2
} from 'lucide-react';

const formatMXN = (value) => {
  const num = Number(value) || 0;
  return num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

const formatFechaCorta = (timestamp) => {
  if (!timestamp) return '';
  try {
    return new Date(timestamp).toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return '';
  }
};

const SavedCasesDrawer = ({
  isOpen,
  onClose,
  casos,
  casoActivoId,
  suggestedName,
  onSaveCase,
  onLoadCase,
  onDuplicateCase,
  onDeleteCase,
  title = 'Casos y Expedientes Guardados',
  inputPlaceholder = 'Ej: Juan Pérez — Despido Dic 2026'
}) => {
  const [nombreCaso, setNombreCaso] = useState(suggestedName || '');
  const [busqueda, setBusqueda] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNombreCaso(suggestedName || '');
      setSavedNotice('');
    }
  }, [isOpen, suggestedName]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const casoActivo = casos.find((c) => c.id === casoActivoId) || null;

  const casosFiltrados = casos.filter((c) => {
    if (!busqueda.trim()) return true;
    const q = busqueda.toLowerCase();
    return (
      (c.nombre || '').toLowerCase().includes(q) ||
      (c.resumen?.escenario || '').toLowerCase().includes(q) ||
      (c.datos?.expediente?.empresa || '').toLowerCase().includes(q) ||
      (c.datos?.expediente?.folio || '').toLowerCase().includes(q)
    );
  });

  const handleSave = (actualizarExistente = false) => {
    const nombre = nombreCaso.trim() || suggestedName || 'Cálculo laboral';
    onSaveCase({
      id: actualizarExistente && casoActivo ? casoActivo.id : null,
      nombre
    });
    setSavedNotice(
      actualizarExistente && casoActivo
        ? 'Caso actualizado correctamente'
        : 'Caso guardado en tu historial'
    );
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end backdrop-blur-sm"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-casos-title"
    >
      <div
        className="w-full max-w-md h-full flex flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--section-light)',
          borderColor: 'var(--border-strong)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--brackets)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="p-2 rounded-xl"
              style={{ backgroundColor: 'var(--blue-bg)', color: 'var(--blue-text)' }}
            >
              <FolderOpen className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="drawer-casos-title"
                className="text-base font-extrabold"
                style={{ color: 'var(--main-text)' }}
              >
                {title}
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--gray)' }}>
                {casos.length} {casos.length === 1 ? 'caso guardado' : 'casos guardados'} en este
                dispositivo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border transition-colors hover:opacity-80 cursor-pointer"
            style={{
              backgroundColor: 'var(--main-bg)',
              borderColor: 'var(--brackets)',
              color: 'var(--main-text)'
            }}
            aria-label="Cerrar panel de casos"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Formulario rápido: Guardar cálculo actual */}
        <div
          className="p-5 border-b space-y-3"
          style={{
            backgroundColor: 'var(--main-bg)',
            borderColor: 'var(--brackets)'
          }}
        >
          <label
            className="block text-xs font-bold uppercase tracking-wider"
            style={{ color: 'var(--main-title)' }}
          >
            Guardar cálculo actual
          </label>
          <input
            type="text"
            value={nombreCaso}
            onChange={(e) => setNombreCaso(e.target.value)}
            placeholder={inputPlaceholder}
            className="w-full p-2.5 border rounded-lg text-sm font-medium"
            style={{
              backgroundColor: 'var(--section-light)',
              borderColor: 'var(--border-strong)',
              color: 'var(--main-text)'
            }}
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-opacity hover:opacity-95 cursor-pointer"
              style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
            >
              <Save className="h-3.5 w-3.5" />
              <span>Guardar nuevo</span>
            </button>

            {casoActivo && (
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border transition-opacity hover:opacity-90 cursor-pointer"
                style={{
                  backgroundColor: 'var(--teal-bg)',
                  borderColor: 'var(--teal-border)',
                  color: 'var(--teal-dark)'
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Actualizar actual</span>
              </button>
            )}
          </div>

          {savedNotice && (
            <p className="text-xs font-bold text-center" style={{ color: 'var(--teal-dark)' }}>
              ✓ {savedNotice}
            </p>
          )}
        </div>

        {/* Buscador */}
        {casos.length >= 3 && (
          <div className="px-5 pt-4">
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-lg border"
              style={{
                backgroundColor: 'var(--main-bg)',
                borderColor: 'var(--border-strong)'
              }}
            >
              <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--gray)' }} />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre, empresa o folio..."
                className="w-full text-xs outline-none bg-transparent"
                style={{ color: 'var(--main-text)' }}
              />
            </div>
          </div>
        )}

        {/* Lista de casos guardados */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {casosFiltrados.length === 0 ? (
            <div
              className="p-6 rounded-2xl border text-center space-y-2"
              style={{
                backgroundColor: 'var(--main-bg)',
                borderColor: 'var(--brackets)'
              }}
            >
              <FolderOpen className="h-8 w-8 mx-auto opacity-50" style={{ color: 'var(--gray)' }} />
              <p className="text-sm font-bold" style={{ color: 'var(--main-text)' }}>
                {casos.length === 0 ? 'Aún no tienes casos guardados' : 'Sin coincidencias'}
              </p>
              <p className="text-xs" style={{ color: 'var(--gray)' }}>
                {casos.length === 0
                  ? 'Guarda tus cálculos arriba para consultarlos, compararlos o reabrirlos en un clic.'
                  : 'Intenta con otro nombre, empresa o número de folio.'}
              </p>
            </div>
          ) : (
            casosFiltrados.map((caso) => {
              const isCurrent = caso.id === casoActivoId;
              return (
                <div
                  key={caso.id}
                  className="p-4 rounded-xl border space-y-3 transition-colors"
                  style={{
                    backgroundColor: isCurrent ? 'var(--blue-bg)' : 'var(--main-bg)',
                    borderColor: isCurrent ? 'var(--btn)' : 'var(--brackets)'
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3
                          className="text-sm font-extrabold truncate"
                          style={{ color: 'var(--main-text)' }}
                        >
                          {caso.nombre}
                        </h3>
                        {isCurrent && (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                            style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                          >
                            Abierto
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--gray)' }}>
                        {caso.resumen?.escenario || 'Cálculo laboral'} •{' '}
                        {formatFechaCorta(caso.updatedAt)}
                      </p>
                      {(caso.datos?.expediente?.empresa || caso.datos?.expediente?.folio) && (
                        <p className="text-[11px] truncate" style={{ color: 'var(--labels)' }}>
                          {[caso.datos.expediente.empresa, caso.datos.expediente.folio]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className="p-2.5 rounded-lg border flex items-center justify-between text-xs tabular-nums"
                    style={{
                      backgroundColor: 'var(--section-light)',
                      borderColor: 'var(--brackets)'
                    }}
                  >
                    <div>
                      <span className="block text-[10px]" style={{ color: 'var(--gray)' }}>
                        Bruto: ${formatMXN(caso.resumen?.bruto)}
                      </span>
                      <span className="block font-extrabold" style={{ color: 'var(--teal-dark)' }}>
                        Neto: ${formatMXN(caso.resumen?.neto)} MXN
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--labels)' }}>
                      {caso.resumen?.antiguedad || '0.00 años'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadCase(caso);
                        onClose();
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-opacity hover:opacity-95 cursor-pointer"
                      style={{ backgroundColor: 'var(--btn)', color: 'var(--btn-text)' }}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Cargar caso</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicateCase(caso.id)}
                      className="p-2 rounded-lg border transition-opacity hover:opacity-80 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--section-light)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--main-text)'
                      }}
                      title="Duplicar caso"
                      aria-label="Duplicar caso"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteCase(caso.id)}
                      className="p-2 rounded-lg border text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'var(--section-light)',
                        borderColor: 'var(--border-strong)'
                      }}
                      title="Eliminar caso"
                      aria-label="Eliminar caso"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Privacy Footer */}
        <div
          className="px-5 py-3 border-t flex items-center gap-2 text-[11px]"
          style={{
            backgroundColor: 'var(--main-bg)',
            borderColor: 'var(--brackets)',
            color: 'var(--gray)'
          }}
        >
          <Lock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--teal-dark)' }} />
          <span>
            Almacenamiento 100% local en este navegador. Tus expedientes no se envían a ningún
            servidor.
          </span>
        </div>
      </div>
    </div>
  );
};

export default SavedCasesDrawer;
