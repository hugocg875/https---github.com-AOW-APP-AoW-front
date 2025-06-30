import { useEffect, useState } from 'react';

export const usePwaInstall = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInBrowser, setIsInBrowser] = useState(false);

  const isStandalone = () => {
    try {
      return (
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator?.standalone === true
      );
    } catch {
      return false;
    }
  };

  useEffect(() => {
    const standalone = isStandalone();
    setIsInstalled(standalone);
    setIsInBrowser(!standalone);
  }, []);

  useEffect(() => {
    const bp = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInBrowser(true);
    };
    const ai = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIsInBrowser(false);
    };
    window.addEventListener('beforeinstallprompt', bp);
    window.addEventListener('appinstalled', ai);
    return () => {
      window.removeEventListener('beforeinstallprompt', bp);
      window.removeEventListener('appinstalled', ai);
    };
  }, []);

  return { deferredPrompt, isInstalled, isInBrowser, setDeferredPrompt };
};
