import { Box, Button, Icon } from '@chakra-ui/react';
import { MdComputer } from 'react-icons/md';
import { useTranslation } from 'react-i18next';
import { usePwaInstall } from '../../../../hooks/usePwaInstall'; // ← mismo hook

/**
 * Botón de instalación / apertura de la PWA dentro del sidebar.
 * Comparte estado con el botón de MobileNav via usePwaInstall().
 */
export const PwaInstallButton = () => {
  const { t } = useTranslation();
  const {
    deferredPrompt,
    isInstalled,
    isInBrowser,
    setDeferredPrompt,
  } = usePwaInstall();

  const handleClick = async () => {
    try {
      if (deferredPrompt) {
        await deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') setDeferredPrompt(null);
      } else if (isInstalled) {
        window.location.href = '/';
      }
    } catch (err) {
      console.error('[PWA] error:', err);
    }
  };

  if (!isInBrowser) return null; // No mostrar dentro de la PWA

  return (
    <Box px={4} mt={4}>
      <Button
        w="100%"
        leftIcon={<Icon as={MdComputer} />}
        colorScheme="teal"
        variant="outline"
        onClick={handleClick}
      >
        {t(deferredPrompt ? 'Install app' : 'Open in the app')}
      </Button>
    </Box>
  );
};
