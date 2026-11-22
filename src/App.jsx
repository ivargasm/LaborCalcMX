import { useEffect } from 'react';
import { useStore } from './store/useStore';
import WelcomeScreen from './components/WelcomeScreen';
import UnifiedCalculator from './components/UnifiedCalculator';
import Disclaimer from './components/Disclaimer';
import { BuyMeACoffeeButton } from './components/BuyMeACoffeeButton';

function App() {
  const { isDark, currentStep, fetchSalariosMinimos } = useStore();

  useEffect(() => {
    fetchSalariosMinimos();
  }, [fetchSalariosMinimos]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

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
    <main className="min-h-screen transition-colors duration-300" style={{ backgroundColor: 'var(--main-bg)' }}>
      <section>
        {currentStep === 'unified' && <UnifiedCalculator />}
      </section>

      <div className="max-w-7xl mx-auto px-6 pb-12">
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