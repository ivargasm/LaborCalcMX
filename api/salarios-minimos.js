// Vercel Serverless Function: /api/salarios-minimos
// Consulta el Sistema de Información Económica (SIE) de Banxico desde el servidor
// manteniendo BANXICO_TOKEN privado (Secret en Vercel) y cacheado 24 h en el Edge.

const SERIE_SMG_GENERAL = 'SL11298'; // Salario mínimo general (pesos por día)
const SERIE_SMG_ZLFN = 'SL11295'; // Salario mínimo Zona Libre de la Frontera Norte (pesos por día)

const FALLBACK_DATA = {
  anio: 2026,
  general: 315.04,
  zlfn: 472.83,
  uma: {
    anio: 2026,
    diario: 117.31,
    mensual: 3566.22,
    anual: 42794.64,
    fuente: 'INEGI'
  },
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
  const parts = String(fechaStr).split('/');
  const year = parseInt(parts[parts.length - 1], 10);
  return Number.isFinite(year) && year >= 2020 ? year : null;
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

  if (!token) {
    return res.status(200).json(FALLBACK_DATA);
  }

  try {
    const url = `https://www.banxico.org.mx/SieAPIRest/service/v1/series/${SERIE_SMG_GENERAL},${SERIE_SMG_ZLFN}/datos/oportuno`;
    const response = await fetch(url, {
      headers: {
        'Bmx-Token': token,
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      return res.status(200).json(FALLBACK_DATA);
    }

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
      return res.status(200).json({
        anio: Math.max(anioDetectado || FALLBACK_DATA.anio, FALLBACK_DATA.anio),
        general,
        zlfn,
        uma: FALLBACK_DATA.uma,
        fuente: 'Banxico SIE',
        actualizadoDesdeApi: true
      });
    }

    return res.status(200).json(FALLBACK_DATA);
  } catch {
    return res.status(200).json(FALLBACK_DATA);
  }
}
