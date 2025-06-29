import {
  Box,
  CloseButton,
  Divider,
  Flex,
  Image,
  Spacer,
  useMediaQuery,
  Button,
  Icon,
} from '@chakra-ui/react';
import { MdComputer } from 'react-icons/md';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { FinalItem } from './FinalItem';
import { NavItemSup } from './NavItemSup';

/**
 * SidebarContent renders the left navigation drawer and now includes a dynamic
 * PWA button:
 *   • If the PWA is NOT installed → shows “Install app” and fires the prompt.
 *   • If the PWA IS installed (but the user is browsing in a tab) → shows
 *     “Open in the application” and opens the standalone window.
 *
 * All texts are internationalised through `react‑i18next`.
 */
export const SidebarContent = ({ onClose, ...rest }) => {
  /* ───────────────────────── Breakpoints for close‑button ─────────────────── */
  const [isLargerThanSm] = useMediaQuery('(max-width: 480px)');
  const [isLargerThanMd] = useMediaQuery('(max-width: 768px)');
  const [isLargerThanXl] = useMediaQuery('(max-width: 1200px)');

  const { t } = useTranslation();

  /* ───────────────────────────── PWA install logic ────────────────────────── */
  const [deferredPrompt, setDeferredPrompt] = useState(null); // «beforeinstallprompt» event
  const [isInstalled, setIsInstalled] = useState(false);       // Already in stand‑alone?

  // 1️⃣  Detect whether the app is already installed (stand‑alone)
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true; // iOS
    setIsInstalled(standalone);
  }, []);

  // 2️⃣  Listen for «beforeinstallprompt» (when the app is installable)
  useEffect(() => {
    const promptHandler = (e) => {
      e.preventDefault();           // Prevent Chrome mini‑info‑bar
      setDeferredPrompt(e);         // Stash the event for later use
    };
    window.addEventListener('beforeinstallprompt', promptHandler);

    // 3️⃣  Update when the PWA gets installed
    const installedHandler = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', installedHandler);

    return () => {
      window.removeEventListener('beforeinstallprompt', promptHandler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  /**
   * Renders the dynamic PWA button only when applicable.
   */
	const renderPwaButton = () => {
	const isInBrowser = !window.matchMedia('(display-mode: standalone)').matches;

	if (!isInBrowser) return null; // Oculta el botón si ya está en modo app (standalone)

	const handleClick = async () => {
		if (deferredPrompt) {
		deferredPrompt.prompt();
		const { outcome } = await deferredPrompt.userChoice;
		if (outcome === 'accepted') {
			setDeferredPrompt(null);
		}
		} else if (isInstalled) {
		window.location.href = '/'; // Redirige para abrir la PWA desde el navegador
		}
	};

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


  /* ──────────────────────────────── Render ───────────────────────────────── */
  return (
    <Box
      transition="3s ease"
      bg="gray.600"
      color="white"
      borderRight="1px"
      borderRightColor="gray.200"
      w={{ base: 'xs', xl: 60 }}
      pos="fixed"
      h="full"
      {...rest}
    >
      <Flex flexDirection="column" h="full">
        {(isLargerThanSm || isLargerThanMd || isLargerThanXl) && (
          <Flex alignItems="center" p={5} pb={0} justifyContent="end">
            <CloseButton
              display={{ base: 'flex', xl: 'none' }}
              onClick={onClose}
            />
          </Flex>
        )}

        {/* Logo */}
        <Flex justifyContent="center" p={5}>
          <Image src="/logoWhite.png" alt="Logo" />
        </Flex>

        {/* Navigation items */}
        <NavItemSup onClose={onClose} />

        {/* Dynamic PWA button */}
        {renderPwaButton()}

        <Spacer />
        <Divider />

        {/* Footer with user/profile actions */}
        <FinalItem />
      </Flex>
    </Box>
  );
};
