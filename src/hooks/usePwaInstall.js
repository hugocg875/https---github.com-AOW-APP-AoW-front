import { useEffect, useState } from 'react';

export const usePwaInstall = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [wasInstalled, setWasInstalled] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const checkStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator?.standalone === true;

  useEffect(() => {
    const updateState = () => {
      const standalone = checkStandalone();
      setIsStandalone(standalone);
    };

    updateState();
    setIsReady(true);

    const interval = setInterval(updateState, 1000);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setWasInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  return {
    deferredPrompt,
    isInBrowser: !isStandalone,
    isInstalled: wasInstalled,
    isReady,
    setDeferredPrompt,
  };
};
