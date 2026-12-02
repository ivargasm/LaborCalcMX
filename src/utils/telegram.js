// Integración ligera con Telegram Mini Apps (window.Telegram.WebApp)

export const getTelegramWebApp = () => {
  if (typeof window === 'undefined') return null;
  const tg = window.Telegram?.WebApp;
  if (!tg) return null;
  // Verificar que realmente está corriendo dentro de Telegram y no solo con el script cargado en navegador
  const isInsideTelegram =
    Boolean(tg.initData) || (tg.platform && tg.platform !== 'unknown');
  return isInsideTelegram ? tg : null;
};

export const initTelegramMiniApp = (onThemeChange) => {
  const tg = getTelegramWebApp();
  if (!tg) return null;

  try {
    tg.ready();
    tg.expand();

    if (typeof onThemeChange === 'function' && tg.colorScheme) {
      onThemeChange(tg.colorScheme === 'dark');
    }

    const handleThemeChanged = () => {
      if (typeof onThemeChange === 'function' && tg.colorScheme) {
        onThemeChange(tg.colorScheme === 'dark');
      }
    };

    tg.onEvent?.('themeChanged', handleThemeChanged);

    return () => {
      tg.offEvent?.('themeChanged', handleThemeChanged);
    };
  } catch {
    return null;
  }
};

export const syncTelegramThemeColors = (isDark) => {
  const tg = getTelegramWebApp();
  if (!tg) return;

  try {
    const headerColor = isDark ? '#111827' : '#FFFFFF';
    const bgColor = isDark ? '#0B1120' : '#F8FAFC';
    tg.setHeaderColor?.(headerColor);
    tg.setBackgroundColor?.(bgColor);
  } catch {
    // Algunos clientes antiguos de Telegram no soportan estos métodos
  }
};

export const syncTelegramBackButton = (visible, onClick) => {
  const tg = getTelegramWebApp();
  if (!tg?.BackButton) return null;

  try {
    if (visible) {
      tg.BackButton.show();
      if (typeof onClick === 'function') {
        tg.BackButton.onClick(onClick);
        return () => {
          tg.BackButton.offClick(onClick);
        };
      }
    } else {
      tg.BackButton.hide();
    }
  } catch {
    // Ignorar en clientes sin soporte para BackButton
  }
  return null;
};

export const shareViaTelegram = (text, url = '') => {
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url || window.location.origin)}&text=${encodeURIComponent(text)}`;
  const tg = getTelegramWebApp();
  if (tg && typeof tg.openTelegramLink === 'function') {
    tg.openTelegramLink(shareUrl);
    return;
  }
  window.open(shareUrl, '_blank', 'noopener,noreferrer');
};
