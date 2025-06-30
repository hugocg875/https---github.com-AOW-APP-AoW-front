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
import { PwaInstallButton } from './PwaInstallButton'; // ✅ Nuevo componente importado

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
        <PwaInstallButton /> {/* ✅ Aquí va el botón nuevo, completamente aislado */}

        <Spacer />
        <Divider />

        {/* Footer with user/profile actions */}
        <FinalItem />
      </Flex>
    </Box>
  );
};
