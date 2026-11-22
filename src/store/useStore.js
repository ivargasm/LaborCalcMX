import { create } from 'zustand';

export const useStore = create((set, get) => ({
  // Estado del tema
  isDark: false,
  toggleTheme: () => set((state) => ({ isDark: !state.isDark })),
  
  // Estado del flujo de navegación
  currentStep: 'welcome', // 'welcome', 'unified'
  initialScenario: 'finiquito', // 'finiquito' | 'despido_ordinario' | 'rescision_patron' | 'negativa_reinstalacion'
  setCurrentStep: (step) => set({ currentStep: step }),
  startWithScenario: (scenario) =>
    set({
      initialScenario: scenario,
      currentStep: 'unified'
    }),
  
  // Datos compartidos
  sharedData: {
    fechaEntrada: '',
    fechaSalida: '',
    salarioDiario: 0,
    diasAguinaldo: 15,
    diasVacaciones: 12,
    salarioMinimo: 315.04,
  },
  
  updateSharedData: (data) => set((state) => ({
    sharedData: { ...state.sharedData, ...data }
  })),
  
  // Resetear datos
  resetData: () => set({
    currentStep: 'welcome',
    sharedData: {
      fechaEntrada: '',
      fechaSalida: '',
      salarioDiario: 0,
      diasAguinaldo: 15,
      diasVacaciones: 12,
      salarioMinimo: 315.04,
    }
  }),
  
  // Validar si los datos básicos están completos
  isBasicDataComplete: () => {
    const { sharedData } = get();
    return sharedData.fechaEntrada && sharedData.fechaSalida && sharedData.salarioDiario > 0;
  }
}));