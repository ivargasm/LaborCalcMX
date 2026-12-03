import { useMemo } from 'react';
import {
  parseLocalDate,
  getDiasVacacionesPorAntiguedad,
  calcularPeriodoLaboral,
  convertirASalarioDiario,
  calcularLiquidacion
} from '../core/calculos';

export {
  parseLocalDate,
  getDiasVacacionesPorAntiguedad,
  calcularPeriodoLaboral,
  convertirASalarioDiario,
  calcularLiquidacion
};

export const useCalculos = (datos) => {
  const {
    salarioDiario,
    extras,
    diasTrabajados,
    diasAguinaldo,
    diasTrabajadosAnio,
    diasVacaciones,
    diasVacacionesTrabajados,
    salarioMinimo,
    umaDiaria,
    diasTrabajadosNoPagados,
    tipoAccion
  } = datos;

  return useMemo(
    () =>
      calcularLiquidacion({
        salarioDiario,
        extras,
        diasTrabajados,
        diasAguinaldo,
        diasTrabajadosAnio,
        diasVacaciones,
        diasVacacionesTrabajados,
        salarioMinimo,
        umaDiaria,
        diasTrabajadosNoPagados,
        tipoAccion
      }),
    [
      salarioDiario,
      extras,
      diasTrabajados,
      diasAguinaldo,
      diasTrabajadosAnio,
      diasVacaciones,
      diasVacacionesTrabajados,
      salarioMinimo,
      umaDiaria,
      diasTrabajadosNoPagados,
      tipoAccion
    ]
  );
};
