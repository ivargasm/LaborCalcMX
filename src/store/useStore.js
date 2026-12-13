import { create } from 'zustand';
import {
  SALARIOS_MINIMOS_FALLBACK,
  obtenerSalariosMinimosVigentes
} from '../services/salarioMinimoService';

const MODO_STORAGE_KEY = 'laborcalcmx_modo_app';

const getInitialModo = () => {
  try {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(MODO_STORAGE_KEY) === 'profesional'
        ? 'profesional'
        : 'trabajador';
    }
  } catch {
    // Ignorar errores de localStorage
  }
  return 'trabajador';
};

export const useStore = create((set, get) => ({
  // Estado del tema
  isDark: false,
  setIsDark: (isDark) => set({ isDark: Boolean(isDark) }),
  toggleTheme: () => set((state) => ({ isDark: !state.isDark })),

  // Modo de interfaz: 'trabajador' (estándar) | 'profesional' (RH, Contadores y Abogados)
  modoApp: getInitialModo(),
  setModoApp: (modo) => {
    const validModo = modo === 'profesional' ? 'profesional' : 'trabajador';
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(MODO_STORAGE_KEY, validModo);
      }
    } catch {
      // Ignorar errores de localStorage
    }
    set({ modoApp: validModo });
  },

  // Estado del flujo de navegación
  currentStep: 'welcome', // 'welcome', 'unified', 'aguinaldo'
  initialScenario: 'finiquito', // 'finiquito' | 'despido_ordinario' | 'rescision_patron' | 'negativa_reinstalacion'
  setCurrentStep: (step) => set({ currentStep: step }),
  startWithScenario: (scenario) =>
    set({
      initialScenario: scenario,
      currentStep: 'unified'
    }),
  openAguinaldoCalculator: () =>
    set({
      currentStep: 'aguinaldo'
    }),

  // Salarios mínimos vigentes (sincronizados con Banxico SIE o respaldo local)
  salariosMinimosVigentes: {
    ...SALARIOS_MINIMOS_FALLBACK,
    desactualizado: new Date().getFullYear() > SALARIOS_MINIMOS_FALLBACK.anio,
    cargando: false
  },

  fetchSalariosMinimos: async () => {
    set((state) => ({
      salariosMinimosVigentes: { ...state.salariosMinimosVigentes, cargando: true }
    }));
    const datos = await obtenerSalariosMinimosVigentes();
    set((state) => ({
      salariosMinimosVigentes: {
        ...datos,
        cargando: false
      },
      sharedData: {
        ...state.sharedData,
        salarioMinimo: datos.general
      }
    }));
  },

  // Datos compartidos
  sharedData: {
    fechaEntrada: '',
    fechaSalida: '',
    salarioDiario: 0,
    diasAguinaldo: 15,
    diasVacaciones: 12,
    salarioMinimo: SALARIOS_MINIMOS_FALLBACK.general
  },

  updateSharedData: (data) =>
    set((state) => ({
      sharedData: { ...state.sharedData, ...data }
    })),

  // Resetear datos
  resetData: () =>
    set((state) => ({
      currentStep: 'welcome',
      sharedData: {
        fechaEntrada: '',
        fechaSalida: '',
        salarioDiario: 0,
        diasAguinaldo: 15,
        diasVacaciones: 12,
        salarioMinimo: state.salariosMinimosVigentes.general
      }
    })),

  // Validar si los datos básicos están completos
  isBasicDataComplete: () => {
    const { sharedData } = get();
    return sharedData.fechaEntrada && sharedData.fechaSalida && sharedData.salarioDiario > 0;
  }
}));
