import { Box, Button, Icon } from '@chakra-ui/react';
import { MdComputer } from 'react-icons/md';
import { useTranslation } from 'react-i18next';
import { usePwaInstall } from '../../../../hooks/PwaInstallContext';

/**
 * Botón lateral para instalar o abrir la PWA.
 * - Se muestra si puede instalar (deferredPrompt).
 * - O si ya está instalada pero estás en navegador (abrir app).
 */
export const PwaInstallButton = () => {
  const { t } = useTranslation();
  const {
    deferredPrompt,
    isInstalled,
    isInBrowser,
    isReady,
    setDeferredPrompt,
  } = usePwaInstall();

  const handleClick = async () => {
    try {
      if (deferredPrompt) {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setDeferredPrompt(null);
        }
      } else if (isInstalled) {
        window.location.href = '/';
      }
    } catch (err) {
      console.error('[PWA install]', err);
    }
  };

  if (!isReady || !isInBrowser) return null;

  const showInstall = !!deferredPrompt;
  const showOpenApp = isInstalled;

  if (!showInstall && !showOpenApp) return null;

  const label = showInstall ? t('Install app') : t('Open app');

  return (
    <Box px={4} mt={4}>
      <Button
        w="100%"
        leftIcon={<Icon as={MdComputer} />}
        colorScheme="teal"
        variant="outline"
        onClick={handleClick}
      >
        {label}
      </Button>
    </Box>
  );
};
