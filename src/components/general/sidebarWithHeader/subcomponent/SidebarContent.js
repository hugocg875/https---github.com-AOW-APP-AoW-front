import {
  Box,
  CloseButton,
  Divider,
  Flex,
  Image,
  Spacer,
  useMediaQuery,
} from '@chakra-ui/react';
import { FinalItem } from './FinalItem';
import { NavItemSup } from './NavItemSup';
import { PwaInstallButton } from './PwaInstallButton';
import { HowToInstallAppModal } from './HowToInstallAppModal';
import Bowser from "bowser"; // 🧭 Para detectar navegador

/**
 * SidebarContent renders the left navigation drawer and now includes a dynamic
 * PWA button:
 *   • If the PWA is NOT installed → shows “Install app” and fires the prompt.
 *   • If the PWA IS installed (but the user is browsing in a tab) → shows
 *     “Open app” and opens the standalone window.
 *
 * All texts are internationalised through `react‑i18next`.
 */
export const SidebarContent = ({ onClose, ...rest }) => {
  /* ───────────────────────── Breakpoints for close‑button ─────────────────── */
  const [isLargerThanSm] = useMediaQuery('(max-width: 480px)');
  const [isLargerThanMd] = useMediaQuery('(max-width: 768px)');
  const [isLargerThanXl] = useMediaQuery('(max-width: 1200px)');

  // 🧭 Detección de navegador
  let isOpera = false;
  let isSafari = false;
  if (typeof window !== "undefined") {
    const browser = Bowser.getParser(window.navigator.userAgent);
    const browserName = browser.getBrowserName() || "";
    const lowerBrowser = browserName.toLowerCase();
    isOpera = lowerBrowser.includes("opera") || window.navigator.userAgent.includes("OPR/");
    isSafari =
      (lowerBrowser.includes("safari") && !lowerBrowser.includes("chrome")) ||
      /Mobile\/.*Safari/.test(window.navigator.userAgent);
  }

  /* ──────────────────────────────── Render ───────────────────────────────── */
  return (
    <Box
      transition="3s ease"
      bg="gray.600"
      color="white"
      borderRightColor="gray.200"
      w={{ base: 'xs', xl: '240px' }}
      pos="fixed"
      h="full"
      {...rest}
    >
      <Flex
        flexDirection="column"
        h="full"
        w="full"          // 🔹 hace que el Flex no se salga del Box
        maxW="auto"      // 🔹 asegura que el contenido respete el ancho del Box
        overflowX="hidden"   // 🔹 previene scroll horizontal
        px={3}             // 🔹 padding opcional interno
      >
        {(isLargerThanSm || isLargerThanMd || isLargerThanXl) && (
          <Flex alignItems="left" p={5} pb={0} justifyContent="end">
            <CloseButton
              display={{ base: 'flex', xl: 'none' }}
              onClick={onClose}
            />
          </Flex>
        )}

        {/* Logo */}
        <Flex justifyContent="center" p={5}>
          <Image
            src="/images/logo-dark-icon.png"
            alt="Angels on Watch"
            h="40px"
            objectFit="contain"
            draggable={false}
            loading="eager"
          />
        </Flex>

        {/* Navigation items */}
        <Box w="full">
          <NavItemSup onClose={onClose} />
        </Box>

        {/* Dynamic PWA button o ayuda, con separación visual extra */}
        <Box mt={4} mb={2} px={3}>
          {isOpera || isSafari
            ? <HowToInstallAppModal />
            : <PwaInstallButton />}
        </Box>

        <Spacer />
        <Divider />

        {/* Footer with user/profile actions */}
        <FinalItem />
      </Flex>
    </Box>
  );
};
