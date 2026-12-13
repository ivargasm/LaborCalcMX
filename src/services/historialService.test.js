import { describe, it, expect } from 'vitest';
import {
  listarCasosGuardados,
  guardarCaso,
  duplicarCaso,
  eliminarCaso,
  listarCasosAguinaldo,
  guardarCasoAguinaldo,
  duplicarCasoAguinaldo,
  eliminarCasoAguinaldo
} from './historialService';

const createMemoryStorage = () => {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key)
  };
};

describe('historialService (Casos guardados localmente)', () => {
  it('guarda, lista, actualiza, duplica y elimina casos correctamente', () => {
    const store = createMemoryStorage();

    expect(listarCasosGuardados(store)).toEqual([]);

    // 1. Guardar nuevo caso
    const { caso: c1, casos: lista1 } = guardarCaso(
      {
        nombre: 'Juan Pérez — Despido',
        resumen: { escenario: 'Despido Art. 48', bruto: 150000, isr: 12000, neto: 138000 },
        datos: { montoSalarioInput: 1000, periodicidadSalario: 'diario' }
      },
      store
    );
    expect(lista1).toHaveLength(1);
    expect(c1.nombre).toBe('Juan Pérez — Despido');

    // 2. Actualizar caso existente por ID
    const { caso: c1Edit, casos: lista2 } = guardarCaso(
      {
        id: c1.id,
        nombre: 'Juan Pérez — Rescisión Art. 51',
        resumen: { escenario: 'Rescisión Art. 51', bruto: 240000, isr: 20000, neto: 220000 },
        datos: { montoSalarioInput: 1200, periodicidadSalario: 'diario' }
      },
      store
    );
    expect(lista2).toHaveLength(1);
    expect(c1Edit.id).toBe(c1.id);
    expect(c1Edit.nombre).toBe('Juan Pérez — Rescisión Art. 51');

    // 3. Duplicar caso
    const { caso: copia, casos: lista3 } = duplicarCaso(c1.id, store);
    expect(lista3).toHaveLength(2);
    expect(copia.id).not.toBe(c1.id);
    expect(copia.nombre).toBe('Juan Pérez — Rescisión Art. 51 (copia)');
    expect(copia.datos.montoSalarioInput).toBe(1200);

    // 4. Eliminar caso
    const lista4 = eliminarCaso(copia.id, store);
    expect(lista4).toHaveLength(1);
    expect(lista4[0].id).toBe(c1.id);
  });

  it('mantiene el historial de aguinaldo aislado del historial de liquidaciones', () => {
    const store = createMemoryStorage();

    guardarCaso(
      {
        nombre: 'Caso Finiquito',
        resumen: { escenario: 'Finiquito', bruto: 10000, isr: 500, neto: 9500 },
        datos: {}
      },
      store
    );

    const { caso: ag1, casos: listaAg1 } = guardarCasoAguinaldo(
      {
        nombre: 'María López — Aguinaldo 2026',
        resumen: { escenario: 'Aguinaldo 2026 (Art. 174)', bruto: 15000, isr: 1800, neto: 13200 },
        datos: { montoSalarioInput: 30000, periodicidadSalario: 'mensual' }
      },
      store
    );

    expect(listaAg1).toHaveLength(1);
    expect(listarCasosGuardados(store)).toHaveLength(1);
    expect(listarCasosAguinaldo(store)).toHaveLength(1);

    const { caso: agCopia, casos: listaAg2 } = duplicarCasoAguinaldo(ag1.id, store);
    expect(listaAg2).toHaveLength(2);
    expect(agCopia.nombre).toBe('María López — Aguinaldo 2026 (copia)');

    const listaAg3 = eliminarCasoAguinaldo(agCopia.id, store);
    expect(listaAg3).toHaveLength(1);
    expect(listarCasosGuardados(store)).toHaveLength(1);
  });
});
