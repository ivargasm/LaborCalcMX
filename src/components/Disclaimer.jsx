import { AlertTriangle } from 'lucide-react';

const Disclaimer = () => {
  return (
    <section
      className="mt-6 p-5 rounded-2xl border border-l-4 flex items-start gap-3.5"
      style={{
        backgroundColor: 'var(--amber-bg)',
        borderColor: 'var(--amber-border)',
        borderLeftColor: 'var(--amber-accent)',
        boxShadow: '0 1px 3px 0 var(--shadow)'
      }}
    >
      <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--amber-text)' }} />
      <div className="space-y-1">
        <h2 className="text-sm font-bold" style={{ color: 'var(--amber-text)' }}>
          Aviso Legal e Informativo
        </h2>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--main-text)' }}>
          Esta calculadora proporciona estimaciones basadas en los datos ingresados y las fórmulas
          establecidas en la Ley Federal del Trabajo (LFT 2026). Los resultados son meramente
          informativos y no constituyen asesoría legal vinculante. Para casos específicos, rescisión
          laboral o controversias ante el Centro de Conciliación y Tribunales Laborales,
          recomendamos acudir a la <strong>PROFEDET</strong> o consultar con un abogado especialista
          en derecho laboral.
        </p>
      </div>
    </section>
  );
};

export default Disclaimer;
