const STORAGE_KEY_LIQUIDACIONES = 'laborcalcmx_casos_guardados_v1';
const STORAGE_KEY_AGUINALDO = 'laborcalcmx_casos_aguinaldo_v1';
const MAX_CASOS = 50;

const getDefaultStorage = () => {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
};

const createHistorialStore = (storageKey, defaultTitle = 'Cálculo sin título') => {
  const safeRead = (storage) => {
    const store = storage || getDefaultStorage();
    if (!store) return [];
    try {
      const raw = store.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const safeWrite = (casos, storage) => {
    const store = storage || getDefaultStorage();
    if (!store) return false;
    try {
      store.setItem(storageKey, JSON.stringify(casos.slice(0, MAX_CASOS)));
      return true;
    } catch {
      return false;
    }
  };

  const listar = (storage) => {
    const casos = safeRead(storage);
    return [...casos].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  };

  const guardar = ({ id, nombre, resumen, datos }, storage) => {
    const casos = listar(storage);
    const now = Date.now();
    const nombreLimpio = (nombre || '').trim() || defaultTitle;

    if (id) {
      const idx = casos.findIndex((c) => c.id === id);
      if (idx !== -1) {
        const actualizado = {
          ...casos[idx],
          nombre: nombreLimpio,
          updatedAt: now,
          resumen,
          datos
        };
        const nuevos = [actualizado, ...casos.filter((c) => c.id !== id)];
        safeWrite(nuevos, storage);
        return { caso: actualizado, casos: nuevos };
      }
    }

    const nuevoCaso = {
      id: `caso_${now}_${Math.random().toString(36).slice(2, 7)}`,
      nombre: nombreLimpio,
      createdAt: now,
      updatedAt: now,
      resumen,
      datos
    };

    const nuevos = [nuevoCaso, ...casos].slice(0, MAX_CASOS);
    safeWrite(nuevos, storage);
    return { caso: nuevoCaso, casos: nuevos };
  };

  const duplicar = (id, storage) => {
    const casos = listar(storage);
    const original = casos.find((c) => c.id === id);
    if (!original) return { caso: null, casos };

    const now = Date.now();
    const copia = {
      ...original,
      id: `caso_${now}_${Math.random().toString(36).slice(2, 7)}`,
      nombre: `${original.nombre} (copia)`,
      createdAt: now,
      updatedAt: now,
      datos: JSON.parse(JSON.stringify(original.datos || {})),
      resumen: { ...(original.resumen || {}) }
    };

    const nuevos = [copia, ...casos].slice(0, MAX_CASOS);
    safeWrite(nuevos, storage);
    return { caso: copia, casos: nuevos };
  };

  const eliminar = (id, storage) => {
    const casos = listar(storage);
    const nuevos = casos.filter((c) => c.id !== id);
    safeWrite(nuevos, storage);
    return nuevos;
  };

  return { listar, guardar, duplicar, eliminar };
};

const liquidacionesStore = createHistorialStore(STORAGE_KEY_LIQUIDACIONES, 'Cálculo sin título');
const aguinaldoStore = createHistorialStore(STORAGE_KEY_AGUINALDO, 'Aguinaldo sin título');

export const listarCasosGuardados = liquidacionesStore.listar;
export const guardarCaso = liquidacionesStore.guardar;
export const duplicarCaso = liquidacionesStore.duplicar;
export const eliminarCaso = liquidacionesStore.eliminar;

export const listarCasosAguinaldo = aguinaldoStore.listar;
export const guardarCasoAguinaldo = aguinaldoStore.guardar;
export const duplicarCasoAguinaldo = aguinaldoStore.duplicar;
export const eliminarCasoAguinaldo = aguinaldoStore.eliminar;
