import { useEffect } from 'react';
import { useStore } from './store/useStore';
import {
  initTelegramMiniApp,
  syncTelegramThemeColors,
  syncTelegramBackButton
} from './utils/telegram';
import WelcomeScreen from './components/WelcomeScreen';
import UnifiedCalculator from './components/UnifiedCalculator';
import AguinaldoCalculator from './components/AguinaldoCalculator';
import Disclaimer from './components/Disclaimer';
import { BuyMeACoffeeButton } from './components/BuyMeACoffeeButton';

function App() {
  const { isDark, setIsDark, currentStep, setCurrentStep, fetchSalariosMinimos } = useStore();

  // Inicializar datos de salarios mínimos y Telegram Mini App (si aplica)
  useEffect(() => {
    fetchSalariosMinimos();
    const cleanupTelegram = initTelegramMiniApp(setIsDark);
    return () => {
      cleanupTelegram?.();
    };
  }, [fetchSalariosMinimos, setIsDark]);

  // Sincronizar tema claro/oscuro con DOM, barra de navegador (PWA) y Telegram Mini App
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0B1120' : '#1E3A8A');
    }

    syncTelegramThemeColors(isDark);
  }, [isDark]);

  // Sincronizar botón nativo de regreso en Telegram Mini App
  useEffect(() => {
    const cleanupBack = syncTelegramBackButton(currentStep !== 'welcome', () => {
      setCurrentStep('welcome');
    });
    return () => {
      cleanupBack?.();
    };
  }, [currentStep, setCurrentStep]);

  // Pantalla de bienvenida
  if (currentStep === 'welcome') {
    return (
      <div style={{ backgroundColor: 'var(--main-bg)' }}>
        <WelcomeScreen />
      </div>
    );
  }

  // Pantalla de cálculo
  return (
    <main
      className="min-h-screen transition-colors duration-300"
      style={{ backgroundColor: 'var(--main-bg)' }}
    >
      <section>
        {currentStep === 'unified' && <UnifiedCalculator />}
        {currentStep === 'aguinaldo' && <AguinaldoCalculator />}
      </section>

      <div className="max-w-7xl mx-auto px-6 pb-28 lg:pb-12">
        {/* Footer */}
        <Disclaimer />

        <section className="flex flex-col items-center justify-center mt-8">
          <h2 className="text-2xl font-bold mb-4" style={{ color: 'var(--main-text)' }}>
            ¡Apoya este proyecto! 🚀
          </h2>
          <BuyMeACoffeeButton />
        </section>
      </div>
    </main>
  );
}

export default App;
