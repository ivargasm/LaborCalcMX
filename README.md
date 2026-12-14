# LaborCalcMX ⚖️

Calculadora web gratuita, instalable (PWA) y compatible con Telegram Mini Apps para estimar **finiquitos, liquidaciones por despido/rescisión y aguinaldos en México**, fundamentada artículo por artículo en la **Ley Federal del Trabajo (LFT)**, la **Ley del Impuesto sobre la Renta (LISR 2026)** y el **Reglamento de la LISR (Art. 174)**.

Diseñada con una **interfaz dual** para acercar la ley a cualquier trabajador en segundos y, al mismo tiempo, ofrecer herramientas profesionales para áreas de **Recursos Humanos, contadores y abogados laboralistas**.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Tests](https://img.shields.io/badge/tests-48%20passing-teal.svg)

---

## 🎯 Características Principales

### Para Trabajadores (Modo Trabajador — Cero fricción)
- ✅ **Diagnóstico guiado en lenguaje llano:** Renuncia voluntaria, despido injustificado, presión/cambio unilateral de condiciones o negativa de reinstalación.
- ✅ **Finiquito y Vacaciones Dignas (Arts. 76–87 LFT):** Cálculo automático de antigüedad, tabla vigente de Vacaciones Dignas (desde 12 días en el año 1 hasta 32 días), aguinaldo proporcional, prima vacacional (25%) y días pendientes de la quincena en curso.
- ✅ **Indemnizaciones y Validador Art. 51/52 LFT:** Distingue despido ordinario (90 días de SDI + parámetro de conciliación de 45 días en CFCRL), negativa de reinstalación (Art. 49, incluyendo plataformas digitales) y rescisión imputable al patrón (90 días + 20 días/año) con catálogo de 8 causales y verificador del plazo legal de 30 días naturales.
- ✅ **Calculadora de Aguinaldo 2026 (Art. 87 LFT):** Soporta salario fijo o variable (promedio últimos 30 días), proporcionalidad exacta (con detección de año bisiesto), incidencias descontables vs. no descontables y alertas de cumplimiento legal.
- ✅ **Bruto, Exento en UMAs, ISR y Neto:** Calcula retenciones reales con la tarifa mensual Art. 96 (Anexo 8 RMF 2026), exenciones Art. 93 (30 UMAs aguinaldo, 15 UMAs prima vacacional, 90 UMAs/año por separación), Subsidio para el Empleo 2026 y protección al Salario Mínimo.
- ✅ **Comparativa Dual de ISR en Aguinaldo:** Contrasta en tiempo real el **Art. 174 RLISR** (Fracciones I–V) frente al **Art. 96 LISR**, indicando qué método retiene menos en diciembre.
- ✅ **PWA Offline y Compartición en 1 clic:** Instalable en Android/iOS, barra flotante móvil en tiempo real, y envío directo por **WhatsApp**, **Telegram** o `Web Share API`.

### Para RH, Contadores y Abogados Laboralistas (Modo Profesional)
- 💼 **Comparativa Lado a Lado (Mesa de Negociación):** Modal interactivo que contrasta los 4 escenarios legales (Renuncia, Conciliación 45 d, Despido Art. 48 y Rescisión/Reinstalación Art. 50) en Bruto, Exento, ISR, Neto y diferencia neta contra finiquito.
- 📄 **Exportación a PDF formal y `.TXT` auditable:** Generación 100% en cliente vía `jsPDF` (carga diferida) con fundamento legal, exento/gravado, aviso legal, datos de expediente (trabajador, empresa, puesto, folio) y bloque de firmas.
- 🗂️ **Historial de Casos Guardados (100% Privado):** Guarda, actualiza, busca, duplica y elimina hasta 50 expedientes por módulo localmente en el navegador (`localStorage`), sin enviar datos personales a ningún servidor.
- 🏛️ **Indicadores Oficiales Sincronizados:** Consulta automatizada vía Vercel Serverless Function (`/api/salarios-minimos`) a **Banxico SIE** (SMG General y ZLFN) e **INEGI** (UMA vigente e histórica respetando la entrada en vigor del 1 de febrero), con caché de 24 h y respaldo oficial garantizado.

---

## 🛠️ Stack Tecnológico y Arquitectura

- **Frontend:** React 19, Vite 6 (`@vitejs/plugin-react-swc`), Tailwind CSS v4, Lucide React
- **Estado Global:** Zustand 5 (`src/store/useStore.js`)
- **Motor de Dominio Puro:** Módulos sin dependencias de React/DOM en `src/core/` (`calculos.js`, `isr.js`, `aguinaldo.js`)
- **Documentos en Cliente:** `jsPDF` + `jspdf-autotable` con *dynamic import* (code splitting)
- **PWA & Mensajería:** `vite-plugin-pwa` (Workbox) + integración ligera con Telegram Mini Apps (`window.Telegram.WebApp`)
- **Backend Mínimo (BFF):** Vercel Serverless Function (`api/salarios-minimos.js`) protegiendo `BANXICO_TOKEN` como secret en servidor
- **Seguridad y Privacidad:** Arquitectura *Zero-Backend* para datos personales (PII), cabeceras HTTP de seguridad (`CSP`, `HSTS`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) en `vercel.json`
- **Pruebas:** Vitest 5 (`7` suites / `48` pruebas unitarias) + ESLint 9

---

## 🚀 Inicio Rápido

### Prerrequisitos

- Node.js 18+ (recomendado Node.js 20+)
- npm

### Instalación y Desarrollo

```bash
# Clonar el repositorio
git clone https://github.com/ivargasm/laborcalcmx.git
cd laborcalcmx

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

### Scripts Disponibles

```bash
npm run dev        # Servidor de desarrollo Vite
npm run build      # Compilación de producción (dist/) + Service Worker PWA
npm run preview    # Vista previa del build de producción
npm test           # Ejecuta las 48 pruebas unitarias con Vitest
npm run test:watch # Vitest en modo watch
npm run lint       # Análisis estático con ESLint
```

### Variables de Entorno (Despliegue en Vercel)

La aplicación funciona de inmediato con el respaldo oficial 2026 integrado. Para habilitar la consulta en vivo a **Banxico SIE** desde `/api/salarios-minimos`, configura la siguiente variable privada en Vercel (nunca con prefijo `VITE_`):

- `BANXICO_TOKEN`: Token gratuito del Sistema de Información Económica (SIE) de Banxico.

---

## 📁 Estructura del Proyecto

```text
LaborCalcMX/
├── api/
│   └── salarios-minimos.js          # Vercel Serverless Function (Banxico SIE + UMA INEGI)
├── docs/
│   └── ROADMAP.md                   # Decisiones de producto, canales y arquitectura
├── public/                          # Íconos PWA, favicon y og-image.png
├── src/
│   ├── core/                        # Motor jurídico-fiscal puro y pruebas (sin React/DOM)
│   │   ├── calculos.js              # LFT: fechas, Vacaciones Dignas, SDI, finiquito, liquidación
│   │   ├── isr.js                   # LISR 2026: exenciones UMAs, tarifa Art. 96, Subsidio, USMO
│   │   ├── aguinaldo.js             # Art. 87 LFT + comparativa Art. 96 LISR vs Art. 174 RLISR
│   │   ├── reportePdf.js            # Exportador PDF de Finiquito / Liquidación (jsPDF lazy)
│   │   ├── reporteTxt.js            # Exportador TXT de Finiquito / Liquidación
│   │   ├── reporteAguinaldoPdf.js   # Exportador PDF de Aguinaldo (jsPDF lazy)
│   │   ├── reporteAguinaldoTxt.js   # Exportador TXT de Aguinaldo
│   │   └── *.test.js                # Suite de pruebas unitarias (Vitest)
│   ├── components/
│   │   ├── WelcomeScreen.jsx        # Pantalla de bienvenida y diagnóstico LFT
│   │   ├── UnifiedCalculator.jsx    # Calculadora integral de Finiquito e Indemnización
│   │   ├── AguinaldoCalculator.jsx  # Calculadora dedicada de Aguinaldo + ISR dual
│   │   ├── ScenarioComparisonModal.jsx # Comparativa lado a lado de 4 escenarios
│   │   ├── SavedCasesDrawer.jsx     # Historial local privado de casos y expedientes
│   │   ├── Disclaimer.jsx           # Aviso legal e informativo
│   │   ├── ThemeButton.jsx          # Selector de tema claro/oscuro
│   │   └── BuyMeACoffeeButton.jsx   # Botón de apoyo al proyecto
│   ├── hooks/
│   │   └── useCalculos.js           # Puente reactivo (useMemo) hacia src/core/calculos.js
│   ├── services/
│   │   ├── salarioMinimoService.js  # Caché local 24h → /api/salarios-minimos → respaldo local
│   │   └── historialService.js      # Persistencia CRUD local (hasta 50 casos por módulo)
│   ├── store/
│   │   └── useStore.js              # Estado global con Zustand
│   ├── utils/
│   │   ├── shareSummary.js          # Formateo y compartición WhatsApp / Web Share / portapapeles
│   │   └── telegram.js              # Integración ligera con Telegram Mini Apps
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── vercel.json                      # Configuración Vercel y cabeceras HTTP de seguridad
└── vite.config.js                   # Vite + SWC + Tailwind v4 + VitePWA (Workbox)
```

---

## ⚖️ Marco Normativo Implementado

- **Ley Federal del Trabajo (LFT vigente):** Arts. 42 fracc. II, 47 fracc. X, 48, 49, 50, 51, 52, 76 (*Vacaciones Dignas*), 79, 80, 82, 84, 87, 89, 90, 99, 101, 162, 170, 473, 485, 486, 516, 517 fracc. II y 947.
- **Ley del Impuesto sobre la Renta (LISR 2026):** Arts. 93 fracc. XIII y XIV (exenciones en UMAs), 95 y 96 (Tarifa mensual Anexo 8 RMF 2026 y protección al SMG), y Decreto de Subsidio para el Empleo 2026.
- **Reglamento de la LISR (RLISR):** Art. 174 fracciones I a V (procedimiento opcional de retención en aguinaldo).
- **Ley para Determinar el Valor de la UMA:** Art. 5 (entrada en vigor el 1 de febrero de cada ejercicio).

---

## ⚠️ Aviso Legal

LaborCalcMX proporciona **estimaciones matemáticas con fines estrictamente informativos y orientadores**. Los resultados no constituyen asesoría jurídica ni dictamen fiscal vinculante. Para casos específicos, rescisión laboral o controversias ante el Centro de Conciliación y Tribunales Laborales, se recomienda acudir a la **PROFEDET** o consultar con un abogado especialista en derecho laboral.

---

## 🤝 Contribuir y Apoyar el Proyecto

Las contribuciones son bienvenidas vía Pull Request (asegúrate de ejecutar `npm test` y `npm run lint` antes de enviar cambios).

- ⭐ Da una estrella al repositorio
- ☕ [Invitarme un café](https://buymeacoffee.com/ivargasm)
- 📧 Contacto: `contacto@ivargasm.com`

Este proyecto está bajo la **Licencia MIT** ([LICENSE](./LICENSE)).

---

Hecho con ❤️ en México 🇲🇽
