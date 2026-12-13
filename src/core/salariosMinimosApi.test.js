/* global process */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import handler, {
  getAnioVigenteUma,
  parsearRespuestaUma
} from '../../api/salarios-minimos';

const createMockRes = () => {
  const headers = {};
  let statusCode = 200;
  let body = null;
  return {
    headers,
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
    setHeader(key, val) {
      headers[key] = val;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    }
  };
};

const SAMPLE_UMA_PAYLOAD = {
  data: [
    { year: 2027, value: 122.0, daily: 122.0, monthly: 3708.8, annual: 44505.6 },
    { year: 2026, value: 117.31, daily: 117.31, monthly: 3566.22, annual: 42794.64 },
    { year: 2025, value: 113.14, daily: 113.14, monthly: 3439.46, annual: 41273.52 },
    { year: 2024, value: 108.57, daily: 108.57, monthly: 3300.53, annual: 39606.36 }
  ],
  meta: { total: 4, current_year: 2027 }
};

describe('Reglas de vigencia y parseo de UMA (valoresuma.com.mx)', () => {
  it('respeta la entrada en vigor el 1 de febrero (en enero sigue vigente el año anterior)', () => {
    expect(getAnioVigenteUma(new Date(2027, 0, 15))).toBe(2026); // 15 enero 2027 -> UMA 2026
    expect(getAnioVigenteUma(new Date(2027, 1, 1))).toBe(2027); // 1 febrero 2027 -> UMA 2027
    expect(getAnioVigenteUma(new Date(2026, 11, 13))).toBe(2026); // 13 diciembre 2026 -> UMA 2026
  });

  it('selecciona la UMA vigente según fecha y construye el histórico completo', () => {
    const enEnero2027 = parsearRespuestaUma(SAMPLE_UMA_PAYLOAD, new Date(2027, 0, 15));
    expect(enEnero2027.anio).toBe(2026);
    expect(enEnero2027.diario).toBe(117.31);
    expect(enEnero2027.actualizadoDesdeApi).toBe(true);
    expect(enEnero2027.historico[2024]).toBe(108.57);
    expect(enEnero2027.historico[2025]).toBe(113.14);
    expect(enEnero2027.historico[2026]).toBe(117.31);

    const enFebrero2027 = parsearRespuestaUma(SAMPLE_UMA_PAYLOAD, new Date(2027, 1, 1));
    expect(enFebrero2027.anio).toBe(2027);
    expect(enFebrero2027.diario).toBe(122.0);
  });

  it('rechaza payloads inválidos o fuera de rango para caer al respaldo seguro', () => {
    expect(parsearRespuestaUma({ data: [] })).toBeNull();
    expect(
      parsearRespuestaUma({
        data: [{ year: 2026, daily: 99999, monthly: 100, annual: 10 }]
      })
    ).toBeNull();
  });
});

describe('GET /api/salarios-minimos', () => {
  const prevBanxico = process.env.BANXICO_TOKEN;
  const prevViteBanxico = process.env.VITE_BANXICO_TOKEN;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    delete process.env.BANXICO_TOKEN;
    delete process.env.VITE_BANXICO_TOKEN;
  });

  afterEach(() => {
    if (prevBanxico !== undefined) process.env.BANXICO_TOKEN = prevBanxico;
    if (prevViteBanxico !== undefined) process.env.VITE_BANXICO_TOKEN = prevViteBanxico;
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('rechaza métodos distintos de GET con 405', async () => {
    const res = createMockRes();
    await handler({ method: 'POST' }, res);
    expect(res.statusCode).toBe(405);
    expect(res.headers.Allow).toBe('GET');
  });

  it('devuelve respaldo oficial 2026 con UMA y header de caché cuando no hay token y falla la API de UMA', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network offline'));

    const res = createMockRes();
    await handler({ method: 'GET' }, res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toContain('s-maxage=86400');
    expect(res.body.general).toBe(315.04);
    expect(res.body.zlfn).toBe(472.83);
    expect(res.body.uma.diario).toBe(117.31);
    expect(res.body.uma.actualizadoDesdeApi).toBe(false);
    expect(res.body.actualizadoDesdeApi).toBe(false);
  });

  it('actualiza la UMA desde valoresuma.com.mx aunque no exista BANXICO_TOKEN', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => SAMPLE_UMA_PAYLOAD
    });

    const res = createMockRes();
    await handler({ method: 'GET' }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.general).toBe(315.04);
    expect(res.body.actualizadoDesdeApi).toBe(false);
    expect(res.body.uma.actualizadoDesdeApi).toBe(true);
    expect(res.body.uma.diario).toBe(117.31);
    expect(res.body.uma.historico[2025]).toBe(113.14);
  });

  it('consulta Banxico SIE y valoresuma.com.mx en paralelo cuando existe BANXICO_TOKEN', async () => {
    process.env.BANXICO_TOKEN = 'test-token';

    globalThis.fetch = vi.fn().mockImplementation(async (url) => {
      if (String(url).includes('banxico.org.mx')) {
        return {
          ok: true,
          json: async () => ({
            bmx: {
              series: [
                { idSerie: 'SL11298', datos: [{ fecha: '01/01/2026', dato: '315.04' }] },
                { idSerie: 'SL11295', datos: [{ fecha: '01/01/2026', dato: '472.83' }] }
              ]
            }
          })
        };
      }
      return {
        ok: true,
        json: async () => SAMPLE_UMA_PAYLOAD
      };
    });

    const res = createMockRes();
    await handler({ method: 'GET' }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.actualizadoDesdeApi).toBe(true);
    expect(res.body.fuente).toBe('Banxico SIE');
    expect(res.body.uma.actualizadoDesdeApi).toBe(true);
    expect(res.body.uma.diario).toBe(117.31);
  });
});
