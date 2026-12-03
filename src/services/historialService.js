const STORAGE_KEY = 'laborcalcmx_casos_guardados_v1';
const MAX_CASOS = 50;

const getDefaultStorage = () => {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
};

const safeRead = (storage) => {
  const store = storage || getDefaultStorage();
  if (!store) return [];
  try {
    const raw = store.getItem(STORAGE_KEY);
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
    store.setItem(STORAGE_KEY, JSON.stringify(casos.slice(0, MAX_CASOS)));
    return true;
  } catch {
    return false;
  }
};

export const listarCasosGuardados = (storage) => {
  const casos = safeRead(storage);
  return [...casos].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
};

export const guardarCaso = ({ id, nombre, resumen, datos }, storage) => {
  const casos = listarCasosGuardados(storage);
  const now = Date.now();
  const nombreLimpio = (nombre || '').trim() || 'Cálculo sin título';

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

export const duplicarCaso = (id, storage) => {
  const casos = listarCasosGuardados(storage);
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

export const eliminarCaso = (id, storage) => {
  const casos = listarCasosGuardados(storage);
  const nuevos = casos.filter((c) => c.id !== id);
  safeWrite(nuevos, storage);
  return nuevos;
};
