const CACHE_KEY = 'laborcalcmx_salarios_minimos_v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

//Series oficiales del Sistema de Información Económica (SIE) de Banxico (CONASAMI)
const SERIE_SMG_GENERAL = 'SL11298'; // Salario mínimo general (pesos por día)
const SERIE_SMG_ZLFN = 'SL11295'; // Salario mínimo Zona Libre de la Frontera Norte (pesos por día)

export const SALARIOS_MINIMOS_FALLBACK = {
  anio: 2026,
  general: 315.04,
  zlfn: 472.83,
  fuente: 'CONASAMI',
  actualizadoDesdeApi: false
};

const parseBanxicoNumber = (raw) => {
  if (!raw || raw === 'N/E') return null;
  const cleaned = String(raw).replace(/,/g, '').trim();
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
};

const extractYearFromBanxicoDate = (fechaStr) => {
  if (!fechaStr) return null;
  // Formato Banxico: "DD/MM/YYYY"
  const parts = String(fechaStr).split('/');
  const year = parseInt(parts[parts.length - 1], 10);
  return Number.isFinite(year) && year >= 2020 ? year : null;
};

export const obtenerSalariosMinimosVigentes = async () => {
  const currentSystemYear = new Date().getFullYear();

  // 1. Verificar caché en localStorage
  try {
    const rawCache = localStorage.getItem(CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      const isFresh = Date.now() - (parsed.timestamp || 0) < CACHE_TTL_MS;
      const isSameOrNewerYear = parsed.data && parsed.data.anio >= currentSystemYear;
      if (isFresh && isSameOrNewerYear && parsed.data?.general > 0 && parsed.data?.zlfn > 0) {
        return {
          ...parsed.data,
          desactualizado: currentSystemYear > parsed.data.anio
        };
      }
    }
  } catch {
    // Ignorar errores de acceso a localStorage
  }

  // 2. Consultar API REST del SIE de Banxico si hay token configurado
  const token = import.meta.env.VITE_BANXICO_TOKEN?.trim();
  if (token) {
    try {
      const url = `https://www.banxico.org.mx/SieAPIRest/service/v1/series/${SERIE_SMG_GENERAL},${SERIE_SMG_ZLFN}/datos/oportuno?token=${encodeURIComponent(token)}`;
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json'
        }
      });

      if (response.ok) {
        const json = await response.json();
        const series = json?.bmx?.series || [];

        let general = null;
        let zlfn = null;
        let anioDetectado = null;

        for (const serie of series) {
          const ultimoDato = serie?.datos?.[0];
          const valor = parseBanxicoNumber(ultimoDato?.dato);
          const anioDato = extractYearFromBanxicoDate(ultimoDato?.fecha);

          if (serie.idSerie === SERIE_SMG_GENERAL && valor) {
            general = valor;
            if (anioDato) anioDetectado = anioDato;
          } else if (serie.idSerie === SERIE_SMG_ZLFN && valor) {
            zlfn = valor;
            if (anioDato && !anioDetectado) anioDetectado = anioDato;
          }
        }

        if (general && zlfn) {
          const anioFinal = Math.max(anioDetectado || currentSystemYear, SALARIOS_MINIMOS_FALLBACK.anio);
          // Si la API devuelve un año anterior a nuestro fallback 2026, conservamos el más reciente
          const usarApi = (anioDetectado || 0) >= SALARIOS_MINIMOS_FALLBACK.anio;
          const resultado = usarApi
            ? {
                anio: anioFinal,
                general,
                zlfn,
                fuente: 'Banxico SIE',
                actualizadoDesdeApi: true
              }
            : {
                ...SALARIOS_MINIMOS_FALLBACK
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
      // En caso de error de red o CORS, continuar al respaldo local
    }
  }

  // 3. Respaldo local garantizado
  return {
    ...SALARIOS_MINIMOS_FALLBACK,
    desactualizado: currentSystemYear > SALARIOS_MINIMOS_FALLBACK.anio
  };
};
