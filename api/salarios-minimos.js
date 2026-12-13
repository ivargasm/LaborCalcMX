/* global process */
// Vercel Serverless Function: /api/salarios-minimos
// Consulta en paralelo:
// 1) Sistema de Información Económica (SIE) de Banxico para Salarios Mínimos (con BANXICO_TOKEN privado)
// 2) https://valoresuma.com.mx/api/v1/uma para el valor vigente e histórico de la UMA (INEGI)
// Todo cacheado 24 h en el Edge de Vercel y con respaldo local garantizado.

const SERIE_SMG_GENERAL = 'SL11298'; // Salario mínimo general (pesos por día)
const SERIE_SMG_ZLFN = 'SL11295'; // Salario mínimo Zona Libre de la Frontera Norte (pesos por día)
const URL_API_UMA = 'https://valoresuma.com.mx/api/v1/uma';
const FETCH_TIMEOUT_MS = 4000;

export const UMA_HISTORICO_FALLBACK = {
  2024: 108.57,
  2025: 113.14,
  2026: 117.31
};

export const FALLBACK_DATA = {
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
    historico: { ...UMA_HISTORICO_FALLBACK }
  },
  fuente: 'CONASAMI',
  actualizadoDesdeApi: false
};

const createTimeoutSignal = (ms) => {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  return undefined;
};

const parseBanxicoNumber = (raw) => {
  if (!raw || raw === 'N/E') return null;
  const cleaned = String(raw).replace(/,/g, '').trim();
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
};

const extractYearFromBanxicoDate = (fechaStr) => {
  if (!fechaStr) return null;
  const parts = String(fechaStr).split('/');
  const year = parseInt(parts[parts.length - 1], 10);
  return Number.isFinite(year) && year >= 2020 ? year : null;
};

// La UMA actualizada entra en vigor el 1 de febrero de cada año (Art. 5 Ley para Determinar el Valor de la UMA).
// Durante enero sigue vigente la UMA del año inmediato anterior.
export const getAnioVigenteUma = (fecha = new Date()) => {
  const anio = fecha.getFullYear();
  const mes = fecha.getMonth(); // 0 = enero
  return mes === 0 ? anio - 1 : anio;
};

export const parsearRespuestaUma = (json, fecha = new Date()) => {
  const rows = Array.isArray(json?.data) ? json.data : [];
  if (rows.length === 0) return null;

  const validos = rows
    .map((item) => ({
      anio: Number(item?.year),
      diario: Number(item?.daily ?? item?.value),
      mensual: Number(item?.monthly),
      anual: Number(item?.annual)
    }))
    .filter(
      (r) =>
        Number.isInteger(r.anio) &&
        r.anio >= 2016 &&
        r.anio <= 2100 &&
        Number.isFinite(r.diario) &&
        r.diario >= 50 &&
        r.diario <= 1000 &&
        Number.isFinite(r.mensual) &&
        r.mensual > r.diario &&
        Number.isFinite(r.anual) &&
        r.anual > r.mensual
    )
    .sort((a, b) => b.anio - a.anio);

  if (validos.length === 0) return null;

  const historico = { ...UMA_HISTORICO_FALLBACK };
  for (const r of validos) {
    historico[r.anio] = r.diario;
  }

  const anioObjetivo = getAnioVigenteUma(fecha);
  const vigente =
    validos.find((r) => r.anio === anioObjetivo) ||
    validos.find((r) => r.anio <= anioObjetivo) ||
    null;

  if (!vigente) return null;

  // Evitar degradar a un año anterior al respaldo cuando el año vigente ya es igual o superior al respaldo
  if (anioObjetivo >= FALLBACK_DATA.uma.anio && vigente.anio < FALLBACK_DATA.uma.anio) {
    return null;
  }

  return {
    anio: vigente.anio,
    diario: vigente.diario,
    mensual: vigente.mensual,
    anual: vigente.anual,
    fuente: 'INEGI (vía valoresuma.com.mx)',
    actualizadoDesdeApi: true,
    historico
  };
};

const fetchUmaVigente = async (fecha = new Date()) => {
  try {
    const response = await fetch(URL_API_UMA, {
      headers: { Accept: 'application/json' },
      signal: createTimeoutSignal(FETCH_TIMEOUT_MS)
    });
    if (!response.ok) return FALLBACK_DATA.uma;

    const json = await response.json();
    return parsearRespuestaUma(json, fecha) || FALLBACK_DATA.uma;
  } catch {
    return FALLBACK_DATA.uma;
  }
};

const fetchSalariosBanxico = async (token) => {
  if (!token) return null;

  try {
    const url = `https://www.banxico.org.mx/SieAPIRest/service/v1/series/${SERIE_SMG_GENERAL},${SERIE_SMG_ZLFN}/datos/oportuno`;
    const response = await fetch(url, {
      headers: {
        'Bmx-Token': token,
        Accept: 'application/json'
      },
      signal: createTimeoutSignal(FETCH_TIMEOUT_MS)
    });

    if (!response.ok) return null;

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

    if (general && zlfn && (anioDetectado || 0) >= FALLBACK_DATA.anio) {
      return {
        anio: Math.max(anioDetectado || FALLBACK_DATA.anio, FALLBACK_DATA.anio),
        general,
        zlfn,
        fuente: 'Banxico SIE',
        actualizadoDesdeApi: true
      };
    }

    return null;
  } catch {
    return null;
  }
};

export default async function handler(req, res) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Cacheo en Edge de Vercel por 24 horas (stale-while-revalidate 12 horas)
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=43200');

  // Priorizar variable privada BANXICO_TOKEN; mantener compatibilidad temporal si aún existe VITE_BANXICO_TOKEN
  const token = (process.env.BANXICO_TOKEN || process.env.VITE_BANXICO_TOKEN || '').trim();

  const [salariosBanxico, umaVigente] = await Promise.all([
    fetchSalariosBanxico(token),
    fetchUmaVigente()
  ]);

  if (salariosBanxico) {
    return res.status(200).json({
      ...salariosBanxico,
      uma: umaVigente
    });
  }

  return res.status(200).json({
    ...FALLBACK_DATA,
    uma: umaVigente
  });
}
