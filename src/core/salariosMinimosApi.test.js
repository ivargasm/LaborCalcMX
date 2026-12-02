/* global process */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import handler from '../../api/salarios-minimos';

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

describe('GET /api/salarios-minimos', () => {
  const prevBanxico = process.env.BANXICO_TOKEN;
  const prevViteBanxico = process.env.VITE_BANXICO_TOKEN;

  beforeEach(() => {
    delete process.env.BANXICO_TOKEN;
    delete process.env.VITE_BANXICO_TOKEN;
  });

  afterEach(() => {
    if (prevBanxico !== undefined) process.env.BANXICO_TOKEN = prevBanxico;
    if (prevViteBanxico !== undefined) process.env.VITE_BANXICO_TOKEN = prevViteBanxico;
  });

  it('rechaza métodos distintos de GET con 405', async () => {
    const res = createMockRes();
    await handler({ method: 'POST' }, res);
    expect(res.statusCode).toBe(405);
    expect(res.headers.Allow).toBe('GET');
  });

  it('devuelve respaldo oficial 2026 con UMA y header de caché cuando no hay token', async () => {
    const res = createMockRes();
    await handler({ method: 'GET' }, res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toContain('s-maxage=86400');
    expect(res.body.general).toBe(315.04);
    expect(res.body.zlfn).toBe(472.83);
    expect(res.body.uma.diario).toBe(117.31);
    expect(res.body.actualizadoDesdeApi).toBe(false);
  });
});
