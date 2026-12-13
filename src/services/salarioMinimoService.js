const CACHE_KEY = 'laborcalcmx_salarios_minimos_v3';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

export const SALARIOS_MINIMOS_FALLBACK = {
  anio: 2026,
  general: 315.04,
  zlfn: 472.83,
  uma: {
    anio: 2026,
    diario: 117.31,
    mensual: 3566.22,
    anual: 42794.64,
    fuente: 'INEGI',
    actualizadoDesdeApi: false,
    historico: {
      2024: 108.57,
      2025: 113.14,
      2026: 117.31
    }
  },
  fuente: 'CONASAMI',
  actualizadoDesdeApi: false
};

export const obtenerSalariosMinimosVigentes = async () => {
  const currentSystemYear = new Date().getFullYear();

  // 1. Verificar caché en localStorage (permite carga instantánea y uso offline en PWA)
  try {
    const rawCache = localStorage.getItem(CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      const isFresh = Date.now() - (parsed.timestamp || 0) < CACHE_TTL_MS;
      const isSameOrNewerYear = parsed.data && parsed.data.anio >= currentSystemYear;
      if (isFresh && isSameOrNewerYear && parsed.data?.general > 0 && parsed.data?.zlfn > 0) {
        return {
          ...SALARIOS_MINIMOS_FALLBACK,
          ...parsed.data,
          desactualizado: currentSystemYear > parsed.data.anio
        };
      }
    }
  } catch {
    // Ignorar errores de acceso a localStorage
  }

  // 2. Consultar nuestra Vercel Serverless Function (/api/salarios-minimos)
  // El token BANXICO_TOKEN vive solo en el servidor como Secret y nunca se expone al navegador
  try {
    const response = await fetch('/api/salarios-minimos', {
      headers: {
        Accept: 'application/json'
      }
    });

    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('application/json')) {
      const data = await response.json();
      if (Number(data?.general) > 0 && Number(data?.zlfn) > 0) {
        const resultado = {
          anio: Number(data.anio) || SALARIOS_MINIMOS_FALLBACK.anio,
          general: Number(data.general),
          zlfn: Number(data.zlfn),
          uma: {
            ...SALARIOS_MINIMOS_FALLBACK.uma,
            ...(data.uma || {}),
            historico: {
              ...SALARIOS_MINIMOS_FALLBACK.uma.historico,
              ...(data.uma?.historico || {})
            }
          },
          fuente: data.fuente || 'CONASAMI',
          actualizadoDesdeApi: Boolean(data.actualizadoDesdeApi)
        };

        try {
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({
              timestamp: Date.now(),
              data: resultado
            })
          );
        } catch {
          // Ignorar errores de escritura en localStorage
        }

        return {
          ...resultado,
          desactualizado: currentSystemYear > resultado.anio
        };
      }
    }
  } catch {
    // En modo offline o desarrollo sin Vercel Functions, continuar al respaldo local
  }

  // 3. Respaldo local garantizado
  return {
    ...SALARIOS_MINIMOS_FALLBACK,
    desactualizado: currentSystemYear > SALARIOS_MINIMOS_FALLBACK.anio
  };
};
